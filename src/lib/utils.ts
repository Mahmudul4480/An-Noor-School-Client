import { ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatLocaleNumber, localizeDigits } from '../i18n/lang';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefinedDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.filter((item) => item !== undefined).map(stripUndefinedDeep);
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefinedDeep(item)]),
    );
  }
  // Timestamps, FieldValues (serverTimestamp), Dates etc. pass through untouched.
  return value;
}

/** Firestore rejects `undefined` field values — omit them (also nested) before write. */
export function omitUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return stripUndefinedDeep(obj) as Partial<T>;
}

/** Convert Firestore Timestamp / Date / string into a stable ISO string. */
export function toIsoString(value: unknown, fallback = new Date().toISOString()): string {
  if (!value) return fallback;
  if (typeof value === 'string') return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return fallback;
}

/** Signed money: negatives render as `-৳ 1,200` so overdrawn petty cash is obvious. */
export function formatSignedBdt(amount: number): string {
  const abs = formatLocaleNumber(Math.abs(Number(amount) || 0));
  return amount < 0 ? `-৳ ${abs}` : `৳ ${abs}`;
}

const DHAKA_TZ = 'Asia/Dhaka';

/** Today's date in Bangladesh (Asia/Dhaka) as yyyy-mm-dd, independent of the device timezone. */
export function dhakaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Combine a business date (yyyy-mm-dd) with the current Dhaka clock time,
 * returning a full ISO timestamp, so the record keeps both date and entry time.
 */
export function dhakaDateWithCurrentTime(date: string, now: Date = new Date()): string {
  const clock = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(11, 23);
  return new Date(`${date}T${clock}+06:00`).toISOString();
}

/**
 * "29 Oct 2026, 12:09 PM" (Asia/Dhaka, 12-hour). A value without a time part
 * (old entries stored as yyyy-mm-dd) shows the date only.
 */
export function formatDateTime(value?: unknown, opts: { fallbackDate?: string } = {}): string {
  const ts = value as { toDate?: () => Date; seconds?: number } | null;
  const raw = typeof value === 'string' ? value
    : value instanceof Date ? value.toISOString()
    : ts && typeof ts.toDate === 'function' ? ts.toDate().toISOString()
    : ts && typeof ts.seconds === 'number' ? new Date(ts.seconds * 1000).toISOString()
    : '';
  const source = raw || opts.fallbackDate || '';
  if (!source) return '—';
  const hasTime = source.includes('T');
  const date = hasTime ? new Date(source) : new Date(`${source.slice(0, 10)}T00:00:00+06:00`);
  if (Number.isNaN(date.getTime())) return source;
  const day = date.toLocaleDateString('en-GB', { timeZone: DHAKA_TZ, day: '2-digit', month: 'short', year: 'numeric' });
  if (!hasTime) return localizeDigits(day);
  const time = date.toLocaleTimeString('en-US', { timeZone: DHAKA_TZ, hour: 'numeric', minute: '2-digit', hour12: true });
  return localizeDigits(`${day}, ${time}`);
}

/** Entry date (business date) + time it was entered, e.g. "29 Oct 2026, 12:09 PM". */
export function formatEntryDateTime(dateIn?: unknown, createdAtIn?: unknown): string {
  const date = typeof dateIn === 'string' ? dateIn : dateIn ? formatIsoLoose(dateIn) : undefined;
  const createdAt = typeof createdAtIn === 'string' ? createdAtIn : createdAtIn ? formatIsoLoose(createdAtIn) : undefined;
  if (createdAt && createdAt.includes('T') && (!date || formatDateTime(createdAt).startsWith(formatDateTime(date)))) {
    return formatDateTime(createdAt);
  }
  if (date && createdAt && createdAt.includes('T')) {
    return `${formatDateTime(date)} (entered ${formatDateTime(createdAt)})`;
  }
  return formatDateTime(date ?? createdAt);
}

function formatIsoLoose(value: unknown): string | undefined {
  const ts = value as { toDate?: () => Date; seconds?: number };
  if (value instanceof Date) return value.toISOString();
  if (ts && typeof ts.toDate === 'function') return ts.toDate().toISOString();
  if (ts && typeof ts.seconds === 'number') return new Date(ts.seconds * 1000).toISOString();
  return undefined;
}
