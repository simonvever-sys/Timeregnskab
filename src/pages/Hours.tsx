import { absenceLabel } from '../utils/dayType';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DayBar } from '../components/DayBar';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { getWeekSummary } from '../services/periodService';
import { getEntriesForWeek } from '../services/timeEntryService';
import type { TimeEntry } from '../types';
import { addDays, dateKey, getISOWeek, startOfISOWeek } from '../utils/date';
import { formatHours, formatSigned, formatWeekRange } from '../utils/format';
import '../styles/hours.css';

const DAY_NAMES = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];

export function Hours() {
  const { user, profile, activeWorkplace } = useAuth();
  const workplaceId = activeWorkplace?.id;
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStart = searchParams.get('weekStart');
  const [anchor, setAnchor] = useState(() => {
    const parsed = initialStart ? new Date(`${initialStart}T12:00:00`) : new Date();
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  });
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const start = useMemo(() => startOfISOWeek(anchor), [anchor]);
  const end = addDays(start, 6);
  const isThisWeek = dateKey(start) === dateKey(startOfISOWeek(new Date()));
  const returnTo = `/hours?weekStart=${dateKey(start)}`;
  const todayKey = dateKey(new Date());
  const weekIsOver = dateKey(end) < todayKey;

  const changeWeek = (next: Date) => {
    const nextStart = startOfISOWeek(next);
    setAnchor(nextStart);
    setSearchParams({ weekStart: dateKey(nextStart) });
  };

  useEffect(() => {
    if (user && workplaceId)
      getEntriesForWeek(user.id, dateKey(start), dateKey(end), workplaceId)
        .then(setEntries)
        .catch(() => setEntries([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, workplaceId, start.getTime()]);

  const byDate = new Map(entries.map((e) => [e.date, e]));
  const summary = profile ? getWeekSummary(entries, profile, start) : null;
  const progress =
    summary && summary.expectedHours > 0
      ? Math.min(100, (summary.registeredHours / summary.expectedHours) * 100)
      : 0;

  return (
    <section className="page">
      <PageHeader title="Dine timer" description="Se og redigér dine registreringer uge for uge." />

      <div className="week-nav">
        <button
          className="icon-button"
          aria-label="Forrige uge"
          onClick={() => changeWeek(addDays(anchor, -7))}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className="week-nav__title">
          <strong>Uge {getISOWeek(anchor)}</strong>
          <span>{formatWeekRange(start, end)}</span>
        </div>
        <button className="icon-button" aria-label="Næste uge" onClick={() => changeWeek(addDays(anchor, 7))}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      {!isThisWeek && (
        <button className="quiet-button week-reset" onClick={() => changeWeek(new Date())}>
          Tilbage til denne uge
        </button>
      )}

      <ol className="ledger">
        {DAY_NAMES.map((name, index) => {
          const day = addDays(start, index);
          const key = dateKey(day);
          const entry = byDate.get(key);
          const isWorkDay = profile ? profile.work_days.includes(index + 1) : index < 5;
          const classes = [
            'ledger__row',
            key === todayKey ? 'is-today' : '',
            !entry && !isWorkDay ? 'is-off' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <li key={key}>
              <Link to={`/register?date=${key}&returnTo=${encodeURIComponent(returnTo)}`} className={classes}>
                <span className="ledger__day">
                  <strong>{name}</strong>
                  <span className="tabular">
                    {day.getDate()}/{day.getMonth() + 1}
                  </span>
                </span>
                {entry && absenceLabel(entry.dayType) ? (
                  <span className="ledger__missing">{absenceLabel(entry.dayType)}</span>
                ) : entry ? (
                  <>
                    <span className="ledger__times tabular">
                      {entry.startTime}–{entry.endTime}
                    </span>
                    <span className="ledger__hours numeral">{formatHours(entry.calculatedHours)}</span>
                    <span className="ledger__bar">
                      <DayBar start={entry.startTime} end={entry.endTime} compact />
                    </span>
                  </>
                ) : isWorkDay ? (
                  <>
                    <span className="ledger__missing">Ikke registreret</span>
                    <span className="ledger__add" aria-hidden="true">
                      <Plus size={18} />
                    </span>
                  </>
                ) : (
                  <span className="ledger__missing">Fri</span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>

      {summary && (
        <div className="week-summary">
          <dl className="week-summary__figures">
            <div>
              <dt>Registreret</dt>
              <dd className="numeral">{formatHours(summary.registeredHours)}</dd>
            </div>
            <div>
              <dt>Norm</dt>
              <dd className="numeral">{formatHours(summary.expectedHours)}</dd>
            </div>
            <div className={!weekIsOver ? '' : summary.difference < 0 ? 'is-negative' : 'is-positive'}>
              <dt>Difference</dt>
              <dd className="numeral">{formatSigned(summary.difference)}</dd>
            </div>
          </dl>
          <div className="progress-line" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}
