import { useEffect, useId, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { payPeriodStarting } from '../services/payPeriodService';
import { updateWorkplace } from '../services/workplaceService';

const clampDay = (value: string) => Math.min(31, Math.max(1, Math.round(Number(value)) || 1));
const shortDate = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'long' });

/** Lets the person choose which days a pay period starts and ends on. Saved on the active job. */
export function PayPeriodEditor() {
  const { activeWorkplace, refreshProfile } = useAuth();
  const savedStart = activeWorkplace?.pay_start_day ?? 1;
  const savedEnd = activeWorkplace?.pay_end_day ?? 31;
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(String(savedStart));
  const [end, setEnd] = useState(String(savedEnd));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const panelId = useId();

  useEffect(() => {
    setStart(String(savedStart));
    setEnd(String(savedEnd));
  }, [savedStart, savedEnd, activeWorkplace?.id]);

  const example = payPeriodStarting(2026, 0, clampDay(start), clampDay(end));
  const describe = `Eksempel: ${shortDate.format(new Date(`${example.from}T12:00:00`))} til ${shortDate.format(new Date(`${example.to}T12:00:00`))}.`;
  const calendar = savedStart === 1 && savedEnd >= 28;

  async function save() {
    if (!activeWorkplace) return;
    setSaving(true);
    setError('');
    try {
      await updateWorkplace(activeWorkplace.id, {
        pay_start_day: clampDay(start),
        pay_end_day: clampDay(end),
      });
      await refreshProfile();
      setOpen(false);
    } catch {
      setError('Lønperioden kunne ikke gemmes. Prøv igen.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pay-period">
      <p className="field-hint">
        {calendar
          ? 'Lønperioden er hele måneden.'
          : `Lønperioden går fra den ${savedStart}. til den ${savedEnd}.`}{' '}
        <button
          type="button"
          className="text-link"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Luk' : 'Ret lønperiode'}
        </button>
      </p>
      {open && (
        <div id={panelId} className="pay-period__form">
          <div className="two-fields">
            <label>
              Starter den
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              Slutter den
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </div>
          <p className="field-hint">
            {describe} Slutter du på en lavere dato end du starter, løber perioden ind i næste måned. 1 til 31
            er hele måneden.
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="secondary-button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Gemmer…' : 'Gem lønperiode'}
          </button>
        </div>
      )}
    </div>
  );
}
