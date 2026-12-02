/**
 * Water system configuration defaults.
 *
 * These values seed the saved configuration and remain the fallback when
 * nothing valid is stored. The simulation constants in `deviceConfig` still
 * describe how fast the mock transfer runs; they are not user settings.
 */
export const CONFIG_STORAGE_KEY = 'waterflow.configuration.v1';

export function createDefaultConfiguration() {
  return {
    groundTank: {
      name: 'Ground Tank',
      capacityLiters: 1000,
      lowWaterCutoffPercent: 20,
      lowWaterWarningPercent: 30,
    },
    elevatedTank: {
      name: 'Elevated Tank',
      capacityLiters: 1000,
      targetStopPercent: 90,
      highWaterWarningPercent: 80,
    },
    pump: {
      name: 'Transfer Pump',
      voltageVolts: 24,
      powerWatts: 120,
      currentAmps: 5,
    },
  };
}

/** Shown under the hardware fields, which deliberately do not gate operation. */
export const PUMP_RUNTIME_NOTE =
  'Maximum runtime protection is not part of the current simulated controller, so it is not configurable here.';
