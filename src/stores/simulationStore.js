import { create } from 'zustand';
import { DEVICE_CONFIG } from '../constants/deviceConfig';
import { mockDeviceSimulator } from '../services/device/mockDeviceSimulator';
import { mockSseTransport } from '../services/device/mockSseTransport';

/**
 * Simulation configuration and manual level controls.
 *
 * Simulation controls issue commands to the simulator. Resulting device data
 * reaches the stores only through the event service.
 */

export const useSimulationStore = create(() => ({
  simulationEnabled: true,
  tickMs: DEVICE_CONFIG.simulation.tickMs,
  transferPercentPerTick: DEVICE_CONFIG.simulation.transferPercentPerTick,

  setGroundLevel: (level) => mockDeviceSimulator.adjustGroundLevel(level),
  setElevatedLevel: (level) => mockDeviceSimulator.adjustElevatedLevel(level),
  setSafetyLockout: (active) => mockDeviceSimulator.setSafetyLockout(active),
  resetSimulation: () => mockDeviceSimulator.resetSimulation(),
  simulateConnectionError: () => mockSseTransport.simulateConnectionError(),
}));
