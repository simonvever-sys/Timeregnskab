import { describe, expect, it } from 'vitest';
import { calculateWorkHours } from './workTime';

describe('calculateWorkHours', () => {
  it.each([
    ['08:00', '16:30', 8.5],
    ['08:30', '16:00', 7.5],
    ['09:00', '16:30', 7.5],
    ['09:00', '15:30', 6.5],
    ['08:30', '15:00', 6.5],
  ])('calculates raw elapsed hours: %s → %s = %s', (start, end, expected) =>
    expect(calculateWorkHours(start, end)).toBe(expected),
  );
  it('does not subtract anything from workdays over six hours', () =>
    expect(calculateWorkHours('08:00', '16:00')).toBe(8));
  it('rejects invalid time values', () => expect(() => calculateWorkHours('8:00', '16:00')).toThrow());
  it('rejects an end time before the start time', () =>
    expect(() => calculateWorkHours('16:00', '08:00')).toThrow());
});
