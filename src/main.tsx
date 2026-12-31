import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './lib/i18n';
import { isDesktop } from './platform';
import './styles.css';

if (isDesktop) document.documentElement.classList.add('platform-desktop');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);

// Register the offline app shell for production web builds (and preview servers).
// The desktop shell loads packaged views:// assets and has no service worker.
if (!isDesktop && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => {
      console.warn('Offline support could not be enabled.', error);
    });
  });
}
