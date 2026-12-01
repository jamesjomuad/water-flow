import { useCallback, useMemo, useState } from 'react';
import { ACTIVITY_LOG_CONFIG, DEFAULT_ACTIVITY_FILTERS } from '../constants/activityEvents';
import { activityService } from '../services/activity/activityService';
import { useActivityStore } from '../stores/activityStore';

/**
 * Reads activity records from the Zustand mirror of `activityService` and
 * keeps the page's selection state local. Filters and paging live in the store
 * so they survive a screen remount; the query itself still goes through the
 * service API, which is what a future ESP32 backend will replace.
 */
export function useActivity() {
  const events = useActivityStore((state) => state.events);
  const loaded = useActivityStore((state) => state.loaded);
  const error = useActivityStore((state) => state.error);
  const category = useActivityStore((state) => state.category);
  const range = useActivityStore((state) => state.range);
  const page = useActivityStore((state) => state.page);
  const applyCategory = useActivityStore((state) => state.setCategory);
  const applyRange = useActivityStore((state) => state.setRange);
  const resetFilters = useActivityStore((state) => state.resetFilters);
  const goToNextPage = useActivityStore((state) => state.loadMore);

  const [selectedId, setSelectedId] = useState(null);

  // A stable clock for this query. Reading Date.now() on every render made
  // both memos below recompute on every unrelated re-render; anchoring it to
  // the data and filters keeps the cost tied to actual changes.
  const now = useMemo(() => Date.now(), [events, category, range, page]);
  const pageSize = ACTIVITY_LOG_CONFIG.pageSize;

  const query = useMemo(
    () =>
      activityService.getEvents({
        category,
        range,
        now,
        limit: page * pageSize,
        offset: 0,
      }),
    [events, category, range, now, page, pageSize]
  );

  const summary = useMemo(() => activityService.getSummary(now), [events, now]);

  const selectedEvent = useMemo(
    () => (selectedId ? activityService.getEvent(selectedId) : null),
    [events, selectedId]
  );

  const changeCategory = useCallback(
    (value) => {
      applyCategory(value);
    },
    [applyCategory]
  );

  const changeRange = useCallback(
    (value) => {
      applyRange(value);
    },
    [applyRange]
  );

  const loadMore = useCallback(() => {
    if (!query.hasMore) return;
    goToNextPage();
  }, [query.hasMore, goToNextPage]);

  const selectEvent = useCallback((event) => setSelectedId(event.id), []);
  const clearSelection = useCallback(() => setSelectedId(null), []);

  const isFiltered =
    category !== DEFAULT_ACTIVITY_FILTERS.category || range !== DEFAULT_ACTIVITY_FILTERS.range;

  return {
    events: query.events,
    totalMatches: query.total,
    hasMore: query.hasMore,
    loaded,
    error,
    summary,
    category,
    range,
    isFiltered,
    selectedEvent,
    setCategory: changeCategory,
    setRange: changeRange,
    resetFilters,
    loadMore,
    selectEvent,
    clearSelection,
  };
}
