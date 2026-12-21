import { Download } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { ReportPreview } from '../components/ReportPreview';
import { useAuth } from '../context/AuthContext';
import {
  downloadWorkbook,
  filterAndSortEntries,
  resolveExportRange,
  type ExportRange,
} from '../services/excelExportService';
import { getAllEntries, getEntriesForWeek } from '../services/timeEntryService';
import '../styles/reports.css';

export function Reports() {
  const { user, activeWorkplace } = useAuth();
  const [exportKind, setExportKind] = useState<ExportRange['kind']>('current-month');
  const [chosenMonth, setChosenMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function exportExcel(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!user) return;
    let range: ExportRange = { kind: exportKind };
    if (exportKind === 'month') {
      const [y, m] = chosenMonth.split('-');
      range = { kind: 'month', year: Number(y), month: Number(m) - 1 };
    }
    if (exportKind === 'period') range = { kind: 'period', from, to };
    if (exportKind === 'year') range = { kind: 'year', year: Number(year) };
    setBusy(true);
    try {
      const resolved = resolveExportRange(range);
      const raw =
        exportKind === 'all'
          ? await getAllEntries(user.id, activeWorkplace?.id)
          : await getEntriesForWeek(user.id, resolved.from!, resolved.to!, activeWorkplace?.id);
      const entries = filterAndSortEntries(raw, resolved);
      if (!entries.length) return setError('Der er ingen registrerede timer i den valgte periode.');
      await downloadWorkbook(entries, resolved.filename);
      setMessage('Excel-filen er klar.');
    } catch (err) {
      setError((err as Error).message || 'Eksporten kunne ikke gennemføres.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page">
      <PageHeader title="Rapporter" description="Se dit regnskab og send det til din chef." />
      <ReportPreview />

      <section className="export" aria-labelledby="export-heading">
        <div>
          <h2 id="export-heading">Eksportér til Excel</h2>
          <p className="field-hint">Hent dine timer som en .xlsx-fil, du kan åbne i Excel.</p>
        </div>
        <form className="export__form" onSubmit={exportExcel}>
          <label>
            Periode
            <select value={exportKind} onChange={(e) => setExportKind(e.target.value as ExportRange['kind'])}>
              <option value="current-month">Denne måned</option>
              <option value="last-month">Sidste måned</option>
              <option value="month">Vælg måned</option>
              <option value="period">Vælg periode</option>
              <option value="year">Hele året</option>
              <option value="all">Alle timer</option>
            </select>
          </label>
          {exportKind === 'month' && (
            <label>
              Måned
              <input type="month" value={chosenMonth} onChange={(e) => setChosenMonth(e.target.value)} />
            </label>
          )}
          {exportKind === 'period' && (
            <div className="two-fields">
              <label>
                Fra dato
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label>
                Til dato
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </label>
            </div>
          )}
          {exportKind === 'year' && (
            <label>
              År
              <input
                type="number"
                min="2000"
                max="2100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="success-message" role="status">
              {message}
            </p>
          )}
          <button className="secondary-button full" disabled={busy}>
            <Download size={18} aria-hidden="true" /> {busy ? 'Henter…' : 'Hent Excel-fil'}
          </button>
        </form>
      </section>
    </section>
  );
}
