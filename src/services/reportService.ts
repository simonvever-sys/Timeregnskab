import type { Profile, TimeEntry } from '../types';
import { addDays, dateKey, getISOWeek, startOfISOWeek } from '../utils/date';
import { absenceLabel } from '../utils/dayType';
import { formatHours, formatSigned } from '../utils/format';
import { getMonthSummary, getRangeSummary, getWeekSummary, type PeriodSummary } from './periodService';

type ReportProfile = Pick<Profile, 'weekly_hours' | 'work_days'>;

export interface ReportDay {
  date: string;
  entry: TimeEntry | null;
  /** The day is one of the user's working days. */
  isWorkDay: boolean;
  /** A working day up to and including today without a registration. */
  isMissing: boolean;
}
export interface WeeklyReport extends PeriodSummary {
  type: 'week';
  weekNumber: number;
  startDate: string;
  endDate: string;
  days: ReportDay[];
}
export interface MonthlyReport extends PeriodSummary {
  type: 'month';
  year: number;
  month: number;
  days: ReportDay[];
}

/** A pay period, or any other date range that is neither a week nor a calendar month. */
export interface PeriodReport extends PeriodSummary {
  type: 'period';
  from: string;
  to: string;
  days: ReportDay[];
}
export type AnyReport = WeeklyReport | MonthlyReport | PeriodReport;

function buildDay(date: string, entries: TimeEntry[], profile: ReportProfile, todayKey: string): ReportDay {
  const entry = entries.find((e) => e.date === date) ?? null;
  const isWorkDay = profile.work_days.includes(new Date(`${date}T12:00:00`).getDay() || 7);
  return { date, entry, isWorkDay, isMissing: isWorkDay && !entry && date <= todayKey };
}

export function createWeeklyReport(
  entries: TimeEntry[],
  profile: ReportProfile,
  anchor: Date,
  today = new Date(),
): WeeklyReport {
  const start = startOfISOWeek(anchor);
  const todayKey = dateKey(today);
  const days = Array.from({ length: 7 }, (_, i) =>
    buildDay(dateKey(addDays(start, i)), entries, profile, todayKey),
  );
  const summary = getWeekSummary(entries, profile, start);
  return {
    type: 'week',
    weekNumber: getISOWeek(anchor),
    startDate: dateKey(start),
    endDate: dateKey(addDays(start, 6)),
    days,
    ...summary,
  };
}

export function createMonthlyReport(
  entries: TimeEntry[],
  profile: ReportProfile,
  year: number,
  month: number,
  today = new Date(),
): MonthlyReport {
  const count = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKey(today);
  const days = Array.from({ length: count }, (_, i) =>
    buildDay(dateKey(new Date(year, month, i + 1)), entries, profile, todayKey),
  );
  return { type: 'month', year, month, days, ...getMonthSummary(entries, profile, year, month, today) };
}

export function createPeriodReport(
  entries: TimeEntry[],
  profile: ReportProfile,
  from: string,
  to: string,
  today = new Date(),
): PeriodReport {
  const todayKey = dateKey(today);
  const days: ReportDay[] = [];
  for (let d = new Date(`${from}T12:00:00`); dateKey(d) <= to; d = addDays(d, 1))
    days.push(buildDay(dateKey(d), entries, profile, todayKey));
  return { type: 'period', from, to, days, ...getRangeSummary(entries, profile, from, to, today) };
}

/** "2026-08-24" -> "24.08.2026" */
export const dottedDate = (date: string): string =>
  `${date.slice(8, 10)}.${date.slice(5, 7)}.${date.slice(0, 4)}`;

/** A note on one line (mail clients and the plain-text table cannot hold line breaks inside a row). */
export const oneLineNote = (notes: string): string => notes.replace(/\s+/g, ' ').trim();

/** Days off are left out of what the employer sees; sick days, worked days and gaps stay. */
export const isShownInReport = (day: ReportDay): boolean =>
  day.entry ? day.entry.dayType !== 'off' : day.isMissing;

// Column widths of the plain-text table: Dato, Mødt, Gået hjem, then Timer.
const COLUMN_WIDTHS = [14, 9, 13] as const;
const RULE_WIDTH = 46;
const textRow = (date: string, start: string, end: string, hoursText: string, note = '') =>
  [date, start, end].map((cell, i) => cell.padEnd(COLUMN_WIDTHS[i])).join('') +
  hoursText.padStart(5) +
  (note ? `  ${note}` : '');

/**
 * The Excel-like table used in the mail: one line per registered day, working days without a registration
 * are flagged, days off are left out. Hours come straight from `calculatedHours` (no pause is deducted).
 */
export function reportTableLines(days: ReportDay[], total: number): string[] {
  const rule = '-'.repeat(RULE_WIDTH);
  const shown = days.filter(isShownInReport);
  const hasNotes = shown.some((day) => day.entry && oneLineNote(day.entry.notes));
  const body = shown.flatMap((day) => {
    if (day.entry) {
      const absence = absenceLabel(day.entry.dayType);
      const note = oneLineNote(day.entry.notes);
      if (absence)
        return [`${dottedDate(day.date).padEnd(COLUMN_WIDTHS[0])}${absence}${note ? `  ${note}` : ''}`];
      return [
        textRow(
          dottedDate(day.date),
          day.entry.startTime,
          day.entry.endTime,
          formatHours(day.entry.calculatedHours),
          note,
        ),
      ];
    }
    if (day.isMissing) return [`${dottedDate(day.date).padEnd(COLUMN_WIDTHS[0])}MANGLER REGISTRERING`];
    return [];
  });
  return [
    textRow('Dato', 'Mødt', 'Gået hjem', 'Timer', hasNotes ? 'Note' : ''),
    rule,
    ...body,
    rule,
    '',
    `I alt: ${formatHours(total)} timer`,
  ];
}

export function weeklyReportText(report: WeeklyReport): string {
  return [
    `UGE ${report.weekNumber} / ${report.startDate.slice(0, 4)}`,
    `${dottedDate(report.startDate)} – ${dottedDate(report.endDate)}`,
    '',
    ...reportTableLines(report.days, report.registeredHours),
    `Forventet: ${formatHours(report.expectedHours)} timer`,
    `Difference: ${formatSigned(report.difference)} timer`,
  ].join('\n');
}

const monthTitle = (report: MonthlyReport) =>
  new Intl.DateTimeFormat('da-DK', { month: 'long', year: 'numeric' }).format(
    new Date(report.year, report.month, 1),
  );

export function monthlyReportText(report: MonthlyReport): string {
  return [
    `Månedsregnskab – ${monthTitle(report)}`,
    '',
    `Registrerede arbejdsdage: ${report.registeredDays}`,
    `Manglende registreringer: ${report.missingWorkDays}`,
    `Forventede timer: ${formatHours(report.expectedHours)}`,
    `Difference: ${formatSigned(report.difference)} timer`,
    '',
    ...reportTableLines(report.days, report.registeredHours),
  ].join('\n');
}

export const periodTitle = (report: PeriodReport) =>
  `Lønperiode ${dottedDate(report.from)} – ${dottedDate(report.to)}`;

export function periodReportText(report: PeriodReport): string {
  return [
    periodTitle(report),
    '',
    `Registrerede arbejdsdage: ${report.registeredDays}`,
    `Manglende registreringer: ${report.missingWorkDays}`,
    `Forventede timer: ${formatHours(report.expectedHours)}`,
    `Difference: ${formatSigned(report.difference)} timer`,
    '',
    ...reportTableLines(report.days, report.registeredHours),
  ].join('\n');
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The same report as a real HTML table with inline styles, for pasting into Gmail/Outlook/Apple Mail
 * (a mailto: link can only carry plain text).
 */
export function reportHtml(report: AnyReport): string {
  const title =
    report.type === 'week'
      ? `Uge ${report.weekNumber} / ${report.startDate.slice(0, 4)}`
      : report.type === 'period'
        ? periodTitle(report)
        : `Månedsregnskab – ${monthTitle(report)}`;
  const cell = 'padding:6px 12px;border:1px solid #c4c9d4;';
  const shown = report.days.filter(isShownInReport);
  const hasNotes = shown.some((day) => day.entry && oneLineNote(day.entry.notes));
  const columns = hasNotes ? 5 : 4;
  const head = (
    hasNotes ? ['Dato', 'Mødt', 'Gået hjem', 'Timer', 'Note'] : ['Dato', 'Mødt', 'Gået hjem', 'Timer']
  )
    .map(
      (label, i) =>
        `<th style="${cell}background:#eceef3;text-align:${i === 3 ? 'right' : 'left'};">${label}</th>`,
    )
    .join('');
  const rows = shown
    .map((day) => {
      const note = day.entry ? oneLineNote(day.entry.notes) : '';
      let cells: string[];
      if (day.entry) {
        const absence = absenceLabel(day.entry.dayType);
        cells = absence
          ? [dottedDate(day.date), absence, '', '']
          : [
              dottedDate(day.date),
              day.entry.startTime,
              day.entry.endTime,
              formatHours(day.entry.calculatedHours),
            ];
      } else cells = [dottedDate(day.date), 'MANGLER REGISTRERING', '', ''];
      return hasNotes ? [...cells, note] : cells;
    })
    .map(
      (cells) =>
        `<tr>${cells
          .map(
            (text, i) =>
              `<td style="${cell}text-align:${i === 3 ? 'right' : 'left'};">${escapeHtml(text)}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('');
  const total = `<tr><td colspan="3" style="${cell}font-weight:bold;">I alt</td><td style="${cell}font-weight:bold;text-align:right;">${formatHours(report.registeredHours)}</td>${columns === 5 ? `<td style="${cell}"></td>` : ''}</tr>`;
  return (
    `<p style="font-family:Arial,sans-serif;font-weight:bold;">${escapeHtml(title)}</p>` +
    `<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px;"><thead><tr>${head}</tr></thead><tbody>${rows}${total}</tbody></table>`
  );
}

/** Plain text of the report body, same as what the mail contains. */
export const reportPlainText = (report: AnyReport): string =>
  report.type === 'week'
    ? weeklyReportText(report)
    : report.type === 'period'
      ? periodReportText(report)
      : monthlyReportText(report);
