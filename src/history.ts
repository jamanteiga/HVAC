import { create } from 'zustand';
import { useStore } from './store';
import { Project } from './engine/types';

/** Historial deshacer/rehacer del proyecto. Los cambios seguidos en menos de 700 ms se agrupan en un solo paso. */
const MAX = 100, AGRUPAR_MS = 700;
let past: Project[] = [], future: Project[] = [], cur: Project = useStore.getState().project, last = 0, skip = false;
export const useHist = create<{ canUndo: boolean; canRedo: boolean }>(() => ({ canUndo: false, canRedo: false }));
const sync = () => useHist.setState({ canUndo: past.length > 0, canRedo: future.length > 0 });

useStore.subscribe(s => {
  if (s.project === cur) return;
  if (skip) { cur = s.project; skip = false; return; }
  const now = Date.now();
  if (now - last > AGRUPAR_MS || past.length === 0) { past.push(cur); if (past.length > MAX) past.shift(); }
  last = now; cur = s.project; future = []; sync();
});

export function undo() {
  const prev = past.pop(); if (!prev) return;
  future.push(cur); skip = true; useStore.getState().setProject(prev); cur = prev; last = 0; sync();
}
export function redo() {
  const next = future.pop(); if (!next) return;
  past.push(cur); skip = true; useStore.getState().setProject(next); cur = next; last = 0; sync();
}
