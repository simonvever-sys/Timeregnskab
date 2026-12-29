import { supabase } from '../lib/supabase';
import type { Profile, Workplace } from '../types';

export type WorkplaceInput = Pick<
  Workplace,
  | 'name'
  | 'accent_color'
  | 'manager_email'
  | 'weekly_hours'
  | 'work_days'
  | 'usual_start_time'
  | 'usual_end_time'
> &
  Partial<Pick<Workplace, 'pay_start_day' | 'pay_end_day'>>;

const activeKey = (userId: string) => `timeregnskab:active-workplace:${userId}`;

/** The job the user was last working in, if it still exists; otherwise the first one. */
export function pickActiveWorkplace(workplaces: Workplace[], storedId: string | null): Workplace | null {
  return workplaces.find((w) => w.id === storedId) ?? workplaces[0] ?? null;
}

export function readStoredActiveId(userId: string): string | null {
  try {
    return localStorage.getItem(activeKey(userId));
  } catch {
    return null;
  }
}

export function storeActiveId(userId: string, id: string) {
  try {
    localStorage.setItem(activeKey(userId), id);
  } catch {
    /* private mode: the choice just is not remembered */
  }
}

/**
 * Pages read job settings from `profile`. Merging the active workplace into it means they show the right job
 * without every page having to know about workplaces.
 */
export function profileForWorkplace(profile: Profile, workplace: Workplace | null): Profile {
  if (!workplace) return profile;
  return {
    ...profile,
    workplace: workplace.name,
    accent_color: workplace.accent_color,
    manager_email: workplace.manager_email,
    weekly_hours: Number(workplace.weekly_hours),
    work_days: workplace.work_days,
    usual_start_time: workplace.usual_start_time,
    usual_end_time: workplace.usual_end_time,
  };
}

function client() {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  return supabase;
}

export async function listWorkplaces(userId: string): Promise<Workplace[]> {
  const { data, error } = await client()
    .from('workplaces')
    .select('*')
    .eq('user_id', userId)
    .is('archived_at', null)
    .order('sort_order')
    .order('created_at');
  if (error) throw error;
  return (data ?? []) as Workplace[];
}

export async function createWorkplace(
  userId: string,
  input: WorkplaceInput,
  sortOrder = 0,
): Promise<Workplace> {
  const { data, error } = await client()
    .from('workplaces')
    .insert({ ...input, name: input.name.trim(), user_id: userId, sort_order: sortOrder })
    .select()
    .single();
  if (error) throw error;
  return data as Workplace;
}

export async function updateWorkplace(id: string, patch: Partial<WorkplaceInput>) {
  const { error } = await client()
    .from('workplaces')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

/** Hides a workplace. Its registrations are kept. */
export async function archiveWorkplace(id: string) {
  const { error } = await client()
    .from('workplaces')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}
