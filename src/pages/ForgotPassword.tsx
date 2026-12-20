import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { describeAuthError } from '../services/authErrors';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim()) return setError('Du skal indtaste en e-mailadresse.');
    if (!supabase) return setError('Supabase er ikke konfigureret endnu.');
    const redirectTo = `${window.location.origin}/update-password`;
    const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (requestError) {
      const details = `Supabase: ${requestError.message}${requestError.code ? ` (code: ${requestError.code})` : ''}${requestError.status ? ` (status: ${requestError.status})` : ''}`;
      console.error('[Timeregnskab] Password reset failed', {
        message: requestError.message,
        code: requestError.code,
        status: requestError.status,
        redirectTo,
      });
      return setError(
        import.meta.env.DEV
          ? `${describeAuthError(requestError)} (${details})`
          : describeAuthError(requestError),
      );
    }
    setSent(true);
  }
  return (
    <div>
      <h1>Nulstil adgangskode</h1>
      {sent ? (
        <p className="auth-intro">Hvis e-mailadressen findes, har vi sendt et nulstillingslink.</p>
      ) : (
        <>
          <p className="auth-intro">Indtast din e-mail, så sender vi dig et nulstillingslink.</p>
          <form className="auth-form" onSubmit={submit}>
            <label>
              E-mail
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dig@eksempel.dk"
                autoComplete="email"
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button full">Send nulstillingslink</button>
          </form>
        </>
      )}
      <Link className="auth-link centered" to="/login">
        Tilbage til login
      </Link>
    </div>
  );
}
