import type { TimeEntry } from '../types';
import { calculateWorkHours } from './workTime';
export function validateEntryTimes(startTime: string, endTime: string): string | null {
  if (!startTime) return 'Starttid skal udfyldes.';
  if (!endTime) return 'Sluttid skal udfyldes.';
  if (startTime === endTime) return 'Starttid og sluttid må ikke være ens.';
  try {
    if (calculateWorkHours(startTime, endTime) <= 0) return 'Arbejdstiden skal være positiv.';
  } catch {
    return 'Ugyldig start- eller sluttid.';
  }
  return null;
}
export function sumHours(entries: Pick<TimeEntry, 'calculatedHours'>[]): number {
  return entries.reduce((sum, e) => sum + e.calculatedHours, 0);
}
export function sumMonthHours(
  entries: Pick<TimeEntry, 'date' | 'calculatedHours'>[],
  year: number,
  month: number,
): number {
  return sumHours(
    entries.filter((e) => {
      const d = new Date(`${e.date}T12:00:00`);
      return d.getFullYear() === year && d.getMonth() === month;
    }),
  );
}
