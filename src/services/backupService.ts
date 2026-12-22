import type { TimeEntry, Workplace } from '../types';
import { absenceLabel } from '../utils/dayType';
import { formatHours } from '../utils/format';

const dotted = (date: string) => date.split('-').reverse().join('.');

/** A CSV cell: quoted when it holds a separator, quote or line break. */
const cell = (value: string) => (/[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/**
 * All of a user's registrations, across every job, as one text file that opens in Excel.
 * Semicolon separated with a BOM, so Danish Excel reads the letters and columns correctly.
 */
export function buildBackupCsv(workplaces: Workplace[], entries: TimeEntry[]): string {
  const names = new Map(workplaces.map((w) => [w.id, w.name]));
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => {
      const absence = absenceLabel(entry.dayType);
      return [
        names.get(entry.workplaceId ?? '') ?? '',
        dotted(entry.date),
        absence ?? 'Arbejdet',
        absence ? '' : entry.startTime,
        absence ? '' : entry.endTime,
        formatHours(entry.calculatedHours),
        entry.notes.replace(/\s+/g, ' ').trim(),
      ];
    })
    .sort((a, b) => a[0].localeCompare(b[0], 'da'))
    .map((row) => row.map(cell).join(';'));
  return `\uFEFF${['Arbejdsgiver;Dato;Dag;Mødt;Gået hjem;Timer;Note', ...rows].join('\r\n')}\r\n`;
}

export function backupFilename(today: string): string {
  return `Timeregnskab backup ${today}.csv`;
}
