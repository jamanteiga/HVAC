import { create } from 'zustand';

/** Navegación entre módulos (permite saltar desde el informe de incumplimientos a una línea concreta). */
interface N { module: string; tab2: string; setModule: (m: string) => void; setTab2: (t: string) => void; goto: (module: string, tab2?: string) => void }
const KEY = 'hvac.nav';
const ini = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v.module === 'string' && typeof v.tab2 === 'string') return v as { module: string; tab2: string }; } catch { /* sin almacenamiento */ } return { module: '1', tab2: 'ducts' }; })();
export const useNav = create<N>(set => ({
  module: ini.module, tab2: ini.tab2,
  setModule: module => set({ module }), setTab2: tab2 => set({ tab2 }),
  goto: (module, tab2) => set(s => ({ module, tab2: tab2 ?? s.tab2 })),
}));
// Al recargar (F5 / Ctrl+F5) se vuelve al mismo apartado.
useNav.subscribe(s => { try { localStorage.setItem(KEY, JSON.stringify({ module: s.module, tab2: s.tab2 })); } catch { /* sin almacenamiento */ } });
// Solo para herramientas de verificación (scripts/miniaturas.mjs, pruebas Playwright).
if (typeof window !== 'undefined') (window as unknown as { __nav?: typeof useNav }).__nav = useNav;
