export type ThemePreference = 'light' | 'dark' | 'system';

export interface AppearancePreferences {
  theme: ThemePreference;
  accentColor: string;
}

export const ACCENT_COLORS = [
  { label: 'Blå', value: '#4f46e5' },
  { label: 'Petrol', value: '#0f766e' },
  { label: 'Grøn', value: '#16a34a' },
  { label: 'Lilla', value: '#9333ea' },
  { label: 'Orange', value: '#ea580c' },
  { label: 'Rød', value: '#dc2626' },
  { label: 'Marineblå', value: '#1d4ed8' },
  { label: 'Himmelblå', value: '#0369a1' },
  { label: 'Cyan', value: '#0e7490' },
  { label: 'Skovgrøn', value: '#166534' },
  { label: 'Oliven', value: '#4d7c0f' },
  { label: 'Karamel', value: '#b45309' },
  { label: 'Bordeaux', value: '#9f1239' },
  { label: 'Rosa', value: '#be185d' },
  { label: 'Magenta', value: '#a21caf' },
  { label: 'Skifer', value: '#475569' },
] as const;

export const APPEARANCE_STORAGE_KEY = 'timeregnskab:appearance';

export function resolveTheme(theme: ThemePreference, prefersDark: boolean): 'light' | 'dark' {
  return theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
}

export function readAppearance(): AppearancePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(
      window.localStorage.getItem(APPEARANCE_STORAGE_KEY) ?? 'null',
    ) as Partial<AppearancePreferences> | null;
    if (
      !value ||
      !['light', 'dark', 'system'].includes(value.theme ?? '') ||
      typeof value.accentColor !== 'string'
    )
      return null;
    return { theme: value.theme as ThemePreference, accentColor: value.accentColor };
  } catch {
    return null;
  }
}

export function saveAppearance(appearance: AppearancePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance));
  } catch {
    /* Storage can be unavailable. */
  }
}

/**
 * Applies theme + accent. The accent is the only colour token set from JS; every other accent shade
 * (strong, text, soft, line) is derived from it in styles/tokens.css.
 */
export function applyAppearance(appearance: AppearancePreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--accent', appearance.accentColor);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', appearance.accentColor);
  if (appearance.theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = appearance.theme;
}
