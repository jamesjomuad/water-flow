import { create } from 'zustand';
import { DEVICE_CONFIG } from '../constants/deviceConfig';
import { mockDeviceService } from '../services/device/mockDeviceService';

/**
 * Simulation configuration and manual level controls.
 *
 * The tick itself still runs inside `mockDeviceService`; the store exposes the
 * settings the controls display and the actions that change simulated levels
 * or reset the session. Level values live in `tankStore` so they have exactly
 * one home.
 */

export const useSimulationStore = create(() => ({
  tickMs: DEVICE_CONFIG.simulation.tickMs,
  transferPercentPerTick: DEVICE_CONFIG.simulation.transferPercentPerTick,

  setGroundLevel: (level) => mockDeviceService.adjustGroundLevel(level),
  setElevatedLevel: (level) => mockDeviceService.adjustElevatedLevel(level),
  resetSimulation: () => mockDeviceService.resetSimulation(),
}));
