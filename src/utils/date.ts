/**
 * Date helpers. Dates are stored internally as epoch milliseconds (AD).
 * The UI layer is structured so a Bikram Sambat formatter could be swapped in
 * later without touching stored data — do not fake BS conversion here.
 */
import type { DateRangeKey } from '@/types';

export interface DateRange {
  start: number;
  end: number;
}

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function getRange(key: Exclude<DateRangeKey, 'custom'>, now = Date.now()): DateRange {
  const today = new Date(now);
  switch (key) {
    case 'today':
      return { start: startOfDay(now), end: endOfDay(now) };
    case 'last7': {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      return { start: startOfDay(start.getTime()), end: endOfDay(now) };
    }
    case 'week': {
      // Week starts on Sunday (common in Nepal).
      const day = today.getDay();
      const start = new Date(now);
      start.setDate(start.getDate() - day);
      return { start: startOfDay(start.getTime()), end: endOfDay(now) };
    }
    case 'month': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { start: start.getTime(), end: endOfDay(now) };
    }
    case 'lastMonth': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { start: start.getTime(), end: endOfDay(end.getTime()) };
    }
  }
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatDateTime(ts: number): string {
  return `${formatDate(ts)}, ${formatTime(ts)}`;
}

/** Human-friendly relative label for recent transaction lists. */
export function formatRelative(ts: number, now = Date.now()): string {
  const todayStart = startOfDay(now);
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
  if (ts >= todayStart) return `Today, ${formatTime(ts)}`;
  if (ts >= yesterdayStart) return `Yesterday, ${formatTime(ts)}`;
  return formatDate(ts);
}

export function monthLabel(ts: number): string {
  const d = new Date(ts);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
