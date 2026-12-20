import { supabase } from '../lib/supabase';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() ?? '';

export type PushState = 'unsupported' | 'unconfigured' | 'denied' | 'inactive' | 'active';

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export const isPushConfigured = (): boolean => VAPID_PUBLIC_KEY.length > 0;

/** The browser wants the VAPID key as bytes, but it is stored as URL-safe base64. */
export function urlBase64ToUint8Array(value: string): Uint8Array {
  const padded = value + '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

export async function getPushState(): Promise<PushState> {
  if (!isPushSupported()) return 'unsupported';
  if (!isPushConfigured()) return 'unconfigured';
  if (Notification.permission === 'denied') return 'denied';
  return (await currentSubscription()) ? 'active' : 'inactive';
}

/** True when this device has a push subscription, so the in-app reminder would only be a duplicate. */
export async function hasActivePush(): Promise<boolean> {
  try {
    return (
      isPushConfigured() && Notification.permission === 'granted' && Boolean(await currentSubscription())
    );
  } catch {
    return false;
  }
}

async function savePushSubscription(userId: string, subscription: PushSubscription) {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) throw new Error('Enheden gav en ufuldstændig push-tilmelding.');
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: json.endpoint,
      p256dh,
      auth,
      user_agent: navigator.userAgent.slice(0, 200),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,endpoint' },
  );
  if (error) throw error;
}

/** Asks for permission if needed, subscribes this device and stores the subscription. */
export async function subscribeToPush(userId: string): Promise<void> {
  if (!isPushSupported()) throw new Error('Push-notifikationer understøttes ikke i denne browser.');
  if (!isPushConfigured()) throw new Error('Push er ikke sat op endnu (VITE_VAPID_PUBLIC_KEY mangler).');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted')
    throw new Error('Du skal give tilladelse til notifikationer for at få påmindelser.');
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
    }));
  await savePushSubscription(userId, subscription);
}

export async function unsubscribeFromPush(userId: string): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  if (supabase)
    await supabase
      .from('push_subscriptions')
      .delete()
      .eq('user_id', userId)
      .eq('endpoint', subscription.endpoint);
  await subscription.unsubscribe();
}

/** Keeps the stored subscription fresh (browsers can rotate it). Safe to call often. */
export async function syncPushSubscription(userId: string): Promise<void> {
  if (!isPushConfigured() || Notification.permission !== 'granted') return;
  const subscription = await currentSubscription();
  if (subscription) await savePushSubscription(userId, subscription);
}

export async function sendTestPush(): Promise<{ devices: number; sent: number }> {
  if (!supabase) throw new Error('Supabase er ikke konfigureret.');
  const { data, error } = await supabase.functions.invoke('send-reminders', { body: { action: 'test' } });
  if (error) throw new Error('Testen kunne ikke sendes. Er funktionen udrullet? Se docs/push-setup.md.');
  return data as { devices: number; sent: number };
}
