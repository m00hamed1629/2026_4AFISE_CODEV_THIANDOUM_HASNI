import { describe, expect, it } from 'vitest';

import {
  CIVIL_DATE_START,
  daysInMonth,
  formatGameDate,
  gameDateFromTick,
  isLeapYear,
  ticksInYear,
} from '../../engine/core/date';

describe('gameDateFromTick', () => {
  it('maps tick 0 to the campaign start date', () => {
    expect(gameDateFromTick(0)).toEqual({ year: 2027, month: 1, day: 1 });
  });

  it('advances one calendar day per tick', () => {
    expect(gameDateFromTick(1)).toEqual({ year: 2027, month: 1, day: 2 });
    expect(gameDateFromTick(365)).toEqual({ year: 2028, month: 1, day: 1 });
  });

  it('handles leap years', () => {
    expect(isLeapYear(2028)).toBe(true);
    expect(isLeapYear(2027)).toBe(false);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(gameDateFromTick(424)).toEqual({ year: 2028, month: 2, day: 29 });
    expect(gameDateFromTick(425)).toEqual({ year: 2028, month: 3, day: 1 });
  });

  it('formats dates as ISO calendar dates', () => {
    expect(formatGameDate(0)).toBe('2027-01-01');
    expect(formatGameDate(424)).toBe('2028-02-29');
  });

  it('knows the campaign length', () => {
    expect(ticksInYear(2027)).toBe(365);
    expect(ticksInYear(2028)).toBe(366);
    expect(formatGameDate(2189)).toBe('2032-12-29');
    expect(CIVIL_DATE_START).toEqual({ year: 2027, month: 1, day: 1 });
  });
});
