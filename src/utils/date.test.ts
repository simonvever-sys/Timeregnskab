import { describe, expect, it } from 'vitest';
import { getISOWeek, toLocalDateString } from './date';
describe('date utilities', () => {
  it('uses local calendar date parts', () =>
    expect(toLocalDateString(new Date(2026, 7, 31, 23, 59))).toBe('2026-08-31'));
  it('calculates ISO week numbers', () => {
    expect(getISOWeek(new Date(2026, 7, 31))).toBe(36);
    expect(getISOWeek(new Date(2021, 0, 1))).toBe(53);
  });
});
