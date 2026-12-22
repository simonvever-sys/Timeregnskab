import { describe, expect, it } from 'vitest';
import type { TimeEntry, Workplace } from '../types';
import { backupFilename, buildBackupCsv } from './backupService';

const workplace = { id: 'w1', name: 'Bilka Odense' } as Workplace;
const entry = (over: Partial<TimeEntry>): TimeEntry => ({
  id: 'e',
  userId: 'u',
  workplaceId: 'w1',
  dayType: 'work',
  date: '2026-12-16',
  startTime: '08:00',
  endTime: '16:30',
  calculatedHours: 8.5,
  notes: '',
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('buildBackupCsv', () => {
  it('lists every job and day, with header, BOM and Danish dates', () => {
    const csv = buildBackupCsv(
      [workplace],
      [entry({ date: '2026-12-17', dayType: 'sick', calculatedHours: 0 }), entry({})],
    );
    const lines = csv.replace('\uFEFF', '').trim().split('\r\n');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines[0]).toBe('Arbejdsgiver;Dato;Dag;Mødt;Gået hjem;Timer;Note');
    expect(lines[1]).toBe('Bilka Odense;16.12.2026;Arbejdet;08:00;16:30;8,5;');
    expect(lines[2]).toBe('Bilka Odense;17.12.2026;Syg;;;0,0;');
  });
  it('quotes notes that contain separators or quotes', () => {
    const csv = buildBackupCsv([workplace], [entry({ notes: 'Lager; "hal 3"\nOdense' })]);
    expect(csv).toContain('"Lager; ""hal 3"" Odense"');
  });
  it('names the file with the date', () => {
    expect(backupFilename('2026-12-22')).toBe('Timeregnskab backup 2026-12-22.csv');
  });
});
