/**
 * Simulation constants only. Tank capacities, names, thresholds and pump
 * specifications live in the saved configuration (see `configuration.js`);
 * keeping them here would create a second source of truth.
 */
export const DEVICE_CONFIG = {
  simulation: {
    initialGroundLevel: 75,
    initialElevatedLevel: 45,
    initialPumpRunning: false,
    tickMs: 1000,
    transferPercentPerTick: 2,
  },
};

export const PUMP_STATES = {
  RUNNING: 'running',
  STOPPED: 'stopped',
  TANK_FULL: 'tank_full',
  LOW_WATER_PROTECTION: 'low_water_protection',
  SAFETY_LOCKOUT: 'safety_lockout',
};

export const PUMP_STATE_LABELS = {
  [PUMP_STATES.RUNNING]: 'Running',
  [PUMP_STATES.STOPPED]: 'Stopped',
  [PUMP_STATES.TANK_FULL]: 'Tank full',
  [PUMP_STATES.LOW_WATER_PROTECTION]: 'Low water protection',
  [PUMP_STATES.SAFETY_LOCKOUT]: 'Safety lockout',
};
