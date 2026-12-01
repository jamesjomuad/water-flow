import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { ACTIVITY_LOG_CONFIG, DEFAULT_ACTIVITY_FILTERS } from '../constants/activityEvents';
import { activityService } from '../services/activity/activityService';

/**
 * Reads the activity service and keeps the page's filter, paging and
 * selection state. All records come from the service; filtering and paging go
 * through its query API so a future ESP32 backend can serve them directly.
 */
export function useActivity() {
  const { events, loaded, error } = useSyncExternalStore(
    activityService.subscribe,
    activityService.getSnapshot,
    activityService.getSnapshot
  );

  const [category, setCategory] = useState(DEFAULT_ACTIVITY_FILTERS.category);
  const [range, setRange] = useState(DEFAULT_ACTIVITY_FILTERS.range);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  const now = Date.now();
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

  const changeCategory = useCallback((value) => {
    setCategory(value);
    setPage(1);
  }, []);

  const changeRange = useCallback((value) => {
    setRange(value);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setCategory(DEFAULT_ACTIVITY_FILTERS.category);
    setRange(DEFAULT_ACTIVITY_FILTERS.range);
    setPage(1);
  }, []);

  const loadMore = useCallback(() => {
    setPage((current) => (query.hasMore ? current + 1 : current));
  }, [query.hasMore]);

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
