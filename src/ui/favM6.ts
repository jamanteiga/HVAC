import { create } from 'zustand';
// Favoritos y recientes del módulo 6 (se guardan en el navegador, solo en este equipo).
const K = 'hvac.m6.fav';
const leer = (): { fav: string[]; rec: string[] } => { try { const j = JSON.parse(localStorage.getItem(K) || '{}'); return { fav: Array.isArray(j.fav) ? j.fav : [], rec: Array.isArray(j.rec) ? j.rec : [] }; } catch { return { fav: [], rec: [] }; } };
const guardar = (s: { fav: string[]; rec: string[] }) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { /* sin almacenamiento */ } };
interface F { fav: string[]; rec: string[]; toggle: (sub: string) => void; visto: (sub: string) => void }
export const useFavM6 = create<F>((set, get) => ({
  ...leer(),
  toggle: sub => { const f = get().fav; const fav = f.includes(sub) ? f.filter(x => x !== sub) : [...f, sub]; set({ fav }); guardar({ fav, rec: get().rec }); },
  visto: sub => { const r = get().rec; if (r[0] === sub) return; const rec = [sub, ...r.filter(x => x !== sub)].slice(0, 8); set({ rec }); guardar({ fav: get().fav, rec }); },
}));
