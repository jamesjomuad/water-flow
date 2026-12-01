import {
  ACTIVITY_EVENT_TYPES,
  ACTIVITY_LOG_CONFIG,
  ACTIVITY_SOURCE,
  PUMP_START_EVENT_TYPES,
  PUMP_STOP_EVENT_TYPES,
} from '../../constants/activityEvents';
import { isToday, isWithinRange } from '../../utils/dateTime';
import { mockActivityStorage } from './mockActivityStorage';

/**
 * The single interface the Activity screen talks to.
 *
 * Today it reads the simulated LittleFS log through `mockActivityStorage`.
 * The future ESP32 backend exposes the same operations over
 * `GET /api/activity`, so only the storage module changes.
 *
 * The store is observable through `subscribe`/`getSnapshot` so React can read
 * it with `useSyncExternalStore` and still get a stable object between
 * notifications.
 */

let events = [];
let pending = [];
let loaded = false;
let loading = false;
let error = null;
let revision = 0;
let idCounter = 0;
let cachedSnapshot = null;

const listeners = new Set();

function sortNewestFirst(list) {
  return [...list].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

function mergeEvents(list) {
  const seen = new Map();
  for (const event of list) {
    if (event && event.id && !seen.has(event.id)) seen.set(event.id, event);
  }
  return sortNewestFirst([...seen.values()]).slice(0, ACTIVITY_LOG_CONFIG.maxRecords);
}

function buildSnapshot() {
  cachedSnapshot = { events, loaded, error, revision };
  return cachedSnapshot;
}

function notify() {
  revision += 1;
  cachedSnapshot = buildSnapshot();
  listeners.forEach((listener) => listener(cachedSnapshot));
}

async function ensureLoaded() {
  if (loaded || loading) return;
  loading = true;
  try {
    const stored = await mockActivityStorage.load();
    events = mergeEvents([...pending, ...events, ...stored]);
    pending = [];
    error = null;
  } catch {
    error = 'Saved activity history could not be loaded.';
    events = mergeEvents([...pending, ...events]);
    pending = [];
  } finally {
    loading = false;
    loaded = true;
    notify();
  }
}

function normalizeEvent(input) {
  const meta = ACTIVITY_EVENT_TYPES[input.type] || {};
  idCounter += 1;

  return {
    id: input.id ?? `evt_${Date.now()}_${idCounter}`,
    type: input.type,
    category: input.category ?? meta.category ?? 'system',
    severity: input.severity ?? meta.severity ?? 'info',
    title: input.title ?? meta.title ?? 'Activity',
    description: input.description ?? '',
    timestamp: input.timestamp ?? new Date().toISOString(),
    source: input.source ?? ACTIVITY_SOURCE,
    reason: input.reason ?? null,
    metadata: input.metadata && typeof input.metadata === 'object' ? input.metadata : {},
  };
}

function matchesCategory(event, category) {
  if (!category || category === 'all') return true;
  if (category === 'warning' || category === 'error') return event.severity === category;
  return event.category === category;
}

export const activityService = {
  subscribe(listener) {
    listeners.add(listener);
    ensureLoaded();
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot() {
    if (!cachedSnapshot) cachedSnapshot = buildSnapshot();
    return cachedSnapshot;
  },

  /** Records one event immediately, then persists it in the background. */
  addEvent(input) {
    const event = normalizeEvent(input);
    events = mergeEvents([event, ...events]);
    if (!loaded) pending.push(event);
    notify();

    mockActivityStorage.append(event).catch(() => {
      error = 'New activity could not be saved to local storage.';
      notify();
    });

    return event;
  },

  getEvent(id) {
    return events.find((event) => event.id === id) || null;
  },

  /**
   * Newest-first page of events matching a category and date range.
   * `category` accepts the filter values `warning` and `error` as severity
   * selectors; every other value matches the record's own category.
   */
  getEvents({
    category = 'all',
    range = 'all',
    now = Date.now(),
    limit = ACTIVITY_LOG_CONFIG.pageSize,
    offset = 0,
  } = {}) {
    const reference = new Date(now);
    const filtered = events.filter(
      (event) =>
        matchesCategory(event, category) && isWithinRange(event.timestamp, range, reference)
    );
    const page = filtered.slice(offset, offset + limit);

    return {
      events: page,
      total: filtered.length,
      hasMore: offset + page.length < filtered.length,
    };
  },

  /** Statistics for today, always computed from the records themselves. */
  getSummary(now = Date.now()) {
    const reference = new Date(now);
    const today = events.filter((event) => isToday(event.timestamp, reference));

    return {
      totalToday: today.length,
      pumpStartsToday: today.filter((event) => PUMP_START_EVENT_TYPES.includes(event.type)).length,
      pumpStopsToday: today.filter((event) => PUMP_STOP_EVENT_TYPES.includes(event.type)).length,
      warningsToday: today.filter((event) => event.severity === 'warning').length,
      errorsToday: today.filter((event) => event.severity === 'error').length,
    };
  },
};
