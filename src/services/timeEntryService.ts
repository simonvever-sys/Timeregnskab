import type { DayType, TimeEntry } from '../types';
import { calculateWorkHours } from './workTime';
import { validateEntryTimes } from './timeEntryRules';
import { supabase } from '../lib/supabase';
import { fetchAllPages } from '../utils/pagination';

type EntryRow = {
  id: string;
  user_id: string;
  workplace_id?: string | null;
  day_type?: DayType | null;
  work_date: string;
  start_time: string;
  end_time: string;
  calculated_hours: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};
function mapEntry(row: EntryRow): TimeEntry {
  const startTime = row.start_time.slice(0, 5);
  const endTime = row.end_time.slice(0, 5);
  const dayType = row.day_type ?? 'work';
  return {
    id: row.id,
    userId: row.user_id,
    workplaceId: row.workplace_id ?? null,
    dayType,
    date: row.work_date,
    startTime,
    endTime,
    calculatedHours: dayType === 'work' ? calculateWorkHours(startTime, endTime) : 0,
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
function client() {
  if (typeof navigator !== 'undefined' && !navigator.onLine)
    throw new Error('Du er offline. Timen kunne ikke gemmes endnu.');
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  return supabase;
}
/** Is there any registration today, in any job? Used by the reminder, which is about the whole day. */
export async function getTodayEntry(userId: string, date: string) {
  return getEntryByDate(userId, date);
}
/** Without a workplace id this looks across all of the user's jobs. */
export async function getEntryByDate(
  userId: string,
  date: string,
  workplaceId?: string,
): Promise<TimeEntry | null> {
  let query = client().from('time_entries').select('*').eq('user_id', userId).eq('work_date', date);
  if (workplaceId) query = query.eq('workplace_id', workplaceId);
  const { data, error } = await query.order('created_at').limit(1).maybeSingle();
  if (error) throw error;
  return data ? mapEntry(data) : null;
}
export async function getEntriesForWeek(
  userId: string,
  from: string,
  to: string,
  workplaceId?: string,
): Promise<TimeEntry[]> {
  let query = client()
    .from('time_entries')
    .select('*')
    .eq('user_id', userId)
    .gte('work_date', from)
    .lte('work_date', to);
  if (workplaceId) query = query.eq('workplace_id', workplaceId);
  const { data, error } = await query.order('work_date');
  if (error) throw error;
  return (data ?? []).map(mapEntry);
}
export async function getAllEntries(userId: string, workplaceId?: string): Promise<TimeEntry[]> {
  const rows = await fetchAllPages<EntryRow>(async (from, to) => {
    let query = client().from('time_entries').select('*').eq('user_id', userId);
    if (workplaceId) query = query.eq('workplace_id', workplaceId);
    const { data, error } = await query.order('work_date').range(from, to);
    if (error) throw error;
    return data ?? [];
  });
  return rows.map(mapEntry);
}
export async function createEntry(input: {
  userId: string;
  workplaceId: string;
  date: string;
  startTime: string;
  endTime: string;
  notes?: string;
}): Promise<TimeEntry> {
  const validation = validateEntryTimes(input.startTime, input.endTime);
  if (validation) throw new Error(validation);
  const hours = calculateWorkHours(input.startTime, input.endTime);
  const { data, error } = await client()
    .from('time_entries')
    .insert({
      user_id: input.userId,
      workplace_id: input.workplaceId,
      work_date: input.date,
      start_time: input.startTime,
      end_time: input.endTime,
      calculated_hours: hours,
      notes: input.notes ?? '',
    })
    .select()
    .single();
  if (error) throw error;
  return mapEntry(data);
}
/** Marks a whole day as sick or off. No times, no hours; the day counts as registered. */
export async function createAbsence(input: {
  userId: string;
  workplaceId: string;
  date: string;
  dayType: Exclude<DayType, 'work'>;
  notes?: string;
}): Promise<TimeEntry> {
  const { data, error } = await client()
    .from('time_entries')
    .insert({
      user_id: input.userId,
      workplace_id: input.workplaceId,
      work_date: input.date,
      start_time: '00:00',
      end_time: '00:00',
      calculated_hours: 0,
      notes: input.notes ?? '',
      day_type: input.dayType,
    })
    .select()
    .single();
  if (error) throw error;
  return mapEntry(data);
}
export async function updateEntry(
  id: string,
  input: { startTime: string; endTime: string; notes?: string; dayType?: DayType },
): Promise<TimeEntry> {
  const dayType = input.dayType ?? 'work';
  const absent = dayType !== 'work';
  if (!absent) {
    const validation = validateEntryTimes(input.startTime, input.endTime);
    if (validation) throw new Error(validation);
  }
  const hours = absent ? 0 : calculateWorkHours(input.startTime, input.endTime);
  const { data, error } = await client()
    .from('time_entries')
    .update({
      start_time: absent ? '00:00' : input.startTime,
      end_time: absent ? '00:00' : input.endTime,
      calculated_hours: hours,
      notes: input.notes ?? '',
      day_type: dayType,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapEntry(data);
}
export async function deleteEntry(id: string) {
  const { error } = await client().from('time_entries').delete().eq('id', id);
  if (error) throw error;
}
