import type { ReminderSettings } from '../types';
import {
  decideReminder,
  type ReminderDecision,
  type ReminderRules,
} from '../../supabase/functions/_shared/reminders';

export type { ReminderDecision };

export interface ReminderProfile {
  usual_end_time: string;
  work_days: number[];
}

type Settings = Pick<
  ReminderSettings,
  'enabled' | 'firstReminderMinutes' | 'repeatIntervalMinutes' | 'maxReminders'
>;

/**
 * Decides whether a reminder should be shown right now, using the browser's own clock and time zone.
 * The rules themselves live in supabase/functions/_shared/reminders.ts so the server applies the exact same ones.
 */
export function reminderDecision(
  now: Date,
  profile: ReminderProfile,
  settings: Settings,
  hasEntry: boolean,
  sentCount: number,
  lastSentAt?: Date | null,
): ReminderDecision {
  const rules: ReminderRules = settings;
  const pad = (n: number) => String(n).padStart(2, '0');
  return decideReminder({
    local: {
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      isoWeekday: now.getDay() || 7,
      minutesOfDay: now.getHours() * 60 + now.getMinutes(),
    },
    usualEndTime: profile.usual_end_time,
    workDays: profile.work_days,
    rules,
    hasEntry,
    sentCount,
    minutesSinceLastSent: lastSentAt ? (now.getTime() - lastSentAt.getTime()) / 60_000 : null,
  });
}

export function validReminderSettings(first: number, repeat: number, max: number): boolean {
  return (
    Number.isInteger(first) &&
    first >= 1 &&
    first <= 720 &&
    Number.isInteger(repeat) &&
    repeat >= 1 &&
    repeat <= 1440 &&
    Number.isInteger(max) &&
    max >= 1 &&
    max <= 10
  );
}
