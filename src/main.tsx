import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import App from './App';
import { applyAppearance, readAppearance } from './utils/appearance';
import { initUpdates } from './services/updateService';
applyAppearance(readAppearance() ?? { theme: 'system', accentColor: '#4f46e5' });
initUpdates();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
