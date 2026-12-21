import { ArrowLeft, ArrowRight } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AccentPicker, ThemePicker } from '../components/AppearancePicker';
import { BrandMark } from '../components/Logo';
import { WorkDaysPicker } from '../components/WorkDaysPicker';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { createWorkplace } from '../services/workplaceService';
import { applyAppearance, type ThemePreference } from '../utils/appearance';

const TOTAL_STEPS = 4;

interface WizardForm {
  name: string;
  workplace: string;
  start: string;
  end: string;
  weekly: string;
  days: number[];
  theme: ThemePreference;
  color: string;
  manager: string;
}

export function SetupWizard() {
  const { user, profile, activeWorkplace, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [form, setForm] = useState<WizardForm>({
    name: '',
    workplace: '',
    start: '08:00',
    end: '16:00',
    weekly: '37',
    days: [1, 2, 3, 4, 5],
    theme: 'system',
    color: '#4f46e5',
    manager: '',
  });
  const set = <K extends keyof WizardForm>(key: K, value: WizardForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      name: profile.full_name || user?.user_metadata?.full_name || '',
      workplace: profile.workplace || user?.user_metadata?.workplace || '',
      start: profile.usual_start_time?.slice(0, 5) || f.start,
      end: profile.usual_end_time?.slice(0, 5) || f.end,
      weekly: String(profile.weekly_hours || 37),
      days: profile.work_days?.length ? profile.work_days : f.days,
      theme: profile.theme || f.theme,
      color: profile.accent_color || f.color,
      manager: profile.manager_email || '',
    }));
  }, [profile, user]);

  useEffect(() => {
    applyAppearance({ theme: form.theme, accentColor: form.color });
  }, [form.color, form.theme]);

  async function finish(e: FormEvent) {
    e.preventDefault();
    if (step < TOTAL_STEPS) {
      setError('');
      setStep(step + 1);
      return;
    }
    if (!form.name.trim() || !form.workplace.trim()) return setError('Udfyld navn og arbejdsplads.');
    if (!form.days.length) return setError('Vælg mindst én arbejdsdag.');
    if (!supabase || !user) return setError('Der er ikke forbindelse til Supabase.');
    setError('');
    const { error: saveError } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: form.name.trim(),
      workplace: form.workplace.trim(),
      email: user.email,
      usual_start_time: form.start,
      usual_end_time: form.end,
      weekly_hours: Number(form.weekly),
      work_days: form.days,
      accent_color: form.color,
      theme: form.theme,
      manager_email: form.manager.trim(),
      setup_completed: true,
      updated_at: new Date().toISOString(),
    });
    if (saveError) return setError('Opsætningen kunne ikke gemmes. Prøv igen.');
    // The job settings live on the workplace; a person who has none yet gets their first one here.
    if (!activeWorkplace) {
      try {
        await createWorkplace(user.id, {
          name: form.workplace.trim(),
          accent_color: form.color,
          manager_email: form.manager.trim(),
          weekly_hours: Number(form.weekly),
          work_days: form.days,
          usual_start_time: form.start,
          usual_end_time: form.end,
        });
      } catch {
        return setError('Arbejdspladsen kunne ikke oprettes. Prøv igen.');
      }
    }
    await refreshProfile();
    navigate('/');
  }

  return (
    <main className="setup-shell">
      <div className="setup-top">
        <span className="brand">
          <BrandMark size={26} /> Timeregnskab
        </span>
        <span aria-live="polite">
          Trin {step} af {TOTAL_STEPS}
        </span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={TOTAL_STEPS}
        aria-valuenow={step}
      >
        <span style={{ width: `${(step / TOTAL_STEPS) * 100}%` }} />
      </div>

      <form className="setup-card" onSubmit={finish}>
        {step === 1 && (
          <>
            <h1>Velkommen</h1>
            <p className="auth-intro">Fortæl os lidt om dig, så gør vi appen klar.</p>
            <label>
              Navn
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                autoComplete="name"
                autoFocus
              />
            </label>
            <label>
              Arbejdsplads
              <input value={form.workplace} onChange={(e) => set('workplace', e.target.value)} />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <h1>Din normale arbejdsdag</h1>
            <p className="auth-intro">
              Det bruges som forslag, når du registrerer. Du skal ikke angive pauser.
            </p>
            <div className="two-fields">
              <label>
                Møder kl.
                <input type="time" value={form.start} onChange={(e) => set('start', e.target.value)} />
              </label>
              <label>
                Går hjem kl.
                <input type="time" value={form.end} onChange={(e) => set('end', e.target.value)} />
              </label>
            </div>
            <label>
              Normale timer pr. uge
              <input
                type="number"
                min="1"
                max="168"
                step="0.5"
                value={form.weekly}
                onChange={(e) => set('weekly', e.target.value)}
              />
            </label>
            <div className="field-group">
              <span className="field-label">Arbejdsdage</span>
              <WorkDaysPicker value={form.days} onChange={(days) => set('days', days)} />
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h1>Gør den til din</h1>
            <p className="auth-intro">Vælg et udtryk. Du kan altid ændre det senere.</p>
            <div className="field-group">
              <span className="field-label">Tema</span>
              <ThemePicker value={form.theme} onChange={(theme) => set('theme', theme)} />
            </div>
            <div className="field-group">
              <span className="field-label">Accentfarve</span>
              <AccentPicker value={form.color} onChange={(color) => set('color', color)} />
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h1>Næsten i mål</h1>
            <p className="auth-intro">Hvem skal modtage dit regnskab? Du kan også vælge det senere.</p>
            <label>
              Chefens e-mail <span className="optional">(valgfri)</span>
              <input
                type="email"
                value={form.manager}
                onChange={(e) => set('manager', e.target.value)}
                placeholder="chef@eksempel.dk"
              />
            </label>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="wizard-actions">
          {step > 1 && (
            <button type="button" className="secondary-button" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={17} aria-hidden="true" /> Tilbage
            </button>
          )}
          <button className="primary-button" type="submit">
            {step < TOTAL_STEPS ? (
              <>
                Næste <ArrowRight size={17} aria-hidden="true" />
              </>
            ) : (
              <>
                Gem og kom i gang <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
}
