/** Turns Supabase Auth errors into messages that say what is actually wrong (and what to do). */
export interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
  name?: string;
}

export type AuthErrorKind =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'network'
  | 'weak_password'
  | 'user_exists'
  | 'redirect_not_allowed'
  | 'unknown';

export function classifyAuthError(error: AuthErrorLike): AuthErrorKind {
  const code = error.code ?? '';
  const message = (error.message ?? '').toLowerCase();
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) return 'email_not_confirmed';
  if (code === 'invalid_credentials' || message.includes('invalid login credentials'))
    return 'invalid_credentials';
  if (
    error.status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('security purposes')
  )
    return 'rate_limited';
  if (code === 'weak_password' || message.includes('password should')) return 'weak_password';
  if (code === 'user_already_exists' || message.includes('already registered')) return 'user_exists';
  if (message.includes('redirect')) return 'redirect_not_allowed';
  if (
    error.name === 'AuthRetryableFetchError' ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('load failed')
  )
    return 'network';
  return 'unknown';
}

const MESSAGES: Record<AuthErrorKind, string> = {
  invalid_credentials: 'Forkert e-mail eller adgangskode.',
  email_not_confirmed: 'Din e-mail er ikke bekræftet endnu. Åbn bekræftelsesmailen, eller send den igen.',
  rate_limited: 'Der er sendt for mange forsøg eller mails på kort tid. Vent lidt, og prøv igen.',
  network: 'Kunne ikke få forbindelse til serveren. Tjek din internetforbindelse.',
  weak_password: 'Adgangskoden er for svag. Vælg en længere adgangskode.',
  user_exists: 'Der findes allerede en konto med den e-mail. Prøv at logge ind, eller nulstil adgangskoden.',
  redirect_not_allowed:
    'Appens adresse er ikke tilladt i Supabase (Authentication → URL Configuration). Se supabase/README.md.',
  unknown: 'Noget gik galt. Prøv igen om lidt.',
};

export function describeAuthError(error: AuthErrorLike): string {
  return MESSAGES[classifyAuthError(error)];
}
