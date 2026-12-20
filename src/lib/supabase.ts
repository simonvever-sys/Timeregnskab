import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Read BEFORE the client is created: the client consumes the recovery link and removes it from the address bar,
 * so later code can no longer see that the user arrived through a password reset link.
 */
const initialHash = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '');
const hashParams = new URLSearchParams(initialHash);
export const arrivedViaRecoveryLink = hashParams.get('type') === 'recovery';
/** Set when the e-mail link was rejected (expired, already used, or opened by a mail scanner first). */
export const recoveryLinkError = hashParams.get('error_code') ?? null;

export const supabase = url && key ? createClient(url, key) : null;
