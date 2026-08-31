import { Check, Clock3 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { createEntry, getEntryByDate, updateEntry } from '../services/timeEntryService';
import { calculateWorkHours } from '../services/workTime';
import { formatDanishDate, toLocalDateString } from '../utils/date';
import type { TimeEntry } from '../types';
import '../styles/hours.css';

export function RegisterHours() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const date = params.get('date') || toLocalDateString();
  const returnTo = params.get('returnTo') || '/hours';
  const [entry, setEntry] = useState<TimeEntry | null>(null);
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => { if (!user) return; setBusy(true); getEntryByDate(user.id, date).then(found => { setEntry(found); if (found) { setStart(found.startTime); setEnd(found.endTime); setNotes(found.notes); } }).catch(() => setError('Dagens registrering kunne ikke hentes.')).finally(() => setBusy(false)); }, [user, date]);
  let hours = 0; try { if (start && end) hours = calculateWorkHours(start, end); } catch { /* Validation happens on submit. */ }
  async function submit(event: FormEvent) { event.preventDefault(); setError(''); setMessage(''); if (!start) return setError('Starttid skal udfyldes.'); if (!end) return setError('Sluttid skal udfyldes.'); if (start === end) return setError('Starttid og sluttid må ikke være ens.'); if (hours <= 0) return setError('Arbejdstiden skal være positiv.'); if (!user) return; setBusy(true); try { if (entry) { setEntry(await updateEntry(entry.id, { startTime: start, endTime: end, notes })); setMessage('Timer opdateret'); } else { setEntry(await createEntry({ userId: user.id, date, startTime: start, endTime: end, notes })); setMessage('Dagens timer er registreret'); } } catch (e) { setError((e as Error).message.includes('unique') ? 'Dagens timer er allerede registreret.' : 'Registreringen kunne ikke gemmes. Prøv igen.'); } finally { setBusy(false); } }
  if (busy && !entry && !message) return <section className="page"><PageHeader title="Registrer timer" description="Indlæser dagens registrering…" /></section>;
  return <section className="page"><Link className="back-link" to={returnTo}>← Tilbage</Link><PageHeader eyebrow="I dag" title={formatDanishDate(date)} description={entry ? 'Redigér dagens registrering.' : 'Indtast kun hvornår du mødte og gik hjem.'} />{entry && <div className="already-note">Dagens timer er allerede registreret. Du kan ændre dem her.</div>}<form className="form-card hours-form" onSubmit={submit}><label>Hvornår mødte du?<input type="time" value={start} onChange={e => setStart(e.target.value)} /></label><label>Hvornår gik du hjem?<input type="time" value={end} onChange={e => setEnd(e.target.value)} /></label><div className="calculated"><span>Din arbejdstid</span><strong>{hours ? hours.toLocaleString('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) : '—'} <small>timer</small></strong></div><label>Note <span className="optional">(valgfri)</span><textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Tilføj en note..." /></label>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="success-message" role="status"><Check size={17} />{message}</p>}<button className="primary-button full" disabled={busy}><Clock3 size={19} />{entry ? 'Gem ændringer' : 'Godkend dagens timer'}</button></form></section>;
}
