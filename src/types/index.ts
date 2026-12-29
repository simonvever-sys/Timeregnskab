export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  createdAt: string;
}
export interface Profile {
  id: string;
  full_name: string;
  workplace: string;
  email: string;
  accent_color: string;
  theme: 'light' | 'dark' | 'system';
  setup_completed: boolean;
  usual_start_time: string;
  usual_end_time: string;
  weekly_hours: number;
  work_days: number[];
  manager_email: string;
  /** IANA time zone used by the server-side reminders. Missing until the timezone migration is applied. */
  timezone?: string;
  created_at: string;
  updated_at: string;
}
/** One employer. Job-specific settings live here; personal settings stay on the profile. */
export interface Workplace {
  id: string;
  user_id: string;
  name: string;
  accent_color: string;
  manager_email: string;
  weekly_hours: number;
  work_days: number[];
  usual_start_time: string;
  usual_end_time: string;
  /** Pay period: starts on this day of the month and ends on pay_end_day. 1 and 31 is the calendar month. */
  pay_start_day: number;
  pay_end_day: number;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}
/** A normal workday, a sick day or a day off. Sick and off days have no times and zero hours. */
export type DayType = 'work' | 'sick' | 'off';
export interface TimeEntry {
  id: string;
  userId: string;
  workplaceId?: string | null;
  dayType: DayType;
  date: string;
  startTime: string;
  endTime: string;
  calculatedHours: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
export interface WorkSettings {
  userId: string;
  dailyTargetHours: number;
  weekStartsOn: 0 | 1;
  accentColor: string;
}
export interface Report {
  id: string;
  userId: string;
  period: 'week' | 'month';
  from: string;
  to: string;
  totalHours: number;
  targetHours: number;
}
export interface NotificationSettings {
  userId: string;
  remindersEnabled: boolean;
  reminderTime: string;
}
export interface ReminderSettings {
  userId: string;
  enabled: boolean;
  firstReminderMinutes: number;
  repeatIntervalMinutes: number;
  maxReminders: number;
  createdAt: string;
  updatedAt: string;
}
