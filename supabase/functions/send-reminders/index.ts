/**
 * Supabase Edge Function: send-reminders
 *
 * Two callers:
 *  - pg_cron, once a minute, with the header `x-cron-secret` -> sends due reminders to everyone.
 *  - the signed-in app, with a normal user token and body {"action":"test"} -> sends a test notification
 *    to that user's own devices.
 *
 * Deploy with --no-verify-jwt (the cron call has no user token; both paths are checked in this file).
 * Required secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET.
 * SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
// @deno-types="npm:@types/web-push@3.6.4"
import webpush from 'npm:web-push@3.6.7';
import {
  type PushPayload,
  type PushResult,
  type PushSender,
  runReminders,
  sendTestPush,
  type SubscriptionRow,
} from './run.ts';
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

const webPushSender: PushSender = {
  async send(sub: SubscriptionRow, payload: PushPayload): Promise<PushResult> {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
        { TTL: 60 * 60, urgency: 'high' },
      );
      return 'ok';
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return 'gone'; // the device unsubscribed or the app was removed
      console.error('[send-reminders] push failed', status, (error as Error).message);
      return 'error';
    }
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Brug POST.' }, 405);

  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (!publicKey || !privateKey)
    return json({ error: 'VAPID_PUBLIC_KEY og VAPID_PRIVATE_KEY mangler som secrets.' }, 500);
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com', publicKey, privateKey);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const store = createSupabaseStore(db);

  try {
    const presented = req.headers.get('x-cron-secret');
    if (presented) {
      if (!cronSecret || !safeEqual(presented, cronSecret))
        return json({ error: 'Forkert cron-secret.' }, 401);
      return json(await runReminders(store, webPushSender));
    }

    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    const { data } = token ? await db.auth.getUser(token) : { data: { user: null } };
    if (!data.user) return json({ error: 'Du skal være logget ind.' }, 401);

    const body = await req.json().catch(() => ({}));
    if (body?.action === 'test') return json(await sendTestPush(store, webPushSender, data.user.id));
    return json({ error: 'Ukendt handling.' }, 400);
  } catch (error) {
    console.error('[send-reminders]', error);
    return json({ error: (error as Error).message }, 500);
  }
});
