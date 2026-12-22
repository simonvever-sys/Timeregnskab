import { deepStrictEqual } from 'node:assert';

const assertEquals = (actual: unknown, expected: unknown) => deepStrictEqual(actual, expected);
import {
  type BackupSettings,
  type BackupStore,
  type DriveClient,
  isDue,
  runDueBackups,
  syncUser,
} from './run.ts';

const now = new Date('2026-12-22T03:00:30Z');
const settings = (over: Partial<BackupSettings> = {}): BackupSettings => ({
  userId: 'u1',
  frequencyDays: 7,
  driveFileId: null,
  lastSyncedAt: null,
  ...over,
});

function fakeStore(all: BackupSettings[], token: string | null = 'rt') {
  const log: string[] = [];
  const store: BackupStore = {
    loadSettings: (id) => Promise.resolve(all.find((s) => s.userId === id) ?? null),
    loadAllSettings: () => Promise.resolve(all),
    loadRefreshToken: () => Promise.resolve(token),
    loadRows: () =>
      Promise.resolve([
        {
          workplaceName: 'Bilka',
          date: '2026-12-16',
          dayType: 'work',
          startTime: '08:00',
          endTime: '16:00',
          hours: 8,
          notes: '',
        },
      ]),
    markSynced: (id, fileId) => (log.push(`synced ${id} ${fileId}`), Promise.resolve()),
    markFailed: (id, message) => (log.push(`failed ${id} ${message}`), Promise.resolve()),
  };
  return { store, log };
}

const okDrive = (uploads: string[] = []): DriveClient => ({
  accessToken: () => Promise.resolve('at'),
  upload: (_t, fileId, _n, content) => (uploads.push(content), Promise.resolve(fileId ?? 'file1')),
});

Deno.test('isDue: first time, after the interval, before the interval', () => {
  assertEquals(isDue(settings(), now), true);
  assertEquals(isDue(settings({ lastSyncedAt: '2026-12-15T03:00:00Z' }), now), true);
  assertEquals(isDue(settings({ lastSyncedAt: '2026-12-16T03:00:00Z' }), now), false);
  assertEquals(isDue(settings({ frequencyDays: 14, lastSyncedAt: '2026-12-08T03:00:00Z' }), now), true);
});

Deno.test('syncUser uploads the csv and remembers the file id', async () => {
  const { store, log } = fakeStore([settings()]);
  const uploads: string[] = [];
  const result = await syncUser(store, okDrive(uploads), 'u1', now);
  assertEquals(result, { ok: true, rows: 1 });
  assertEquals(log, ['synced u1 file1']);
  assertEquals(uploads[0].includes('Bilka;16.12.2026;Arbejdet;08:00;16:00;8,0;'), true);
});

Deno.test('syncUser reports a revoked connection in plain Danish', async () => {
  const { store, log } = fakeStore([settings()]);
  const drive: DriveClient = {
    accessToken: () => Promise.reject(new Error('invalid_grant')),
    upload: () => Promise.resolve('x'),
  };
  const result = await syncUser(store, drive, 'u1', now);
  assertEquals(result.ok, false);
  assertEquals(log[0].startsWith('failed u1 Adgangen til Google Drive'), true);
});

Deno.test('runDueBackups only syncs people who are due and keeps going after a failure', async () => {
  const { store, log } = fakeStore([
    settings({ userId: 'a' }),
    settings({ userId: 'b', lastSyncedAt: '2026-12-21T03:00:00Z' }),
    settings({ userId: 'c' }),
  ]);
  let calls = 0;
  const drive: DriveClient = {
    accessToken: () => Promise.resolve('at'),
    upload: () => (++calls === 1 ? Promise.reject(new Error('boom')) : Promise.resolve('f')),
  };
  const summary = await runDueBackups(store, drive, now);
  assertEquals(summary, { due: 2, synced: 1, failed: 1 });
  assertEquals(log.length, 2);
});
