/**
 * Supabase Edge Function: cloud-backup
 *
 * Callers:
 *  - pg_cron once a day, header `x-cron-secret` -> backs up everyone who is due (weekly / every 14 days / daily).
 *  - the signed-in app, normal user token, body {"action": ...}:
 *      connect     {code, redirectUri}  swap Google's one-time code for a refresh token, then back up right away
 *      settings    {frequencyDays}      1, 7 or 14
 *      sync                             back up now
 *      disconnect                       forget the token and stop (the file in Drive is left alone)
 *
 * Deploy with --no-verify-jwt (the cron call has no user token; both paths are checked in this file).
 * Required secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, CRON_SECRET.
 * SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createDriveClient, exchangeCode, revokeToken } from './drive.ts';
import { runDueBackups, syncUser } from './run.ts';
import { createSupabaseStore } from './store.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Brug POST.' }, 405);

  const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET');
  if (!clientId || !clientSecret)
    return json({ error: 'GOOGLE_CLIENT_ID og GOOGLE_CLIENT_SECRET mangler som secrets.' }, 500);
  const google = { clientId, clientSecret };
  const drive = createDriveClient(google);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const store = createSupabaseStore(db);

  try {
    const presented = req.headers.get('x-cron-secret');
    if (presented) {
      const cronSecret = Deno.env.get('CRON_SECRET');
      if (!cronSecret || !safeEqual(presented, cronSecret))
        return json({ error: 'Forkert cron-secret.' }, 401);
      return json(await runDueBackups(store, drive));
    }

    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    const { data } = token ? await db.auth.getUser(token) : { data: { user: null } };
    if (!data.user) return json({ error: 'Du skal være logget ind.' }, 401);
    const userId = data.user.id;
    const body = await req.json().catch(() => ({}));

    switch (body?.action) {
      case 'connect': {
        if (typeof body.code !== 'string' || typeof body.redirectUri !== 'string')
          return json({ error: 'Mangler code eller redirectUri.' }, 400);
        await store.connect(userId, await exchangeCode(google, body.code, body.redirectUri));
        return json(await syncUser(store, drive, userId));
      }
      case 'settings': {
        if (![1, 7, 14].includes(body.frequencyDays)) return json({ error: 'Vælg 1, 7 eller 14 dage.' }, 400);
        await store.setFrequency(userId, body.frequencyDays);
        return json({ ok: true });
      }
      case 'sync':
        return json(await syncUser(store, drive, userId));
      case 'disconnect': {
        const refreshToken = await store.disconnect(userId);
        if (refreshToken) await revokeToken(refreshToken);
        return json({ ok: true });
      }
      default:
        return json({ error: 'Ukendt handling.' }, 400);
    }
  } catch (error) {
    console.error('[cloud-backup]', error);
    return json({ error: (error as Error).message }, 500);
  }
});
