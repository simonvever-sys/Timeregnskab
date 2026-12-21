import { Eye, EyeOff, LockKeyhole, ArrowRight } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { arrivedViaRecoveryLink, recoveryLinkError, supabase } from '../lib/supabase';
import { validatePassword } from '../services/authValidation';

export function UpdatePassword() {
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }
    let mounted = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (mounted && event === 'PASSWORD_RECOVERY' && session) {
        setRecoveryReady(true);
        setChecking(false);
      }
    });
    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!mounted) return;
      // The address bar is already cleaned by now, so use what was captured when the page first loaded.
      if (sessionData.session && arrivedViaRecoveryLink) setRecoveryReady(true);
      setChecking(false);
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const validationError = validatePassword(password, confirmation);
    if (validationError) return setError(validationError);
    if (!supabase || !recoveryReady) return setError('Reset-linket er ugyldigt eller udløbet.');
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) return setError('Adgangskoden kunne ikke ændres. Prøv at åbne reset-linket igen.');
    setSuccess(true);
    await supabase.auth.signOut();
    window.setTimeout(() => navigate('/login'), 900);
  }
  if (checking)
    return (
      <div>
        <h1>Vælg ny adgangskode</h1>
        <p className="auth-intro">Bekræfter dit reset-link…</p>
      </div>
    );
  if (!recoveryReady)
    return (
      <div>
        <h1>Reset-linket er ugyldigt</h1>
        <p className="auth-intro">
          {recoveryLinkError === 'otp_expired'
            ? 'Linket er udløbet eller allerede brugt. Nogle mailprogrammer åbner links automatisk, så prøv at åbne det nye link direkte fra mailen.'
            : 'Linket er udløbet eller allerede brugt. Bed om et nyt reset-link.'}
        </p>
        <Link className="primary-button full" to="/forgot-password">
          Send nyt reset-link <ArrowRight size={18} />
        </Link>
      </div>
    );
  return (
    <div>
      <h1>Vælg ny adgangskode</h1>
      <p className="auth-intro">Vælg en ny adgangskode til din konto.</p>
      <form className="auth-form" onSubmit={submit}>
        <label>
          Ny adgangskode
          <div className="input-with-icon">
            <LockKeyhole size={18} />
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Mindst 8 tegn"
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
        <label>
          Bekræft adgangskode
          <input
            type={show ? 'text' : 'password'}
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="new-password"
            placeholder="Gentag adgangskoden"
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="success-message" role="status">
            Din adgangskode er ændret.
          </p>
        )}
        <button className="primary-button full" disabled={success}>
          {success ? 'Adgangskode ændret' : 'Gem ny adgangskode'} <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}
