import { describe, expect, it } from 'vitest';
import { needsSetup, validatePassword } from './authValidation';
describe('auth validation', () => {
  it('requires a password and minimum length', () => {
    expect(validatePassword('')).toBe('Adgangskoden skal udfyldes.');
    expect(validatePassword('123')).toContain('8 tegn');
  });
  it('requires matching passwords', () =>
    expect(validatePassword('hemmelig1', 'hemmelig2')).toContain('ikke ens'));
  it('accepts matching valid passwords', () => expect(validatePassword('hemmelig1', 'hemmelig1')).toBeNull());
  it('routes only completed profiles past setup', () => {
    expect(needsSetup(false)).toBe(true);
    expect(needsSetup(null)).toBe(true);
    expect(needsSetup(true)).toBe(false);
  });
});
