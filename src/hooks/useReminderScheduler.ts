import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { hasActivePush, syncPushSubscription } from '../services/pushService';
import { getTodayEntry } from '../services/timeEntryService';
import { getReminderSettings } from '../services/notificationService';
import { reminderDecision } from '../services/reminderPlanner';
import type { ReminderSettings } from '../types';
import { toLocalDateString } from '../utils/date';

const CHECK_INTERVAL_MS = 60_000;
const SETTINGS_TTL_MS = 5 * 60_000;

const countKey = (date: string, userId: string) => `timeregnskab:reminders:${userId}:${date}`;
const lastSentKey = (date: string, userId: string) => `timeregnskab:reminders:last:${userId}:${date}`;

function readLastSent(date: string, userId: string): Date | null {
  const value = Number(localStorage.getItem(lastSentKey(date, userId)));
  return value > 0 ? new Date(value) : null;
}

export function useReminderScheduler() {
  const { user, profile } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !profile) return;
    let cancelled = false;
    let cachedSettings: { value: ReminderSettings; fetchedAt: number } | null = null;
    let registeredDate: string | null = null;
    let pushActive: { value: boolean; checkedAt: number } | null = null;

    // With a push subscription the server sends the reminders, so this device must not send a second one.
    const serverHandlesReminders = async () => {
      if (pushActive && Date.now() - pushActive.checkedAt < SETTINGS_TTL_MS) return pushActive.value;
      const value = await hasActivePush();
      pushActive = { value, checkedAt: Date.now() };
      return value;
    };
    void syncPushSubscription(userId).catch(() => undefined);

    const loadSettings = async () => {
      if (cachedSettings && Date.now() - cachedSettings.fetchedAt < SETTINGS_TTL_MS)
        return cachedSettings.value;
      const value = await getReminderSettings(userId);
      cachedSettings = { value, fetchedAt: Date.now() };
      return value;
    };

    const check = async () => {
      if (cancelled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const now = new Date();
      const date = toLocalDateString(now);
      if (registeredDate === date) return;
      try {
        if (await serverHandlesReminders()) return;
        const settings = await loadSettings();
        const sent = Number(localStorage.getItem(countKey(date, userId)) || 0);
        const lastSentAt = readLastSent(date, userId);
        // Cheap, offline check first: only ask the database when a reminder is actually due.
        if (!reminderDecision(now, profile, settings, false, sent, lastSentAt).shouldNotify) return;
        const entry = await getTodayEntry(userId, date);
        if (cancelled) return;
        if (entry) {
          registeredDate = date;
          return;
        }
        const decision = reminderDecision(now, profile, settings, false, sent, lastSentAt);
        if (!decision.shouldNotify) return;
        const title = 'Timeregnskab';
        const body =
          decision.kind === 'first'
            ? 'Husk at registrere dine timer'
            : 'Du mangler stadig at registrere dine timer';
        const data = { url: `/register?date=${date}` };
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.ready;
          await registration.showNotification(title, {
            body,
            data,
            tag: `timeregnskab-${date}-${decision.number}`,
          });
        } else {
          const notification = new Notification(title, { body });
          notification.onclick = () => {
            window.location.href = data.url;
          };
        }
        localStorage.setItem(countKey(date, userId), String(decision.number));
        localStorage.setItem(lastSentKey(date, userId), String(Date.now()));
      } catch (error) {
        console.error('[Timeregnskab] Reminder check failed', error);
      }
    };

    void check();
    const interval = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [userId, profile]);
}
