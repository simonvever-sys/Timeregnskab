import { Check, RefreshCw } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  applyUpdate,
  consumeJustUpdated,
  isUpdateReady,
  subscribeToUpdates,
} from '../services/updateService';
import '../styles/pwa.css';

/** "Ny version klar" with an Opdatér button, and a short "Appen er opdateret" after the reload. */
export function UpdateBanner() {
  const ready = useSyncExternalStore(subscribeToUpdates, isUpdateReady);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [justUpdated, setJustUpdated] = useState(false);

  useEffect(() => {
    if (!consumeJustUpdated()) return;
    setJustUpdated(true);
    const id = window.setTimeout(() => setJustUpdated(false), 6000);
    return () => window.clearTimeout(id);
  }, []);

  if (justUpdated)
    return (
      <div className="update-banner update-banner--done" role="status">
        <Check size={18} aria-hidden="true" />
        <p>Appen er opdateret til den nyeste version.</p>
      </div>
    );

  if (!ready || dismissed) return null;
  return (
    <div className="update-banner" role="status">
      <RefreshCw size={18} aria-hidden="true" />
      <p>Der er en ny version af appen.</p>
      <button
        type="button"
        className="update-banner__action"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void applyUpdate();
        }}
      >
        {busy ? 'Opdaterer…' : 'Opdatér'}
      </button>
      <button type="button" className="update-banner__later" onClick={() => setDismissed(true)}>
        Senere
      </button>
    </div>
  );
}
