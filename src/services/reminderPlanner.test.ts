import { describe, expect, it } from 'vitest';
import { reminderDecision, validReminderSettings } from './reminderPlanner';
const profile = { usual_end_time: '16:00', work_days: [1, 2, 3, 4, 5] };
const settings = { enabled: true, firstReminderMinutes: 15, repeatIntervalMinutes: 60, maxReminders: 3 };
describe('reminder planner', () => {
  it('waits until the first reminder time on a workday', () => {
    expect(reminderDecision(new Date(2026, 7, 31, 16, 14), profile, settings, false, 0).shouldNotify).toBe(
      false,
    );
    expect(reminderDecision(new Date(2026, 7, 31, 16, 15), profile, settings, false, 0).kind).toBe('first');
  });
  it('does not notify on weekends or after registration', () => {
    expect(reminderDecision(new Date(2026, 8, 5, 18), profile, settings, false, 0).shouldNotify).toBe(false);
    expect(reminderDecision(new Date(2026, 7, 31, 18), profile, settings, true, 0).shouldNotify).toBe(false);
  });
  it('honours repetition and maximum', () => {
    expect(reminderDecision(new Date(2026, 7, 31, 17, 15), profile, settings, false, 1).kind).toBe('repeat');
    expect(reminderDecision(new Date(2026, 7, 31, 20), profile, settings, false, 3).shouldNotify).toBe(false);
    expect(validReminderSettings(15, 60, 3)).toBe(true);
    expect(validReminderSettings(0, 60, 3)).toBe(false);
  });
});

describe('reminder schedule over an evening', () => {
  const at = (h: number, m: number) => new Date(2026, 7, 31, h, m);
  it('spaces repeats by the repeat interval instead of a minute after the first', () => {
    expect(reminderDecision(at(16, 16), profile, settings, false, 1).shouldNotify).toBe(false);
    expect(reminderDecision(at(17, 14), profile, settings, false, 1).shouldNotify).toBe(false);
    expect(reminderDecision(at(17, 15), profile, settings, false, 1).kind).toBe('repeat');
    expect(reminderDecision(at(18, 14), profile, settings, false, 2).shouldNotify).toBe(false);
    expect(reminderDecision(at(18, 15), profile, settings, false, 2).number).toBe(3);
  });
  it('does not fire a burst of reminders when the app is opened late', () => {
    const first = reminderDecision(at(19, 0), profile, settings, false, 0);
    expect(first.kind).toBe('first');
    // One minute later the previous reminder was just shown, so the next one must wait a full interval.
    expect(reminderDecision(at(19, 1), profile, settings, false, 1, at(19, 0)).shouldNotify).toBe(false);
    expect(reminderDecision(at(19, 59), profile, settings, false, 1, at(19, 0)).shouldNotify).toBe(false);
    expect(reminderDecision(at(20, 0), profile, settings, false, 1, at(19, 0)).kind).toBe('repeat');
  });
});
