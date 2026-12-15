// Marca de edición de los archivos .json: quién, cuándo y de qué versión parte cada guardado.
// Sirve para avisar, al abrir un archivo, de si es más nuevo, más antiguo o si hay conflicto con lo que tienes en pantalla.
import type { Project } from '../engine/types';

export interface Edicion { autor: string; rev: number; huella: string; base: string | null; savedAt: string }
interface Reg { rev: number; huella: string; autor: string; at: string }
export type Estado = 'igual' | 'nuevo' | 'antiguo' | 'conflicto' | 'distinta' | 'sinMarca' | 'otro';
export interface Analisis { estado: Estado; texto: string; preguntar: boolean }

const LS = (): Storage | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };
const kReg = (id: string) => `hvac.edicion.${id}`;
const leerReg = (id: string): Reg | null => { try { return JSON.parse(LS()?.getItem(kReg(id)) || 'null'); } catch { return null; } };
const escribirReg = (id: string, r: Reg) => { try { LS()?.setItem(kReg(id), JSON.stringify(r)); } catch { /* sin almacenamiento */ } };

/** JSON con las claves ordenadas, sin la fecha de modificación: dos proyectos con el mismo contenido dan la misma huella. */
const estable = (v: unknown): string => JSON.stringify(v, (k, x) => (k === 'updatedAt' ? undefined : x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : x));
export async function huella(p: Project): Promise<string> {
  const t = estable(p);
  try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24); }
  catch { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return 'f' + (h >>> 0).toString(16); }
}

export const getAutor = () => LS()?.getItem('hvac.autor') || '';
export const setAutor = (n: string) => { try { LS()?.setItem('hvac.autor', n.trim()); } catch { /* */ } };
/** Nombre de quien edita; lo pregunta una vez (se puede cambiar guardando otro con setAutor). */
export function pedirAutor(): string {
  let a = getAutor();
  if (!a && typeof window !== 'undefined' && typeof window.prompt === 'function') { a = (window.prompt('¿Quién eres? Tu nombre irá en la marca de edición del archivo (por ejemplo: José A.).', '') || '').trim(); if (a) setAutor(a); }
  return a || 'anónimo';
}

/** Marca de un guardado nuevo: sube la revisión y recuerda de qué versión parte. */
export async function marcaGuardado(p: Project, autor = pedirAutor()): Promise<Edicion> {
  const h = await huella(p), r = leerReg(p.id), e: Edicion = { autor, rev: (r?.rev ?? 0) + 1, huella: h, base: r?.huella ?? null, savedAt: new Date().toISOString() };
  escribirReg(p.id, { rev: e.rev, huella: h, autor, at: e.savedAt });
  return e;
}
/** Tras abrir un archivo: esa pasa a ser la versión de partida de los guardados siguientes. */
export async function registrarApertura(p: Project, e: Edicion | null) {
  const h = await huella(p), prev = leerReg(p.id);
  escribirReg(p.id, { rev: e?.rev ?? prev?.rev ?? 0, huella: h, autor: e?.autor ?? prev?.autor ?? '', at: e?.savedAt ?? new Date().toISOString() });
}
/** Lee la marca de edición de un texto .json (null si el archivo no la lleva). */
export function leerEdicion(texto: string): Edicion | null {
  try { const e = JSON.parse(texto)?.edicion; return e && typeof e.huella === 'string' && typeof e.rev === 'number' ? { autor: String(e.autor ?? ''), rev: e.rev, huella: e.huella, base: e.base ?? null, savedAt: String(e.savedAt ?? '') } : null; } catch { return null; }
}

const cuando = (s: string) => { const d = new Date(s); return isNaN(+d) ? '' : d.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }); };
const quien = (e: Edicion) => `${e.autor || 'anónimo'}${e.savedAt ? `, ${cuando(e.savedAt)}` : ''} (rev. ${e.rev})`;

/** Compara el archivo que se va a abrir con lo que hay en pantalla. */
export async function analizarImportacion(f: { project: Project; edicion: Edicion | null }, actual: Project): Promise<Analisis> {
  const e = f.edicion;
  if (f.project.id !== actual.id) return { estado: 'otro', texto: 'El archivo es de otro proyecto distinto del que tienes abierto.', preguntar: false };
  const c = await huella(actual), hF = await huella(f.project);
  if (hF === c || e?.huella === c) return { estado: 'igual', texto: 'El archivo es idéntico a lo que ya tienes en pantalla.', preguntar: false };
  if (!e) return { estado: 'sinMarca', texto: 'El archivo no lleva marca de edición (se guardó con una versión anterior de HVAC): no se puede saber si es más nuevo o más antiguo que lo tuyo.', preguntar: true };
  const reg = leerReg(actual.id), cambiado = reg ? c !== reg.huella : true;
  if (reg && (e.base === reg.huella || e.base === c)) {
    if (!cambiado || e.base === c) return { estado: 'nuevo', texto: `Archivo más reciente: ${quien(e)}. Parte de tu versión, así que se puede cargar sin perder nada.`, preguntar: false };
    return { estado: 'conflicto', texto: `CONFLICTO: tú y ${e.autor || 'otra persona'} habéis modificado el proyecto desde la misma versión.\n· Archivo: ${quien(e)}.\n· Lo tuyo: cambios sin guardar sobre la rev. ${reg.rev}.\nSi cargas el archivo se perderán tus cambios; si no, haz antes «Backup (.json)» con lo tuyo.`, preguntar: true };
  }
  if (reg && (e.huella === reg.huella || (e.rev <= reg.rev && !cambiado))) return { estado: 'antiguo', texto: `El archivo es una versión anterior: ${quien(e)}; tu última es la rev. ${reg.rev}.${cambiado ? ' Además tienes cambios sin guardar.' : ''} Cargarlo descarta lo posterior.`, preguntar: true };
  return { estado: 'distinta', texto: `El archivo no parte de tu versión: ${quien(e)}. Se han guardado versiones intermedias que no tienes${reg ? ` (tú estás en la rev. ${reg.rev})` : ''}.${cambiado ? ' Tienes además cambios sin guardar.' : ''}`, preguntar: true };
}
