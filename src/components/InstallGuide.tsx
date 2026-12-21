import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { detectNotificationBasics } from '../services/notificationDiagnostics';
import '../styles/pwa.css';

const DISMISS_KEY = 'timeregnskab:install-hint-dismissed';

function isIOS(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/** A single quiet line, shown only when installing is actually possible and the app is not installed yet. */
export function InstallGuide() {
  const { canInstall, install } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(wasDismissed);
  if (dismissed || detectNotificationBasics().standalone) return null;
  const ios = isIOS();
  if (!canInstall && !ios) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* Storage can be unavailable. */
    }
    setDismissed(true);
  };

  return (
    <aside className="install-hint" aria-label="Installer appen">
      <Download size={18} aria-hidden="true" />
      <p>
        {canInstall
          ? 'Installer Timeregnskab på din startskærm for hurtig adgang.'
          : 'Installer appen: tryk på Del-ikonet i Safari, og vælg Føj til hjemmeskærm. Så virker påmindelser også.'}
      </p>
      {canInstall && (
        <button type="button" className="quiet-button" onClick={install}>
          Installer
        </button>
      )}
      <button type="button" className="icon-button" aria-label="Skjul" onClick={dismiss}>
        <X size={18} />
      </button>
    </aside>
  );
}
