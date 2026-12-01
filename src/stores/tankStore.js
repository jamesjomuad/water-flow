import { create } from 'zustand';
import { mockDeviceService } from '../services/device/mockDeviceService';

/**
 * Tank levels and float-switch readings.
 *
 * Kept separate from the device store so a simulation tick that only moves
 * water does not notify pump or connection subscribers.
 */

function tankSlice(snapshot) {
  return {
    groundLevel: snapshot.groundLevel,
    elevatedLevel: snapshot.elevatedLevel,
    groundFloat: snapshot.groundFloat,
    elevatedFloat: snapshot.elevatedFloat,
  };
}

const initialState = tankSlice(mockDeviceService.getSnapshot());

export const useTankStore = create((set, get) => ({
  ...initialState,
  lastSensorUpdateAt: Date.now(),

  /** Applied by the store bridge; only writes when a reading actually changed. */
  syncSnapshot(snapshot) {
    const next = tankSlice(snapshot);
    const current = get();
    for (const key of Object.keys(next)) {
      if (current[key] !== next[key]) {
        set({ ...next, lastSensorUpdateAt: Date.now() });
        return;
      }
    }
  },
}));
