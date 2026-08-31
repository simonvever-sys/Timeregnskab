import { Download } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import '../styles/pwa.css';
export function InstallGuide(){const{canInstall,install}=useInstallPrompt();const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);return <aside className="install-guide"><strong>Installer Timeregnskab</strong>{canInstall?<><p>Få hurtig adgang fra startskærmen.</p><button className="secondary-button" onClick={install}><Download size={16}/> Installer app</button></>:isIOS?<p>Tryk Del → Føj til hjemmeskærm i Safari.</p>:<p>Brug installationsikonet i browserens adresselinje, hvis det vises.</p>}</aside>}
