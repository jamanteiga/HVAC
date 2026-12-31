import type { DuctRow } from './types';
import { piezas3d } from './ductos3dPiezas';
import { layout3d } from './ductos3d';
import { huecoRej } from './rejImp';
import type { Tramo3d } from './ductos3d';
import { raizDe } from './ductos3d';
import { descendientes } from './ducts';
import { parcheSentido } from './ductos3dNodo';

type Parche = Record<string, Partial<DuctRow>>;
const EJE = { x: 0, y: 1, z: 2 } as const;
export type Eje3 = keyof typeof EJE;

/** Raíces (líneas principales) distintas de los tramos elegidos, con la caja envolvente de su rama completa. */
function ramas(D: DuctRow[], lay: Map<string, Tramo3d>, uids: string[]) {
  const vistas = new Set<string>(), out: { raiz: DuctRow; mn: number[]; mx: number[] }[] = [];
  for (const u of uids) { const r = raizDe(D, u); if (!r || vistas.has(r.uid)) continue; vistas.add(r.uid);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const x of [r.uid, ...descendientes(D, r.uid)]) { const t = lay.get(x); if (!t) continue; for (const p of [t.p0, t.p1]) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } }
    if (isFinite(mn[0])) out.push({ raiz: r, mn, mx }); }
  return out;
}
const mueve = (r: DuctRow, k: number, d: number): Partial<DuctRow> => (k === 0 ? { x0: (r.x0 ?? 0) + d } : k === 1 ? { y0: (r.y0 ?? 0) + d } : { z0: (r.z0 ?? 0) + d });

/** Alinea las ramas de los tramos elegidos por su caja envolvente (mínimo, centro o máximo) en un eje. La primera elegida es la referencia. */
export function planAlinear(D: DuctRow[], lay: Map<string, Tramo3d>, uids: string[], eje: Eje3, modo: 'min' | 'centro' | 'max'): Parche | string {
  const rs = ramas(D, lay, uids); if (rs.length < 2) return 'Selecciona al menos dos tramos de líneas distintas (Ctrl+clic)';
  const k = EJE[eje], v = (b: { mn: number[]; mx: number[] }) => (modo === 'min' ? b.mn[k] : modo === 'max' ? b.mx[k] : (b.mn[k] + b.mx[k]) / 2), ref = v(rs[0]), p: Parche = {};
  for (const b of rs.slice(1)) { const d = Math.round((ref - v(b)) * 100) / 100; if (Math.abs(d) > 1e-6) p[b.raiz.uid] = mueve(b.raiz, k, d); }
  return p;
}
/** Reparte las ramas con el mismo espacio entre sus centros en un eje (la primera y la última no se mueven). */
export function planDistribuir(D: DuctRow[], lay: Map<string, Tramo3d>, uids: string[], eje: Eje3): Parche | string {
  const rs = ramas(D, lay, uids); if (rs.length < 3) return 'Para distribuir selecciona al menos tres tramos de líneas distintas';
  const k = EJE[eje], c = (b: { mn: number[]; mx: number[] }) => (b.mn[k] + b.mx[k]) / 2; rs.sort((a, b) => c(a) - c(b));
  const a = c(rs[0]), z = c(rs[rs.length - 1]), p: Parche = {};
  rs.forEach((b, i) => { if (i === 0 || i === rs.length - 1) return; const d = Math.round((a + (z - a) * i / (rs.length - 1) - c(b)) * 100) / 100; if (Math.abs(d) > 1e-6) p[b.raiz.uid] = mueve(b.raiz, k, d); });
  return p;
}
/** Gira la rama completa de la línea principal un ángulo libre (grados, regla de la mano derecha) alrededor de un eje que pasa por el origen de la línea. */
export function planGiroLibre(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string, eje: Eje3, grados: number): Parche | string {
  const raiz = raizDe(D, uid); if (!raiz) return 'No existe la línea'; if (!Number.isFinite(grados) || grados === 0) return 'Indica un ángulo distinto de 0°';
  const a = grados * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), K = [0, 0, 0]; K[EJE[eje]] = 1;
  const rot = (v: readonly number[]): [number, number, number] => { const d = K[0] * v[0] + K[1] * v[1] + K[2] * v[2], x = [K[1] * v[2] - K[2] * v[1], K[2] * v[0] - K[0] * v[2], K[0] * v[1] - K[1] * v[0]]; return [0, 1, 2].map(i => v[i] * co + x[i] * si + K[i] * d * (1 - co)) as [number, number, number]; };
  const p: Parche = {};
  for (const u of [raiz.uid, ...descendientes(D, raiz.uid)]) { const t = lay.get(u); if (!t) continue; p[u] = { ...parcheSentido(rot(t.v)) }; }
  return p;
}
export type CampoProp = 'seccion' | 'aislamiento' | 'espesor' | 'aire' | 'linea';
/** Parche con las propiedades de un tramo que se copian a otro («pincel de formato»). */
export function parcheProps(o: DuctRow, campos: CampoProp[]): Partial<DuctRow> {
  const p: Partial<DuctRow> = {};
  if (campos.includes('seccion')) Object.assign(p, { forma: o.forma, fDiam: o.fDiam, fAncho: o.fAncho, fAlto: o.fAlto, eDiam: o.eDiam, eAncho: o.eAncho, eAlto: o.eAlto });
  if (campos.includes('aislamiento')) Object.assign(p, { aislado: o.aislado, aisMm: o.aisMm });
  if (campos.includes('espesor')) Object.assign(p, { espesor3d: o.espesor3d });
  if (campos.includes('linea')) Object.assign(p, { linea: o.linea });
  return p;
}
/** Segmentos [p0, p1] de la rama completa de un tramo (para vistas previas). */
export function segsRama(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string): [number[], number[]][] {
  const r = raizDe(D, uid); if (!r) return []; const o: [number[], number[]][] = [];
  for (const u of [r.uid, ...descendientes(D, r.uid)]) { const t = lay.get(u); if (t) o.push([t.p0, t.p1]); } return o;
}

import { distSegmentos, type Aviso3d } from './ductos3d';
const rad = (t: Tramo3d) => Math.max(t.forma === 'circ' ? t.d : t.a, t.forma === 'circ' ? t.d : t.h) / 2;
const cerca3 = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1;
/** ¿El segmento p0–p1 de un tramo (sección dada) interfiere con otro tramo de la red? Ignora los que comparten un nudo con él y los de su misma rama inmediata. */
export function interfiereCon(tr: Tramo3d[], uid: string, p0: number[], p1: number[], radioP: number): Tramo3d | null {
  for (const t of tr) {
    if (t.uid === uid) continue; if (cerca3(t.p0, p0) || cerca3(t.p0, p1) || cerca3(t.p1, p0) || cerca3(t.p1, p1)) continue;
    if (distSegmentos(p0 as [number, number, number], p1 as [number, number, number], t.p0, t.p1) < radioP + rad(t) - 1e-6) return t;
  } return null;
}
/** Comprobaciones adicionales: finales abiertos y holgura de mantenimiento alrededor de damper / válvula / tapa. */
export function comprobacionesExtra(D: DuctRow[], lay: Map<string, Tramo3d>, holguraMant = 300): Aviso3d[] {
  const out: Aviso3d[] = [], hijos = new Set<string>(); for (const r of D) { if (r.continuaDe) hijos.add(r.continuaDe); if (r.padre) hijos.add(r.padre); }
  const pzAll = piezas3d([...lay.values()]), pzTrim = pzAll.trim, T = [...lay.values()], cod = (u: string) => D.find(r => r.uid === u)?.codigo || '';
  for (const o of pzAll.omitidos) {
    const r = D.find(x => x.uid === o.uid); if (!r || r.inactivo) continue;
    out.push({ uid: o.uid, tipo: o.porLongitud ? 'longitud' : 'seccion', texto: `Codo de ${Math.round(o.theta * 180 / Math.PI)}° sin pieza curva: el radio disponible (${Math.round(o.R)} mm) es menor que el mínimo (${Math.round(o.min)} mm)${o.porLongitud ? ' porque los tramos son cortos: alárgalos' : ' con estas dos secciones: reduce la sección de un lado o pon antes del codo un reductor'}` });
  }
  for (const u of pzAll.tomasEnCodo) { const r = D.find(x => x.uid === u); if (r && !r.inactivo) out.push({ uid: u, tipo: 'longitud', texto: 'Toma lateral sobre un codo, reducción o derivación de su tramo: muévala al tramo recto o alargue el tramo' }); }
  for (const r of D) {
    if (r.inactivo) continue;
    if (!hijos.has(r.uid) && !r.terminal && !r.termCuello && r.comp?.kind !== 'tapon' && r.comp?.kind !== 'terminal' && !r.bridaFin) out.push({ uid: r.uid, tipo: 'abierto', texto: 'Final abierto: sin continuación, terminal, brida ni tapón' });
    const tt = lay.get(r.uid);
    if (!r.comp && tt) { // recto útil entre los recortes de los codos vecinos: mínimo 100 mm (rectangular) / 80 mm (espirotubo)
      const tr = pzTrim.get(r.uid), util = tr ? tt.long - tr[0] - tr[1] : tt.long, min = tt.espiro ? 80 : 100;
      if (tr && (tr[0] > 0 || tr[1] > 0) && util >= 0 && util < min - 1e-6) out.push({ uid: r.uid, tipo: 'longitud', texto: `Tramo recto de ${Math.round(util)} mm entre codos: mínimo ${min} mm` }); }
    const pa = r.padre ? lay.get(r.padre) : undefined, base = r.continuaDe ? lay.get(r.continuaDe) : undefined; // Te / bifurcación tras un cambio de forma: la salida ya no corresponde a la pieza
    if (tt && pa && r.derivTipo === 'cruce' && pa.forma !== 'rect') out.push({ uid: r.uid, tipo: 'seccion', texto: 'Te en ducto rectangular, pero el tramo del que sale ya no lo es: rehaga la Te o inserte una transición' });
    if (tt && pa && r.derivTipo === 'pantalon' && pa.forma === 'rect') out.push({ uid: r.uid, tipo: 'seccion', texto: 'Pantalón (derivación circular), pero el tramo del que sale ya es rectangular: rehaga la bifurcación o inserte una transición' });
    if (tt && base && r.bifurca && !r.comp && base.forma !== tt.forma) out.push({ uid: r.uid, tipo: 'seccion', texto: 'La continuación de la bifurcación tiene otra forma que el tramo: rehaga la Te o inserte una transición' });
    const rj = r.comp?.rej, tp = rj && r.continuaDe ? lay.get(r.continuaDe) : undefined; // rejilla 7.8.6: el ducto que llega debe caber en el hueco libre
    if (rj && tp && tp.forma !== 'circ') { const hu = huecoRej(rj.L, rj.H, rj.marco); if (tp.a > hu.L + 1e-6 || tp.h > hu.H + 1e-6) out.push({ uid: r.uid, tipo: 'seccion', texto: `La rejilla ${rj.L}×${rj.H} no cubre el ducto ${Math.round(tp.a)}×${Math.round(tp.h)} (hueco libre ${hu.L}×${hu.H})` }); }
    const k = r.comp?.kind; if (k === 'damper' || k === 'valvula') {
      const t = lay.get(r.uid); if (!t) continue; const rr = rad(t) + holguraMant;
      for (const o of T) { if (o.uid === r.uid || o.uid === r.continuaDe || o.uid === r.padre || D.find(x => x.uid === o.uid)?.continuaDe === r.uid || D.find(x => x.uid === o.uid)?.padre === r.uid) continue;
        if (distSegmentos(t.p0, t.p1, o.p0, o.p1) < rr + rad(o)) { out.push({ uid: r.uid, tipo: 'mantenimiento', texto: `Sin holgura de mantenimiento (${holguraMant} mm) respecto al tramo ${cod(o.uid)}` }); break; } }
    }
  }
  return out;
}
/** Ángulo (0–180°) entre dos tramos medido entre sus sentidos, y el agudo entre sus rectas. */
export function anguloEntre(a: Tramo3d, b: Tramo3d): { entre: number; recta: number } {
  const d = a.v[0] * b.v[0] + a.v[1] * b.v[1] + a.v[2] * b.v[2], e = Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI; return { entre: Math.round(e * 100) / 100, recta: Math.round(Math.min(e, 180 - e) * 100) / 100 };
}
/** Distancia mínima entre ejes y entre superficies (descontando los radios) de dos tramos. */
export function distanciaMin(a: Tramo3d, b: Tramo3d): { ejes: number; libre: number } {
  const e = distSegmentos(a.p0, a.p1, b.p0, b.p1); return { ejes: Math.round(e * 10) / 10, libre: Math.round((e - rad(a) - rad(b)) * 10) / 10 };
}

/** Tras borrar una salida de una bifurcación (pantalón circular o Te/cruz rectangular), cambios que dejan lo que queda sin codo sospechoso:
 *  · la única salida lateral que queda sin continuación se endereza como continuación recta de la línea;
 *  · si de una Te rectangular desaparece el ramal, la continuación deja de estar marcada como bifurcación. */
export function cambiosTrasBorrarSalida(rows: DuctRow[], padreUid: string | null | undefined): { uid: string; patch: Partial<DuctRow>; aviso?: string }[] {
  if (!padreUid) return [];
  const lay = layout3d(rows), pa = lay.get(padreUid); if (!pa) return [];
  const hijos = rows.filter(h => h.padre === padreUid && !h.toma), cont = rows.find(h => h.continuaDe === padreUid);
  if (cont) return cont.bifurca && hijos.length === 0 && pa.forma === 'rect' ? [{ uid: cont.uid, patch: { bifurca: false } }] : [];
  if (hijos.length !== 1 || (hijos[0].derivTipo !== 'pantalon' && !(pa.forma === 'rect' && hijos[0].derivTipo === 'cruce'))) return [];
  return [{ uid: hijos[0].uid, patch: { padre: null, continuaDe: padreUid, derivTipo: undefined, deriv: undefined, dir: pa.dir, dirV: pa.libre ? pa.v : null }, aviso: 'Queda una sola salida de la bifurcación: se ha enderezado como continuación recta de la línea (sin codo)' }];
}
