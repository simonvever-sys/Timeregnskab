/**
 * Reminder rules shared by the app (src/services/reminderPlanner.ts) and the Edge Function (send-reminders).
 *
 * This file must stay free of imports and of anything environment specific (no window, no Deno), so that it runs
 * unchanged in the browser, in Vitest and in Deno. All time handling is done on an explicit local moment, never on
 * the machine's own time zone, because the server runs in UTC while the user lives in another zone.
 */

export interface ReminderRules {
  enabled: boolean;
  firstReminderMinutes: number;
  repeatIntervalMinutes: number;
  maxReminders: number;
}

export interface ReminderDecision {
  shouldNotify: boolean;
  kind: 'first' | 'repeat' | null;
  /** The number of the reminder to send (1-based), or the current count when nothing is sent. */
  number: number;
}

/** A point in time as the user experiences it. */
export interface LocalMoment {
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  /** Monday = 1 … Sunday = 7. */
  isoWeekday: number;
  minutesOfDay: number;
}

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** "16:30" or "16:30:00" -> 990. Returns null when the value is not a time. */
export function minutesFromTime(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

/** The local date, weekday and time of `now` in an IANA time zone. Unknown zones fall back to UTC. */
export function localMoment(now: Date, timeZone: string): LocalMoment {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = makeFormatter(timeZone);
  } catch {
    formatter = makeFormatter('UTC');
  }
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(now)) parts[part.type] = part.value;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    isoWeekday: WEEKDAYS[parts.weekday] ?? 1,
    minutesOfDay: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function makeFormatter(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export interface DecideInput {
  local: LocalMoment;
  /** Usual end of the working day, "HH:mm". */
  usualEndTime: string;
  workDays: number[];
  rules: ReminderRules;
  hasEntry: boolean;
  /** Reminders already sent today. */
  sentCount: number;
  /** Minutes since the previous reminder was shown, or null if none was sent today. */
  minutesSinceLastSent: number | null;
}

const NONE = (sentCount: number): ReminderDecision => ({
  shouldNotify: false,
  kind: null,
  number: sentCount,
});

/**
 * - The first reminder is due `firstReminderMinutes` after the usual end time.
 * - Every repeat is due `repeatIntervalMinutes` after the previous one was actually shown, so opening the app late
 *   in the evening does not trigger a burst of reminders.
 */
export function decideReminder(input: DecideInput): ReminderDecision {
  const { local, rules, sentCount } = input;
  if (!rules.enabled || input.hasEntry || sentCount >= rules.maxReminders) return NONE(sentCount);
  if (!input.workDays.includes(local.isoWeekday)) return NONE(sentCount);

  const end = minutesFromTime(input.usualEndTime);
  if (end === null) return NONE(sentCount);

  const plannedDue = end + rules.firstReminderMinutes + sentCount * rules.repeatIntervalMinutes;
  if (local.minutesOfDay < plannedDue) return NONE(sentCount);
  if (
    sentCount > 0 &&
    input.minutesSinceLastSent !== null &&
    input.minutesSinceLastSent < rules.repeatIntervalMinutes
  )
    return NONE(sentCount);

  return { shouldNotify: true, kind: sentCount === 0 ? 'first' : 'repeat', number: sentCount + 1 };
}

// ---------------------------------------------------------------------------------------------------------------
// Planning a whole run on the server
// ---------------------------------------------------------------------------------------------------------------

export interface ReminderUser {
  userId: string;
  timeZone: string;
  workDays: number[];
  usualEndTime: string;
  rules: ReminderRules;
}

export interface ReminderLogEntry {
  sentCount: number;
  lastSentAt: Date | null;
}

export interface PlannedReminder {
  userId: string;
  /** Local date the reminder is for. */
  date: string;
  number: number;
  kind: 'first' | 'repeat';
  /** The count stored before this reminder; used as an optimistic lock when claiming it. */
  previousCount: number;
}

export interface PlanInput {
  now: Date;
  users: ReminderUser[];
  /** Users who already have hours registered, keyed `${userId}|${date}`. */
  registered: Set<string>;
  /** Reminders sent so far, keyed `${userId}|${date}`. */
  log: Map<string, ReminderLogEntry>;
}

export const logKey = (userId: string, date: string) => `${userId}|${date}`;

/** Decides who should get a reminder right now. Pure: no network, no clock. */
export function planReminders(input: PlanInput): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  for (const user of input.users) {
    const local = localMoment(input.now, user.timeZone);
    const key = logKey(user.userId, local.date);
    const logged = input.log.get(key) ?? { sentCount: 0, lastSentAt: null };
    const decision = decideReminder({
      local,
      usualEndTime: user.usualEndTime,
      workDays: user.workDays,
      rules: user.rules,
      hasEntry: input.registered.has(key),
      sentCount: logged.sentCount,
      minutesSinceLastSent: logged.lastSentAt
        ? (input.now.getTime() - logged.lastSentAt.getTime()) / 60_000
        : null,
    });
    if (decision.shouldNotify && decision.kind)
      planned.push({
        userId: user.userId,
        date: local.date,
        number: decision.number,
        kind: decision.kind,
        previousCount: logged.sentCount,
      });
  }
  return planned;
}

export const reminderText = (kind: 'first' | 'repeat'): string =>
  kind === 'first' ? 'Husk at registrere dine timer' : 'Du mangler stadig at registrere dine timer';

/**
 * A person with several employers gets one reminder a day, not one per job.
 * It counts as a work day if any job has work that day, and the reminder follows the earliest finishing time.
 * (Whether the day is "registered" is decided elsewhere: any entry, in any job, counts.)
 */
export function combineSchedules(jobs: Array<{ workDays: number[]; usualEndTime: string }>): {
  workDays: number[];
  usualEndTime: string;
} | null {
  if (!jobs.length) return null;
  const days = new Set<number>();
  for (const job of jobs) for (const day of job.workDays) days.add(day);
  const earliestEnd = jobs.map((job) => job.usualEndTime).reduce((a, b) => (b < a ? b : a));
  return { workDays: [...days].sort((a, b) => a - b), usualEndTime: earliestEnd };
}
