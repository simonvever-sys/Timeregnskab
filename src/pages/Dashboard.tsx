import { ArrowRight, Check, Pencil, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DayBar } from '../components/DayBar';
import { WeekBars, type WeekBarDay } from '../components/WeekBars';
import { useAuth } from '../context/AuthContext';
import { getMonthSummary, getWeekSummary } from '../services/periodService';
import { createAbsence, createEntry, deleteEntry, getEntriesForWeek } from '../services/timeEntryService';
import type { DayType, TimeEntry } from '../types';
import { absenceLabel } from '../utils/dayType';
import { addDays, dateKey, getISOWeek, startOfISOWeek, toLocalDateString } from '../utils/date';
import { formatDayMonth, formatHours, formatSigned, greetingForHour } from '../utils/format';
import '../styles/dashboard.css';

const SHORT_DAYS = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'];
const LONG_DAYS = ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag', 'søndag'];

const remove = (list: TimeEntry[], id: string) => list.filter((e) => e.id !== id);
const upsert = (list: TimeEntry[], entry: TimeEntry) => [...list.filter((e) => e.date !== entry.date), entry];

export function Dashboard() {
  const { user, profile, activeWorkplace } = useAuth();
  const workplaceId = activeWorkplace?.id;
  const [weekEntries, setWeekEntries] = useState<TimeEntry[]>([]);
  const [monthEntries, setMonthEntries] = useState<TimeEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const now = new Date();
  const todayKey = toLocalDateString(now);
  const weekStart = startOfISOWeek(now);

  useEffect(() => {
    if (!user || !profile || !workplaceId) return;
    setWeekEntries([]);
    setMonthEntries([]);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    getEntriesForWeek(user.id, dateKey(weekStart), dateKey(addDays(weekStart, 6)), workplaceId)
      .then(setWeekEntries)
      .catch(() => {});
    getEntriesForWeek(user.id, dateKey(monthStart), todayKey, workplaceId)
      .then(setMonthEntries)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, workplaceId, todayKey]);

  const today = weekEntries.find((entry) => entry.date === todayKey) ?? null;
  const usualStart = profile?.usual_start_time.slice(0, 5) ?? '';
  const usualEnd = profile?.usual_end_time.slice(0, 5) ?? '';

  const week = profile ? getWeekSummary(weekEntries, profile, weekStart) : null;
  const month = profile
    ? getMonthSummary(monthEntries, profile, now.getFullYear(), now.getMonth(), now)
    : null;
  const dailyTarget =
    profile && profile.work_days.length ? profile.weekly_hours / profile.work_days.length : 0;

  const days: WeekBarDay[] = useMemo(() => {
    if (!profile) return [];
    return [...profile.work_days]
      .sort((a, b) => a - b)
      .map((weekday) => {
        const date = addDays(weekStart, weekday - 1);
        const key = dateKey(date);
        const entry = weekEntries.find((e) => e.date === key);
        return {
          key,
          label: SHORT_DAYS[weekday - 1],
          name: LONG_DAYS[weekday - 1],
          hours: entry ? entry.calculatedHours : null,
          note: entry ? (absenceLabel(entry.dayType) ?? undefined) : undefined,
          isToday: key === todayKey,
          to: `/register?date=${key}`,
        };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, weekEntries, todayKey]);

  async function registerUsualHours() {
    if (!user || !profile || !workplaceId) return;
    setSaving(true);
    setSaveError('');
    try {
      const entry = await createEntry({
        userId: user.id,
        workplaceId,
        date: todayKey,
        startTime: usualStart,
        endTime: usualEnd,
      });
      setWeekEntries((list) => upsert(list, entry));
      setMonthEntries((list) => upsert(list, entry));
    } catch (error) {
      setSaveError((error as Error).message || 'Timerne kunne ikke gemmes. Prøv igen.');
    } finally {
      setSaving(false);
    }
  }

  async function markDay(dayType: Exclude<DayType, 'work'>) {
    if (!user || !workplaceId) return;
    setSaving(true);
    setSaveError('');
    try {
      const entry = await createAbsence({ userId: user.id, workplaceId, date: todayKey, dayType });
      setWeekEntries((list) => upsert(list, entry));
      setMonthEntries((list) => upsert(list, entry));
    } catch (error) {
      setSaveError((error as Error).message || 'Dagen kunne ikke gemmes. Prøv igen.');
    } finally {
      setSaving(false);
    }
  }

  async function undoAbsence() {
    if (!today) return;
    setSaving(true);
    setSaveError('');
    try {
      await deleteEntry(today.id);
      setWeekEntries((list) => remove(list, today.id));
      setMonthEntries((list) => remove(list, today.id));
    } catch (error) {
      setSaveError((error as Error).message || 'Kunne ikke fortryde. Prøv igen.');
    } finally {
      setSaving(false);
    }
  }

  const todayAbsence = today ? absenceLabel(today.dayType) : null;
  const firstName = profile?.full_name.split(' ')[0];
  const progress =
    week && week.expectedHours > 0 ? Math.min(100, (week.registeredHours / week.expectedHours) * 100) : 0;

  return (
    <section className="page page--wide dashboard">
      <header className="dashboard__intro">
        <p className="page-header__eyebrow">{formatDayMonth(now)}</p>
        <h1>
          {greetingForHour(now.getHours())}
          {firstName ? `, ${firstName}` : ''}
        </h1>
      </header>

      <div className="dashboard__grid">
        <section className="today-panel" aria-labelledby="today-heading">
          <div className="today-panel__head">
            <h2 id="today-heading">I dag</h2>
            {today && !todayAbsence && (
              <span className="today-panel__status">
                <Check size={15} strokeWidth={3} aria-hidden="true" /> Registreret
              </span>
            )}
          </div>

          {today && todayAbsence ? (
            <>
              <p className="today-panel__figure today-panel__figure--empty">
                {today.dayType === 'sick' ? 'Meldt syg i dag' : 'Fri i dag'}
              </p>
              <p className="today-panel__times">Ingen timer i dag, og du får ingen påmindelse.</p>
              <div className="today-panel__actions">
                <button type="button" className="secondary-button" onClick={undoAbsence} disabled={saving}>
                  <Undo2 size={17} aria-hidden="true" /> Fortryd
                </button>
              </div>
              {saveError && (
                <p className="form-error" role="alert">
                  {saveError}
                </p>
              )}
            </>
          ) : today ? (
            <>
              <p className="today-panel__figure numeral">
                {formatHours(today.calculatedHours)}
                <span> timer</span>
              </p>
              <p className="today-panel__times tabular">
                {today.startTime} – {today.endTime}
              </p>
              <DayBar start={today.startTime} end={today.endTime} showTicks />
              <Link className="secondary-button" to={`/register?date=${todayKey}`}>
                <Pencil size={17} aria-hidden="true" /> Rediger timer
              </Link>
            </>
          ) : (
            <>
              <p className="today-panel__figure today-panel__figure--empty">Ikke registreret endnu</p>
              <p className="today-panel__times">Det tager under 20 sekunder.</p>
              <DayBar planStart={usualStart} planEnd={usualEnd} showTicks />
              <div className="today-panel__actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={registerUsualHours}
                  disabled={saving || !profile}
                >
                  <Check size={19} aria-hidden="true" />
                  {saving ? 'Gemmer…' : `Godkend ${usualStart}–${usualEnd}`}
                </button>
                <Link className="secondary-button" to={`/register?date=${todayKey}`}>
                  Andre tider
                </Link>
                <p className="today-panel__absence">
                  Ingen timer i dag?
                  <button type="button" onClick={() => markDay('sick')} disabled={saving}>
                    Syg
                  </button>
                  <button type="button" onClick={() => markDay('off')} disabled={saving}>
                    Fri
                  </button>
                </p>
              </div>
              {saveError && (
                <p className="form-error" role="alert">
                  {saveError}
                </p>
              )}
            </>
          )}
        </section>

        <div className="dashboard__side">
          <section className="week-panel" aria-labelledby="week-heading">
            <div className="week-panel__head">
              <h2 id="week-heading">Uge {getISOWeek(now)}</h2>
              <Link to="/hours" className="text-link">
                Se alle uger <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <WeekBars days={days} dailyTarget={dailyTarget} />
            {week && (
              <div className="week-panel__total">
                <p className="tabular">
                  <strong className="numeral">{formatHours(week.registeredHours)}</strong> af{' '}
                  {formatHours(week.expectedHours)} timer
                </p>
                <div className="progress-line" aria-hidden="true">
                  <span style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
          </section>

          {month && (
            <section className="month-panel" aria-label="Måneden indtil nu">
              <div>
                <p className="month-panel__label">
                  {new Intl.DateTimeFormat('da-DK', { month: 'long' }).format(now)}
                </p>
                <p className="month-panel__value numeral">
                  {formatHours(month.registeredHours)}
                  <span> timer</span>
                </p>
              </div>
              <div>
                <p className="month-panel__label">I forhold til norm</p>
                <p className="month-panel__value numeral">
                  {formatSigned(month.difference)}
                  <span> timer</span>
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
