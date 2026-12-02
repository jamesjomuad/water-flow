import { create } from 'zustand';
import { mockDeviceCommandService } from '../services/device/mockDeviceCommandService';

/**
 * Pump and connection state received from the device event service.
 */

function updateIfChanged(set, get, patch) {
  const current = get();
  if (Object.keys(patch).some((key) => current[key] !== patch[key])) set(patch);
}

export const useDeviceStore = create((set, get) => ({
  pumpRunning: false,
  pumpState: 'stopped',
  connectionStatus: 'disconnected',
  deviceOnline: false,
  deviceUptimeSeconds: null,
  safetyLockout: false,
  runtimeSeconds: 0,
  lastSeenAt: null,

  applyDeviceStatus(data) {
    updateIfChanged(set, get, {
      deviceOnline: data.online,
      deviceUptimeSeconds: data.uptimeSeconds ?? get().deviceUptimeSeconds,
    });
  },

  applyPumpUpdate(data) {
    updateIfChanged(set, get, {
      pumpRunning: data.running,
      pumpState: data.pumpState ?? (data.running ? 'running' : 'stopped'),
      safetyLockout: data.safetyLockout ?? get().safetyLockout,
      runtimeSeconds: data.runtimeSeconds ?? get().runtimeSeconds,
    });
  },

  applyHeartbeat(timestamp, data) {
    updateIfChanged(set, get, {
      lastSeenAt: timestamp,
      deviceUptimeSeconds: data.uptimeSeconds ?? get().deviceUptimeSeconds,
    });
  },

  setConnectionStatus(connectionStatus) {
    updateIfChanged(set, get, { connectionStatus });
  },

  startPump: () => mockDeviceCommandService.startPump(),
  stopPump: () => mockDeviceCommandService.stopPump(),
}));
