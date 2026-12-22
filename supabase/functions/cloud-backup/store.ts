/** The real database behind BackupStore. Uses the service role key, so it only ever runs inside the Edge Function. */
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { BackupRow } from '../_shared/backupCsv.ts';
import type { BackupSettings, BackupStore } from './run.ts';

type SettingsRow = {
  user_id: string;
  frequency_days: number;
  drive_file_id: string | null;
  last_synced_at: string | null;
};
const toSettings = (r: SettingsRow): BackupSettings => ({
  userId: r.user_id,
  frequencyDays: r.frequency_days,
  driveFileId: r.drive_file_id,
  lastSyncedAt: r.last_synced_at,
});

export interface AdminStore extends BackupStore {
  connect(userId: string, refreshToken: string): Promise<void>;
  setFrequency(userId: string, days: number): Promise<void>;
  disconnect(userId: string): Promise<string | null>;
}

export function createSupabaseStore(db: SupabaseClient): AdminStore {
  const must = <T>(result: { data: T | null; error: { message: string } | null }, what: string): T => {
    if (result.error) throw new Error(`${what}: ${result.error.message}`);
    return result.data as T;
  };

  return {
    async loadSettings(userId) {
      const row = must(
        await db.from('cloud_backups').select('*').eq('user_id', userId).maybeSingle(),
        'cloud_backups',
      ) as SettingsRow | null;
      return row ? toSettings(row) : null;
    },
    async loadAllSettings() {
      const rows = must(await db.from('cloud_backups').select('*'), 'cloud_backups') as SettingsRow[];
      return rows.map(toSettings);
    },
    async loadRefreshToken(userId) {
      const row = must(
        await db.from('cloud_backup_tokens').select('refresh_token').eq('user_id', userId).maybeSingle(),
        'cloud_backup_tokens',
      ) as { refresh_token: string } | null;
      return row?.refresh_token ?? null;
    },
    async loadRows(userId): Promise<BackupRow[]> {
      const workplaces = must(
        await db.from('workplaces').select('id, name').eq('user_id', userId),
        'workplaces',
      ) as Array<{ id: string; name: string }>;
      const names = new Map(workplaces.map((w) => [w.id, w.name]));
      const rows: BackupRow[] = [];
      for (let from = 0; ; from += 1000) {
        const page = must(
          await db
            .from('time_entries')
            .select('workplace_id, work_date, start_time, end_time, calculated_hours, notes, day_type')
            .eq('user_id', userId)
            .order('work_date')
            .range(from, from + 999),
          'time_entries',
        ) as Array<Record<string, string | number | null>>;
        for (const r of page)
          rows.push({
            workplaceName: names.get(String(r.workplace_id)) ?? '',
            date: String(r.work_date),
            dayType: (r.day_type as BackupRow['dayType']) ?? 'work',
            startTime: String(r.start_time).slice(0, 5),
            endTime: String(r.end_time).slice(0, 5),
            hours: Number(r.calculated_hours),
            notes: String(r.notes ?? ''),
          });
        if (page.length < 1000) break;
      }
      return rows;
    },
    async markSynced(userId, driveFileId, at) {
      must(
        await db
          .from('cloud_backups')
          .update({
            drive_file_id: driveFileId,
            last_synced_at: at.toISOString(),
            last_error: null,
            updated_at: at.toISOString(),
          })
          .eq('user_id', userId)
          .select('user_id'),
        'markSynced',
      );
    },
    async markFailed(userId, message) {
      must(
        await db
          .from('cloud_backups')
          .update({ last_error: message, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
          .select('user_id'),
        'markFailed',
      );
    },
    async connect(userId, refreshToken) {
      must(
        await db
          .from('cloud_backup_tokens')
          .upsert({ user_id: userId, refresh_token: refreshToken })
          .select('user_id'),
        'token',
      );
      must(
        await db
          .from('cloud_backups')
          .upsert({
            user_id: userId,
            provider: 'google_drive',
            last_error: null,
            updated_at: new Date().toISOString(),
          })
          .select('user_id'),
        'settings',
      );
    },
    async setFrequency(userId, days) {
      must(
        await db
          .from('cloud_backups')
          .update({ frequency_days: days })
          .eq('user_id', userId)
          .select('user_id'),
        'frequency',
      );
    },
    async disconnect(userId) {
      const token = await this.loadRefreshToken(userId);
      must(await db.from('cloud_backup_tokens').delete().eq('user_id', userId).select('user_id'), 'token');
      must(await db.from('cloud_backups').delete().eq('user_id', userId).select('user_id'), 'settings');
      return token;
    },
  };
}
