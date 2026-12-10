import { Project } from './types';
import { calcDuct } from './ducts';
import { calcGrille } from './grilles';

export const MAX_ASPECTO = 3.5;
export type Gravedad = 'error' | 'aviso';
export interface Incumplimiento {
  modulo: 'ductos' | 'rejillas' | 'perdidas';
  uid: string;
  ref: string;       // Ref. del árbol (1, 2A…) o NR de la rejilla
  linea: string;     // Nº línea / denotación
  gravedad: Gravedad;
  tipo: string;      // velocidad · dh · aspecto · datos · caudal · rejilla
  mensaje: string;
}
const n1 = (v: number, d = 1) => v.toLocaleString('es-ES', { maximumFractionDigits: d });

/** Revisa todo el proyecto y devuelve la lista de incumplimientos (conductos y rejillas). */
export function incumplimientos(p: Project): Incumplimiento[] {
  const out: Incumplimiento[] = [];
  p.ducts.forEach(r => {
    const c = calcDuct(r, p.design); const ref = r.codigo || String(r.id); const linea = r.linea ?? '';
    const base = { modulo: 'ductos' as const, uid: r.uid, ref, linea };
    if (c.state === 'high' && c.velForan != null) out.push({ ...base, gravedad: 'error', tipo: 'velocidad', mensaje: `Velocidad calculada ${n1(c.velForan)} m/s por encima de la teórica ${n1(c.velTeor)} m/s` });
    if (c.dhOk === false && c.dEq != null && r.dhDiagrama) out.push({ ...base, gravedad: 'error', tipo: 'dh', mensaje: `ØDh calculado ${n1(c.dEq, 0)} mm inferior al del diagrama ${n1(r.dhDiagrama, 0)} mm (${n1(((r.dhDiagrama - c.dEq) / r.dhDiagrama) * 100, 0)} % por debajo)` });
    if (r.forma === 'Rectangular' && (r.fAlto ?? 0) > 0 && (r.fAncho ?? 0) > 0) {
      const ratio = Math.max(r.fAlto!, r.fAncho!) / Math.min(r.fAlto!, r.fAncho!);
      if (ratio > MAX_ASPECTO + 1e-9) out.push({ ...base, gravedad: 'aviso', tipo: 'aspecto', mensaje: `Relación de aspecto ${n1(ratio, 2)}:1 superior a ${n1(MAX_ASPECTO)}:1 (${r.fAncho}×${r.fAlto} mm)` });
    }
    const faltan: string[] = [];
    if (!r.dhDiagrama) faltan.push('ØDh diagrama');
    if (!r.eCaudal) faltan.push('caudal');
    if (c.dEq == null) faltan.push(r.forma === 'Circular' || r.forma === 'Circular-espiro' ? 'diámetro' : 'alto/ancho');
    if (faltan.length && (r.linea || r.eCaudal || r.fAlto || r.fAncho || r.fDiam)) out.push({ ...base, gravedad: 'aviso', tipo: 'datos', mensaje: `No se puede comprobar completamente: falta ${faltan.join(', ')}` });
  });
  // Nº de línea repetido (las continuaciones comparten el nombre de su tramo por diseño, así que no cuentan) y caracteres no admitidos.
  const reps = new Map<string, string[]>();
  p.ducts.filter(r => !r.continuaDe && (r.linea ?? '').trim()).forEach(r => { const k = r.linea!.trim().toUpperCase(); reps.set(k, [...(reps.get(k) ?? []), r.uid]); });
  p.ducts.forEach(r => {
    const k = (r.linea ?? '').trim().toUpperCase(); if (!k) return; const ref = r.codigo || String(r.id);
    if (!r.continuaDe && (reps.get(k)?.length ?? 0) > 1) out.push({ modulo: 'ductos', uid: r.uid, ref, linea: r.linea ?? '', gravedad: 'aviso', tipo: 'duplicado', mensaje: `Nº de línea repetido en ${reps.get(k)!.length} tramos` });
    if (/[^A-Z0-9\-_/. ]/.test(k)) out.push({ modulo: 'ductos', uid: r.uid, ref, linea: r.linea ?? '', gravedad: 'aviso', tipo: 'formato', mensaje: 'El Nº de línea contiene caracteres no habituales (solo letras, cifras y - _ / .)' });
  });
  // Tramos muy sobredimensionados: velocidad calculada por debajo de la mitad de la teórica.
  p.ducts.forEach(r => {
    const c = calcDuct(r, p.design);
    if (c.velForan != null && c.velForan > 0 && c.velForan < 0.5 * c.velTeor) out.push({ modulo: 'ductos', uid: r.uid, ref: r.codigo || String(r.id), linea: r.linea ?? '', gravedad: 'aviso', tipo: 'sobredimensionado', mensaje: `Velocidad calculada ${n1(c.velForan)} m/s, menos de la mitad de la teórica ${n1(c.velTeor)} m/s (sección sobredimensionada)` });
  });
  // Bifurcaciones: el caudal de los ramales que cuelgan de un tramo de bifurcación debe sumar el caudal del tramo (tolerancia 1 %).
  p.ducts.filter(r => r.bifurca && r.eCaudal).forEach(r => {
    const hijos = p.ducts.filter(h => h.padre === r.uid && !h.continuaDe); const suma = hijos.reduce((a, h) => a + (h.eCaudal ?? 0), 0);
    if (Math.abs(suma - r.eCaudal!) > Math.max(0.5, 0.01 * r.eCaudal!))
      out.push({ modulo: 'ductos', uid: r.uid, ref: r.codigo || String(r.id), linea: r.linea ?? '', gravedad: 'error', tipo: 'caudal', mensaje: `Bifurcación: los ramales suman ${n1(suma, 0)} m³/h y el tramo lleva ${n1(r.eCaudal!, 0)} m³/h (${hijos.map(h => h.codigo || h.id).join(' + ') || 'sin ramales'})` });
  });
  p.grilles.forEach(r => {
    const c = calcGrille(r);
    if (c.state === 'high' && c.velReal != null && c.velCalc != null) out.push({ modulo: 'rejillas', uid: r.uid, ref: String(r.nr), linea: r.idRejilla, gravedad: 'error', tipo: 'rejilla', mensaje: `Velocidad real ${n1(c.velReal, 2)} m/s mayor que la calculada ${n1(c.velCalc, 2)} m/s` });
  });
  return out;
}
