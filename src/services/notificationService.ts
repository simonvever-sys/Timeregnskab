import type { ReminderSettings } from '../types';
import { supabase } from '../lib/supabase';
export const DEFAULT_REMINDER_SETTINGS = {
  enabled: false,
  first_reminder_minutes: 15,
  repeat_interval_minutes: 60,
  max_reminders: 3,
} as const;
export async function getReminderSettings(userId: string): Promise<ReminderSettings> {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  const { data, error } = await supabase
    .from('notification_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data)
    return {
      userId,
      enabled: DEFAULT_REMINDER_SETTINGS.enabled,
      firstReminderMinutes: DEFAULT_REMINDER_SETTINGS.first_reminder_minutes,
      repeatIntervalMinutes: DEFAULT_REMINDER_SETTINGS.repeat_interval_minutes,
      maxReminders: DEFAULT_REMINDER_SETTINGS.max_reminders,
      createdAt: '',
      updatedAt: '',
    };
  return {
    userId: data.user_id,
    enabled: data.enabled,
    firstReminderMinutes: data.first_reminder_minutes,
    repeatIntervalMinutes: data.repeat_interval_minutes,
    maxReminders: data.max_reminders,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
export async function saveReminderSettings(
  userId: string,
  input: {
    enabled: boolean;
    firstReminderMinutes: number;
    repeatIntervalMinutes: number;
    maxReminders: number;
  },
) {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  const { data, error } = await supabase
    .from('notification_settings')
    .upsert({
      user_id: userId,
      enabled: input.enabled,
      first_reminder_minutes: input.firstReminderMinutes,
      repeat_interval_minutes: input.repeatIntervalMinutes,
      max_reminders: input.maxReminders,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
