import { BellRing, Check, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getPushState,
  sendTestPush,
  subscribeToPush,
  unsubscribeFromPush,
  type PushState,
} from '../services/pushService';

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const STATE_TEXT: Record<PushState, string> = {
  unsupported: 'Denne browser understøtter ikke push-notifikationer.',
  unconfigured: 'Push er ikke sat op endnu. Følg docs/push-setup.md.',
  denied: 'Notifikationer er blokeret i browseren. Tillad dem i indstillingerne for siden.',
  inactive: 'Slået fra på denne enhed. Påmindelser kommer kun, mens appen er åben.',
  active: 'Slået til. Du får påmindelser, også når appen er lukket.',
};

/** Switch for push notifications on this device, plus a test button. */
export function PushDevice({ userId }: { userId: string }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(
    () =>
      getPushState()
        .then(setState)
        .catch(() => setState('unsupported')),
    [],
  );
  useEffect(() => void refresh(), [refresh]);

  async function toggle() {
    setBusy(true);
    setMessage('');
    try {
      if (state === 'active') await unsubscribeFromPush(userId);
      else await subscribeToPush(userId);
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  async function test() {
    setBusy(true);
    setMessage('');
    try {
      const result = await sendTestPush();
      setMessage(
        result.sent > 0
          ? 'Testnotifikation sendt. Den kommer om et øjeblik.'
          : 'Ingen enheder at sende til. Slå push til først.',
      );
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const canToggle = state === 'active' || state === 'inactive' || state === 'denied';
  return (
    <div className="push-device">
      <div className="switch-row">
        <span id="push-switch-label">Push på denne enhed</span>
        <button
          type="button"
          className={state === 'active' ? 'switch is-on' : 'switch'}
          role="switch"
          aria-checked={state === 'active'}
          aria-labelledby="push-switch-label"
          disabled={busy || !canToggle}
          onClick={() => void toggle()}
        >
          <span />
        </button>
      </div>
      <p className={state === 'active' ? 'permission-status is-ok' : 'permission-status'}>
        {state === 'active' ? (
          <Check size={16} aria-hidden="true" />
        ) : (
          <TriangleAlert size={16} aria-hidden="true" />
        )}
        {state ? STATE_TEXT[state] : 'Kontrollerer push…'}
      </p>
      {isIos() && !isStandalone() && (
        <p className="field-hint">
          På iPhone virker push kun, når appen er lagt på hjemmeskærmen (Del → Føj til hjemmeskærm) og åbnes
          derfra.
        </p>
      )}
      {state === 'active' && (
        <button type="button" className="secondary-button" disabled={busy} onClick={() => void test()}>
          <BellRing size={17} aria-hidden="true" /> Send testnotifikation
        </button>
      )}
      {message && (
        <p className="field-hint" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
