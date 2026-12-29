import { dateKey } from '../utils/date';

/**
 * Pay periods. A period starts on `startDay` of a month and ends on `endDay`.
 * When `endDay` is greater than `startDay` the period stays inside one month (1 to 31 is the calendar month).
 * Otherwise it runs into the next month: 20 to 19 is "the 20th to the day before the 20th",
 * and 20 to 20 is "the 20th to the 20th".
 * Days that do not exist in a month (31 in April) use the last day of that month.
 */
export interface PayPeriod {
  /** Month the period starts in. */
  year: number;
  month: number;
  from: string;
  to: string;
}

const clampedDate = (year: number, month: number, day: number): Date => {
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, last));
};

export function payPeriodStarting(year: number, month: number, startDay: number, endDay: number): PayPeriod {
  const start = clampedDate(year, month, startDay);
  const end = endDay > startDay ? clampedDate(year, month, endDay) : clampedDate(year, month + 1, endDay);
  const normalised = new Date(year, month, 1);
  return {
    year: normalised.getFullYear(),
    month: normalised.getMonth(),
    from: dateKey(start),
    to: dateKey(end),
  };
}

/** The period that contains the date (or, between two periods, the one that just ended). */
export function payPeriodContaining(date: Date, startDay: number, endDay: number): PayPeriod {
  const thisMonth = payPeriodStarting(date.getFullYear(), date.getMonth(), startDay, endDay);
  if (dateKey(date) >= thisMonth.from) return thisMonth;
  return payPeriodStarting(date.getFullYear(), date.getMonth() - 1, startDay, endDay);
}

export const shiftPayPeriod = (period: PayPeriod, months: number, startDay: number, endDay: number) =>
  payPeriodStarting(period.year, period.month + months, startDay, endDay);

export const isCalendarMonth = (startDay: number, endDay: number) => startDay === 1 && endDay >= 28;
