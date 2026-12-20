import { deepStrictEqual } from 'node:assert';

const assertEquals = (actual: unknown, expected: unknown) => deepStrictEqual(actual, expected);
import {
  logKey,
  type PlannedReminder,
  type ReminderLogEntry,
  type ReminderUser,
} from '../_shared/reminders.ts';
import {
  type PushResult,
  type PushSender,
  type ReminderStore,
  runReminders,
  sendTestPush,
  type SubscriptionRow,
} from './run.ts';

const user: ReminderUser = {
  userId: 'u1',
  timeZone: 'Europe/Copenhagen',
  workDays: [1, 2, 3, 4, 5],
  usualEndTime: '16:00:00',
  rules: { enabled: true, firstReminderMinutes: 15, repeatIntervalMinutes: 60, maxReminders: 3 },
};
const sub = (id: string, userId = 'u1'): SubscriptionRow => ({
  id,
  user_id: userId,
  endpoint: `https://push/${id}`,
  p256dh: 'k',
  auth: 'a',
});
// Wednesday 16:20 in Copenhagen
const NOW = new Date('2026-12-16T15:20:00Z');

function fakeStore(opts: {
  users?: ReminderUser[];
  subs?: SubscriptionRow[];
  registered?: string[];
  log?: Array<[string, ReminderLogEntry]>;
  claimResult?: boolean;
}) {
  const calls = {
    claimed: [] as PlannedReminder[],
    released: [] as PlannedReminder[],
    deleted: [] as string[],
    pruned: '',
  };
  const store: ReminderStore = {
    loadEnabledUsers: async () => opts.users ?? [user],
    loadSubscriptions: async (ids) => (opts.subs ?? [sub('s1')]).filter((s) => ids.includes(s.user_id)),
    loadRegistered: async () => new Set(opts.registered ?? []),
    loadLog: async () => new Map(opts.log ?? []),
    claim: async (r) => {
      calls.claimed.push(r);
      return opts.claimResult ?? true;
    },
    release: async (r) => void calls.released.push(r),
    deleteSubscription: async (id) => void calls.deleted.push(id),
    pruneLog: async (d) => void (calls.pruned = d),
  };
  return { store, calls };
}

function fakeSender(results: Record<string, PushResult> = {}) {
  const sent: Array<{ id: string; body: string; url: string }> = [];
  const sender: PushSender = {
    send: async (s, p) => {
      sent.push({ id: s.id, body: p.body, url: p.url });
      return results[s.id] ?? 'ok';
    },
  };
  return { sender, sent };
}

Deno.test('sends the first reminder to every device and records it', async () => {
  const { store, calls } = fakeStore({ subs: [sub('s1'), sub('s2')] });
  const { sender, sent } = fakeSender();
  const summary = await runReminders(store, sender, NOW);
  assertEquals(summary, { checked: 1, due: 1, sent: 2, failed: 0, removed: 0 });
  assertEquals(
    sent.map((s) => s.id),
    ['s1', 's2'],
  );
  assertEquals(sent[0].body, 'Husk at registrere dine timer');
  assertEquals(sent[0].url, '/register?date=2026-12-16');
  assertEquals(calls.claimed.length, 1);
  assertEquals(calls.pruned, '2026-12-02');
});

Deno.test('sends nothing once the day is registered', async () => {
  const { store } = fakeStore({ registered: [logKey('u1', '2026-12-16')] });
  const { sender, sent } = fakeSender();
  assertEquals((await runReminders(store, sender, NOW)).due, 0);
  assertEquals(sent.length, 0);
});

Deno.test('uses the repeat text and waits for the interval', async () => {
  // Wednesday 17:20 in Copenhagen: the second reminder was planned for 17:15.
  const later = new Date('2026-12-16T16:20:00Z');
  const recent = fakeStore({
    log: [[logKey('u1', '2026-12-16'), { sentCount: 1, lastSentAt: new Date('2026-12-16T16:05:00Z') }]],
  });
  assertEquals((await runReminders(recent.store, fakeSender().sender, later)).due, 0);

  const old = fakeStore({
    log: [[logKey('u1', '2026-12-16'), { sentCount: 1, lastSentAt: new Date('2026-12-16T15:15:00Z') }]],
  });
  const { sender, sent } = fakeSender();
  assertEquals((await runReminders(old.store, sender, later)).sent, 1);
  assertEquals(sent[0].body, 'Du mangler stadig at registrere dine timer');
});

Deno.test('skips a reminder another run already claimed', async () => {
  const { store } = fakeStore({ claimResult: false });
  const { sender, sent } = fakeSender();
  const summary = await runReminders(store, sender, NOW);
  assertEquals(summary.due, 1);
  assertEquals(summary.sent, 0);
  assertEquals(sent.length, 0);
});

Deno.test('removes dead subscriptions and releases the claim when nothing was delivered', async () => {
  const { store, calls } = fakeStore({ subs: [sub('dead')] });
  const { sender } = fakeSender({ dead: 'gone' });
  const summary = await runReminders(store, sender, NOW);
  assertEquals(summary, { checked: 1, due: 1, sent: 0, failed: 1, removed: 1 });
  assertEquals(calls.deleted, ['dead']);
  assertEquals(calls.released.length, 1);
});

Deno.test('ignores users with no registered device', async () => {
  const { store } = fakeStore({ subs: [] });
  const { sender, sent } = fakeSender();
  assertEquals(await runReminders(store, sender, NOW), {
    checked: 0,
    due: 0,
    sent: 0,
    failed: 0,
    removed: 0,
  });
  assertEquals(sent.length, 0);
});

Deno.test('test notification goes only to the requesting user', async () => {
  const { store } = fakeStore({ subs: [sub('mine'), sub('theirs', 'u2')] });
  const { sender, sent } = fakeSender();
  assertEquals(await sendTestPush(store, sender, 'u1'), { devices: 1, sent: 1, removed: 0 });
  assertEquals(
    sent.map((s) => s.id),
    ['mine'],
  );
});
