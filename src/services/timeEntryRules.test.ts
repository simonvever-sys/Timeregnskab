import { describe, expect, it } from 'vitest';
import { sumHours, sumMonthHours, validateEntryTimes } from './timeEntryRules';
describe('time entry rules', () => {
  it('validates required and distinct times', () => {
    expect(validateEntryTimes('', '16:00')).toContain('Starttid');
    expect(validateEntryTimes('08:00', '')).toContain('Sluttid');
    expect(validateEntryTimes('08:00', '08:00')).toContain('ens');
  });
  it('sums a week', () => expect(sumHours([{ calculatedHours: 7.5 }, { calculatedHours: 8 }])).toBe(15.5));
  it('sums only entries in the requested month', () =>
    expect(
      sumMonthHours(
        [
          { date: '2026-08-01', calculatedHours: 7.5 },
          { date: '2026-09-01', calculatedHours: 8 },
        ],
        2026,
        7,
      ),
    ).toBe(7.5));
});
