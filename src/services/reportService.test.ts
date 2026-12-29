import { describe, expect, it } from 'vitest';
import {
  createPeriodReport,
  periodReportText,
  reportTableLines,
  createMonthlyReport,
  createWeeklyReport,
  monthlyReportText,
  reportHtml,
  weeklyReportText,
} from './reportService';
import type { Profile, TimeEntry } from '../types';
const profile: Pick<Profile, 'weekly_hours' | 'work_days'> = { weekly_hours: 37, work_days: [1, 2, 3, 4, 5] };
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
describe('report service', () => {
  it('creates a weekly report with ISO week and boundaries', () => {
    const report = createWeeklyReport([entry('2026-08-24', 7.5)], profile, new Date(2026, 7, 26));
    expect(report.weekNumber).toBe(35);
    expect(report.startDate).toBe('2026-08-24');
    expect(report.endDate).toBe('2026-08-30');
    expect(report.registeredHours).toBe(7.5);
    expect(report.days).toHaveLength(7);
  });
  it('creates a monthly report with totals and missing days', () => {
    const report = createMonthlyReport([entry('2026-08-03', 7.5)], profile, 2026, 7, new Date(2026, 8, 1));
    expect(report.days).toHaveLength(31);
    expect(report.registeredDays).toBe(1);
    expect(report.missingWorkDays).toBe(20);
  });
  it('generates text without sending it anywhere', () => {
    const report = createWeeklyReport([entry('2026-08-24', 7.5)], profile, new Date(2026, 7, 26));
    expect(weeklyReportText(report)).toContain('UGE 35 / 2026');
    expect(weeklyReportText(report)).toContain('24.08.2026');
    expect(weeklyReportText(report)).toContain('I alt: 7,5 timer');
    expect(monthlyReportText(createMonthlyReport([], profile, 2026, 7, new Date(2026, 8, 1)))).toContain(
      'Månedsregnskab',
    );
  });

  it('lays the hours out as an Excel-like table', () => {
    const entries = [
      { ...entry('2026-08-24', 8.5), startTime: '08:00', endTime: '16:30' },
      { ...entry('2026-08-25', 7.5), startTime: '08:30', endTime: '16:00' },
    ];
    const text = weeklyReportText(
      createWeeklyReport(entries, profile, new Date(2026, 7, 26), new Date(2026, 7, 28)),
    );
    const lines = text.split('\n');
    expect(lines[0]).toBe('UGE 35 / 2026');
    expect(lines).toContain('Dato          Mødt     Gået hjem    Timer');
    expect(lines.some((l) => /^24\.08\.2026 {4}08:00 {4}16:30 {10}8,5$/.test(l))).toBe(true);
    expect(text).toContain('I alt: 16,0 timer');
  });
  it('flags missing working days up to today and ignores days off', () => {
    const report = createWeeklyReport(
      [entry('2026-08-24', 8)],
      profile,
      new Date(2026, 7, 26),
      new Date(2026, 7, 27),
    );
    const text = weeklyReportText(report);
    expect(text).toContain('25.08.2026    MANGLER REGISTRERING');
    expect(text).toContain('26.08.2026    MANGLER REGISTRERING');
    expect(text).toContain('27.08.2026    MANGLER REGISTRERING');
    expect(text.split('\n').some((l) => l.startsWith('28.08.2026'))).toBe(false); // still in the future
    expect(text.split('\n').some((l) => l.startsWith('29.08.2026'))).toBe(false); // Saturday
    expect(text.split('\n').some((l) => l.startsWith('30.08.2026'))).toBe(false); // Sunday
  });
  it('does not deduct a pause anywhere', () => {
    const e = { ...entry('2026-08-24', 8.5), startTime: '08:00', endTime: '16:30' };
    const report = createWeeklyReport([e], profile, new Date(2026, 7, 26), new Date(2026, 7, 28));
    expect(weeklyReportText(report)).toContain('8,5');
    expect(reportHtml(report)).toContain('>8,5<');
  });
  it('renders an HTML table with inline styles for pasting into a mail', () => {
    const report = createWeeklyReport(
      [entry('2026-08-24', 7.5)],
      profile,
      new Date(2026, 7, 26),
      new Date(2026, 7, 28),
    );
    const html = reportHtml(report);
    expect(html).toContain('<table');
    expect(html).toContain('24.08.2026');
    expect(html).toContain('I alt');
    expect(html).not.toMatch(/<script/i);
  });
});

describe('sick days and days off in the report', () => {
  it('shows Syg instead of times and leaves Fri out', () => {
    const base = {
      id: 'x',
      userId: 'u',
      startTime: '00:00',
      endTime: '00:00',
      calculatedHours: 0,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const days = [
      {
        date: '2026-12-15',
        entry: { ...base, dayType: 'sick' as const, date: '2026-12-15' },
        isWorkDay: true,
        isMissing: false,
      },
      {
        date: '2026-12-16',
        entry: { ...base, dayType: 'off' as const, date: '2026-12-16' },
        isWorkDay: true,
        isMissing: false,
      },
    ];
    const text = reportTableLines(days, 0).join('\n');
    expect(text).toContain('15.12.2026');
    expect(text).toMatch(/15\.12\.2026\s+Syg/);
    expect(text).not.toContain('16.12.2026');
    expect(text).toContain('I alt: 0,0 timer');
  });
});

describe('notes and days off in the report', () => {
  const base = {
    id: 'x',
    userId: 'u',
    startTime: '08:00',
    endTime: '16:00',
    calculatedHours: 8,
    createdAt: '',
    updatedAt: '',
  };
  const day = (date: string, notes: string, dayType: 'work' | 'off' = 'work') => ({
    date,
    entry: { ...base, date, notes, dayType },
    isWorkDay: true,
    isMissing: false,
  });
  it('adds a Note column with the note when any day has one', () => {
    const text = reportTableLines([day('2026-12-15', 'Lager 3, Odense'), day('2026-12-16', '')], 16).join(
      '\n',
    );
    expect(text).toContain('Note');
    expect(text).toMatch(/15\.12\.2026\s+08:00\s+16:00\s+8,0\s+Lager 3, Odense/);
  });
  it('has no Note column when there are no notes', () => {
    expect(reportTableLines([day('2026-12-15', '')], 8).join('\n')).not.toContain('Note');
  });
  it('leaves days off out of the table', () => {
    const text = reportTableLines([day('2026-12-15', '', 'off'), day('2026-12-16', '')], 8).join('\n');
    expect(text).not.toContain('15.12.2026');
    expect(text).toContain('16.12.2026');
  });
});

describe('pay period report', () => {
  const profile = { weekly_hours: 37.5, work_days: [1, 2, 3, 4, 5] };
  const base = {
    id: 'x',
    userId: 'u',
    dayType: 'work' as const,
    startTime: '08:00',
    endTime: '16:00',
    calculatedHours: 8,
    notes: '',
    createdAt: '',
    updatedAt: '',
  };
  it('covers exactly the chosen days and only counts hours inside them', () => {
    const entries = [
      { ...base, date: '2026-11-19' },
      { ...base, date: '2026-11-20' },
      { ...base, date: '2026-12-19' },
      { ...base, date: '2026-12-20' },
    ];
    const report = createPeriodReport(
      entries,
      profile,
      '2026-11-20',
      '2026-12-19',
      new Date('2027-01-05T12:00:00'),
    );
    expect(report.days[0].date).toBe('2026-11-20');
    expect(report.days.at(-1)?.date).toBe('2026-12-19');
    expect(report.days).toHaveLength(30);
    expect(report.registeredHours).toBe(16);
    expect(report.registeredDays).toBe(2);
    // 21 working days in the period; one registered (19 Dec is a Saturday)
    expect(report.missingWorkDays).toBe(20);
    expect(report.expectedHours).toBe(157.5);
  });
  it('writes the period in the mail', () => {
    const report = createPeriodReport(
      [],
      profile,
      '2026-11-20',
      '2026-12-19',
      new Date('2026-11-01T12:00:00'),
    );
    expect(periodReportText(report)).toContain('Lønperiode 20.11.2026 – 19.12.2026');
  });
});
