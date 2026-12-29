import { describe, expect, it } from 'vitest';
import { isCalendarMonth, payPeriodContaining, payPeriodStarting, shiftPayPeriod } from './payPeriodService';

describe('pay periods', () => {
  it('runs the 20th to the 19th across the month boundary', () => {
    const p = payPeriodStarting(2026, 10, 20, 19);
    expect([p.from, p.to]).toEqual(['2026-11-20', '2026-12-19']);
  });
  it('runs the 20th to the 20th when both days are the 20th', () => {
    const p = payPeriodStarting(2026, 10, 20, 20);
    expect([p.from, p.to]).toEqual(['2026-11-20', '2026-12-20']);
  });
  it('is the calendar month for 1 to 31, including short months', () => {
    expect(payPeriodStarting(2026, 1, 1, 31)).toMatchObject({ from: '2026-02-01', to: '2026-02-28' });
    expect(isCalendarMonth(1, 31)).toBe(true);
    expect(isCalendarMonth(20, 19)).toBe(false);
  });
  it('stays inside one month when the end day is after the start day', () => {
    expect(payPeriodStarting(2026, 11, 5, 25)).toMatchObject({ from: '2026-12-05', to: '2026-12-25' });
  });
  it('finds the period that holds a date', () => {
    expect(payPeriodContaining(new Date(2026, 11, 28), 20, 19)).toMatchObject({
      from: '2026-12-20',
      to: '2027-01-19',
    });
    expect(payPeriodContaining(new Date(2026, 11, 10), 20, 19)).toMatchObject({
      from: '2026-11-20',
      to: '2026-12-19',
    });
  });
  it('steps back and forward a whole period, over a year boundary', () => {
    const december = payPeriodStarting(2026, 11, 20, 19);
    expect(shiftPayPeriod(december, 1, 20, 19)).toMatchObject({ from: '2027-01-20', to: '2027-02-19' });
    expect(shiftPayPeriod(december, -1, 20, 19)).toMatchObject({ from: '2026-11-20', to: '2026-12-19' });
  });
});
