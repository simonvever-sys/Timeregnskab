import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import App from './App';
import { applyAppearance, readAppearance } from './utils/appearance';
import { registerSW } from 'virtual:pwa-register';
applyAppearance(readAppearance() ?? { theme: 'system', accentColor: '#4f46e5' });
registerSW({ immediate: true });
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
