/** The logic of the automatic cloud backup. No network or database code here, so it is easy to test. */
import { type BackupRow, backupCsv } from '../_shared/backupCsv.ts';

export interface BackupSettings {
  userId: string;
  frequencyDays: number;
  driveFileId: string | null;
  lastSyncedAt: string | null;
}

export interface BackupStore {
  loadSettings(userId: string): Promise<BackupSettings | null>;
  loadAllSettings(): Promise<BackupSettings[]>;
  loadRefreshToken(userId: string): Promise<string | null>;
  loadRows(userId: string): Promise<BackupRow[]>;
  markSynced(userId: string, driveFileId: string, at: Date): Promise<void>;
  markFailed(userId: string, message: string): Promise<void>;
}

export interface DriveClient {
  /** Throws an Error with the message "invalid_grant" when the person has removed the app's access. */
  accessToken(refreshToken: string): Promise<string>;
  /** Writes the file (updating it when fileId is given and still exists) and returns the file id. */
  upload(accessToken: string, fileId: string | null, name: string, content: string): Promise<string>;
}

export const BACKUP_FILE_NAME = 'Timeregnskab backup.csv';
export const REVOKED_MESSAGE = 'Adgangen til Google Drive er fjernet eller udløbet. Forbind igen.';

const DAY_MS = 24 * 60 * 60 * 1000;
// A little slack, so a run at 03:00:05 still counts as a week after one at 03:00:30 last time.
const SLACK_MS = 30 * 60 * 1000;

export function isDue(settings: BackupSettings, now: Date): boolean {
  if (!settings.lastSyncedAt) return true;
  const last = new Date(settings.lastSyncedAt).getTime();
  return now.getTime() - last >= settings.frequencyDays * DAY_MS - SLACK_MS;
}

export type SyncResult = { ok: true; rows: number } | { ok: false; error: string };

export async function syncUser(
  store: BackupStore,
  drive: DriveClient,
  userId: string,
  now = new Date(),
): Promise<SyncResult> {
  try {
    const settings = await store.loadSettings(userId);
    const refreshToken = await store.loadRefreshToken(userId);
    if (!settings || !refreshToken) return { ok: false, error: 'Google Drive er ikke forbundet.' };
    const accessToken = await drive.accessToken(refreshToken);
    const rows = await store.loadRows(userId);
    const fileId = await drive.upload(accessToken, settings.driveFileId, BACKUP_FILE_NAME, backupCsv(rows));
    await store.markSynced(userId, fileId, now);
    return { ok: true, rows: rows.length };
  } catch (error) {
    const message =
      (error as Error).message === 'invalid_grant'
        ? REVOKED_MESSAGE
        : 'Backuppen kunne ikke gemmes i Google Drive. Prøver igen senere.';
    if (message !== REVOKED_MESSAGE) console.error('[cloud-backup]', userId, (error as Error).message);
    await store.markFailed(userId, message).catch(() => undefined);
    return { ok: false, error: message };
  }
}

export async function runDueBackups(
  store: BackupStore,
  drive: DriveClient,
  now = new Date(),
): Promise<{ due: number; synced: number; failed: number }> {
  const due = (await store.loadAllSettings()).filter((s) => isDue(s, now));
  let synced = 0;
  for (const settings of due) {
    const result = await syncUser(store, drive, settings.userId, now);
    if (result.ok) synced++;
  }
  return { due: due.length, synced, failed: due.length - synced };
}
