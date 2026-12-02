import { create } from 'zustand';

/**
 * Tank levels and float-switch readings received from device events.
 *
 * Kept separate from pump and connection state so tank events do not notify
 * subscribers that only need device status.
 */

export const useTankStore = create((set, get) => ({
  groundLevel: 0,
  elevatedLevel: 0,
  groundFloat: 'unknown',
  elevatedFloat: 'unknown',
  lastTankUpdateAt: null,
  lastSensorUpdateAt: null,

  applyTankUpdate(data, timestamp) {
    const current = get();
    if (
      current.groundLevel === data.groundLevel &&
      current.elevatedLevel === data.elevatedLevel
    ) {
      return;
    }
    set({
      groundLevel: data.groundLevel,
      elevatedLevel: data.elevatedLevel,
      lastTankUpdateAt: timestamp,
    });
  },

  applySensorUpdate(data, timestamp) {
    const current = get();
    if (
      current.groundFloat === data.groundFloat &&
      current.elevatedFloat === data.elevatedFloat
    ) {
      return;
    }
    set({
      groundFloat: data.groundFloat,
      elevatedFloat: data.elevatedFloat,
      lastSensorUpdateAt: timestamp,
    });
  },
}));
