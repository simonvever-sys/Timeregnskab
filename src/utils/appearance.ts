export type ThemePreference = 'light' | 'dark' | 'system';

export interface AppearancePreferences {
  theme: ThemePreference;
  accentColor: string;
}

export const APPEARANCE_STORAGE_KEY = 'timeregnskab:appearance';

export function resolveTheme(theme: ThemePreference, prefersDark: boolean): 'light' | 'dark' {
  return theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
}

export function readAppearance(): AppearancePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(window.localStorage.getItem(APPEARANCE_STORAGE_KEY) ?? 'null') as Partial<AppearancePreferences> | null;
    if (!value || !['light', 'dark', 'system'].includes(value.theme ?? '') || typeof value.accentColor !== 'string') return null;
    return { theme: value.theme as ThemePreference, accentColor: value.accentColor };
  } catch { return null; }
}

export function saveAppearance(appearance: AppearancePreferences): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance)); } catch { /* Storage can be unavailable. */ }
}

export function applyAppearance(appearance: AppearancePreferences): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--accent', appearance.accentColor);
  document.documentElement.style.setProperty('--accent-soft', `${appearance.accentColor}18`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', appearance.accentColor);
  if (appearance.theme === 'dark') document.documentElement.dataset.theme = 'dark';
  else if (appearance.theme === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
}
