import { create } from 'zustand';

/** Navegación entre módulos (permite saltar desde el informe de incumplimientos a una línea concreta). */
interface N { module: string; tab2: string; setModule: (m: string) => void; setTab2: (t: string) => void; goto: (module: string, tab2?: string) => void }
export const useNav = create<N>(set => ({
  module: '1', tab2: 'ducts',
  setModule: module => set({ module }), setTab2: tab2 => set({ tab2 }),
  goto: (module, tab2) => set(s => ({ module, tab2: tab2 ?? s.tab2 })),
}));
// Solo para herramientas de verificación (scripts/miniaturas.mjs, pruebas Playwright).
if (typeof window !== 'undefined') (window as unknown as { __nav?: typeof useNav }).__nav = useNav;
