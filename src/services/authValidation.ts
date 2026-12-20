export function validatePassword(password: string, confirmation?: string): string | null {
  if (!password) return 'Adgangskoden skal udfyldes.';
  if (password.length < 8) return 'Adgangskoden skal være mindst 8 tegn.';
  if (confirmation !== undefined && password !== confirmation) return 'Adgangskoderne er ikke ens.';
  return null;
}
export function needsSetup(setupCompleted: boolean | null | undefined): boolean {
  return setupCompleted !== true;
}
