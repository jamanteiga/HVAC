import { create } from 'zustand';
import type { Escena } from '../engine/escena3d';
// Fichas añadidas al montaje 3D (solo en memoria durante la sesión).
export interface ItemM { id: string; titulo: string; escena: Escena; giro: boolean; modo: 'cara' | 'seguido'; sep: number }
interface S { items: ItemM[]; add: (titulo: string, escena: Escena) => void; set: (id: string, p: Partial<ItemM>) => void; del: (id: string) => void; mover: (id: string, d: -1 | 1) => void; clear: () => void }
export const useMontaje = create<S>(set => ({
  items: [],
  add: (titulo, escena) => set(s => ({ items: [...s.items, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), titulo, escena, giro: s.items.length > 0 && s.items.length % 2 === 1, modo: 'cara', sep: 0 }] })),
  set: (id, p) => set(s => ({ items: s.items.map(x => x.id === id ? { ...x, ...p } : x) })),
  del: id => set(s => ({ items: s.items.filter(x => x.id !== id) })),
  mover: (id, d) => set(s => { const i = s.items.findIndex(x => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= s.items.length) return s; const a = [...s.items]; [a[i], a[j]] = [a[j], a[i]]; return { items: a }; }),
  clear: () => set({ items: [] }),
}));
