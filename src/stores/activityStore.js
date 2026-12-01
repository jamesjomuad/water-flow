import { create } from 'zustand';
import { DEFAULT_ACTIVITY_FILTERS } from '../constants/activityEvents';
import { activityService } from '../services/activity/activityService';

/**
 * Activity records plus the filters and page the Activity screen shows.
 *
 * Records and their persistence stay in `activityService`; this store only
 * mirrors the service snapshot and holds UI selection state that a future
 * second screen could share. Queries still go through the service's
 * `getEvents` API so the ESP32 backend can replace it later.
 */

const initialSnapshot = activityService.getSnapshot();

export const useActivityStore = create((set, get) => ({
  events: initialSnapshot.events,
  loaded: initialSnapshot.loaded,
  error: initialSnapshot.error,

  category: DEFAULT_ACTIVITY_FILTERS.category,
  range: DEFAULT_ACTIVITY_FILTERS.range,
  page: 1,

  /** Applied by the store bridge; only writes when the service changed. */
  syncSnapshot({ events, loaded, error }) {
    const current = get();
    if (current.events === events && current.loaded === loaded && current.error === error) {
      return;
    }
    set({ events, loaded, error });
  },

  setCategory: (category) => set({ category, page: 1 }),
  setRange: (range) => set({ range, page: 1 }),
  resetFilters: () =>
    set({
      category: DEFAULT_ACTIVITY_FILTERS.category,
      range: DEFAULT_ACTIVITY_FILTERS.range,
      page: 1,
    }),
  loadMore: () => set((state) => ({ page: state.page + 1 })),
}));
