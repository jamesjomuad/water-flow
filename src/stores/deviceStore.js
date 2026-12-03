import { create } from 'zustand';
import { mockDeviceCommandService } from '../services/device/mockDeviceCommandService';
import { deviceConnectionService } from '../services/device/deviceConnectionService';
import { onboardingStorage } from '../services/onboarding/onboardingStorage';

let connectionHydration = null;
let onboardingHydration = null;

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
  configuredDevice: null,
  deviceConnected: false,
  connectionInfoLoaded: false,
  connectionSetupError: null,
  onboardingCompleted: false,
  onboardingStatusLoaded: false,
  onboardingStatusError: null,

  async hydrateConfiguredDevice() {
    if (get().connectionInfoLoaded) return get().configuredDevice;
    if (connectionHydration) return connectionHydration;

    connectionHydration = deviceConnectionService
      .load()
      .then((configuredDevice) => {
        set({
          configuredDevice,
          connectionInfoLoaded: true,
          connectionSetupError: null,
        });
        return configuredDevice;
      })
      .catch(() => {
        const message = 'Saved controller details could not be loaded. Set up the device again.';
        set({
          configuredDevice: null,
          connectionInfoLoaded: true,
          connectionSetupError: message,
        });
        return null;
      })
      .finally(() => {
        connectionHydration = null;
      });

    return connectionHydration;
  },

  async hydrateOnboardingStatus() {
    if (get().onboardingStatusLoaded) return get().onboardingCompleted;
    if (onboardingHydration) return onboardingHydration;

    onboardingHydration = onboardingStorage
      .loadCompleted()
      .then(async (savedStatus) => {
        let onboardingCompleted = savedStatus;
        if (savedStatus === null) {
          // Migrate the old configured-device route gate without restoring a live connection.
          const configuredDevice = await deviceConnectionService.load();
          onboardingCompleted = configuredDevice !== null;
          if (onboardingCompleted) await onboardingStorage.saveCompleted(true);
        }

        set({
          onboardingCompleted,
          onboardingStatusLoaded: true,
          onboardingStatusError: null,
        });
        return onboardingCompleted;
      })
      .catch(() => {
        const message = 'Saved onboarding status could not be loaded. Complete setup or skip again.';
        set({
          onboardingCompleted: false,
          onboardingStatusLoaded: true,
          onboardingStatusError: message,
        });
        return false;
      })
      .finally(() => {
        onboardingHydration = null;
      });

    return onboardingHydration;
  },

  async completeOnboarding() {
    try {
      await onboardingStorage.saveCompleted(true);
      set({
        onboardingCompleted: true,
        onboardingStatusLoaded: true,
        onboardingStatusError: null,
      });
      return { ok: true };
    } catch {
      const error = 'Onboarding status could not be saved. Check device storage and try again.';
      set({ onboardingStatusError: error });
      return { ok: false, error };
    }
  },

  async skipOnboarding() {
    const result = await get().completeOnboarding();
    if (result.ok) set({ deviceConnected: false });
    return result;
  },

  setDeviceConnected(deviceConnected) {
    set({ deviceConnected });
  },

  async saveConfiguredDevice(device) {
    try {
      const configuredDevice = await deviceConnectionService.save(device);
      set({
        configuredDevice,
        connectionInfoLoaded: true,
        connectionSetupError: null,
      });
      return { ok: true, device: configuredDevice };
    } catch {
      const message = 'The controller was found, but its details could not be saved.';
      set({ connectionSetupError: message });
      return { ok: false, error: message };
    }
  },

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
