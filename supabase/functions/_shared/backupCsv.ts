/**
 * The backup file: all of a person's registrations, across every job, as semicolon-separated text that opens
 * in Danish Excel. Pure and dependency-free, so the app (manual download) and the Edge Function (automatic
 * backup to the cloud) produce exactly the same file.
 */
export interface BackupRow {
  workplaceName: string;
  /** YYYY-MM-DD */
  date: string;
  dayType: 'work' | 'sick' | 'off';
  startTime: string;
  endTime: string;
  hours: number;
  notes: string;
}

const dotted = (date: string) => date.split('-').reverse().join('.');
const hoursText = (value: number) => value.toFixed(1).replace('.', ',');
const cell = (value: string) => (/[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export function backupCsv(rows: BackupRow[]): string {
  const lines = [...rows]
    .sort((a, b) => a.workplaceName.localeCompare(b.workplaceName, 'da') || a.date.localeCompare(b.date))
    .map((row) => {
      const absence = row.dayType === 'sick' ? 'Syg' : row.dayType === 'off' ? 'Fri' : null;
      return [
        row.workplaceName,
        dotted(row.date),
        absence ?? 'Arbejdet',
        absence ? '' : row.startTime,
        absence ? '' : row.endTime,
        hoursText(row.hours),
        row.notes.replace(/\s+/g, ' ').trim(),
      ]
        .map(cell)
        .join(';');
    });
  return `\uFEFF${['Arbejdsgiver;Dato;Dag;Mødt;Gået hjem;Timer;Note', ...lines].join('\r\n')}\r\n`;
}
