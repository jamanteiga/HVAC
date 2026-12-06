import { create } from 'zustand';
// Conjunto de componentes (suma de masas). Se guarda en el navegador de este equipo.
export interface ItemConj { id: string; nombre: string; masa: number; cant: number }
const K = 'hvac.m6.conj';
const leer = (): ItemConj[] => { try { const j = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(j) ? j.filter(x => x && typeof x.masa === 'number') : []; } catch { return []; } };
const guardar = (i: ItemConj[]) => { try { localStorage.setItem(K, JSON.stringify(i)); } catch { /* */ } };
interface S { items: ItemConj[]; add: (nombre: string, masa: number) => void; set: (id: string, p: Partial<ItemConj>) => void; del: (id: string) => void; clear: () => void }
export const useConj = create<S>((set, get) => {
  const up = (items: ItemConj[]) => { set({ items }); guardar(items); };
  return {
    items: leer(),
    add: (nombre, masa) => up([...get().items, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nombre, masa, cant: 1 }]),
    set: (id, p) => up(get().items.map(x => x.id === id ? { ...x, ...p } : x)),
    del: id => up(get().items.filter(x => x.id !== id)),
    clear: () => up([]),
  };
});
