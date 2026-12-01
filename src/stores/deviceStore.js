import { create } from 'zustand';
import { getCanStartPump, mockDeviceService } from '../services/device/mockDeviceService';

/**
 * Pump, connection and lockout state read by the Dashboard and Settings.
 *
 * The simulation engine in `mockDeviceService` stays the single source of truth
 * for safety decisions; this store is a view slice the bridge keeps in step.
 * Actions call the service rather than changing state here, so a component can
 * never bypass a safety check.
 */

function deviceSlice(snapshot) {
  return {
    pumpRunning: snapshot.pumpRunning,
    pumpState: snapshot.pumpState,
    connectionStatus: snapshot.connectionStatus,
    safetyLockout: snapshot.safetyLockout,
    runtimeSeconds: snapshot.runtimeSeconds,
    canStart: getCanStartPump(snapshot),
  };
}

const initialState = deviceSlice(mockDeviceService.getSnapshot());

export const useDeviceStore = create((set, get) => ({
  ...initialState,

  /** Applied by the store bridge; only writes when a value actually changed. */
  syncSnapshot(snapshot) {
    const next = deviceSlice(snapshot);
    const current = get();
    for (const key of Object.keys(next)) {
      if (current[key] !== next[key]) {
        set(next);
        return;
      }
    }
  },

  startPump: () => mockDeviceService.startPump(),
  stopPump: () => mockDeviceService.stopPump(),
  setSafetyLockout: (active) => mockDeviceService.setSafetyLockout(active),
}));
