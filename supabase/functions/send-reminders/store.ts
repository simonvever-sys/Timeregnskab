/** The real database behind ReminderStore. Uses the service role key, so it only ever runs inside the Edge Function. */
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import {
  logKey,
  type PlannedReminder,
  type ReminderLogEntry,
  type ReminderUser,
  combineSchedules,
} from '../_shared/reminders.ts';
import type { ReminderStore, SubscriptionRow } from './run.ts';

const DEFAULT_TIME_ZONE = 'Europe/Copenhagen';

export function createSupabaseStore(db: SupabaseClient): ReminderStore {
  const must = <T>(result: { data: T | null; error: { message: string } | null }, what: string): T => {
    if (result.error) throw new Error(`${what}: ${result.error.message}`);
    return result.data as T;
  };

  return {
    async loadEnabledUsers() {
      const settings = must(
        await db
          .from('notification_settings')
          .select('user_id, first_reminder_minutes, repeat_interval_minutes, max_reminders')
          .eq('enabled', true),
        'notification_settings',
      ) as Array<{
        user_id: string;
        first_reminder_minutes: number;
        repeat_interval_minutes: number;
        max_reminders: number;
      }>;
      if (!settings.length) return [];
      const profiles = must(
        await db
          .from('profiles')
          .select('id, work_days, usual_end_time, timezone')
          .in(
            'id',
            settings.map((s) => s.user_id),
          ),
        'profiles',
      ) as Array<{ id: string; work_days: number[]; usual_end_time: string; timezone: string | null }>;
      const jobs = must(
        await db
          .from('workplaces')
          .select('user_id, work_days, usual_end_time')
          .is('archived_at', null)
          .in(
            'user_id',
            settings.map((s) => s.user_id),
          ),
        'workplaces',
      ) as Array<{ user_id: string; work_days: number[]; usual_end_time: string }>;
      const byId = new Map(profiles.map((p) => [p.id, p]));
      return settings.flatMap((s): ReminderUser[] => {
        const profile = byId.get(s.user_id);
        if (!profile) return [];
        // Job settings live on the workplaces; the profile columns are only a fallback for old accounts.
        const schedule =
          combineSchedules(
            jobs
              .filter((job) => job.user_id === s.user_id)
              .map((job) => ({ workDays: job.work_days, usualEndTime: job.usual_end_time })),
          ) ?? { workDays: profile.work_days, usualEndTime: profile.usual_end_time };
        return [
          {
            userId: s.user_id,
            timeZone: profile.timezone || DEFAULT_TIME_ZONE,
            workDays: schedule.workDays,
            usualEndTime: schedule.usualEndTime,
            rules: {
              enabled: true,
              firstReminderMinutes: s.first_reminder_minutes,
              repeatIntervalMinutes: s.repeat_interval_minutes,
              maxReminders: s.max_reminders,
            },
          },
        ];
      });
    },

    async loadSubscriptions(userIds) {
      return must(
        await db
          .from('push_subscriptions')
          .select('id, user_id, endpoint, p256dh, auth')
          .in('user_id', userIds),
        'push_subscriptions',
      ) as SubscriptionRow[];
    },

    async loadRegistered(userIds, dates) {
      const rows = must(
        await db
          .from('time_entries')
          .select('user_id, work_date')
          .in('user_id', userIds)
          .in('work_date', dates),
        'time_entries',
      ) as Array<{ user_id: string; work_date: string }>;
      return new Set(rows.map((r) => logKey(r.user_id, r.work_date)));
    },

    async loadLog(userIds, dates) {
      const rows = must(
        await db
          .from('reminder_log')
          .select('user_id, work_date, sent_count, last_sent_at')
          .in('user_id', userIds)
          .in('work_date', dates),
        'reminder_log',
      ) as Array<{ user_id: string; work_date: string; sent_count: number; last_sent_at: string | null }>;
      const log = new Map<string, ReminderLogEntry>();
      for (const row of rows)
        log.set(logKey(row.user_id, row.work_date), {
          sentCount: row.sent_count,
          lastSentAt: row.last_sent_at ? new Date(row.last_sent_at) : null,
        });
      return log;
    },

    async claim(reminder: PlannedReminder, now: Date) {
      const stamp = now.toISOString();
      if (reminder.previousCount === 0) {
        const { error } = await db
          .from('reminder_log')
          .insert({ user_id: reminder.userId, work_date: reminder.date, sent_count: 1, last_sent_at: stamp });
        if (!error) return true;
        if (error.code === '23505') return false; // someone else inserted the first reminder
        throw new Error(`reminder_log insert: ${error.message}`);
      }
      // Optimistic lock: only succeeds if the count is still what we planned from.
      const { data, error } = await db
        .from('reminder_log')
        .update({ sent_count: reminder.number, last_sent_at: stamp })
        .eq('user_id', reminder.userId)
        .eq('work_date', reminder.date)
        .eq('sent_count', reminder.previousCount)
        .select('user_id');
      if (error) throw new Error(`reminder_log update: ${error.message}`);
      return (data ?? []).length > 0;
    },

    async release(reminder: PlannedReminder) {
      if (reminder.previousCount === 0) {
        await db.from('reminder_log').delete().eq('user_id', reminder.userId).eq('work_date', reminder.date);
      } else {
        await db
          .from('reminder_log')
          .update({ sent_count: reminder.previousCount })
          .eq('user_id', reminder.userId)
          .eq('work_date', reminder.date)
          .eq('sent_count', reminder.number);
      }
    },

    async deleteSubscription(id: string) {
      await db.from('push_subscriptions').delete().eq('id', id);
    },

    async pruneLog(beforeDate: string) {
      await db.from('reminder_log').delete().lt('work_date', beforeDate);
    },
  };
}
