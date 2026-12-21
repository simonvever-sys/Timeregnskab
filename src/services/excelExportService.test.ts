import { describe, expect, it } from 'vitest';
import { buildWorkbook, filterAndSortEntries, resolveExportRange } from './excelExportService';
import type { TimeEntry } from '../types';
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
describe('excel export', () => {
  it('resolves month, year and custom periods', () => {
    expect(resolveExportRange({ kind: 'month', year: 2026, month: 7 }).filename).toBe(
      'Timeregnskab_august_2026.xlsx',
    );
    expect(resolveExportRange({ kind: 'year', year: 2026 }).to).toBe('2026-12-31');
    expect(resolveExportRange({ kind: 'period', from: '2026-08-01', to: '2026-08-31' }).filename).toContain(
      '2026-08-01_2026-08-31',
    );
  });
  it('filters and sorts entries chronologically', () => {
    const result = filterAndSortEntries(
      [entry('2026-08-20', 7), entry('2026-08-01', 7.5), entry('2026-09-01', 8)],
      { from: '2026-08-01', to: '2026-08-31' },
    );
    expect(result.map((e) => e.date)).toEqual(['2026-08-01', '2026-08-20']);
  });
  it('creates headers without a pause column and a total', async () => {
    const sheet = (await buildWorkbook([entry('2026-08-01', 7.5)])).Sheets.Timer;
    expect(XLSXHeader(sheet)).toEqual(['Dato', 'Ugedag', 'Mødt', 'Gået hjem', 'Arbejdstimer', 'Note']);
    expect(sheet['E2'].v).toBe(7.5);
    expect(sheet['E4'].v).toBe(7.5);
  });
});
function XLSXHeader(sheet: Record<string, { v?: unknown }>) {
  return ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'].map((cell) => sheet[cell]?.v);
}
