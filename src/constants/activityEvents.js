/**
 * Activity log vocabulary.
 *
 * The shapes here mirror the JSON Lines records the ESP32 will eventually
 * write to LittleFS, so the UI and the service can keep reading the same
 * fields once the hardware takes over the log.
 */

export const ACTIVITY_SOURCE = 'simulation';

export const ACTIVITY_CATEGORIES = ['pump', 'tank', 'system', 'warning', 'error'];

/** Filter values that select a severity instead of a category. */
export const SEVERITY_FILTERS = ['warning', 'error'];

export const ACTIVITY_SEVERITIES = ['success', 'info', 'warning', 'error'];

export const ACTIVITY_CATEGORY_LABELS = {
  pump: 'Pump',
  tank: 'Tank',
  // Kept so records saved before automation was removed still label correctly.
  schedule: 'Schedule',
  system: 'System',
  warning: 'Warning',
  error: 'Error',
};

export const ACTIVITY_SEVERITY_LABELS = {
  success: 'Success',
  info: 'Information',
  warning: 'Warning',
  error: 'Error',
};

export const ACTIVITY_CATEGORY_FILTERS = [
  { value: 'all', label: 'All' },
  ...ACTIVITY_CATEGORIES.map((value) => ({ value, label: ACTIVITY_CATEGORY_LABELS[value] })),
];

export const ACTIVITY_DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'all', label: 'All history' },
];

export const DEFAULT_ACTIVITY_FILTERS = {
  category: 'all',
  range: 'last7',
};

export const ACTIVITY_LOG_CONFIG = {
  storageKey: 'waterflow.activity.v1',
  maxRecords: 500,
  pageSize: 50,
  milestoneLevels: [25, 50, 75],
};

/**
 * Event type registry: the single place that decides an event's category,
 * severity and default title. Records store the resolved values, so a later
 * rename of a label never rewrites history.
 */
export const ACTIVITY_EVENT_TYPES = {
  // Pump
  pump_started: { category: 'pump', severity: 'success', title: 'Pump started' },
  pump_stopped: { category: 'pump', severity: 'info', title: 'Pump stopped' },
  pump_manually_started: {
    category: 'pump',
    severity: 'info',
    title: 'Pump manually started',
  },
  pump_manually_stopped: {
    category: 'pump',
    severity: 'info',
    title: 'Pump manually stopped',
  },

  // Tank
  elevated_tank_target_reached: {
    category: 'tank',
    severity: 'success',
    title: 'Elevated tank target reached',
  },
  ground_tank_low: { category: 'tank', severity: 'warning', title: 'Ground tank low' },
  ground_tank_level_milestone: {
    category: 'tank',
    severity: 'info',
    title: 'Ground tank level milestone',
  },
  elevated_tank_level_milestone: {
    category: 'tank',
    severity: 'info',
    title: 'Elevated tank level milestone',
  },

  // System
  simulation_started: { category: 'system', severity: 'info', title: 'Simulation started' },
  simulation_reset: { category: 'system', severity: 'info', title: 'Simulation reset' },
  configuration_updated: {
    category: 'system',
    severity: 'info',
    title: 'Configuration updated',
  },
  configuration_reset: {
    category: 'system',
    severity: 'info',
    title: 'Configuration reset',
  },
  device_connected: { category: 'system', severity: 'success', title: 'Device connected' },
  device_disconnected: { category: 'system', severity: 'warning', title: 'Device disconnected' },

  // Warning and error
  low_water_protection_activated: {
    category: 'warning',
    severity: 'warning',
    title: 'Low-water protection activated',
  },
  high_level_protection_activated: {
    category: 'warning',
    severity: 'warning',
    title: 'High-level protection activated',
  },
  safety_lockout_activated: {
    category: 'warning',
    severity: 'error',
    title: 'Safety lockout activated',
  },
  invalid_sensor_state: { category: 'error', severity: 'error', title: 'Invalid sensor state' },
  maximum_runtime_exceeded: {
    category: 'error',
    severity: 'error',
    title: 'Maximum runtime exceeded',
  },
};

// Automatic variants are no longer emitted; they stay listed so history
// recorded before automation was removed still counts in today's summary.
export const PUMP_START_EVENT_TYPES = [
  'pump_started',
  'pump_manually_started',
  'pump_automatically_started',
];

export const PUMP_STOP_EVENT_TYPES = [
  'pump_stopped',
  'pump_manually_stopped',
  'pump_automatically_stopped',
];
