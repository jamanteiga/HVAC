// Nueva red / cerrar / guardar de «Ductos 3D»: nombre de archivo HVAC_DUCTOS3D-BLOQUE-DDMMAAAAHHMM.json
import { saveAs } from 'file-saver';
import type { DuctRow } from '../engine/types';

export const CLAVE_BLOQUE = 'hvac.d3.bloque', CLAVE_OBST = 'hvac.d3.obstaculos';
const LS = (k: string) => { try { return typeof localStorage !== 'undefined' ? localStorage.getItem(k) ?? '' : ''; } catch { return ''; } };
export const bloqueActual = () => LS(CLAVE_BLOQUE).trim();
export const ponBloque = (b: string) => { try { localStorage.setItem(CLAVE_BLOQUE, b.trim()); } catch { /* sin almacenamiento */ } };
/** Bloque de la red: el más repetido entre sus filas; si no hay, el último indicado con «Nuevo» */
export function bloqueDe(rows: DuctRow[]): string {
  const n = new Map<string, number>(); for (const r of rows) { const b = (r.bloque ?? '').trim(); if (b) n.set(b, (n.get(b) ?? 0) + 1); }
  const top = [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; return top ?? bloqueActual();
}
const limpia = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.]+/g, '_').replace(/^_+|_+$/g, '');
const p2 = (n: number) => String(n).padStart(2, '0');
/** HVAC_DUCTOS3D-BLOQUE-DDMMAAAAHHMM.json (fecha y hora seguidas, sin guiones) */
export function nombreRed(bloque: string, f = new Date()): string {
  return `HVAC_DUCTOS3D-${limpia(bloque) || 'SINBLOQUE'}-${p2(f.getDate())}${p2(f.getMonth() + 1)}${f.getFullYear()}${p2(f.getHours())}${p2(f.getMinutes())}.json`;
}
/** Contenido del archivo: la red de ductos 3D y los obstáculos del visor. Se puede volver a cargar con «Configuración (.cpv) → Cargar» o con «Restaurar backup». */
export function textoRed(rows: DuctRow[], obstaculos: unknown[], bloque: string, f = new Date()): string {
  return JSON.stringify({ app: 'HVAC', tipo: 'ductos3d', version: 1, cpv: 1, bloque, savedAt: f.toISOString(), ductos3d: rows, obstaculos }, null, 1);
}
/** Guarda la red en un .json con el nombre normalizado. Devuelve el nombre ('' si se cancela). */
export async function guardaRed(rows: DuctRow[]): Promise<string> {
  const f = new Date(), bloque = bloqueDe(rows), nombre = nombreRed(bloque, f); let obst: unknown[] = []; try { obst = JSON.parse(LS(CLAVE_OBST) || '[]'); } catch { /* sin obstáculos */ }
  const texto = textoRed(rows, Array.isArray(obst) ? obst : [], bloque, f), w = window as unknown as { showSaveFilePicker?: (o: unknown) => Promise<{ name: string; createWritable: () => Promise<{ write: (t: string) => Promise<void>; close: () => Promise<void> }> }> };
  if (typeof w.showSaveFilePicker === 'function') {
    try { const h = await w.showSaveFilePicker({ suggestedName: nombre, types: [{ description: 'Red de ductos 3D (.json)', accept: { 'application/json': ['.json'] } }] }); const ws = await h.createWritable(); await ws.write(texto); await ws.close(); return h.name; }
    catch (e) { if ((e as { name?: string })?.name === 'AbortError') return ''; throw e; }
  }
  saveAs(new Blob([texto], { type: 'application/json' }), nombre); return nombre;
}
