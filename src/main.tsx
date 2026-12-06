import { createRoot } from 'react-dom/client';
import App from './App';
import { instalarTraductor } from './i18n';
instalarTraductor();
createRoot(document.getElementById('root')!).render(<App />);
// Caché sin conexión (solo en la versión publicada; en desarrollo estorbaría).
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* sin service worker: la app funciona igual */ }); });
