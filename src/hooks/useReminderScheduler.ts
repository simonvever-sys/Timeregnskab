import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTodayEntry } from '../services/timeEntryService';
import { getReminderSettings } from '../services/notificationService';
import { reminderDecision } from '../services/reminderPlanner';
import { toLocalDateString } from '../utils/date';

const countKey = (date: string, userId: string) => `timeregnskab:reminders:${userId}:${date}`;

export function useReminderScheduler() {
  const { user, profile } = useAuth();
  useEffect(() => {
    if (!user || !profile) return;
    let cancelled = false;
    const check = async () => {
      if (cancelled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      try {
        const settings = await getReminderSettings(user.id);
        const date = toLocalDateString();
        const sent = Number(localStorage.getItem(countKey(date, user.id)) || 0);
        const entry = await getTodayEntry(user.id, date);
        const decision = reminderDecision(new Date(), profile, settings, Boolean(entry), sent);
        if (!decision.shouldNotify) return;
        const title = 'Timeregnskab';
        const body = decision.kind === 'first' ? 'Husk at registrere dine timer' : 'Du mangler stadig at registrere dine timer';
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.ready;
          await registration.showNotification(title, { body, data: { url: `/register?date=${date}` }, tag: `timeregnskab-${date}-${decision.number}` });
        } else {
          const notification = new Notification(title, { body });
          notification.onclick = () => { window.location.href = `/register?date=${date}`; };
        }
        localStorage.setItem(countKey(date, user.id), String(decision.number));
      } catch (error) { console.error('[Timeregnskab] Reminder check failed', error); }
    };
    void check();
    const interval = window.setInterval(() => void check(), 60_000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [user, profile]);
}
