import { create } from 'zustand';
import { useStore, useSave } from '../store';
import type { Project } from '../engine/types';
import { textoSesion } from './file';

/** Copia automática: cada PERIODO guarda una sesión de Ductos (igual que «Guardar sesión») en la carpeta elegida, con nombre NOMBRE_PROYECTO_CALCULOS_CONDUCTOS_EXCEL_AAAA-MM-DD-HH-MM.json (solo si ha cambiado desde la última copia). */
export const MINUTOS_AUTOCOPIA = [2, 5, 10, 15, 20, 30, 60] as const;
const LSMIN = 'hvac.autoCopia.min';
export const leerMinutos = (): number => { try { const n = Number(localStorage.getItem(LSMIN)); return (MINUTOS_AUTOCOPIA as readonly number[]).includes(n) ? n : 2; } catch { return 2; } };

export interface OpcionesAuto { periodoMs: number; proyecto: () => unknown; escribir: (p: any) => Promise<void>; alEstado: (e: { ultimo: number | null; error: string }) => void }
/** Planificador puro (sin navegador), para poder probarlo. */
export function crearAutoCopia(o: OpcionesAuto) {
  let ult: unknown = null, timer: ReturnType<typeof setInterval> | null = null, ocupado = false, periodo = o.periodoMs;
  const tick = async (forzar = false) => {
    if (ocupado) return; const p = o.proyecto(); if (!forzar && p === ult) return;
    ocupado = true;
    try { await o.escribir(p); ult = p; o.alEstado({ ultimo: Date.now(), error: '' }); }
    catch (e: any) { o.alEstado({ ultimo: null, error: e?.message || String(e) }); }
    finally { ocupado = false; }
  };
  return {
    arrancar() { this.parar(); void tick(true); timer = setInterval(() => void tick(), periodo); },
    /** Cambia el intervalo sin escribir en ese momento (si estaba en marcha, reinicia la cuenta). */
    cambiarPeriodo(ms: number) { periodo = ms; if (timer) { clearInterval(timer); timer = setInterval(() => void tick(), periodo); } },
    parar() { if (timer) clearInterval(timer); timer = null; },
    ahora: () => tick(true),
  };
}

const w: any = typeof window !== 'undefined' ? window : {};
const slug = (s: string) => s.replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '');
const d2 = (n: number) => String(n).padStart(2, '0');
/** NOMBRE_PROYECTO_CALCULOS_CONDUCTOS_EXCEL_AAAA-MM-DD-HH-MM.json */
export function nombreAutoCopia(p: Project, f = new Date()) {
  const nombre = slug(p.design.nombre || p.design.codigo || 'PROYECTO') || 'PROYECTO';
  return `${nombre}_CALCULOS_CONDUCTOS_EXCEL_${f.getFullYear()}-${d2(f.getMonth() + 1)}-${d2(f.getDate())}-${d2(f.getHours())}-${d2(f.getMinutes())}.json`;
}
export const hayAutoCopia = () => typeof w.showDirectoryPicker === 'function';
const LS = 'hvac.autoCopia';

// El handle del archivo se conserva en IndexedDB para retomar la copia al reabrir la aplicación (Chrome pide confirmar el permiso con un clic).
const idb = () => new Promise<IDBDatabase>((ok, ko) => { const r = indexedDB.open('hvac-auto', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const idbPon = async (v: any) => { const d = await idb(); await new Promise<void>((ok, ko) => { const t = d.transaction('h', 'readwrite'); t.objectStore('h').put(v, 'archivo'); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); };
const idbLee = async () => { const d = await idb(); return new Promise<any>((ok, ko) => { const r = d.transaction('h').objectStore('h').get('archivo'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); };

export const useAuto = create<{ minutos: number; activo: boolean; pendiente: boolean; nombre: string; ultimo: number | null; error: string }>(() => ({ minutos: leerMinutos(), activo: false, pendiente: false, nombre: '', ultimo: null, error: '' }));

let handle: any = null; let motor: ReturnType<typeof crearAutoCopia> | null = null;
const escribir = async (p: Project) => {
  const fh = await handle.getFileHandle(nombreAutoCopia(p), { create: true });
  const ws = await fh.createWritable(); await ws.write(textoSesion(p)); await ws.close();
  if (useStore.getState().project === p) useSave.getState().markFile(p);
};
const empezar = () => {
  motor?.parar();
  motor = crearAutoCopia({ periodoMs: useAuto.getState().minutos * 60 * 1000, proyecto: () => useStore.getState().project, escribir, alEstado: e => useAuto.setState(s => ({ ultimo: e.ultimo ?? s.ultimo, error: e.error })) });
  useAuto.setState({ activo: true, pendiente: false, nombre: handle.name, error: '' }); motor.arrancar();
};

/** Pide la carpeta (una vez) y empieza a copiar cada 2 minutos. */
export async function activarAuto(): Promise<void> {
  try {
    handle = await w.showDirectoryPicker({ mode: 'readwrite' });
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

/** Intervalo de guardado en minutos (2, 5, 10, 15, 20, 30 o 60); se recuerda y se aplica al instante si la copia está en marcha. */
export function fijarMinutos(m: number) {
  if (!(MINUTOS_AUTOCOPIA as readonly number[]).includes(m)) return;
  try { localStorage.setItem(LSMIN, String(m)); } catch { /* */ }
  useAuto.setState({ minutos: m }); motor?.cambiarPeriodo(m * 60 * 1000);
}
