import { create } from 'zustand';

/** Navegación entre módulos (permite saltar desde el informe de incumplimientos a una línea concreta). */
interface N { module: string; tab2: string; setModule: (m: string) => void; setTab2: (t: string) => void; goto: (module: string, tab2?: string) => void; atras: () => boolean; adelante: () => boolean }
const KEY = 'hvac.nav';
const ini = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v.module === 'string' && typeof v.tab2 === 'string') return v as { module: string; tab2: string }; } catch { /* sin almacenamiento */ } return { module: '1', tab2: 'ducts' }; })();
export const useNav = create<N>(set => ({
  module: ini.module, tab2: ini.tab2,
  setModule: module => set({ module }), setTab2: tab2 => set({ tab2 }),
  goto: (module, tab2) => set(s => ({ module, tab2: tab2 ?? s.tab2 })),
  atras: () => irHist(-1), adelante: () => irHist(1),
}));

/** Historial de apartados visitados: Mayús + ← vuelve al anterior y Mayús + → avanza (como «atrás» y «adelante»). */
const hist: { module: string; tab2: string }[] = [{ module: ini.module, tab2: ini.tab2 }]; let pos = 0, enHist = false;
function irHist(d: number): boolean {
  const n = pos + d; if (n < 0 || n >= hist.length) return false;
  pos = n; enHist = true; try { useNav.setState({ module: hist[n].module, tab2: hist[n].tab2 }); } finally { enHist = false; } return true;
}
useNav.subscribe(s => {
  if (enHist) return; const u = hist[pos]; if (u && u.module === s.module && u.tab2 === s.tab2) return;
  hist.splice(pos + 1); hist.push({ module: s.module, tab2: s.tab2 }); if (hist.length > 100) hist.shift(); pos = hist.length - 1;
});
// Al recargar (F5 / Ctrl+F5) se vuelve al mismo apartado.
useNav.subscribe(s => { try { localStorage.setItem(KEY, JSON.stringify({ module: s.module, tab2: s.tab2 })); } catch { /* sin almacenamiento */ } });
// Solo para herramientas de verificación (scripts/miniaturas.mjs, pruebas Playwright).
if (typeof window !== 'undefined') (window as unknown as { __nav?: typeof useNav }).__nav = useNav;
