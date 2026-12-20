import { Eye, EyeOff, LockKeyhole, Mail, ArrowRight } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { classifyAuthError, describeAuthError } from '../services/authErrors';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [info, setInfo] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { configured } = useAuth();
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setInfo('');
    setCanResend(false);
    if (!email.trim()) return setError('Du skal indtaste en e-mailadresse.');
    if (!password) return setError('Adgangskoden skal udfyldes.');
    if (!supabase || !configured) return setError('Supabase er ikke konfigureret endnu.');
    setBusy(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (authError) {
      setCanResend(classifyAuthError(authError) === 'email_not_confirmed');
      return setError(describeAuthError(authError));
    }
    navigate((location.state as { from?: string } | null)?.from ?? '/');
  }
  async function resendConfirmation() {
    if (!supabase || !email.trim()) return;
    const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    if (resendError) return setError(describeAuthError(resendError));
    setError('');
    setCanResend(false);
    setInfo('Bekræftelsesmailen er sendt igen. Tjek også spam.');
  }
  return (
    <div>
      <h1>Velkommen tilbage</h1>
      <p className="auth-intro">Log ind for at fortsætte til dit timeregnskab.</p>
      <form className="auth-form" onSubmit={submit}>
        <label>
          E-mail
          <div className="input-with-icon">
            <Mail size={18} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="dig@eksempel.dk"
            />
          </div>
        </label>
        <label>
          Adgangskode
          <div className="input-with-icon">
            <LockKeyhole size={18} />
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Din adgangskode"
            />
            <button
              type="button"
              className="icon-button"
              aria-label={show ? 'Skjul adgangskode' : 'Vis adgangskode'}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {canResend && (
          <button type="button" className="secondary-button" onClick={() => void resendConfirmation()}>
            Send bekræftelsesmail igen
          </button>
        )}
        {info && (
          <p className="success-message" role="status">
            {info}
          </p>
        )}
        <button className="primary-button full" disabled={busy}>
          {busy ? (
            'Logger ind…'
          ) : (
            <>
              Log ind <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>
      <Link className="auth-link centered" to="/forgot-password">
        Glemt adgangskode?
      </Link>
      <p className="auth-switch">
        Har du ikke en konto? <Link to="/register-account">Opret konto</Link>
      </p>
    </div>
  );
}
