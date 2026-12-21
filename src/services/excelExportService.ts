import type * as XLSXType from 'xlsx';
import type { TimeEntry } from '../types';
import { absenceLabel } from '../utils/dayType';

export type ExportRange = {
  kind: 'current-month' | 'last-month' | 'month' | 'period' | 'year' | 'all';
  year?: number;
  month?: number;
  from?: string;
  to?: string;
};
export interface ResolvedExportRange {
  from?: string;
  to?: string;
  filename: string;
  label: string;
}
const pad = (value: number) => String(value).padStart(2, '0');
const key = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const monthName = (year: number, month: number) =>
  new Intl.DateTimeFormat('da-DK', { month: 'long' }).format(new Date(year, month, 1));
export function resolveExportRange(range: ExportRange, now = new Date()): ResolvedExportRange {
  const current = new Date(now.getFullYear(), now.getMonth(), 1);
  if (range.kind === 'all') return { filename: 'Timeregnskab_Alle_timer.xlsx', label: 'Alle timer' };
  if (range.kind === 'current-month' || range.kind === 'last-month' || range.kind === 'month') {
    const month =
      range.kind === 'last-month'
        ? new Date(current.getFullYear(), current.getMonth() - 1, 1)
        : new Date(range.year ?? current.getFullYear(), range.month ?? current.getMonth(), 1);
    return {
      from: key(month),
      to: key(new Date(month.getFullYear(), month.getMonth() + 1, 0)),
      filename: `Timeregnskab_${monthName(month.getFullYear(), month.getMonth())}_${month.getFullYear()}.xlsx`,
      label: `${monthName(month.getFullYear(), month.getMonth())} ${month.getFullYear()}`,
    };
  }
  if (range.kind === 'year') {
    const year = range.year ?? now.getFullYear();
    return {
      from: `${year}-01-01`,
      to: `${year}-12-31`,
      filename: `Timeregnskab_${year}.xlsx`,
      label: `Hele ${year}`,
    };
  }
  if (!range.from || !range.to || range.from > range.to) throw new Error('Vælg en gyldig periode.');
  return {
    from: range.from,
    to: range.to,
    filename: `Timeregnskab_${range.from}_${range.to}.xlsx`,
    label: `${range.from} – ${range.to}`,
  };
}
export function filterAndSortEntries(
  entries: TimeEntry[],
  resolved: Pick<ResolvedExportRange, 'from' | 'to'>,
): TimeEntry[] {
  return entries
    .filter(
      (entry) =>
        entry.dayType !== 'off' &&
        (!resolved.from || entry.date >= resolved.from) &&
        (!resolved.to || entry.date <= resolved.to),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
export async function buildWorkbook(entries: TimeEntry[]): Promise<XLSXType.WorkBook> {
  const XLSX = await import('xlsx');
  const rows = entries.map((entry) => [
    displayDate(entry.date),
    weekday(entry.date),
    absenceLabel(entry.dayType) ?? entry.startTime,
    absenceLabel(entry.dayType) ? '' : entry.endTime,
    entry.calculatedHours,
    entry.notes,
  ]);
  const worksheet = XLSX.utils.aoa_to_sheet([
    ['Dato', 'Ugedag', 'Mødt', 'Gået hjem', 'Arbejdstimer', 'Note'],
    ...rows,
    [],
    [
      'Samlede timer',
      '',
      '',
      '',
      { f: `SUM(E2:E${rows.length + 1})`, v: entries.reduce((sum, e) => sum + e.calculatedHours, 0) },
      '',
    ],
  ]);
  worksheet['!cols'] = [{ wch: 15 }, { wch: 13 }, { wch: 10 }, { wch: 13 }, { wch: 15 }, { wch: 36 }];
  worksheet['!freeze'] = { xSplit: 0, ySplit: 1 };
  for (let row = 2; row <= rows.length + 1; row++) {
    if (worksheet[`E${row}`]) worksheet[`E${row}`].z = '0.00';
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Timer');
  return workbook;
}
export async function downloadWorkbook(entries: TimeEntry[], filename: string) {
  const XLSX = await import('xlsx');
  XLSX.writeFile(await buildWorkbook(entries), filename);
}
function displayDate(value: string) {
  const [year, month, day] = value.split('-');
  return `${day}-${month}-${year}`;
}
function weekday(value: string) {
  return new Intl.DateTimeFormat('da-DK', { weekday: 'long' }).format(new Date(`${value}T12:00:00`));
}

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Builds the workbook as an in-memory .xlsx file (used for sharing to a mail app). */
export async function createWorkbookFile(entries: TimeEntry[], filename: string): Promise<File> {
  const XLSX = await import('xlsx');
  const data = XLSX.write(await buildWorkbook(entries), { type: 'array', bookType: 'xlsx' });
  return new File([data], filename, { type: XLSX_MIME });
}

/** True on phones/tablets where the share sheet can attach a file (e.g. to a mail). */
export function supportsFileSharing(): boolean {
  try {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.canShare === 'function' &&
      typeof navigator.share === 'function' &&
      navigator.canShare({ files: [new File([''], 'test.xlsx', { type: XLSX_MIME })] })
    );
  } catch {
    return false;
  }
}

/** Opens the share sheet with the workbook attached. Resolves false if the user cancelled. */
export async function shareWorkbook(entries: TimeEntry[], filename: string, title: string): Promise<boolean> {
  const file = await createWorkbookFile(entries, filename);
  try {
    await navigator.share({ files: [file], title });
    return true;
  } catch (error) {
    if ((error as DOMException).name === 'AbortError') return false;
    throw error;
  }
}
