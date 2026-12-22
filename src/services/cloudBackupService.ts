import { supabase } from '../lib/supabase';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
const STATE_KEY = 'timeregnskab:google-state';

export interface CloudBackup {
  frequencyDays: 1 | 7 | 14;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export type SyncOutcome = { ok: true; rows: number } | { ok: false; error: string };

export const isGoogleConfigured = () => GOOGLE_CLIENT_ID.length > 0;

/** Where Google sends the person back to after the consent screen. Must be added in Google Cloud. */
export const googleRedirectUri = () => `${window.location.origin}/settings`;

/** Sends the person to Google's consent screen. Only access to files the app creates itself is asked for. */
export function startGoogleConnect(): void {
  const state = crypto.randomUUID();
  try {
    sessionStorage.setItem(STATE_KEY, state);
  } catch {
    /* Without storage the state check below simply fails closed. */
  }
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive.file',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

/** True when `state` is the one we sent, so a code from somewhere else is never accepted. */
export function consumeGoogleState(state: string | null): boolean {
  try {
    const expected = sessionStorage.getItem(STATE_KEY);
    sessionStorage.removeItem(STATE_KEY);
    return Boolean(state) && state === expected;
  } catch {
    return false;
  }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  const { data, error } = await supabase.functions.invoke('cloud-backup', { body });
  if (error) throw new Error('Backup-funktionen svarer ikke. Se docs/cloud-backup.md.');
  return data as T;
}

export async function getCloudBackup(userId: string): Promise<CloudBackup | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('cloud_backups')
    .select('frequency_days, last_synced_at, last_error')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    frequencyDays: data.frequency_days,
    lastSyncedAt: data.last_synced_at,
    lastError: data.last_error,
  };
}

export const connectGoogleDrive = (code: string) =>
  call<SyncOutcome>({ action: 'connect', code, redirectUri: googleRedirectUri() });
export const syncCloudBackupNow = () => call<SyncOutcome>({ action: 'sync' });
export const setCloudBackupFrequency = (frequencyDays: 1 | 7 | 14) =>
  call<{ ok: true }>({ action: 'settings', frequencyDays });
export const disconnectCloudBackup = () => call<{ ok: true }>({ action: 'disconnect' });
