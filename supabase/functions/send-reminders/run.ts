/**
 * The reminder run, independent of Supabase and web-push so it can be tested with fakes (see run_test.ts).
 * index.ts wires it to the real database (store.ts) and to web-push.
 */
import {
  type LocalMoment,
  localMoment,
  logKey,
  planReminders,
  type PlannedReminder,
  type ReminderLogEntry,
  type ReminderUser,
  reminderText,
} from '../_shared/reminders.ts';

export interface SubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushPayload {
  title: string;
  body: string;
  /** Where the app should open when the notification is tapped. */
  url: string;
  tag?: string;
}

export type PushResult = 'ok' | 'gone' | 'error';

export interface PushSender {
  send(subscription: SubscriptionRow, payload: PushPayload): Promise<PushResult>;
}

export interface ReminderStore {
  loadEnabledUsers(): Promise<ReminderUser[]>;
  loadSubscriptions(userIds: string[]): Promise<SubscriptionRow[]>;
  /** Users with hours registered, as `${userId}|${date}` keys. */
  loadRegistered(userIds: string[], dates: string[]): Promise<Set<string>>;
  loadLog(userIds: string[], dates: string[]): Promise<Map<string, ReminderLogEntry>>;
  /** Marks the reminder as sent. Must return false if another run claimed it first. */
  claim(reminder: PlannedReminder, now: Date): Promise<boolean>;
  /** Undoes a claim when nothing could be delivered, so the next run tries again. */
  release(reminder: PlannedReminder): Promise<void>;
  deleteSubscription(id: string): Promise<void>;
  pruneLog(beforeDate: string): Promise<void>;
}

export interface RunSummary {
  /** Users with reminders on and at least one registered device. */
  checked: number;
  /** Reminders that were due. */
  due: number;
  /** Notifications delivered to the push service. */
  sent: number;
  /** Due reminders where nothing could be delivered. */
  failed: number;
  /** Dead subscriptions that were removed. */
  removed: number;
}

export async function runReminders(
  store: ReminderStore,
  sender: PushSender,
  now = new Date(),
): Promise<RunSummary> {
  const summary: RunSummary = { checked: 0, due: 0, sent: 0, failed: 0, removed: 0 };

  const enabled = await store.loadEnabledUsers();
  if (!enabled.length) return summary;

  const subscriptions = await store.loadSubscriptions(enabled.map((u) => u.userId));
  const byUser = new Map<string, SubscriptionRow[]>();
  for (const sub of subscriptions) byUser.set(sub.user_id, [...(byUser.get(sub.user_id) ?? []), sub]);

  // A user without any registered device cannot be reached, so do not bother planning for them.
  const users = enabled.filter((u) => byUser.has(u.userId));
  summary.checked = users.length;
  if (!users.length) return summary;

  const userIds = users.map((u) => u.userId);
  const dates = [...new Set(users.map((u) => localMoment(now, u.timeZone).date))];
  const [registered, log] = await Promise.all([
    store.loadRegistered(userIds, dates),
    store.loadLog(userIds, dates),
  ]);

  const planned = planReminders({ now, users, registered, log });
  summary.due = planned.length;

  for (const reminder of planned) {
    if (!(await store.claim(reminder, now))) continue; // another run is already handling it
    const payload: PushPayload = {
      title: 'Timeregnskab',
      body: reminderText(reminder.kind),
      url: `/register?date=${reminder.date}`,
      tag: `timeregnskab-${reminder.date}-${reminder.number}`,
    };
    const delivered = await deliver(store, sender, byUser.get(reminder.userId) ?? [], payload, summary);
    if (delivered) summary.sent += delivered;
    else {
      summary.failed += 1;
      await store.release(reminder);
    }
  }

  await store.pruneLog(dateDaysAgo(now, 14));
  return summary;
}

/** Sends a test notification to every device of one user. */
export async function sendTestPush(
  store: ReminderStore,
  sender: PushSender,
  userId: string,
): Promise<{ devices: number; sent: number; removed: number }> {
  const subs = await store.loadSubscriptions([userId]);
  const summary: RunSummary = { checked: 1, due: 0, sent: 0, failed: 0, removed: 0 };
  summary.sent = await deliver(
    store,
    sender,
    subs,
    {
      title: 'Timeregnskab',
      body: 'Test: påmindelser virker på denne enhed.',
      url: '/settings',
      tag: 'timeregnskab-test',
    },
    summary,
  );
  return { devices: subs.length, sent: summary.sent, removed: summary.removed };
}

async function deliver(
  store: ReminderStore,
  sender: PushSender,
  subs: SubscriptionRow[],
  payload: PushPayload,
  summary: RunSummary,
): Promise<number> {
  let delivered = 0;
  for (const sub of subs) {
    const result = await sender.send(sub, payload);
    if (result === 'ok') delivered += 1;
    if (result === 'gone') {
      await store.deleteSubscription(sub.id);
      summary.removed += 1;
    }
  }
  return delivered;
}

function dateDaysAgo(now: Date, days: number): string {
  const d: LocalMoment = localMoment(new Date(now.getTime() - days * 86_400_000), 'UTC');
  return d.date;
}

export { logKey };
