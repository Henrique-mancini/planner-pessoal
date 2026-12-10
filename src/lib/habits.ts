import { isoDate } from "@/lib/format";

const ISO_DAY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDay(value: string): boolean {
  const match = ISO_DAY_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthDateRange(
  year: number,
  month: number,
): { start: string; end: string } {
  return {
    start: isoDate(year, month, 1),
    end: isoDate(year, month, daysInMonth(year, month)),
  };
}

export function addDaysToIsoDay(isoDay: string, deltaDays: number): string {
  const match = ISO_DAY_REGEX.exec(isoDay);
  if (!match) {
    throw new Error(`Invalid ISO day: ${isoDay}`);
  }

  const utc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]) + deltaDays,
  );
  const next = new Date(utc);
  return isoDate(
    next.getUTCFullYear(),
    next.getUTCMonth() + 1,
    next.getUTCDate(),
  );
}

export function previousIsoDay(isoDay: string): string {
  return addDaysToIsoDay(isoDay, -1);
}

export function todayIsoDate(now = new Date()): string {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Computes the active streak up to `referenceDay`.
 * If `referenceDay` is not logged yet, falls back to yesterday so an active streak
 * doesn't drop to 0 before the user checks in today.
 */
export function computeCurrentStreak(
  loggedDays: Iterable<string>,
  referenceDay: string,
): number {
  const daySet = new Set(loggedDays);
  let cursor = daySet.has(referenceDay)
    ? referenceDay
    : previousIsoDay(referenceDay);

  if (!daySet.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (daySet.has(cursor)) {
    streak += 1;
    cursor = previousIsoDay(cursor);
  }

  return streak;
}

/**
 * Computes the longest consecutive-day streak across the given ISO dates.
 */
export function computeBestStreak(loggedDays: Iterable<string>): number {
  const sorted = Array.from(new Set(loggedDays)).sort();
  if (sorted.length === 0) return 0;

  let best = 1;
  let current = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    if (addDaysToIsoDay(sorted[i - 1], 1) === sorted[i]) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }

  return best;
}

export function computeMonthlyCompletion(
  completedCount: number,
  totalDays: number,
): number {
  if (totalDays <= 0 || completedCount <= 0) return 0;
  return Math.min(100, Math.round((completedCount / totalDays) * 100));
}
