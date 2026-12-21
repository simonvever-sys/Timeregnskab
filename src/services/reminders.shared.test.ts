import { describe, expect, it } from 'vitest';
import {
  combineSchedules,
  decideReminder,
  localMoment,
  logKey,
  minutesFromTime,
  planReminders,
  type ReminderRules,
  type ReminderUser,
} from '../../supabase/functions/_shared/reminders';

const rules: ReminderRules = {
  enabled: true,
  firstReminderMinutes: 15,
  repeatIntervalMinutes: 60,
  maxReminders: 3,
};
const user: ReminderUser = {
  userId: 'u1',
  timeZone: 'Europe/Copenhagen',
  workDays: [1, 2, 3, 4, 5],
  usualEndTime: '16:00:00',
  rules,
};

describe('shared reminder rules', () => {
  it('reads times with or without seconds', () => {
    expect(minutesFromTime('16:30')).toBe(990);
    expect(minutesFromTime('16:30:00')).toBe(990);
    expect(minutesFromTime('nope')).toBeNull();
    expect(minutesFromTime('25:00')).toBeNull();
  });

  it("converts a UTC instant to the user's local day and time, including daylight saving", () => {
    // 15:20 UTC in December is 16:20 in Copenhagen (UTC+1) ...
    expect(localMoment(new Date('2026-12-16T15:20:00Z'), 'Europe/Copenhagen')).toEqual({
      date: '2026-12-16',
      isoWeekday: 3,
      minutesOfDay: 16 * 60 + 20,
    });
    // ... and 14:20 UTC in July is 16:20 (UTC+2).
    expect(localMoment(new Date('2026-07-15T14:20:00Z'), 'Europe/Copenhagen').minutesOfDay).toBe(
      16 * 60 + 20,
    );
  });

  it('rolls over to the next local day after midnight and falls back to UTC for unknown zones', () => {
    const late = localMoment(new Date('2026-12-16T23:30:00Z'), 'Europe/Copenhagen');
    expect(late.date).toBe('2026-12-17');
    expect(late.isoWeekday).toBe(4);
    expect(localMoment(new Date('2026-12-16T10:00:00Z'), 'Not/AZone').minutesOfDay).toBe(600);
  });

  it('spaces repeats from the previous reminder', () => {
    const base = { usualEndTime: '16:00', workDays: [1, 2, 3, 4, 5], rules, hasEntry: false };
    const at = (h: number, m: number) => ({ date: '2026-12-16', isoWeekday: 3, minutesOfDay: h * 60 + m });
    expect(
      decideReminder({ ...base, local: at(16, 14), sentCount: 0, minutesSinceLastSent: null }).shouldNotify,
    ).toBe(false);
    expect(
      decideReminder({ ...base, local: at(16, 15), sentCount: 0, minutesSinceLastSent: null }).kind,
    ).toBe('first');
    expect(
      decideReminder({ ...base, local: at(16, 16), sentCount: 1, minutesSinceLastSent: 1 }).shouldNotify,
    ).toBe(false);
    expect(decideReminder({ ...base, local: at(17, 15), sentCount: 1, minutesSinceLastSent: 60 }).kind).toBe(
      'repeat',
    );
    expect(
      decideReminder({ ...base, local: at(20, 0), sentCount: 3, minutesSinceLastSent: 500 }).shouldNotify,
    ).toBe(false);
  });

  it('plans a run across users in different time zones', () => {
    // 15:20 UTC on a Wednesday: 16:20 in Copenhagen (due), 10:20 in New York (not due).
    const users: ReminderUser[] = [user, { ...user, userId: 'u2', timeZone: 'America/New_York' }];
    const planned = planReminders({
      now: new Date('2026-12-16T15:20:00Z'),
      users,
      registered: new Set(),
      log: new Map(),
    });
    expect(planned).toEqual([
      { userId: 'u1', date: '2026-12-16', number: 1, kind: 'first', previousCount: 0 },
    ]);
  });

  it('skips users who already registered and respects what was already sent', () => {
    const now = new Date('2026-12-16T16:30:00Z'); // 17:30 in Copenhagen
    const registered = new Set([logKey('u1', '2026-12-16')]);
    expect(planReminders({ now, users: [user], registered, log: new Map() })).toEqual([]);

    const justSent = new Map([
      [logKey('u1', '2026-12-16'), { sentCount: 1, lastSentAt: new Date('2026-12-16T16:10:00Z') }],
    ]);
    expect(planReminders({ now, users: [user], registered: new Set(), log: justSent })).toEqual([]);

    const longAgo = new Map([
      [logKey('u1', '2026-12-16'), { sentCount: 1, lastSentAt: new Date('2026-12-16T15:15:00Z') }],
    ]);
    expect(planReminders({ now, users: [user], registered: new Set(), log: longAgo })).toEqual([
      { userId: 'u1', date: '2026-12-16', number: 2, kind: 'repeat', previousCount: 1 },
    ]);
  });

  it('does not send on days off', () => {
    const saturday = new Date('2026-12-19T16:30:00Z');
    expect(planReminders({ now: saturday, users: [user], registered: new Set(), log: new Map() })).toEqual(
      [],
    );
  });
});

describe('combineSchedules', () => {
  it('is null without jobs', () => {
    expect(combineSchedules([])).toBeNull();
  });
  it('uses the union of work days and the earliest finishing time', () => {
    expect(
      combineSchedules([
        { workDays: [1, 2, 3], usualEndTime: '16:00:00' },
        { workDays: [3, 6], usualEndTime: '14:30:00' },
      ]),
    ).toEqual({ workDays: [1, 2, 3, 6], usualEndTime: '14:30:00' });
  });
});
