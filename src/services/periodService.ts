import type { TimeEntry, Profile } from '../types';
import { addDays, dateKey, startOfISOWeek } from '../utils/date';

export interface PeriodSummary {
  registeredHours: number;
  expectedHours: number;
  difference: number;
  registeredDays: number;
  missingWorkDays: number;
}
export function expectedHoursForDays(
  profile: Pick<Profile, 'weekly_hours' | 'work_days'>,
  workDayCount: number,
): number {
  return profile.work_days.length ? (profile.weekly_hours / profile.work_days.length) * workDayCount : 0;
}
function localDate(date: string): Date {
  return new Date(`${date}T12:00:00`);
}
function isWorkDay(date: Date, workDays: number[]): boolean {
  return workDays.includes(date.getDay() || 7);
}
/** Sick and off days are registered, but they are not worked and take the day out of the norm. */
const isAbsence = (e: TimeEntry) => e.dayType !== 'work';
const absentWorkDayCount = (entries: TimeEntry[], workDays: Date[]) => {
  const keys = new Set(workDays.map(dateKey));
  return new Set(entries.filter((e) => isAbsence(e) && keys.has(e.date)).map((e) => e.date)).size;
};
export function getWeekSummary(
  entries: TimeEntry[],
  profile: Pick<Profile, 'weekly_hours' | 'work_days'>,
  weekStart: Date,
): PeriodSummary {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const workDays = dates.filter((d) => isWorkDay(d, profile.work_days));
  const registeredDates = new Set(entries.map((e) => e.date));
  const expected = expectedHoursForDays(profile, workDays.length - absentWorkDayCount(entries, workDays));
  const hours = entries.reduce((s, e) => s + e.calculatedHours, 0);
  return {
    registeredHours: round(hours),
    expectedHours: round(expected),
    difference: round(hours - expected),
    registeredDays: new Set(entries.filter((e) => !isAbsence(e)).map((e) => e.date)).size,
    missingWorkDays: workDays.filter((d) => !registeredDates.has(dateKey(d))).length,
  };
}
export function getMonthSummary(
  entries: TimeEntry[],
  profile: Pick<Profile, 'weekly_hours' | 'work_days'>,
  year: number,
  month: number,
  today = new Date(),
): PeriodSummary {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const registered = entries.filter(
    (e) => localDate(e.date).getFullYear() === year && localDate(e.date).getMonth() === month,
  );
  const lastDay = year === today.getFullYear() && month === today.getMonth() ? today.getDate() : daysInMonth;
  const workDays = Array.from({ length: lastDay }, (_, i) => new Date(year, month, i + 1)).filter((d) =>
    isWorkDay(d, profile.work_days),
  );
  const registeredDates = new Set(registered.map((e) => e.date));
  const hours = registered.reduce((s, e) => s + e.calculatedHours, 0);
  const expected = expectedHoursForDays(profile, workDays.length - absentWorkDayCount(registered, workDays));
  return {
    registeredHours: round(hours),
    expectedHours: round(expected),
    difference: round(hours - expected),
    registeredDays: new Set(registered.filter((e) => !isAbsence(e)).map((e) => e.date)).size,
    missingWorkDays: workDays.filter((d) => !registeredDates.has(dateKey(d))).length,
  };
}
/** Any date range, for example a pay period. Working days after today do not count as missing or expected yet. */
export function getRangeSummary(
  entries: TimeEntry[],
  profile: Pick<Profile, 'weekly_hours' | 'work_days'>,
  from: string,
  to: string,
  today = new Date(),
): PeriodSummary {
  const registered = entries.filter((e) => e.date >= from && e.date <= to);
  const lastKey = to < dateKey(today) ? to : dateKey(today);
  const workDays: Date[] = [];
  for (let d = localDate(from); dateKey(d) <= lastKey; d = addDays(d, 1))
    if (isWorkDay(d, profile.work_days)) workDays.push(d);
  const registeredDates = new Set(registered.map((e) => e.date));
  const hours = registered.reduce((sum, e) => sum + e.calculatedHours, 0);
  const expected = expectedHoursForDays(profile, workDays.length - absentWorkDayCount(registered, workDays));
  return {
    registeredHours: round(hours),
    expectedHours: round(expected),
    difference: round(hours - expected),
    registeredDays: new Set(registered.filter((e) => !isAbsence(e)).map((e) => e.date)).size,
    missingWorkDays: workDays.filter((d) => !registeredDates.has(dateKey(d))).length,
  };
}
export function round(value: number): number {
  return Math.round(value * 100) / 100;
}
export function monthBounds(year: number, month: number) {
  return { from: dateKey(new Date(year, month, 1)), to: dateKey(new Date(year, month + 1, 0)) };
}
export function weekBounds(anchor: Date) {
  const from = startOfISOWeek(anchor);
  return { from, dateTo: addDays(from, 6), to: dateKey(addDays(from, 6)) };
}
