import AsyncStorage from '@react-native-async-storage/async-storage';
import { ACTIVITY_LOG_CONFIG } from '../../constants/activityEvents';

/**
 * Mock of the ESP32's LittleFS activity log.
 *
 * The real controller will keep an append-only JSON Lines file with bounded
 * rotation. This mirrors that shape with AsyncStorage: the value is a string of
 * newline-separated JSON records, the oldest are cut when the cap is reached,
 * and the whole file is rewritten only when an event is actually recorded.
 *
 * Nothing here is UI-aware. Swapping in an HTTP-backed store later means
 * replacing this module, not touching the activity service.
 */

let records = null;
let loadingPromise = null;
let writeChain = Promise.resolve();

function parseRaw(raw) {
  if (!raw) return [];

  const parsed = [];
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    try {
      const record = JSON.parse(line);
      if (record && typeof record === 'object' && record.id) parsed.push(record);
    } catch {
      // A torn or partial line is dropped, the same way a truncated log tail
      // would be skipped when reading the file back.
    }
  }
  return parsed;
}

function trimToLimit() {
  const overflow = records.length - ACTIVITY_LOG_CONFIG.maxRecords;
  if (overflow > 0) records.splice(0, overflow);
}

function persist() {
  const payload = records.map((record) => JSON.stringify(record)).join('\n');
  writeChain = writeChain
    .catch(() => undefined)
    .then(() => AsyncStorage.setItem(ACTIVITY_LOG_CONFIG.storageKey, payload));
  return writeChain;
}

async function ensureLoaded() {
  if (records) return records;
  if (loadingPromise) return loadingPromise;

  loadingPromise = AsyncStorage.getItem(ACTIVITY_LOG_CONFIG.storageKey)
    .then((raw) => {
      records = parseRaw(raw);
      return records;
    })
    .finally(() => {
      loadingPromise = null;
    });

  return loadingPromise;
}

export const mockActivityStorage = {
  /** Loads the newest records first. */
  async load({ limit = ACTIVITY_LOG_CONFIG.maxRecords } = {}) {
    await ensureLoaded();
    const start = Math.max(0, records.length - limit);
    return records.slice(start).reverse();
  },

  async count() {
    await ensureLoaded();
    return records.length;
  },

  /** Appends one record and rotates the oldest out once the cap is hit. */
  async append(event) {
    await ensureLoaded();
    records.push(event);
    trimToLimit();
    await persist();
  },
};
