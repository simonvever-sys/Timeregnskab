import { ArrowLeft, Check, Clock3 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DayBar } from '../components/DayBar';
import { useAuth } from '../context/AuthContext';
import { createAbsence, createEntry, getEntryByDate, updateEntry } from '../services/timeEntryService';
import { calculateWorkHours } from '../services/workTime';
import type { DayType, TimeEntry } from '../types';
import { toLocalDateString } from '../utils/date';
import { formatHours } from '../utils/format';
import '../styles/hours.css';

const longDate = new Intl.DateTimeFormat('da-DK', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function RegisterHours() {
  const { user, profile, activeWorkplace } = useAuth();
  const workplaceId = activeWorkplace?.id;
  const [params] = useSearchParams();
  const date = params.get('date') || toLocalDateString();
  const returnTo = params.get('returnTo') || '/';
  const usualStart = profile?.usual_start_time.slice(0, 5) ?? '08:00';
  const usualEnd = profile?.usual_end_time.slice(0, 5) ?? '16:00';

  const [entry, setEntry] = useState<TimeEntry | null>(null);
  const [start, setStart] = useState(usualStart);
  const [end, setEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [dayType, setDayType] = useState<DayType>('work');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!user || !workplaceId) return;
    setBusy(true);
    setEntry(null);
    setError('');
    setMessage('');
    getEntryByDate(user.id, date, workplaceId)
      .then((found) => {
        setEntry(found);
        if (found) {
          const absent = found.dayType !== 'work';
          setStart(absent ? usualStart : found.startTime);
          setEnd(absent ? usualEnd : found.endTime);
          setNotes(found.notes);
          setDayType(found.dayType);
        } else {
          setDayType('work');
          setStart(usualStart);
          setEnd('');
          setNotes('');
        }
      })
      .catch(() => setError('Dagens registrering kunne ikke hentes.'))
      .finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, date, workplaceId]);

  let hours = 0;
  try {
    if (start && end) hours = calculateWorkHours(start, end);
  } catch {
    /* Validation happens on submit. */
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (dayType === 'work') {
      if (!start) return setError('Starttid skal udfyldes.');
      if (!end) return setError('Sluttid skal udfyldes.');
      if (start === end) return setError('Starttid og sluttid må ikke være ens.');
      if (hours <= 0) return setError('Sluttid skal være efter starttid.');
    }
    if (!user) return;
    setBusy(true);
    try {
      if (entry) {
        setEntry(await updateEntry(entry.id, { startTime: start, endTime: end, notes, dayType }));
        setMessage(dayType === 'work' ? 'Timerne er opdateret.' : 'Dagen er opdateret.');
      } else if (dayType !== 'work') {
        setEntry(await createAbsence({ userId: user.id, workplaceId: workplaceId!, date, dayType, notes }));
        setMessage(dayType === 'sick' ? 'Dagen er registreret som syg.' : 'Dagen er registreret som fri.');
      } else {
        setEntry(
          await createEntry({
            userId: user.id,
            workplaceId: workplaceId!,
            date,
            startTime: start,
            endTime: end,
            notes,
          }),
        );
        setMessage('Dagens timer er registreret.');
      }
    } catch (e) {
      setError(
        (e as Error).message.includes('unique')
          ? 'Dagens timer er allerede registreret.'
          : 'Registreringen kunne ikke gemmes. Prøv igen.',
      );
    } finally {
      setBusy(false);
    }
  }

  const title = longDate.format(new Date(`${date}T12:00:00`));
  const usesUsual = start === usualStart && end === usualEnd;

  if (busy && !entry && !message) {
    return (
      <section className="page">
        <h1 className="visually-hidden">Registrer timer</h1>
        <p className="page-description" role="status">
          Indlæser dagens registrering…
        </p>
      </section>
    );
  }

  return (
    <section className="page register">
      <Link className="back-link" to={returnTo}>
        <ArrowLeft size={17} aria-hidden="true" /> Tilbage
      </Link>
      <header className="page-header">
        <p className="page-header__eyebrow">{entry ? 'Rediger registrering' : 'Registrer dag'}</p>
        <h1 className="register__title">{title}</h1>
      </header>

      <form className="register__form" onSubmit={submit}>
        <div className="segmented" role="radiogroup" aria-label="Hvad var det for en dag?">
          {(
            [
              ['work', 'Arbejdet'],
              ['sick', 'Syg'],
              ['off', 'Fri'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={dayType === id}
              className={dayType === id ? 'segmented__item is-selected' : 'segmented__item'}
              onClick={() => setDayType(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {dayType === 'work' && (
          <>
            <div className="time-fields">
              <label className="time-field">
                Mødt
                <input
                  className="numeral"
                  type="time"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  required
                />
              </label>
              <label className="time-field">
                Gået hjem
                <input
                  className="numeral"
                  type="time"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  required
                />
              </label>
            </div>

            <button
              type="button"
              className={usesUsual ? 'chip is-selected' : 'chip'}
              aria-pressed={usesUsual}
              onClick={() => {
                setStart(usualStart);
                setEnd(usualEnd);
              }}
            >
              Normal arbejdstid {usualStart}–{usualEnd}
            </button>

            <div className="register__readout" aria-live="polite">
              <p className="register__hours numeral">
                {hours ? formatHours(hours) : '–'}
                <span> timer</span>
              </p>
              <DayBar start={start} end={end} planStart={usualStart} planEnd={usualEnd} showTicks />
            </div>
          </>
        )}

        <label>
          Note <span className="optional">(valgfri)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Fx kundemøde eller overarbejde"
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="success-message" role="status">
            <Check size={18} aria-hidden="true" />
            {message}
          </p>
        )}

        <button className="primary-button full register__submit" disabled={busy}>
          <Clock3 size={19} aria-hidden="true" />
          {entry ? 'Gem ændringer' : dayType === 'work' ? 'Godkend dagens timer' : 'Gem dagen'}
        </button>
      </form>
    </section>
  );
}
