import { create } from 'zustand';
import { useStore, useSave } from '../store';
import type { Project } from '../engine/types';

/** Copia automática: cada PERIODO escribe el proyecto en el mismo archivo elegido por el usuario (solo si ha cambiado desde la última copia). */
export const PERIODO_AUTOCOPIA_MS = 2 * 60 * 1000;

export interface OpcionesAuto { periodoMs: number; proyecto: () => unknown; escribir: (p: any) => Promise<void>; alEstado: (e: { ultimo: number | null; error: string }) => void }
/** Planificador puro (sin navegador), para poder probarlo. */
export function crearAutoCopia(o: OpcionesAuto) {
  let ult: unknown = null, timer: ReturnType<typeof setInterval> | null = null, ocupado = false;
  const tick = async (forzar = false) => {
    if (ocupado) return; const p = o.proyecto(); if (!forzar && p === ult) return;
    ocupado = true;
    try { await o.escribir(p); ult = p; o.alEstado({ ultimo: Date.now(), error: '' }); }
    catch (e: any) { o.alEstado({ ultimo: null, error: e?.message || String(e) }); }
    finally { ocupado = false; }
  };
  return {
    arrancar() { this.parar(); void tick(true); timer = setInterval(() => void tick(), o.periodoMs); },
    parar() { if (timer) clearInterval(timer); timer = null; },
    ahora: () => tick(true),
  };
}

const w: any = typeof window !== 'undefined' ? window : {};
export const hayAutoCopia = () => typeof w.showSaveFilePicker === 'function';
const FILETYPES = [{ description: 'Copia automática HVAC (.json)', accept: { 'application/json': ['.json'] } }];
const LS = 'hvac.autoCopia';

// El handle del archivo se conserva en IndexedDB para retomar la copia al reabrir la aplicación (Chrome pide confirmar el permiso con un clic).
const idb = () => new Promise<IDBDatabase>((ok, ko) => { const r = indexedDB.open('hvac-auto', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const idbPon = async (v: any) => { const d = await idb(); await new Promise<void>((ok, ko) => { const t = d.transaction('h', 'readwrite'); t.objectStore('h').put(v, 'archivo'); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); };
const idbLee = async () => { const d = await idb(); return new Promise<any>((ok, ko) => { const r = d.transaction('h').objectStore('h').get('archivo'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); };

export const useAuto = create<{ activo: boolean; pendiente: boolean; nombre: string; ultimo: number | null; error: string }>(() => ({ activo: false, pendiente: false, nombre: '', ultimo: null, error: '' }));

let handle: any = null; let motor: ReturnType<typeof crearAutoCopia> | null = null;
const escribir = async (p: Project) => {
  const text = JSON.stringify({ app: 'HVAC', version: 1, tipo: 'backup', auto: true, savedAt: new Date().toISOString(), project: p }, null, 2);
  const ws = await handle.createWritable(); await ws.write(text); await ws.close();
  if (useStore.getState().project === p) useSave.getState().markFile(p);
};
const empezar = () => {
  motor?.parar();
  motor = crearAutoCopia({ periodoMs: PERIODO_AUTOCOPIA_MS, proyecto: () => useStore.getState().project, escribir, alEstado: e => useAuto.setState(s => ({ ultimo: e.ultimo ?? s.ultimo, error: e.error })) });
  useAuto.setState({ activo: true, pendiente: false, nombre: handle.name, error: '' }); motor.arrancar();
};
const slug = (s: string) => s.replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '');

/** Pide el archivo (una vez) y empieza a copiar cada 2 minutos. */
export async function activarAuto(): Promise<void> {
  const p = useStore.getState().project;
  try {
    handle = await w.showSaveFilePicker({ suggestedName: `HVAC_AUTOCOPIA_${slug(p.design.codigo || p.design.nombre || 'proyecto')}.json`, types: FILETYPES });
    await idbPon(handle); try { localStorage.setItem(LS, '1'); } catch { /* */ } empezar();
  } catch (e: any) { if (e?.name !== 'AbortError') useAuto.setState({ error: e?.message || String(e) }); }
}
/** Tras reabrir la aplicación: retoma la copia si el navegador conserva el permiso; si no, queda pendiente de un clic. */
export async function retomarAuto(pedirPermiso = false): Promise<void> {
  try {
    if (!hayAutoCopia() || localStorage.getItem(LS) !== '1') return;
    handle = handle ?? (await idbLee()); if (!handle) return;
    let perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted' && pedirPermiso) perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm === 'granted') empezar(); else useAuto.setState({ pendiente: true, nombre: handle.name });
  } catch { /* sin handle válido */ }
}
export function desactivarAuto() { motor?.parar(); motor = null; try { localStorage.removeItem(LS); } catch { /* */ } useAuto.setState({ activo: false, pendiente: false, nombre: '' }); }
