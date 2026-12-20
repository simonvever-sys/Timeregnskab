import { describe, expect, it } from 'vitest';
import { getNotificationMessage } from './notificationDiagnostics';
describe('notification diagnostics', () => {
  it('distinguishes missing API, insecure context and permission', () => {
    expect(
      getNotificationMessage({
        apiSupported: false,
        secureContext: true,
        permission: 'unsupported',
        serviceWorkerSupported: true,
      }),
    ).toContain('understøtter ikke');
    expect(
      getNotificationMessage({
        apiSupported: true,
        secureContext: false,
        permission: 'default',
        serviceWorkerSupported: true,
      }),
    ).toContain('HTTPS');
    expect(
      getNotificationMessage({
        apiSupported: true,
        secureContext: true,
        permission: 'denied',
        serviceWorkerSupported: true,
      }),
    ).toContain('blokeret');
  });
  it('explains how to enable default permission', () =>
    expect(
      getNotificationMessage({
        apiSupported: true,
        secureContext: true,
        permission: 'default',
        serviceWorkerSupported: true,
      }),
    ).toContain('Tillad'));
  it('does not imply that background push is configured', () =>
    expect(
      getNotificationMessage({
        apiSupported: true,
        secureContext: true,
        permission: 'granted',
        serviceWorkerSupported: true,
      }),
    ).toContain('push-backend'));
});
