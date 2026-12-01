/**
 * Timestamp helpers for activity records.
 *
 * Records are stored in UTC ISO 8601. Everything user-facing is rendered in
 * the device's local time, and day grouping uses local calendar days so a
 * transfer that runs past midnight lands in the right section.
 */

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

/** Local calendar day key, e.g. `2026-12-01`. */
export function toDayKey(value) {
  const date = toDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local wall-clock time, e.g. `10:32 AM`. */
export function formatTime(value) {
  const date = toDate(value);
  if (!date) return '';
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad(minutes)} ${suffix}`;
}

/** Short local date, e.g. `Mon, Dec 1`. */
export function formatShortDate(value) {
  const date = toDate(value);
  if (!date) return '';
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

/** Full local date and time for event details. */
export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return '';
  return `${formatShortDate(date)}, ${date.getFullYear()} · ${formatTime(date)}`;
}

/** Compact age for previews, e.g. `Just now`, `5m ago`, `2h ago`. */
export function formatRelativeTime(value, now = Date.now()) {
  const date = toDate(value);
  if (!date) return '';

  const diff = Math.max(0, now - date.getTime());
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;

  return formatShortDate(date);
}

/** Day heading relative to today, e.g. `Today`, `Yesterday`, `Mon, Dec 1`. */
export function formatDayHeading(dayKey, now = new Date()) {
  if (dayKey === toDayKey(now)) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dayKey === toDayKey(yesterday)) return 'Yesterday';

  return formatShortDate(`${dayKey}T12:00:00`);
}

function startOfLocalDay(value) {
  const date = toDate(value) || new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Inclusive lower bound of a range filter. `null` means no bound.
 */
export function getRangeStart(range, now = new Date()) {
  const today = startOfLocalDay(now);

  if (range === 'today') return today.getTime();

  if (range === 'yesterday') {
    const start = new Date(today);
    start.setDate(start.getDate() - 1);
    return start.getTime();
  }

  if (range === 'last7') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return start.getTime();
  }

  if (range === 'last30') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return start.getTime();
  }

  return null;
}

/** Exclusive upper bound for `yesterday`, otherwise `null`. */
export function getRangeEnd(range, now = new Date()) {
  if (range !== 'yesterday') return null;
  return startOfLocalDay(now).getTime();
}

export function isWithinRange(value, range, now = new Date()) {
  const date = toDate(value);
  if (!date) return false;
  if (range === 'all') return true;

  const start = getRangeStart(range, now);
  const end = getRangeEnd(range, now);
  const time = date.getTime();

  if (start !== null && time < start) return false;
  if (end !== null && time >= end) return false;
  return true;
}

export function isToday(value, now = new Date()) {
  return toDayKey(value) === toDayKey(now);
}

export { toDate };
