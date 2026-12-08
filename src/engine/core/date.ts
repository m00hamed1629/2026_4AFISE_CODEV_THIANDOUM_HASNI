/**
 * Gregorian calendar utilities for the simulation clock.
 *
 * Pure integer arithmetic only. No Date, no Date.now().
 * Tick 0 = 2027-01-01 (campaign start, calibration assumption).
 */

export interface GameDate {
  readonly year: number;
  readonly month: number; // 1-12
  readonly day: number; // 1-31
}

export const CIVIL_DATE_START: GameDate = { year: 2027, month: 1, day: 1 };

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 1:
    case 3:
    case 5:
    case 7:
    case 8:
    case 10:
    case 12:
      return 31;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    case 2:
      return isLeapYear(year) ? 29 : 28;
    default:
      throw new RangeError(`Invalid month: ${month}`);
  }
}

export function ticksInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function gameDateFromTick(tick: number, start: GameDate = CIVIL_DATE_START): GameDate {
  if (!Number.isInteger(tick) || tick < 0) {
    throw new RangeError(`Tick must be a non-negative integer, got: ${tick}`);
  }

  let year = start.year;
  let month = start.month;
  let day = start.day;
  let remaining = tick;

  // Advance full years when possible.
  while (remaining >= ticksInYear(year)) {
    // Only safe to jump a full year when we're at Jan 1.
    if (month === 1 && day === 1) {
      remaining -= ticksInYear(year);
      year += 1;
      continue;
    }
    break;
  }

  // Advance by days from the start date.
  // Normalize from start day/month.
  // First consume remaining days in start month.
  while (remaining > 0) {
    const daysLeftInMonth = daysInMonth(year, month) - day + 1;
    if (remaining >= daysLeftInMonth) {
      remaining -= daysLeftInMonth;
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    } else {
      day += remaining;
      remaining = 0;
    }
  }

  return { year, month, day };
}

export function formatGameDate(tick: number, start: GameDate = CIVIL_DATE_START): string {
  const date = gameDateFromTick(tick, start);
  const y = String(date.year).padStart(4, '0');
  const m = String(date.month).padStart(2, '0');
  const d = String(date.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
