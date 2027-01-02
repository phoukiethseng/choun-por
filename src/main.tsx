import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './lib/i18n';
import { isAndroid, isDesktop } from './platform';
import { installAndroidBackHandler } from './lib/backButton';
import { installSliderThumbGuard } from './lib/sliderThumbGuard';
import { installOverlayScrollbars } from './lib/overlayScrollbar';
import './styles.css';
import './cinema.css';
import './shells/mobile/mobile.css';

if (isDesktop) document.documentElement.classList.add('platform-desktop');
if (isAndroid) void installAndroidBackHandler();
installSliderThumbGuard();
installOverlayScrollbars();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);

// Register the offline app shell for production web builds (and preview servers).
if (!isAndroid && !isDesktop && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => {
      console.warn('Offline support could not be enabled.', error);
    });
  });
}
