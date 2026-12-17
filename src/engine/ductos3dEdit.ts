import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';

/** Edición geométrica de la red de ductos 3D: partir y unir tramos, recortar o extender hasta otro tramo y arrastrar un tramo en perpendicular.
 *  Son funciones puras: devuelven los parches que el visor aplica a la tabla (nada se escribe aquí). */
type V3 = [number, number, number];
export type Parches = Record<string, Partial<DuctRow>>;
export const LONG_MIN = 50;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hijosDe = (D: DuctRow[], uid: string) => D.filter(r => r.padre === uid || r.continuaDe === uid);
const red = (x: number) => Math.round(x * 100) / 100;

/** Medidas que definen la sección de un tramo, para saber si dos tramos son iguales */
const seccion = (t: Tramo3d) => `${t.forma}|${t.forma === 'circ' ? t.d : `${t.a}x${t.h}`}|${t.pared}`;

// ───────── Partir ─────────
export interface PlanPartir { /** nueva longitud del tramo original */ longA: number; /** longitud de la pieza nueva */ longB: number; notasA: NonNullable<DuctRow['notas']>; notasB: NonNullable<DuctRow['notas']>; /** tramos que cuelgan del final y pasan a colgar de la pieza nueva */ mover: { uid: string; campo: 'padre' | 'continuaDe' }[] }
/** Parte el tramo a d mm de su inicio. La pieza nueva es continuación del original y recibe todo lo que colgaba de su final. */
export function planPartir(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string, d: number): PlanPartir | string {
  const r = D.find(x => x.uid === uid), t = lay.get(uid); if (!r || !t) return 'Tramo no encontrado';
  if (!(d >= LONG_MIN && t.long - d >= LONG_MIN)) return `Cada parte debe medir al menos ${LONG_MIN} mm (el tramo mide ${Math.round(t.long)} mm)`;
  const L = t.long, notasA: PlanPartir['notasA'] = [], notasB: PlanPartir['notasB'] = [];
  for (const n of r.notas ?? []) { const x = n.t * L; if (x <= d) notasA.push({ ...n, t: red(x / d) }); else notasB.push({ ...n, t: red((x - d) / (L - d)) }); }
  return { longA: red(d), longB: red(L - d), notasA, notasB, mover: hijosDe(D, uid).map(h => ({ uid: h.uid, campo: h.continuaDe === uid ? 'continuaDe' as const : 'padre' as const })) };
}

// ───────── Unir ─────────
/** Pareja (primero, segundo) que se uniría a partir de un tramo: él con su continuación, o su origen con él si es continuación. Devuelve el motivo si no es posible. */
export function planUnir(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string): { a: string; b: string } | string {
  const r = D.find(x => x.uid === uid); if (!r) return 'Tramo no encontrado';
  let a: DuctRow | undefined, b: DuctRow | undefined;
  if (r.continuaDe) { a = D.find(x => x.uid === r.continuaDe); b = r; } else { a = r; const cs = D.filter(x => x.continuaDe === r.uid); if (cs.length === 0) return 'El tramo no tiene continuación'; if (cs.length > 1) return 'El tramo tiene varias continuaciones'; b = cs[0]; }
  if (!a || !b) return 'No hay tramo con el que unir';
  const A = lay.get(a.uid), B = lay.get(b.uid); if (!A || !B) return 'Tramo no encontrado';
  if (D.some(x => x.padre === a!.uid)) return `El tramo ${a.codigo ?? ''} tiene ramales en su final: se perdería el nudo`;
  if (D.filter(x => x.continuaDe === a!.uid).length > 1) return `El tramo ${a.codigo ?? ''} tiene más de una continuación`;
  if (dot(A.v, B.v) < Math.cos(0.1 * Math.PI / 180)) return 'Los dos tramos no son colineales';
  if (seccion(A) !== seccion(B)) return 'Los dos tramos tienen distinta sección (hay una reducción)';
  if (A.aire !== B.aire || A.flujo !== B.flujo) return 'Los dos tramos llevan distinto tipo de aire o sentido de flecha';
  return { a: a.uid, b: b.uid };
}
/** Parches de la unión: el primero absorbe la longitud y las notas del segundo; todo lo que colgaba del segundo pasa a colgar del primero. El segundo se elimina. */
export function aplicaUnir(D: DuctRow[], lay: Map<string, Tramo3d>, a: string, b: string): { parches: Parches; eliminar: string } {
  const A = lay.get(a)!, B = lay.get(b)!, ra = D.find(x => x.uid === a)!, rb = D.find(x => x.uid === b)!, L = A.long + B.long, p: Parches = {};
  const notas = [...(ra.notas ?? []).map(n => ({ ...n, t: red(n.t * A.long / L) })), ...(rb.notas ?? []).map(n => ({ ...n, t: red((A.long + n.t * B.long) / L) }))];
  p[a] = { longitud: red(L), ...(notas.length ? { notas } : {}), ...(rb.terminal && !ra.terminal ? { terminal: rb.terminal } : {}) };
  for (const h of hijosDe(D, b)) p[h.uid] = h.continuaDe === b ? { continuaDe: a } : { padre: a };
  return { parches: p, eliminar: b };
}

// ───────── Recortar / extender ─────────
/** Longitud que debe tener A para que su final llegue al eje de B (recorta si se pasa, extiende si no llega). B se toma como segmento. null si son paralelos o el punto cae detrás del origen de A. */
export function longHasta(A: Tramo3d, B: Tramo3d): { long: number; dist: number } | null {
  const u = A.v, w = B.v, d0: V3 = [A.p0[0] - B.p0[0], A.p0[1] - B.p0[1], A.p0[2] - B.p0[2]], b = dot(u, w), den = 1 - b * b; if (den < 1e-8) return null;
  const c = dot(u, d0), f = dot(w, d0); let t = (f - b * c) / den; t = Math.max(0, Math.min(B.long, t)); // punto de B (acotado al segmento)
  const q: V3 = [B.p0[0] + w[0] * t, B.p0[1] + w[1] * t, B.p0[2] + w[2] * t], s = dot([q[0] - A.p0[0], q[1] - A.p0[1], q[2] - A.p0[2]], u); if (s < LONG_MIN) return null;
  const pa: V3 = [A.p0[0] + u[0] * s, A.p0[1] + u[1] * s, A.p0[2] + u[2] * s];
  return { long: red(s), dist: Math.hypot(pa[0] - q[0], pa[1] - q[1], pa[2] - q[2]) };
}

// ───────── Arrastrar el cuerpo de un tramo ─────────
const EJES: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Ejes (0 = X, 1 = Y, 2 = Z) por los que se puede arrastrar el tramo: perpendiculares a él y, si tiene tramo anterior, paralelos a éste (que es el que se alarga o acorta). */
export function ejesArrastre(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string): number[] {
  const r = D.find(x => x.uid === uid), t = lay.get(uid); if (!r || !t) return [];
  const ant = r.continuaDe || r.padre ? lay.get((r.continuaDe || r.padre)!) : undefined;
  return [0, 1, 2].filter(k => Math.abs(dot(t.v, EJES[k])) < 1e-6 && (!ant || Math.abs(Math.abs(dot(ant.v, EJES[k])) - 1) < 1e-6));
}
/**
 * Desplaza el tramo `delta` mm por el eje k. El tramo anterior (paralelo al eje) se alarga o acorta; de los que salen de su final, los paralelos al eje se estiran
 * en sentido contrario (su otro extremo no se mueve) y los demás viajan con el tramo. Devuelve los parches o el motivo por el que no se puede.
 */
export function planArrastre(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string, k: number, delta: number): Parches | string {
  const r = D.find(x => x.uid === uid), t = lay.get(uid); if (!r || !t) return 'Tramo no encontrado'; if (Math.abs(delta) < 1e-6) return {};
  if (!ejesArrastre(D, lay, uid).includes(k)) return 'Ese eje no es válido: el tramo solo se desplaza en perpendicular y paralelo a su tramo anterior';
  const e = EJES[k], dv: V3 = [e[0] * delta, e[1] * delta, e[2] * delta], p: Parches = {}, padreUid = r.continuaDe || r.padre;
  if (padreUid) {
    const A = lay.get(padreUid)!; if (D.some(x => x.uid !== uid && (x.padre === padreUid || x.continuaDe === padreUid))) return 'El nudo de salida del tramo anterior tiene otras ramas: no se puede mover sin romperlas';
    const nl = A.long + delta * dot(A.v, e); if (nl < LONG_MIN) return `El tramo anterior quedaría con menos de ${LONG_MIN} mm`; p[padreUid] = { longitud: red(nl) };
  } else p[uid] = { x0: red((r.x0 ?? 0) + dv[0]), y0: red((r.y0 ?? 0) + dv[1]), z0: red((r.z0 ?? 0) + dv[2]) };
  for (const h of hijosDe(D, uid)) {
    const H = lay.get(h.uid)!, par = dot(H.v, e); if (Math.abs(Math.abs(par) - 1) > 1e-6) continue; // no paralelo: viaja con el tramo
    const nl = H.long - delta * par; if (nl < LONG_MIN) return `El tramo ${h.codigo ?? ''} quedaría con menos de ${LONG_MIN} mm`; p[h.uid] = { longitud: red(nl) };
  }
  return p;
}
