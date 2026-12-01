/**
 * Derives the single headline state shown on the dashboard.
 *
 * The status comes from live store data every time it is called, so the UI
 * cannot drift into a hardcoded "healthy" label. The order matters: a lost
 * connection and an active safety lockout outrank a running pump.
 */
import { PUMP_STATES } from '../constants/deviceConfig';

const ONLINE_CONNECTIONS = new Set(['simulation', 'connected']);

export function isDeviceOnline(connectionStatus) {
  return ONLINE_CONNECTIONS.has(connectionStatus);
}

export function getSystemStatus({
  connectionStatus,
  pumpState,
  pumpRunning,
  safetyLockout,
  groundLevel,
  elevatedLevel,
  elevatedStopPercent = 90,
  groundLowPercent = 20,
}) {
  if (!isDeviceOnline(connectionStatus)) {
    return {
      key: 'offline',
      label: 'Device offline',
      description: 'Readings may be stale. Pump control is unavailable.',
      variant: 'destructive',
    };
  }

  if (safetyLockout || pumpState === PUMP_STATES.SAFETY_LOCKOUT) {
    return {
      key: 'critical',
      label: 'Critical',
      description: 'Safety lockout is active. Pump control is blocked.',
      variant: 'destructive',
    };
  }

  if (pumpState === PUMP_STATES.LOW_WATER_PROTECTION || groundLevel <= groundLowPercent) {
    return {
      key: 'warning',
      label: 'Warning',
      description: 'Ground tank is low. Pump start is blocked until it recovers.',
      variant: 'warning',
    };
  }

  if (pumpState === PUMP_STATES.TANK_FULL || elevatedLevel >= elevatedStopPercent) {
    return {
      key: 'warning',
      label: 'Warning',
      description: `Elevated tank is at the ${elevatedStopPercent}% stop level.`,
      variant: 'warning',
    };
  }

  if (pumpRunning || pumpState === PUMP_STATES.RUNNING) {
    return {
      key: 'running',
      label: 'Pump running',
      description: 'Water is being transferred to the elevated tank.',
      variant: 'info',
    };
  }

  return {
    key: 'normal',
    label: 'Normal',
    description: 'All monitored conditions are within limits.',
    variant: 'success',
  };
}
