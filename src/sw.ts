/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision?: string }> };
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();

// The new version waits until the user taps "Opdatér" (see UpdateBanner), then takes over.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url ?? '/register', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => 'focus' in client) as WindowClient | undefined;
      if (existing) return existing.navigate(target).then((client) => client?.focus());
      return self.clients.openWindow(target);
    }),
  );
});

// Web Push: the server (Edge Function send-reminders) sends { title, body, url, tag }.
self.addEventListener('push', (event) => {
  let payload: { title?: string; body?: string; url?: string; tag?: string } = {};
  try {
    payload = event.data?.json() ?? {};
  } catch {
    payload = { body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(payload.title ?? 'Timeregnskab', {
      body: payload.body ?? 'Husk at registrere dine timer',
      tag: payload.tag,
      icon: '/pwa-192.png',
      data: { url: payload.url ?? '/register' },
    }),
  );
});
