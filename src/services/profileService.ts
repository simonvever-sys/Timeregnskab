import { supabase } from '../lib/supabase';
export async function updateProfile(userId: string, input: Record<string, unknown>) {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  const { error } = await supabase
    .from('profiles')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}
