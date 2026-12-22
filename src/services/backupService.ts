import { backupCsv } from '../../supabase/functions/_shared/backupCsv';
import type { TimeEntry, Workplace } from '../types';

/** All of a user's registrations, across every job, as one text file that opens in Excel. */
export function buildBackupCsv(workplaces: Workplace[], entries: TimeEntry[]): string {
  const names = new Map(workplaces.map((w) => [w.id, w.name]));
  return backupCsv(
    entries.map((entry) => ({
      workplaceName: names.get(entry.workplaceId ?? '') ?? '',
      date: entry.date,
      dayType: entry.dayType,
      startTime: entry.startTime,
      endTime: entry.endTime,
      hours: entry.calculatedHours,
      notes: entry.notes,
    })),
  );
}

export function backupFilename(today: string): string {
  return `Timeregnskab backup ${today}.csv`;
}
