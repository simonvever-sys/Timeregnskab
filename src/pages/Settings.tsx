import { BookOpen, Check, ChevronRight, ExternalLink, LogOut, Plus, TriangleAlert } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BackupSection } from '../components/BackupSection';
import { MadeBy } from '../components/MadeBy';
import { AppVersion } from '../components/AppVersion';
import { AccentPicker, ThemePicker } from '../components/AppearancePicker';
import { PageHeader } from '../components/PageHeader';
import { WorkDaysPicker } from '../components/WorkDaysPicker';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  detectNotificationBasics,
  getNotificationMessage,
  type NotificationDiagnostics,
} from '../services/notificationDiagnostics';
import { PushDevice } from '../components/PushDevice';
import { getReminderSettings, saveReminderSettings } from '../services/notificationService';
import { updateProfile } from '../services/profileService';
import { archiveWorkplace, createWorkplace, updateWorkplace } from '../services/workplaceService';
import { validReminderSettings } from '../services/reminderPlanner';
import { applyAppearance, type AppearancePreferences, type ThemePreference } from '../utils/appearance';
import '../styles/settings.css';

interface SettingsForm {
  name: string;
  workplace: string;
  email: string;
  start: string;
  end: string;
  weekly: string;
  days: number[];
  theme: ThemePreference;
  color: string;
  manager: string;
}

const EMPTY_FORM: SettingsForm = {
  name: '',
  workplace: '',
  email: '',
  start: '08:00',
  end: '16:00',
  weekly: '37',
  days: [1, 2, 3, 4, 5],
  theme: 'system',
  color: '#4f46e5',
  manager: '',
};

function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="settings-section" aria-labelledby={id}>
      <div className="settings-section__head">
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <div className="settings-section__body">{children}</div>
    </section>
  );
}

export function Settings() {
  const { user, profile, signOut, refreshProfile, workplaces, activeWorkplace, setActiveWorkplace } =
    useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<SettingsForm>(EMPTY_FORM);
  const [enabled, setEnabled] = useState(false);
  const [first, setFirst] = useState(15);
  const [repeat, setRepeat] = useState(60);
  const [max, setMax] = useState(3);
  const [diagnostics, setDiagnostics] = useState<NotificationDiagnostics | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const savedAppearance = useRef<AppearancePreferences | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#16a34a');
  const [confirmRemove, setConfirmRemove] = useState(false);

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (profile) {
      savedAppearance.current = { theme: profile.theme, accentColor: profile.accent_color };
      setForm({
        name: profile.full_name,
        workplace: profile.workplace,
        email: profile.email || user?.email || '',
        start: profile.usual_start_time.slice(0, 5),
        end: profile.usual_end_time.slice(0, 5),
        weekly: String(profile.weekly_hours),
        days: profile.work_days,
        theme: profile.theme,
        color: profile.accent_color,
        manager: profile.manager_email,
      });
    }
    if (user) {
      getReminderSettings(user.id)
        .then((s) => {
          setEnabled(s.enabled);
          setFirst(s.firstReminderMinutes);
          setRepeat(s.repeatIntervalMinutes);
          setMax(s.maxReminders);
        })
        .catch(() => setError('Påmindelsesindstillinger kunne ikke hentes.'));
    }
    const basics = detectNotificationBasics();
    if (basics.serviceWorkerSupported) {
      navigator.serviceWorker.getRegistration().then((reg) =>
        setDiagnostics({
          ...basics,
          serviceWorkerRegistered: Boolean(reg),
          message: getNotificationMessage(basics),
        }),
      );
    } else {
      setDiagnostics({ ...basics, serviceWorkerRegistered: false, message: getNotificationMessage(basics) });
    }
  }, [profile, user]);

  // Preview theme + accent while choosing; put the saved look back if the user leaves without saving.
  useEffect(() => {
    applyAppearance({ theme: form.theme, accentColor: form.color });
  }, [form.color, form.theme]);
  useEffect(
    () => () => {
      if (savedAppearance.current) applyAppearance(savedAppearance.current);
    },
    [],
  );

  async function save() {
    setError('');
    setMessage('');
    if (!form.name.trim() || !form.workplace.trim()) return setError('Navn og arbejdsplads skal udfyldes.');
    if (!form.email.trim()) return setError('E-mail skal udfyldes.');
    if (!form.start || !form.end || form.start >= form.end)
      return setError('Normal sluttid skal være efter starttid.');
    if (!form.days.length) return setError('Vælg mindst én arbejdsdag.');
    if (!validReminderSettings(first, repeat, max))
      return setError('Påmindelsesindstillingerne er ugyldige.');
    if (!user) return;
    setSaving(true);
    try {
      if (form.email.trim() !== user.email) {
        if (!supabase) throw new Error('Supabase er ikke konfigureret.');
        const { error: authError } = await supabase.auth.updateUser({ email: form.email.trim() });
        if (authError) throw authError;
      }
      // Personal settings belong to the person, job settings to the selected employer.
      await updateProfile(user.id, {
        full_name: form.name.trim(),
        email: form.email.trim(),
        ...(profile?.timezone !== undefined && {
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || profile.timezone,
        }),
        theme: form.theme,
      });
      if (activeWorkplace)
        await updateWorkplace(activeWorkplace.id, {
          name: form.workplace.trim(),
          accent_color: form.color,
          manager_email: form.manager.trim(),
          weekly_hours: Number(form.weekly),
          work_days: form.days,
          usual_start_time: form.start,
          usual_end_time: form.end,
        });
      await saveReminderSettings(user.id, {
        enabled,
        firstReminderMinutes: first,
        repeatIntervalMinutes: repeat,
        maxReminders: max,
      });
      await refreshProfile();
      setMessage('Ændringerne er gemt.');
    } catch (err) {
      setError((err as Error).message || 'Ændringerne kunne ikke gemmes.');
    } finally {
      setSaving(false);
    }
  }

  async function enableNotifications() {
    setError('');
    if (!diagnostics?.apiSupported)
      return setError(
        getNotificationMessage(
          diagnostics ?? {
            apiSupported: false,
            secureContext: false,
            permission: 'unsupported',
            serviceWorkerSupported: false,
          },
        ),
      );
    if (!diagnostics.secureContext) return setError(diagnostics.message);
    const result = await Notification.requestPermission();
    const basics = detectNotificationBasics();
    setDiagnostics({
      ...basics,
      serviceWorkerRegistered: diagnostics.serviceWorkerRegistered,
      message: getNotificationMessage({ ...basics }),
    });
    if (result !== 'granted') return setError(getNotificationMessage({ ...basics, permission: result }));
    setEnabled(true);
  }

  async function addWorkplace() {
    setError('');
    if (!user || !activeWorkplace) return;
    if (!newName.trim()) return setError('Skriv navnet på arbejdsgiveren.');
    setSaving(true);
    try {
      const created = await createWorkplace(
        user.id,
        {
          name: newName,
          accent_color: newColor,
          manager_email: '',
          weekly_hours: Number(activeWorkplace.weekly_hours),
          work_days: activeWorkplace.work_days,
          usual_start_time: activeWorkplace.usual_start_time,
          usual_end_time: activeWorkplace.usual_end_time,
        },
        workplaces.length,
      );
      setActiveWorkplace(created.id);
      await refreshProfile();
      setAdding(false);
      setNewName('');
      setMessage(`${created.name} er tilføjet. Tjek arbejdstid og chefens e-mail herunder.`);
    } catch (err) {
      setError((err as Error).message || 'Arbejdsgiveren kunne ikke tilføjes.');
    } finally {
      setSaving(false);
    }
  }

  async function removeWorkplace() {
    if (!activeWorkplace || workplaces.length < 2) return;
    setSaving(true);
    try {
      await archiveWorkplace(activeWorkplace.id);
      setConfirmRemove(false);
      await refreshProfile();
      setMessage('Arbejdsgiveren er fjernet. Dine registreringer er stadig gemt.');
    } catch (err) {
      setError((err as Error).message || 'Arbejdsgiveren kunne ikke fjernes.');
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await signOut();
    navigate('/login');
  }

  return (
    <section className="page settings">
      <PageHeader
        title="Indstillinger"
        description="Dine oplysninger, arbejdstid, udseende og påmindelser."
      />

      <SettingsSection
        id="s-jobs"
        title="Arbejdsgivere"
        description="Du kan have flere. Alt herunder om arbejdstid, regnskab og farve gælder den, du har valgt."
      >
        <ul className="job-list">
          {workplaces.map((w) => (
            <li key={w.id}>
              <button
                type="button"
                className={w.id === activeWorkplace?.id ? 'job-list__item is-active' : 'job-list__item'}
                aria-pressed={w.id === activeWorkplace?.id}
                onClick={() => {
                  setActiveWorkplace(w.id);
                  setConfirmRemove(false);
                }}
              >
                <span className="job-dot" style={{ background: w.accent_color }} aria-hidden="true" />
                <span className="job-list__name">{w.name}</span>
                {w.id === activeWorkplace?.id && <span className="job-list__tag">Valgt</span>}
              </button>
            </li>
          ))}
        </ul>
        {adding ? (
          <div className="job-add">
            <label>
              Navn på arbejdsgiver
              <input value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
            </label>
            <div className="field-group">
              <span className="field-label">Farve</span>
              <AccentPicker value={newColor} onChange={setNewColor} />
            </div>
            <div className="job-add__actions">
              <button
                type="button"
                className="primary-button"
                disabled={saving}
                onClick={() => void addWorkplace()}
              >
                Tilføj arbejdsgiver
              </button>
              <button type="button" className="secondary-button" onClick={() => setAdding(false)}>
                Annullér
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="secondary-button" onClick={() => setAdding(true)}>
            <Plus size={17} aria-hidden="true" /> Tilføj arbejdsgiver
          </button>
        )}
        <label>
          Navn på {activeWorkplace?.name ?? 'arbejdsgiveren'}
          <input value={form.workplace} onChange={(e) => set('workplace', e.target.value)} />
        </label>
        <div className="field-group">
          <span className="field-label">Farve</span>
          <AccentPicker value={form.color} onChange={(color) => set('color', color)} />
        </div>
        {workplaces.length > 1 &&
          (confirmRemove ? (
            <div className="job-add__actions">
              <button
                type="button"
                className="secondary-button"
                disabled={saving}
                onClick={() => void removeWorkplace()}
              >
                Ja, fjern {activeWorkplace?.name}
              </button>
              <button type="button" className="text-link" onClick={() => setConfirmRemove(false)}>
                Behold
              </button>
            </div>
          ) : (
            <button type="button" className="text-link" onClick={() => setConfirmRemove(true)}>
              Fjern {activeWorkplace?.name}
            </button>
          ))}
      </SettingsSection>

      <SettingsSection id="s-profile" title="Profil">
        <label>
          Fulde navn
          <input value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" />
        </label>
        <label>
          E-mail
          <input
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            autoComplete="email"
          />
        </label>
      </SettingsSection>

      <SettingsSection
        id="s-work"
        title="Arbejdstid"
        description="Bruges til forslag, påmindelser og beregning af norm."
      >
        <div className="two-fields">
          <label>
            Møder normalt kl.
            <input type="time" value={form.start} onChange={(e) => set('start', e.target.value)} />
          </label>
          <label>
            Går normalt hjem kl.
            <input type="time" value={form.end} onChange={(e) => set('end', e.target.value)} />
          </label>
        </div>
        <label>
          Timer pr. uge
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
      </SettingsSection>

      <SettingsSection id="s-report" title="Regnskab" description="Modtager af både uge- og månedsregnskab.">
        <label>
          Chefens e-mail
          <input
            type="email"
            value={form.manager}
            onChange={(e) => set('manager', e.target.value)}
            placeholder="chef@eksempel.dk"
            autoComplete="off"
          />
        </label>
      </SettingsSection>

      <SettingsSection id="s-look" title="Udseende">
        <div className="field-group">
          <span className="field-label">Tema</span>
          <ThemePicker value={form.theme} onChange={(theme) => set('theme', theme)} />
        </div>
      </SettingsSection>

      <SettingsSection
        id="s-remind"
        title="Påmindelser"
        description="Får du en påmindelse efter arbejdstid, hvis dagen ikke er registreret."
      >
        <div className="switch-row">
          <span id="reminder-switch-label">Send påmindelser</span>
          <button
            type="button"
            className={enabled ? 'switch is-on' : 'switch'}
            role="switch"
            aria-checked={enabled}
            aria-labelledby="reminder-switch-label"
            onClick={() => (enabled ? setEnabled(false) : void enableNotifications())}
          >
            <span />
          </button>
        </div>
        <p
          className={diagnostics?.permission === 'granted' ? 'permission-status is-ok' : 'permission-status'}
        >
          {diagnostics ? (
            <>
              {diagnostics.permission === 'granted' ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <TriangleAlert size={16} aria-hidden="true" />
              )}
              {diagnostics.message}
            </>
          ) : (
            'Kontrollerer notifikationer…'
          )}
        </p>
        {user && <PushDevice userId={user.id} />}
        <div className="two-fields">
          <label>
            Første påmindelse
            <input
              type="number"
              min="1"
              max="720"
              value={first}
              onChange={(e) => setFirst(Number(e.target.value))}
            />
            <span className="field-hint">minutter efter sluttid</span>
          </label>
          <label>
            Gentag hver
            <input
              type="number"
              min="1"
              max="1440"
              value={repeat}
              onChange={(e) => setRepeat(Number(e.target.value))}
            />
            <span className="field-hint">minutter</span>
          </label>
        </div>
        <label>
          Højst
          <input
            type="number"
            min="1"
            max="10"
            value={max}
            onChange={(e) => setMax(Number(e.target.value))}
          />
          <span className="field-hint">påmindelser pr. dag</span>
        </label>
      </SettingsSection>

      <SettingsSection id="s-app" title="Appen">
        <AppVersion />
      </SettingsSection>

      <SettingsSection id="s-backup" title="Backup">
        <BackupSection />
      </SettingsSection>

      <SettingsSection id="s-manual" title="Manual">
        <Link to="/manual" className="manual-link">
          <BookOpen size={20} aria-hidden="true" />
          <span>
            <strong>Sådan bruger du appen</strong>
            <small>Registrering, flere arbejdsgivere, mail, Excel og påmindelser</small>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      </SettingsSection>

      <SettingsSection id="s-account" title="Konto">
        <button type="button" className="secondary-button" onClick={logout}>
          <LogOut size={17} aria-hidden="true" /> Log ud
        </button>
        <a
          className="text-link"
          href="https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API"
          target="_blank"
          rel="noreferrer"
        >
          Om notifikationer i browsere <ExternalLink size={14} aria-hidden="true" />
        </a>
      </SettingsSection>

      <div className="settings__save">
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="success-message" role="status">
            <Check size={17} aria-hidden="true" />
            {message}
          </p>
        )}
        <button className="primary-button full" onClick={save} disabled={saving}>
          {saving ? 'Gemmer…' : 'Gem ændringer'}
        </button>
      </div>
      <MadeBy />
    </section>
  );
}
