import { describe, expect, it } from 'vitest';
import { getMonthSummary, getWeekSummary } from './periodService';
import type { Profile, TimeEntry } from '../types';
const profile: Pick<Profile, 'weekly_hours' | 'work_days'> = { weekly_hours: 37, work_days: [1, 2, 3, 4, 5] };
const entry = (date: string, hours: number): TimeEntry => ({
  id: date,
  userId: 'u',
  dayType: 'work',
  date,
  startTime: '08:00',
  endTime: '16:00',
  calculatedHours: hours,
  notes: '',
  createdAt: '',
  updatedAt: '',
});
describe('period calculations', () => {
  it('calculates weekly expected hours and difference', () => {
    const s = getWeekSummary(
      [entry('2026-08-24', 7.5), entry('2026-08-25', 7.5)],
      profile,
      new Date(2026, 7, 24),
    );
    expect(s.expectedHours).toBe(37);
    expect(s.registeredHours).toBe(15);
    expect(s.difference).toBe(-22);
    expect(s.missingWorkDays).toBe(3);
  });
  it('calculates calendar-based monthly expected hours', () => {
    const s = getMonthSummary([entry('2026-08-03', 7.5)], profile, 2026, 7, new Date(2026, 8, 1));
    expect(s.expectedHours).toBe(155.4);
    expect(s.registeredDays).toBe(1);
    expect(s.missingWorkDays).toBe(20);
  });
});

describe('sick days and days off', () => {
  const profile = { weekly_hours: 37.5, work_days: [1, 2, 3, 4, 5] };
  const monday = new Date('2026-12-14T12:00:00');
  const entry = (date: string, dayType: 'work' | 'sick' | 'off', hours: number) => ({
    id: date,
    userId: 'u',
    dayType,
    date,
    startTime: '08:00',
    endTime: '16:00',
    calculatedHours: hours,
    notes: '',
    createdAt: '',
    updatedAt: '',
  });
  it('takes the day out of the norm and does not count it as missing', () => {
    const week = getWeekSummary(
      [entry('2026-12-14', 'work', 8), entry('2026-12-15', 'sick', 0), entry('2026-12-16', 'off', 0)],
      profile,
      monday,
    );
    expect(week.expectedHours).toBe(22.5);
    expect(week.difference).toBe(-14.5);
    expect(week.registeredDays).toBe(1);
    expect(week.missingWorkDays).toBe(2);
  });
});
