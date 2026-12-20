export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';
export interface NotificationDiagnostics {
  apiSupported: boolean;
  secureContext: boolean;
  permission: NotificationPermissionState;
  serviceWorkerSupported: boolean;
  serviceWorkerRegistered: boolean;
  standalone: boolean;
  message: string;
}
export function getNotificationMessage(
  input: Pick<
    NotificationDiagnostics,
    'apiSupported' | 'secureContext' | 'permission' | 'serviceWorkerSupported'
  >,
): string {
  if (!input.apiSupported) return 'Din browser understøtter ikke notifikationer.';
  if (!input.secureContext)
    return 'Notifikationer kræver HTTPS eller en understøttet lokal udviklingsadresse.';
  if (input.permission === 'denied') return 'Notifikationer er blokeret i browserens indstillinger.';
  if (input.permission === 'default') return 'Tillad notifikationer for at aktivere påmindelser.';
  if (!input.serviceWorkerSupported)
    return 'Browseren understøtter ikke den nødvendige service worker til vedvarende notifikationer.';
  return 'Notifikationer kan bruges i denne browser. Baggrundspush kræver en separat push-backend, som ikke er konfigureret endnu.';
}
export function detectNotificationBasics(): Omit<
  NotificationDiagnostics,
  'serviceWorkerRegistered' | 'message'
> {
  const apiSupported = typeof window !== 'undefined' && 'Notification' in window;
  const permission = apiSupported ? Notification.permission : 'unsupported';
  const secureContext = typeof window === 'undefined' ? false : window.isSecureContext;
  const serviceWorkerSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const standalone =
    typeof window !== 'undefined' &&
    (('matchMedia' in window && window.matchMedia('(display-mode: standalone)').matches) ||
      ('standalone' in navigator && (navigator as Navigator & { standalone?: boolean }).standalone === true));
  return { apiSupported, secureContext, permission, serviceWorkerSupported, standalone };
}
