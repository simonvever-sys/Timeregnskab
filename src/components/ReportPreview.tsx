import { absenceLabel } from '../utils/dayType';
import { ChevronLeft, ChevronRight, ClipboardCopy, Download, Mail, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { copyReport } from '../services/clipboardService';
import {
  composeMonthlyEmail,
  composePeriodEmail,
  composeWeeklyEmail,
  openMailClient,
} from '../services/emailComposeService';
import { payPeriodContaining, shiftPayPeriod, type PayPeriod } from '../services/payPeriodService';
import { PayPeriodEditor } from './PayPeriodEditor';
import {
  createMonthlyReport,
  createPeriodReport,
  periodTitle,
  type AnyReport,
  type PeriodReport,
  createWeeklyReport,
  isShownInReport,
  oneLineNote,
  reportHtml,
  reportPlainText,
  type MonthlyReport,
  type ReportDay,
  type WeeklyReport,
} from '../services/reportService';
import {
  createWorkbookFile,
  resolveExportRange,
  shareWorkbook,
  supportsFileSharing,
} from '../services/excelExportService';
import { getEntriesForWeek } from '../services/timeEntryService';
import { addDays, dateKey, startOfISOWeek } from '../utils/date';
import { formatHours, formatSigned, formatWeekRange } from '../utils/format';
import '../styles/reports.css';

type Mode = 'week' | 'month' | 'period';

const SHORT_DAYS = ['Søn', 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør'];
const dayLabel = (date: string) => {
  const d = new Date(`${date}T12:00:00`);
  return `${SHORT_DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};
const monthLabel = new Intl.DateTimeFormat('da-DK', { month: 'long', year: 'numeric' });

export function ReportPreview() {
  const { user, profile, activeWorkplace } = useAuth();
  const workplaceId = activeWorkplace?.id;
  const payStart = activeWorkplace?.pay_start_day ?? 1;
  const payEnd = activeWorkplace?.pay_end_day ?? 31;
  const [mode, setMode] = useState<Mode>('week');
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const [monthAnchor, setMonthAnchor] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [periodAnchor, setPeriodAnchor] = useState<PayPeriod | null>(null);
  const [period, setPeriod] = useState<PeriodReport | null>(null);
  const [week, setWeek] = useState<WeeklyReport | null>(null);
  const [month, setMonth] = useState<MonthlyReport | null>(null);
  const [mailMessage, setMailMessage] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const canShareFiles = supportsFileSharing();

  // Warm up the Excel library so the share sheet can open straight from the tap.
  useEffect(() => {
    void import('xlsx');
  }, []);

  useEffect(() => {
    if (!user || !profile) return;
    const start = startOfISOWeek(weekAnchor);
    getEntriesForWeek(user.id, dateKey(start), dateKey(addDays(start, 6)), workplaceId)
      .then((entries) => setWeek(createWeeklyReport(entries, profile, weekAnchor)))
      .catch(() => setWeek(null));
  }, [user, profile, weekAnchor]);

  useEffect(() => {
    if (!user || !profile) return;
    const from = dateKey(monthAnchor);
    const to = dateKey(new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 0));
    getEntriesForWeek(user.id, from, to, workplaceId)
      .then((entries) =>
        setMonth(createMonthlyReport(entries, profile, monthAnchor.getFullYear(), monthAnchor.getMonth())),
      )
      .catch(() => setMonth(null));
  }, [user, profile, monthAnchor]);

  // The pay period follows the job's own start and end day; jump back to the current one when they change.
  useEffect(() => {
    setPeriodAnchor(payPeriodContaining(new Date(), payStart, payEnd));
  }, [payStart, payEnd, workplaceId]);

  useEffect(() => {
    if (!user || !profile || !periodAnchor) return;
    getEntriesForWeek(user.id, periodAnchor.from, periodAnchor.to, workplaceId)
      .then((entries) => setPeriod(createPeriodReport(entries, profile, periodAnchor.from, periodAnchor.to)))
      .catch(() => setPeriod(null));
  }, [user, profile, periodAnchor, workplaceId]);

  const compose = (type: Mode) => {
    setMailMessage('');
    if (!profile?.manager_email) return setMailMessage('Du mangler at angive modtagerens e-mailadresse.');
    try {
      const email =
        type === 'week' && week
          ? composeWeeklyEmail(profile.manager_email, week)
          : type === 'period' && period
            ? composePeriodEmail(profile.manager_email, period)
            : type === 'month' && month
              ? composeMonthlyEmail(profile.manager_email, month)
              : null;
      if (email) {
        openMailClient(email);
        setMailMessage('Mailen er klargjort i din mail-app. Kontrollér den og tryk selv Send.');
      }
    } catch (error) {
      setMailMessage((error as Error).message);
    }
  };

  const reportEntries = (report: AnyReport) => report.days.flatMap((day) => (day.entry ? [day.entry] : []));

  const excelFilename = (report: AnyReport) =>
    report.type === 'week'
      ? `Timeregnskab_Uge_${report.weekNumber}_${report.startDate.slice(0, 4)}.xlsx`
      : report.type === 'period'
        ? resolveExportRange({ kind: 'period', from: report.from, to: report.to }).filename
        : resolveExportRange({ kind: 'month', year: report.year, month: report.month }).filename;

  const copyTable = async () => {
    setMailMessage('');
    setShareMessage('');
    const current = currentReport;
    if (!current) return;
    const ok = await copyReport(reportHtml(current), reportPlainText(current));
    setShareMessage(
      ok
        ? 'Tabellen er kopieret. Indsæt den i din mail.'
        : 'Din browser tillod ikke at kopiere. Brug i stedet Send-knappen eller Excel-filen.',
    );
  };

  const shareExcel = async () => {
    setMailMessage('');
    setShareMessage('');
    const current = currentReport;
    if (!current) return;
    const entries = reportEntries(current);
    if (!entries.length) return setShareMessage('Der er ingen registrerede timer i perioden.');
    try {
      if (canShareFiles) {
        await shareWorkbook(entries, excelFilename(current), 'Timeregnskab');
      } else {
        const file = await createWorkbookFile(entries, excelFilename(current));
        const url = URL.createObjectURL(file);
        const link = Object.assign(document.createElement('a'), { href: url, download: file.name });
        link.click();
        URL.revokeObjectURL(url);
        setShareMessage('Excel-filen er hentet. Vedhæft den i din mail.');
      }
    } catch {
      setShareMessage('Excel-filen kunne ikke deles. Prøv at hente den under Eksportér til Excel.');
    }
  };

  const currentReport = mode === 'week' ? week : mode === 'period' ? period : month;

  const shift = (direction: -1 | 1) => {
    setShareMessage('');
    setMailMessage('');
    if (mode === 'week') setWeekAnchor(addDays(weekAnchor, direction * 7));
    else if (mode === 'period')
      setPeriodAnchor((p) => (p ? shiftPayPeriod(p, direction, payStart, payEnd) : p));
    else setMonthAnchor(new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + direction, 1));
  };

  const weekStart = startOfISOWeek(weekAnchor);
  const heading =
    mode === 'week'
      ? {
          title: `Uge ${week?.weekNumber ?? ''}`.trim(),
          sub: formatWeekRange(weekStart, addDays(weekStart, 6)),
        }
      : mode === 'period'
        ? {
            title: period ? periodTitle(period).replace('Lønperiode ', '') : '',
            sub: period ? `${period.registeredDays} registrerede dage` : '',
          }
        : {
            title: monthLabel.format(monthAnchor),
            sub: month ? `${month.registeredDays} registrerede dage` : '',
          };
  const report = currentReport;
  const periodLabel = mode === 'week' ? 'uge' : mode === 'period' ? 'periode' : 'måned';

  return (
    <section className="report-section" aria-label="Regnskab">
      <div className="segmented report-tabs" role="tablist" aria-label="Periode">
        {(['week', 'month', 'period'] as const).map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={mode === id}
            className={mode === id ? 'segmented__item is-selected' : 'segmented__item'}
            onClick={() => setMode(id)}
          >
            {id === 'week' ? 'Uge' : id === 'month' ? 'Måned' : 'Løn'}
          </button>
        ))}
      </div>

      {mode === 'period' && <PayPeriodEditor />}

      <div className="period-nav">
        <button className="icon-button" aria-label={`Forrige ${periodLabel}`} onClick={() => shift(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className="period-nav__title">
          <strong>{heading.title}</strong>
          <span>{heading.sub}</span>
        </div>
        <button className="icon-button" aria-label={`Næste ${periodLabel}`} onClick={() => shift(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      {report && (
        <Timesheet
          kind={mode}
          days={report.days}
          registered={report.registeredHours}
          expected={report.expectedHours}
          difference={report.difference}
          missing={report.missingWorkDays}
          isOver={
            mode === 'week'
              ? dateKey(addDays(weekStart, 6)) < dateKey(new Date())
              : mode === 'period'
                ? (period?.to ?? '') < dateKey(new Date())
                : dateKey(new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 0)) <
                  dateKey(new Date())
          }
          owner={profile ? [profile.full_name, profile.workplace].filter(Boolean).join(' · ') : ''}
        />
      )}

      <div className="report-actions">
        <button className="primary-button full" onClick={() => compose(mode)} disabled={!report}>
          <Mail size={18} aria-hidden="true" />
          {mode === 'week'
            ? 'Send ugeregnskab'
            : mode === 'period'
              ? 'Send lønperiode'
              : 'Send månedsregnskab'}
        </button>
        <div className="report-actions__row">
          <button className="secondary-button" onClick={copyTable} disabled={!report}>
            <ClipboardCopy size={18} aria-hidden="true" /> Kopiér tabel
          </button>
          <button className="secondary-button" onClick={shareExcel} disabled={!report}>
            {canShareFiles ? (
              <Share2 size={18} aria-hidden="true" />
            ) : (
              <Download size={18} aria-hidden="true" />
            )}
            {canShareFiles ? 'Del Excel-fil' : 'Hent Excel-fil'}
          </button>
        </div>
      </div>

      {shareMessage && (
        <div className="info-message" role="status">
          {shareMessage}
        </div>
      )}

      {mailMessage && (
        <div className="info-message" role="status">
          {mailMessage}
          {mailMessage.includes('mangler') && <Link to="/settings">Gå til indstillinger</Link>}
        </div>
      )}
    </section>
  );
}

interface TimesheetProps {
  kind: Mode;
  days: ReportDay[];
  registered: number;
  expected: number;
  difference: number;
  missing: number;
  owner: string;
  isOver: boolean;
}

function Timesheet({ kind, days, registered, expected, difference, missing, owner, isOver }: TimesheetProps) {
  // Days off without hours are noise; keep every working day (so gaps are visible) and any day with hours.
  const rows =
    kind === 'week' ? days.filter((day) => day.entry || day.isWorkDay) : days.filter((day) => day.entry);
  const shownRows = rows.filter(isShownInReport);
  const hasNotes = shownRows.some((day) => day.entry && oneLineNote(day.entry.notes));
  return (
    <article className="timesheet">
      {owner && <p className="timesheet__owner">{owner}</p>}
      <table className="timesheet__table">
        <caption className="visually-hidden">
          {kind === 'week' ? 'Ugeregnskab' : kind === 'period' ? 'Lønperiode' : 'Månedsregnskab'}
        </caption>
        <thead>
          <tr>
            <th scope="col">Dag</th>
            <th scope="col">Mødt</th>
            <th scope="col">Gået</th>
            <th scope="col" className="num">
              Timer
            </th>
            {hasNotes && <th scope="col">Note</th>}
          </tr>
        </thead>
        <tbody>
          {shownRows.map(({ date, entry }) => (
            <tr key={date} className={entry ? '' : 'is-empty'}>
              <th scope="row">{dayLabel(date)}</th>
              {entry && absenceLabel(entry.dayType) ? (
                <td className="tabular" colSpan={2}>
                  {absenceLabel(entry.dayType)}
                </td>
              ) : (
                <>
                  <td className="tabular">{entry?.startTime ?? '–'}</td>
                  <td className="tabular">{entry?.endTime ?? '–'}</td>
                </>
              )}
              <td className="num tabular">{entry ? formatHours(entry.calculatedHours) : '–'}</td>
              {hasNotes && <td className="timesheet__note">{entry ? oneLineNote(entry.notes) : ''}</td>}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>
              I alt
            </th>
            <td className="num tabular">{formatHours(registered)}</td>
            {hasNotes && <td />}
          </tr>
          <tr>
            <th scope="row" colSpan={3}>
              Norm
            </th>
            <td className="num tabular">{formatHours(expected)}</td>
          </tr>
          <tr className={!isOver ? '' : difference < 0 ? 'is-negative' : 'is-positive'}>
            <th scope="row" colSpan={3}>
              Difference
            </th>
            <td className="num tabular">{formatSigned(difference)}</td>
          </tr>
        </tfoot>
      </table>
      {missing > 0 && (
        <p className="timesheet__note">
          {missing} {missing === 1 ? 'arbejdsdag mangler' : 'arbejdsdage mangler'} at blive registreret.
        </p>
      )}
    </article>
  );
}
