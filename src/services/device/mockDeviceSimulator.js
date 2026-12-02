import { ACTIVITY_EVENT_TYPES, ACTIVITY_LOG_CONFIG } from '../../constants/activityEvents';
import { DEVICE_CONFIG, PUMP_STATES } from '../../constants/deviceConfig';
import { configurationsEqual } from '../../utils/configuration';
import { configurationService } from '../config/configurationService';

let state = createInitialState();
let active = false;
let connected = false;
let emitEvent = null;
let intervalId = null;
let eventId = 0;
let startedEventSent = false;
let ticksSinceHeartbeat = 0;

function getThresholds() {
  const config = configurationService.getConfig();
  return {
    elevatedStop: config.elevatedTank.targetStopPercent,
    lowWater: config.groundTank.lowWaterCutoffPercent,
  };
}

function clampPercent(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function getGroundFloatSwitch(level, lowWater) {
  if (level <= lowWater) return 'low';
  if (level >= 95) return 'high';
  return 'mid';
}

function getElevatedFloatSwitch(level, elevatedStop) {
  if (level >= elevatedStop) return 'stop';
  if (level >= 95) return 'high';
  if (level <= 10) return 'low';
  return 'mid';
}

function derivePumpState(nextState, thresholds) {
  if (nextState.safetyLockout) return PUMP_STATES.SAFETY_LOCKOUT;
  if (nextState.pumpRunning) return PUMP_STATES.RUNNING;
  if (nextState.elevatedLevel >= thresholds.elevatedStop) return PUMP_STATES.TANK_FULL;
  if (nextState.groundLevel <= thresholds.lowWater) return PUMP_STATES.LOW_WATER_PROTECTION;
  return PUMP_STATES.STOPPED;
}

function withDerived(nextState, thresholds = getThresholds()) {
  const groundLevel = clampPercent(nextState.groundLevel);
  const elevatedLevel = clampPercent(nextState.elevatedLevel);
  const pumpRunning =
    Boolean(nextState.pumpRunning) &&
    !nextState.safetyLockout &&
    elevatedLevel < thresholds.elevatedStop &&
    groundLevel > thresholds.lowWater;
  const derived = {
    ...nextState,
    groundLevel,
    elevatedLevel,
    pumpRunning,
    groundFloat: getGroundFloatSwitch(groundLevel, thresholds.lowWater),
    elevatedFloat: getElevatedFloatSwitch(elevatedLevel, thresholds.elevatedStop),
  };

  return { ...derived, pumpState: derivePumpState(derived, thresholds) };
}

function createInitialState() {
  const simulation = DEVICE_CONFIG.simulation;
  return withDerived({
    groundLevel: simulation.initialGroundLevel,
    elevatedLevel: simulation.initialElevatedLevel,
    pumpRunning: simulation.initialPumpRunning,
    safetyLockout: false,
    runtimeSeconds: 0,
    startedAt: Date.now(),
  });
}

function send(type, data) {
  if (!active || !connected || !emitEvent) return;
  eventId += 1;
  emitEvent({
    id: eventId,
    type,
    ts: Math.floor(Date.now() / 1000),
    data,
  });
}

function activitySnapshot(extra = {}) {
  return {
    groundTankLevel: state.groundLevel,
    elevatedTankLevel: state.elevatedLevel,
    pumpStatus: state.pumpRunning ? 'running' : 'stopped',
    runtimeSeconds: state.runtimeSeconds,
    ...extra,
  };
}

function logActivity(type, { title, description, reason = null, metadata = {} } = {}) {
  const defaults = ACTIVITY_EVENT_TYPES[type] || {};
  send('activity', {
    type,
    category: defaults.category || 'system',
    severity: defaults.severity || 'info',
    title: title || defaults.title || 'Activity',
    description: description || '',
    reason,
    metadata: activitySnapshot(metadata),
  });
}

function sendSnapshot() {
  send('device_status', {
    online: true,
    uptimeSeconds: Math.floor((Date.now() - state.startedAt) / 1000),
  });
  send('tank_update', {
    groundLevel: state.groundLevel,
    elevatedLevel: state.elevatedLevel,
  });
  send('sensor_update', {
    groundFloat: state.groundFloat,
    elevatedFloat: state.elevatedFloat,
  });
  send('pump_update', {
    running: state.pumpRunning,
    runtimeSeconds: state.runtimeSeconds,
    pumpState: state.pumpState,
    safetyLockout: state.safetyLockout,
  });
  send('heartbeat', {
    uptimeSeconds: Math.floor((Date.now() - state.startedAt) / 1000),
  });
}

function describeStop(reason, thresholds = getThresholds()) {
  if (reason === 'target_reached') {
    return `Elevated tank reached ${thresholds.elevatedStop}% capacity.`;
  }
  if (reason === 'low_water_protection') {
    return `Ground tank reached the ${thresholds.lowWater}% low-water threshold.`;
  }
  if (reason === 'safety_lockout') return 'Safety lockout stopped the transfer.';
  if (reason === 'manual_stop') return 'Pump stopped manually from the app.';
  return 'Water transfer stopped.';
}

function getStopReason(previous, next, thresholds = getThresholds()) {
  if (next.safetyLockout && !previous.safetyLockout) return 'safety_lockout';
  if (
    previous.elevatedLevel < thresholds.elevatedStop &&
    next.elevatedLevel >= thresholds.elevatedStop
  ) {
    return 'target_reached';
  }
  if (previous.groundLevel > thresholds.lowWater && next.groundLevel <= thresholds.lowWater) {
    return 'low_water_protection';
  }
  return 'manual_stop';
}

function logTransitions(previous, next) {
  const thresholds = getThresholds();

  if (
    previous.elevatedLevel < thresholds.elevatedStop &&
    next.elevatedLevel >= thresholds.elevatedStop
  ) {
    logActivity('elevated_tank_target_reached', {
      description: `Elevated tank reached ${thresholds.elevatedStop}% capacity.`,
      reason: 'target_reached',
    });
  }

  if (previous.groundLevel > thresholds.lowWater && next.groundLevel <= thresholds.lowWater) {
    logActivity('ground_tank_low', {
      title: `Ground tank at ${thresholds.lowWater}%`,
      description: `Ground tank reached the configured ${thresholds.lowWater}% low-water threshold.`,
      reason: 'low_water_threshold',
    });
    logActivity('low_water_protection_activated', {
      description: 'Low-water protection stopped the pump to protect it from running dry.',
      reason: 'low_water_threshold',
    });
  }

  if (!previous.safetyLockout && next.safetyLockout) {
    logActivity('safety_lockout_activated', {
      description: 'Safety lockout is active. Pump control is blocked until it is cleared.',
      reason: 'lockout_engaged',
    });
  }

  for (const milestone of ACTIVITY_LOG_CONFIG.milestoneLevels) {
    if (previous.elevatedLevel < milestone && next.elevatedLevel >= milestone) {
      logActivity('elevated_tank_level_milestone', {
        title: `Elevated tank reached ${milestone}%`,
        description: `Elevated tank level passed ${milestone}%.`,
        reason: 'milestone_reached',
        metadata: { milestone },
      });
    }
    if (previous.groundLevel > milestone && next.groundLevel <= milestone) {
      logActivity('ground_tank_level_milestone', {
        title: `Ground tank reached ${milestone}%`,
        description: `Ground tank level dropped to ${milestone}%.`,
        reason: 'milestone_reached',
        metadata: { milestone },
      });
    }
  }

  if (!previous.pumpRunning && next.pumpRunning) {
    logActivity('pump_manually_started', {
      description: 'Pump started manually from the app. Safety conditions were checked first.',
      reason: 'manual_start',
    });
  }

  if (previous.pumpRunning && !next.pumpRunning) {
    const reason = getStopReason(previous, next, thresholds);
    logActivity(reason === 'manual_stop' ? 'pump_manually_stopped' : 'pump_stopped', {
      description: describeStop(reason, thresholds),
      reason,
    });
  }
}

function emitStateChanges(previous, next) {
  if (
    previous.groundLevel !== next.groundLevel ||
    previous.elevatedLevel !== next.elevatedLevel
  ) {
    send('tank_update', {
      groundLevel: next.groundLevel,
      elevatedLevel: next.elevatedLevel,
    });
  }
  if (
    previous.groundFloat !== next.groundFloat ||
    previous.elevatedFloat !== next.elevatedFloat
  ) {
    send('sensor_update', {
      groundFloat: next.groundFloat,
      elevatedFloat: next.elevatedFloat,
    });
  }
  if (
    previous.pumpRunning !== next.pumpRunning ||
    previous.runtimeSeconds !== next.runtimeSeconds ||
    previous.pumpState !== next.pumpState ||
    previous.safetyLockout !== next.safetyLockout
  ) {
    send('pump_update', {
      running: next.pumpRunning,
      runtimeSeconds: next.runtimeSeconds,
      pumpState: next.pumpState,
      safetyLockout: next.safetyLockout,
    });
  }
}

function setState(patch) {
  const previous = state;
  state = withDerived({ ...state, ...patch });
  logTransitions(previous, state);
  emitStateChanges(previous, state);
}

function tick() {
  if (!active) return;

  const previous = state;
  if (state.pumpRunning) {
    const simulation = DEVICE_CONFIG.simulation;
    const thresholds = getThresholds();
    const transferred = Math.min(
      simulation.transferPercentPerTick,
      thresholds.elevatedStop - state.elevatedLevel,
      state.groundLevel - thresholds.lowWater
    );
    const nextGround = state.groundLevel - transferred;
    const nextElevated = state.elevatedLevel + transferred;
    state = withDerived(
      {
        ...state,
        groundLevel: nextGround,
        elevatedLevel: nextElevated,
        runtimeSeconds: state.runtimeSeconds + Math.round(simulation.tickMs / 1000),
        pumpRunning:
          nextElevated < thresholds.elevatedStop && nextGround > thresholds.lowWater,
      },
      thresholds
    );
    logTransitions(previous, state);
    emitStateChanges(previous, state);
  }

  ticksSinceHeartbeat += 1;
  if (ticksSinceHeartbeat >= 5) {
    ticksSinceHeartbeat = 0;
    send('heartbeat', {
      uptimeSeconds: Math.floor((Date.now() - state.startedAt) / 1000),
    });
  }
}

function ensureTimer() {
  if (intervalId) return;
  intervalId = setInterval(tick, DEVICE_CONFIG.simulation.tickMs);
}

function canStart() {
  const thresholds = getThresholds();
  return (
    active &&
    connected &&
    !state.safetyLockout &&
    state.elevatedLevel < thresholds.elevatedStop &&
    state.groundLevel > thresholds.lowWater
  );
}

function applyConfigurationChange(previousConfig) {
  const previous = state;
  state = withDerived({ ...state });
  logTransitions(previous, state);
  emitStateChanges(previous, state);

  const currentThresholds = getThresholds();
  const previousStop = previousConfig?.elevatedTank?.targetStopPercent;
  if (
    previousStop !== currentThresholds.elevatedStop &&
    previous.elevatedLevel < previousStop &&
    state.elevatedLevel >= currentThresholds.elevatedStop
  ) {
    logActivity('elevated_tank_target_reached', {
      description: `Elevated tank reached the configured ${currentThresholds.elevatedStop}% stop level.`,
      reason: 'target_reached',
    });
  }

  const previousCutoff = previousConfig?.groundTank?.lowWaterCutoffPercent;
  if (
    previousCutoff !== currentThresholds.lowWater &&
    previous.groundLevel > previousCutoff &&
    state.groundLevel <= currentThresholds.lowWater
  ) {
    logActivity('ground_tank_low', {
      title: `Ground tank at ${currentThresholds.lowWater}%`,
      description: `Ground tank reached the configured ${currentThresholds.lowWater}% low-water threshold.`,
      reason: 'low_water_threshold',
    });
    logActivity('low_water_protection_activated', {
      description: 'Low-water protection is active after the cutoff setting changed.',
      reason: 'low_water_threshold',
    });
  }
}

export const mockDeviceSimulator = {
  start(listener) {
    emitEvent = listener;
    connected = true;
    if (!active) {
      active = true;
      state = withDerived({ ...state });
      ensureTimer();
      if (!startedEventSent) {
        startedEventSent = true;
        logActivity('simulation_started', {
          description: 'Simulation mode started. No physical hardware is connected.',
          reason: 'app_start',
        });
      }
    }
    sendSnapshot();
  },

  disconnect() {
    connected = false;
    if (state.pumpRunning) setState({ pumpRunning: false });
  },

  stop() {
    active = false;
    connected = false;
    emitEvent = null;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    ticksSinceHeartbeat = 0;
    if (state.pumpRunning) state = withDerived({ ...state, pumpRunning: false });
  },

  startPump() {
    if (!active || !connected) return { ok: false, reason: 'disconnected' };
    if (!canStart()) return { ok: false, reason: 'safety' };
    setState({ pumpRunning: true, safetyLockout: false });
    return { ok: true };
  },

  stopPump() {
    if (!active || !connected) return { ok: false, reason: 'disconnected' };
    setState({ pumpRunning: false });
    return { ok: true };
  },

  adjustGroundLevel(level) {
    if (!Number.isFinite(level)) return;
    setState({ groundLevel: level });
  },

  adjustElevatedLevel(level) {
    if (!Number.isFinite(level)) return;
    setState({ elevatedLevel: level });
  },

  setSafetyLockout(activeLockout) {
    const nextLockout = Boolean(activeLockout);
    if (nextLockout === state.safetyLockout) return;
    setState({
      safetyLockout: nextLockout,
      pumpRunning: nextLockout ? false : state.pumpRunning,
    });
  },

  resetSimulation() {
    state = createInitialState();
    send('tank_update', {
      groundLevel: state.groundLevel,
      elevatedLevel: state.elevatedLevel,
    });
    send('sensor_update', {
      groundFloat: state.groundFloat,
      elevatedFloat: state.elevatedFloat,
    });
    send('pump_update', {
      running: state.pumpRunning,
      runtimeSeconds: state.runtimeSeconds,
      pumpState: state.pumpState,
      safetyLockout: state.safetyLockout,
    });
    logActivity('simulation_reset', {
      description: 'Simulated tank levels and pump status returned to their starting values.',
      reason: 'simulation_reset',
    });
  },

  simulateConnectionError() {
    mockSseError?.();
  },
};

let mockSseError = null;

export function registerMockSseErrorHandler(handler) {
  mockSseError = handler;
  return () => {
    if (mockSseError === handler) mockSseError = null;
  };
}

let lastConfiguration = configurationService.getConfig();
configurationService.subscribe((snapshot) => {
  if (configurationsEqual(snapshot.config, lastConfiguration)) return;
  const previous = lastConfiguration;
  lastConfiguration = snapshot.config;
  applyConfigurationChange(previous);
});
