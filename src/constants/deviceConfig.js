export const DEVICE_CONFIG = {
  groundTank: {
    id: 'ground',
    label: 'Ground Tank',
    capacityLiters: 1000,
  },
  elevatedTank: {
    id: 'elevated',
    label: 'Elevated Tank',
    capacityLiters: 1000,
    autoStopPercent: 90,
  },
  pump: {
    voltage: '24V DC',
    powerWatts: 120,
    currentAmps: 5,
  },
  simulation: {
    initialGroundLevel: 75,
    initialElevatedLevel: 45,
    initialPumpRunning: false,
    initialMode: 'automatic',
    lowWaterThresholdPercent: 20,
    tickMs: 1000,
    transferPercentPerTick: 2,
  },
};

export const PUMP_STATES = {
  RUNNING: 'running',
  STOPPED: 'stopped',
  WAITING_FOR_SCHEDULE: 'waiting_for_schedule',
  TANK_FULL: 'tank_full',
  LOW_WATER_PROTECTION: 'low_water_protection',
  SAFETY_LOCKOUT: 'safety_lockout',
};

export const PUMP_STATE_LABELS = {
  [PUMP_STATES.RUNNING]: 'Running',
  [PUMP_STATES.STOPPED]: 'Stopped',
  [PUMP_STATES.WAITING_FOR_SCHEDULE]: 'Waiting for schedule',
  [PUMP_STATES.TANK_FULL]: 'Tank full',
  [PUMP_STATES.LOW_WATER_PROTECTION]: 'Low water protection',
  [PUMP_STATES.SAFETY_LOCKOUT]: 'Safety lockout',
};
