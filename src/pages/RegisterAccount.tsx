import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { describeAuthError } from '../services/authErrors';
import { validatePassword } from '../services/authValidation';
export function RegisterAccount() {
  const [form, setForm] = useState({ name: '', workplace: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const navigate = useNavigate();
  const { configured } = useAuth();
  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.workplace.trim()) return setError('Udfyld navn og arbejdsplads.');
    if (!form.email.trim()) return setError('Du skal indtaste en e-mailadresse.');
    const passwordError = validatePassword(form.password, form.confirm);
    if (passwordError) return setError(passwordError);
    if (!supabase || !configured) return setError('Supabase er ikke konfigureret endnu.');
    setBusy(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: { data: { full_name: form.name.trim(), workplace: form.workplace.trim() } },
    });
    if (authError || !data.user) {
      setBusy(false);
      return setError(authError ? describeAuthError(authError) : 'Kontoen kunne ikke oprettes.');
    }
    if (data.session) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: form.name.trim(),
        workplace: form.workplace.trim(),
        email: form.email.trim(),
      });
      navigate('/setup');
    } else setDone(true);
    setBusy(false);
  }
  if (done)
    return (
      <div>
        <h1>Tjek din e-mail</h1>
        <p className="auth-intro">Vi har sendt et bekræftelseslink til {form.email}.</p>
        <Link className="primary-button full" to="/login">
          Gå til login
        </Link>
      </div>
    );
  return (
    <div>
      <h1>Opret din konto</h1>
      <p className="auth-intro">Det tager kun et øjeblik at komme i gang.</p>
      <form className="auth-form" onSubmit={submit}>
        {[
          ['name', 'Fulde navn', 'Dit navn'],
          ['workplace', 'Arbejdsplads', 'Virksomhedens navn'],
          ['email', 'E-mail', 'dig@eksempel.dk'],
        ].map(([key, label, placeholder]) => (
          <label key={key}>
            {label}
            <input
              type={key === 'email' ? 'email' : 'text'}
              value={form[key as keyof typeof form]}
              onChange={(e) => update(key, e.target.value)}
              placeholder={placeholder}
              autoComplete={key === 'email' ? 'email' : 'off'}
            />
          </label>
        ))}
        <label>
          Adgangskode
          <input
            type="password"
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            autoComplete="new-password"
            placeholder="Mindst 8 tegn"
          />
        </label>
        <label>
          Bekræft adgangskode
          <input
            type="password"
            value={form.confirm}
            onChange={(e) => update('confirm', e.target.value)}
            autoComplete="new-password"
            placeholder="Gentag adgangskoden"
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary-button full" disabled={busy}>
          {busy ? 'Opretter konto…' : 'Opret konto'}
        </button>
      </form>
      <p className="auth-switch">
        Har du allerede en konto? <Link to="/login">Log ind</Link>
      </p>
    </div>
  );
}
