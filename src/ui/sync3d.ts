import { filasValidas } from '../io/validar';
import * as St from '../store';
import { useStore, guardaAhora } from '../store';

/** ¿Esta pestaña es el visor 3D independiente (se abre con #visor3d)? */
/** Pestaña «Ver ficha»: #ficha=<apartado>&d=Ø&a=…&b=… abre el apartado de Componentes con las medidas del componente (no guarda nada en el proyecto) */
export const ES_FICHA = typeof location !== 'undefined' && location.hash.startsWith('#ficha=');
export const FICHA_PARAMS = (() => { if (!ES_FICHA) return null; const q = new URLSearchParams(location.hash.slice(1)); return { sub: q.get('ficha') ?? '', d: q.get('d') ?? '', a: q.get('a') ?? '', b: q.get('b') ?? '' }; })();
export const ES_VISOR = typeof location !== 'undefined' && location.hash === '#visor3d';
const NOMBRE = 'hvac-ductos3d';
let esperandoDatos = ES_VISOR; // el visor, al abrirse, no envía su tabla (aún vacía o antigua) hasta recibir la de la principal
let canal: BroadcastChannel | null = null, remoto = false, ultima: unknown = null, ultSel: string | null = null;

/** Sincroniza la tabla de Ductos 3D entre pestañas del mismo navegador: cada cambio local se envía a las demás, que lo aplican sin reenviarlo. */
export function iniciarSync3d() {
  if (typeof BroadcastChannel === 'undefined' || canal) return;
  if (ES_VISOR) window.setTimeout(() => { esperandoDatos = false; ultima = useStore.getState().project.ducts3d; }, 1500);
  const c = canal = new BroadcastChannel(NOMBRE); ultima = useStore.getState().project.ducts3d; ultSel = useStore.getState().selected.ducts3d;
  useStore.subscribe(s => { const sl = s.selected.ducts3d; if (sl !== ultSel) { ultSel = sl; if (!remoto) c.postMessage({ t: 'sel', uid: sl }); } const r = s.project.ducts3d; if (r === ultima) return; ultima = r; if (!remoto && !esperandoDatos) c.postMessage({ t: 'rows', rows: r }); });
  c.onmessage = e => {
    const m = e.data as { t: string; rows?: any[]; uid?: string | null; ok?: boolean; n?: number };
    if (m.t === 'rows' && m.rows && filasValidas(m.rows)) { esperandoDatos = false; remoto = true; try { useStore.getState().replaceRows('ducts3d', m.rows); } finally { remoto = false; ultima = useStore.getState().project.ducts3d; } }
    else if (m.t === 'sel') { remoto = true; try { useStore.getState().setSelected('ducts3d', m.uid ?? null); } finally { remoto = false; ultSel = useStore.getState().selected.ducts3d; } }
    else if (m.t === 'guardar' && !ES_VISOR && m.rows && filasValidas(m.rows)) { remoto = true; try { useStore.getState().replaceRows('ducts3d', m.rows); } finally { remoto = false; ultima = useStore.getState().project.ducts3d; } c.postMessage({ t: 'guardado', ok: guardaAhora(), n: m.rows!.length }); }
    else if (m.t === 'insertar' && ES_VISOR && (m as { sub?: string }).sub) { const f = alInsertar; f?.((m as unknown as { sub: string }).sub, (m as unknown as { cfg?: unknown }).cfg); }
    else if (m.t === 'guardado') { const f = esperaG; esperaG = null; f?.(m as unknown as { ok: boolean; n: number }); }
    else if (m.t === 'pedir' && !ES_VISOR) { c.postMessage({ t: 'rows', rows: useStore.getState().project.ducts3d }); c.postMessage({ t: 'sel', uid: useStore.getState().selected.ducts3d }); }
  };
}
let alInsertar: ((sub: string, cfg?: unknown) => void) | null = null;
/** El visor registra qué hacer cuando una ficha del apartado 7 le envía una pieza para insertar. */
export function alRecibirInsertar3d(f: ((sub: string, cfg?: unknown) => void) | null) { iniciarSync3d(); alInsertar = f; }
/** Desde una ficha: abre (o reutiliza) el visor 3D y le envía la pieza para que el usuario la coloque con un clic. */
export function enviarInsertar3d(sub: string, cfg?: unknown): boolean {
  const ok = abrirVisor3dPestana(); const env = () => canal?.postMessage({ t: 'insertar', sub, cfg });
  env(); window.setTimeout(env, 1500); return ok;
}
let esperaG: ((r: { ok: boolean; n: number }) => void) | null = null;
/** Guarda la estructura de ductos en la tabla «Ductos 3D» del proyecto (y en el almacenamiento local). En la pestaña del visor la guarda la pestaña principal. */
export function guardarEstructura3d(): Promise<string> {
  iniciarSync3d(); const rows = (useStore.getState().project.ducts3d ?? []) as unknown[];
  if (!ES_VISOR) return Promise.resolve(guardaAhora() ? `Estructura guardada en Ductos 3D (${rows.length} tramos)` : 'No se pudo guardar (almacenamiento local no disponible)');
  return new Promise(res => {
    const t = setTimeout(() => { esperaG = null; res('La pestaña principal no responde: ábrela para guardar la estructura'); }, 2500);
    esperaG = r => { clearTimeout(t); res(r.ok ? `Estructura guardada en Ductos 3D (${r.n} tramos)` : 'La pestaña principal no pudo guardar'); };
    canal?.postMessage({ t: 'guardar', rows });
  });
}
/** La pestaña del visor pide a la principal los datos más recientes. */
export const pedirDatos3d = () => { iniciarSync3d(); if (St.VISOR_RESTAURADO) { esperandoDatos = false; canal?.postMessage({ t: 'rows', rows: useStore.getState().project.ducts3d }); return; } canal?.postMessage({ t: 'pedir' }); };
/** Abre (o reutiliza) la pestaña del visor. Devuelve false si el navegador bloqueó la ventana. */
export function abrirVisor3dPestana(): boolean { iniciarSync3d(); const w = window.open(location.href.split('#')[0] + '#visor3d', 'hvac-visor3d'); w?.focus(); return !!w; }
