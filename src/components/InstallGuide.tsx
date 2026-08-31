import { Download } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import '../styles/pwa.css';

function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

export function InstallGuide() {
  const { canInstall, install } = useInstallPrompt();
  const ios = isIOS();
  return <aside className="install-guide"><strong>Installer Timeregnskab</strong>{canInstall ? <><p>Få hurtig adgang fra startskærmen.</p><button className="secondary-button" onClick={install}><Download size={16} /> Installer app</button></> : ios ? <p>iPhone/iPad: Åbn i Safari, tryk Del → Føj til hjemmeskærm.</p> : <p>Android: Åbn browsermenuen og vælg Installer app eller Føj til startskærm. Desktop: brug installationsikonet i adresselinjen, hvis det vises.</p>}</aside>;
}
