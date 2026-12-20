import { describe, expect, it } from 'vitest';
import { classifyAuthError, describeAuthError } from './authErrors';

describe('classifyAuthError', () => {
  it('recognises unconfirmed e-mail (the usual reason a correct password is rejected)', () => {
    expect(classifyAuthError({ code: 'email_not_confirmed' })).toBe('email_not_confirmed');
    expect(classifyAuthError({ message: 'Email not confirmed' })).toBe('email_not_confirmed');
  });
  it('recognises wrong credentials', () => {
    expect(classifyAuthError({ message: 'Invalid login credentials' })).toBe('invalid_credentials');
  });
  it('recognises mail rate limits, which Supabase applies to its built-in mail sender', () => {
    expect(classifyAuthError({ status: 429, message: 'x' })).toBe('rate_limited');
    expect(classifyAuthError({ code: 'over_email_send_rate_limit' })).toBe('rate_limited');
    expect(
      classifyAuthError({ message: 'For security purposes, you can only request this after 48 seconds' }),
    ).toBe('rate_limited');
  });
  it('recognises network failures and disallowed redirects', () => {
    expect(classifyAuthError({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' })).toBe(
      'network',
    );
    expect(classifyAuthError({ message: 'redirect_to is not allowed' })).toBe('redirect_not_allowed');
  });
  it('falls back to a generic message', () => {
    expect(describeAuthError({ message: 'something odd' })).toMatch(/Noget gik galt/);
  });
});
