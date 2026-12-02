import { DEVICE_EVENT_TYPES, FLOAT_SWITCH_STATES } from '../../constants/deviceEvents';
import { ACTIVITY_SEVERITIES } from '../../constants/activityEvents';
import { PUMP_STATES } from '../../constants/deviceConfig';
import { activityService } from '../activity/activityService';
import { useDeviceStore } from '../../stores/deviceStore';
import { useTankStore } from '../../stores/tankStore';

const PUMP_STATE_VALUES = new Set(Object.values(PUMP_STATES));

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isPercent(value) {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

function isNonNegativeNumber(value) {
  return Number.isFinite(value) && value >= 0;
}

function isValidData(type, data) {
  if (!isRecord(data)) return false;
  switch (type) {
    case 'device_status':
      return typeof data.online === 'boolean' &&
        (data.uptimeSeconds === undefined || isNonNegativeNumber(data.uptimeSeconds));
    case 'tank_update':
      return isPercent(data.groundLevel) && isPercent(data.elevatedLevel);
    case 'sensor_update':
      return FLOAT_SWITCH_STATES.includes(data.groundFloat) &&
        FLOAT_SWITCH_STATES.includes(data.elevatedFloat);
    case 'pump_update':
      return typeof data.running === 'boolean' &&
        (data.runtimeSeconds === undefined || isNonNegativeNumber(data.runtimeSeconds)) &&
        (data.pumpState === undefined || PUMP_STATE_VALUES.has(data.pumpState)) &&
        (data.safetyLockout === undefined || typeof data.safetyLockout === 'boolean');
    case 'activity':
      return typeof data.type === 'string' &&
        ACTIVITY_SEVERITIES.includes(data.severity) &&
        typeof data.description === 'string' &&
        (data.category === undefined || typeof data.category === 'string');
    case 'heartbeat':
      return data.uptimeSeconds === undefined || isNonNegativeNumber(data.uptimeSeconds);
    default:
      return false;
  }
}

function parseEnvelope(event, expectedType) {
  let envelope;
  try {
    envelope = JSON.parse(event.data);
  } catch (error) {
    console.warn(`Ignored malformed ${expectedType} SSE payload.`, error);
    return null;
  }

  if (
    !isRecord(envelope) ||
    !Number.isInteger(envelope.id) ||
    envelope.id < 0 ||
    !isNonNegativeNumber(envelope.ts) ||
    envelope.type !== expectedType ||
    !DEVICE_EVENT_TYPES.includes(envelope.type) ||
    !isValidData(envelope.type, envelope.data)
  ) {
    console.warn(`Ignored invalid ${expectedType} SSE event.`);
    return null;
  }
  return envelope;
}

function applyEvent(envelope) {
  const { type, ts, data } = envelope;
  switch (type) {
    case 'device_status':
      useDeviceStore.getState().applyDeviceStatus(data);
      break;
    case 'tank_update':
      useTankStore.getState().applyTankUpdate(data, ts * 1000);
      break;
    case 'sensor_update':
      useTankStore.getState().applySensorUpdate(data, ts * 1000);
      break;
    case 'pump_update':
      useDeviceStore.getState().applyPumpUpdate(data);
      break;
    case 'activity':
      activityService.addEvent({
        ...data,
        timestamp: new Date(ts * 1000).toISOString(),
      });
      break;
    case 'heartbeat':
      useDeviceStore.getState().applyHeartbeat(ts * 1000, data);
      break;
    default:
      break;
  }
}

const TRANSPORT_EVENT_TYPES = [
  'device_status',
  'tank_update',
  'sensor_update',
  'pump_update',
  'activity',
  'heartbeat',
];

let currentSource = null;
let currentTransport = null;
let currentHandlers = null;

function setConnectionStatus(connectionStatus) {
  useDeviceStore.getState().setConnectionStatus(connectionStatus);
}

function stop() {
  if (!currentSource) return;
  if (currentHandlers) {
    for (const [type, handler] of Object.entries(currentHandlers)) {
      currentSource.removeEventListener(type, handler);
    }
    currentSource.onopen = null;
    currentSource.onerror = null;
  }
  currentSource.close();
  currentSource = null;
  currentTransport = null;
  currentHandlers = null;
  setConnectionStatus('disconnected');
}

export const deviceEventService = {
  start(transport) {
    if (currentSource && currentTransport === transport) return;
    if (currentSource) stop();
    currentTransport = transport;
    setConnectionStatus('connecting');
    currentSource = transport.createEventSource();
    currentHandlers = Object.fromEntries(
      TRANSPORT_EVENT_TYPES.map((type) => [
        type,
        (event) => {
          const envelope = parseEnvelope(event, type);
          if (envelope) applyEvent(envelope);
        },
      ])
    );
    for (const [type, handler] of Object.entries(currentHandlers)) {
      currentSource.addEventListener(type, handler);
    }
    currentSource.onopen = () => setConnectionStatus('connected');
    currentSource.onerror = () => setConnectionStatus('reconnecting');
  },

  stop,
};
