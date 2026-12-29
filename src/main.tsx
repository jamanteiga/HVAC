import { createRoot } from 'react-dom/client';
import App from './App';
import { lazy, Suspense } from 'react';
import { ES_VISOR, FICHA_PARAMS } from './ui/sync3d';
import { useStore } from './store';
import { instalarTraductor, cargarIdiomas, useLang } from './i18n';
import { instalaCalcCajas } from './ui/calcCajas';
if (FICHA_PARAMS) { const { d, a, b } = FICHA_PARAMS; useStore.setState(s => ({ project: { ...s.project, calc: { ...(s.project.calc ?? {}), 'm6.trab': { d, a, b, auto: true } } } })); document.title = 'Ficha del componente'; }
// El visor 3D (three.js y el editor 3D) solo se descarga cuando se abre en su pestaña propia
const VisorTab = lazy(() => import('./ui/VisorTab').then(m => ({ default: m.VisorTab })));
const arranca = () => { instalarTraductor(); instalaCalcCajas(); createRoot(document.getElementById('root')!).render(ES_VISOR ? <Suspense fallback={null}><VisorTab /></Suspense> : <App />); };
// En español no hace falta ningún diccionario; con otro idioma guardado se descargan antes de pintar (así no se ve un instante en español)
if (useLang.getState().lang !== 'es') void cargarIdiomas().then(arranca, arranca); else arranca();
// Caché sin conexión (solo en la versión publicada; en desarrollo estorbaría) y aviso cuando hay una versión nueva.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  const avisar = () => {
    (window as unknown as { __hvacNueva?: boolean }).__hvacNueva = true; window.dispatchEvent(new Event('hvac-nueva-version'));
    if (document.getElementById('aviso-version')) return;
    const d = document.createElement('div'); d.id = 'aviso-version'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:100000;background:#0f6cbd;color:#fff;padding:10px 14px;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.3);font:600 14px system-ui,sans-serif;display:flex;gap:12px;align-items:center;max-width:92vw';
    const t = document.createElement('span'); t.textContent = 'Hay una versión nueva de HVAC.';
    const b = document.createElement('button'); b.textContent = 'Actualizar'; b.style.cssText = 'background:#fff;color:#0f6cbd;border:0;border-radius:6px;padding:6px 12px;font:700 14px system-ui,sans-serif;cursor:pointer';
    b.onclick = () => document.querySelector<HTMLButtonElement>('[data-testid="btn-actualizar"]')?.click() ?? location.reload();
    const x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Cerrar'); x.style.cssText = 'background:transparent;color:#fff;border:0;font-size:16px;cursor:pointer'; x.onclick = () => d.remove();
    d.append(t, b, x); document.body.appendChild(d);
  };
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      // versión nueva instalada mientras la app está abierta
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) avisar(); }); });
      // comprueba al volver a la app (típico en la PWA del móvil) y cada hora
      const buscar = () => { void reg.update().catch(() => { /* sin conexión */ }); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') buscar(); }); setInterval(buscar, 3600_000);
    }).catch(() => { /* sin service worker: la app funciona igual */ });
  });
  // el nuevo service worker toma el control (skipWaiting + clients.claim): si ya había uno, la página abierta sigue con el código antiguo
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) avisar(); });
}
