import { describe, expect, it } from 'vitest';
import type { Profile, Workplace } from '../types';
import { pickActiveWorkplace, profileForWorkplace } from './workplaceService';

const workplace = (id: string, name: string): Workplace => ({
  id,
  user_id: 'u1',
  name,
  accent_color: '#16a34a',
  manager_email: 'chef@bilka.dk',
  weekly_hours: 20,
  work_days: [2, 4],
  usual_start_time: '10:00:00',
  pay_start_day: 1,
  pay_end_day: 31,
  usual_end_time: '14:00:00',
  sort_order: 0,
  archived_at: null,
  created_at: '',
  updated_at: '',
});

const profile = {
  id: 'u1',
  full_name: 'Mads',
  workplace: 'Gammelt',
  accent_color: '#4f46e5',
  manager_email: 'x@y.dk',
  weekly_hours: 37,
  work_days: [1, 2, 3, 4, 5],
  usual_start_time: '08:00:00',
  usual_end_time: '16:00:00',
  theme: 'dark',
} as Profile;

describe('pickActiveWorkplace', () => {
  const list = [workplace('a', 'Bilka'), workplace('b', 'Cafe')];
  it('uses the remembered job when it still exists', () => {
    expect(pickActiveWorkplace(list, 'b')?.name).toBe('Cafe');
  });
  it('falls back to the first job', () => {
    expect(pickActiveWorkplace(list, 'gone')?.name).toBe('Bilka');
    expect(pickActiveWorkplace(list, null)?.name).toBe('Bilka');
  });
  it('is null with no workplaces', () => {
    expect(pickActiveWorkplace([], 'a')).toBeNull();
  });
});

describe('profileForWorkplace', () => {
  it('lets the job override job settings but keeps personal ones', () => {
    const merged = profileForWorkplace(profile, workplace('a', 'Bilka'));
    expect(merged.workplace).toBe('Bilka');
    expect(merged.accent_color).toBe('#16a34a');
    expect(merged.work_days).toEqual([2, 4]);
    expect(merged.weekly_hours).toBe(20);
    expect(merged.manager_email).toBe('chef@bilka.dk');
    expect(merged.full_name).toBe('Mads');
    expect(merged.theme).toBe('dark');
  });
  it('returns the profile untouched without a workplace', () => {
    expect(profileForWorkplace(profile, null)).toBe(profile);
  });
});
