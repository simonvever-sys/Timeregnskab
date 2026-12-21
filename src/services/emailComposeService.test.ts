import { describe, expect, it } from 'vitest';
import { composeWeeklyEmail, createEmail } from './emailComposeService';
import { createWeeklyReport } from './reportService';
import type { Profile, TimeEntry } from '../types';
const profile: Pick<Profile, 'weekly_hours' | 'work_days'> = { weekly_hours: 37, work_days: [1, 2, 3, 4, 5] };
const entry: TimeEntry = {
  id: '1',
  userId: 'u',
  dayType: 'work',
  date: '2026-08-24',
  startTime: '08:00',
  endTime: '16:30',
  calculatedHours: 8.5,
  notes: 'Åbning',
  createdAt: '',
  updatedAt: '',
};
describe('email compose service', () => {
  it('creates encoded recipient, subject and body without sending', () => {
    const email = createEmail('chef@example.com', 'Timeregnskab – Uge 35', 'Linje 1\nÅbning');
    expect(email.mailto).toContain('mailto:chef%40example.com');
    expect(email.mailto).toContain('%0A');
    expect(email.body).toContain('Åbning');
  });
  it('uses the report hours and Danish date format', () => {
    const email = composeWeeklyEmail(
      'chef@example.com',
      createWeeklyReport([entry], profile, new Date(2026, 7, 26)),
    );
    expect(email.subject).toBe('Timeregnskab – Uge 35 / 2026');
    expect(email.body).toContain('24.08.2026');
    expect(email.body).toContain('8,5 timer');
    expect(email.body).not.toContain('Pause');
  });
  it('requires a recipient', () => expect(() => createEmail(' ', 'Subject', 'Body')).toThrow('modtager'));
});
