import type { Tramo3d } from './ductos3d';

export type V3 = [number, number, number];
const AXES: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const NOMBRE = ['Proa', 'Popa', 'Babor', 'Estribor', 'Arriba', 'Abajo'];
export interface Leg { i: number; v: V3; len: number }
export interface Ruta { legs: Leg[]; codos: number; largo: number; cruces: number; texto: string }
export interface OpcRuta { /** longitud mínima de cada tramo (mm) */ minLeg: number; /** longitud de los desvíos que se prueban (mm) */ desvio: number; /** otros tramos de la red (para contar cruces) */ otros: Tramo3d[]; /** radio del conducto de la ruta (mm) */ radio: number; maximo?: number }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Distancia mínima entre dos segmentos. */
export function distSeg(p1: V3, q1: V3, p2: V3, q2: V3): number {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r); let s: number, t: number;
  const cl = (x: number) => Math.min(1, Math.max(0, x));
  if (a <= 1e-9 && e <= 1e-9) { s = 0; t = 0; }
  else if (a <= 1e-9) { s = 0; t = cl(f / e); }
  else { const c = dot(d1, r); if (e <= 1e-9) { t = 0; s = cl(-c / a); } else { const b = dot(d1, d2), den = a * e - b * b; s = den > 1e-9 ? cl((b * f - c * e) / den) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); } } }
  const c1: V3 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2: V3 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
  return Math.hypot(...sub(c1, c2));
}
const radioDe = (t: Tramo3d) => (t.forma === 'circ' ? t.d / 2 : Math.max(t.a, t.h) / 2);

/**
 * Rutas ortogonales (solo ejes proa/popa/babor/estribor/arriba/abajo, codos de 90°) desde p0, que sale de un tramo con sentido v0
 * (no puede volver hacia atrás), hasta p0 + delta. Devuelve hasta 3 alternativas ordenadas por cruces, codos y longitud.
 */
export function rutasOrtogonales(p0: V3, v0: V3, delta: V3, op: OpcRuta): Ruta[] {
  if (Math.hypot(...delta) < 1) return [];
  const iAtras = AXES.findIndex(a => a[0] === -Math.round(v0[0]) && a[1] === -Math.round(v0[1]) && a[2] === -Math.round(v0[2]));
  const iAdel = AXES.findIndex(a => a[0] === Math.round(v0[0]) && a[1] === Math.round(v0[1]) && a[2] === Math.round(v0[2]));
  const MAXL = op.maximo ?? 5, res: Leg[][] = [];
  const dfs = (pos: V3, legs: Leg[]) => {
    const rem = sub(delta, pos);
    if (Math.hypot(...rem) < 0.5) { if (legs.length) res.push(legs.slice()); return; }
    if (legs.length >= MAXL) return;
    const ult = legs.length ? Math.floor(legs[legs.length - 1].i / 2) : iAdel >= 0 ? Math.floor(iAdel / 2) : -1;
    for (let i = 0; i < 6; i++) {
      if (Math.floor(i / 2) === ult && legs.length) continue; // dos tramos seguidos en el mismo eje serían uno solo
      if (!legs.length && i === iAtras) continue; // el primer tramo no puede volver hacia atrás
      const ax = AXES[i], r = dot(rem, ax), cand = new Set<number>(); if (r > 0.5) cand.add(Math.round(r)); cand.add(Math.round(op.desvio));
      for (const len of cand) { if (len < op.minLeg) continue; legs.push({ i, v: ax, len }); dfs([pos[0] + ax[0] * len, pos[1] + ax[1] * len, pos[2] + ax[2] * len], legs); legs.pop(); }
    }
  };
  dfs([0, 0, 0], []);
  const vistos = new Set<string>(), out: Ruta[] = [];
  for (const legs of res) {
    const k = legs.map(l => `${l.i}:${l.len}`).join('|'); if (vistos.has(k)) continue; vistos.add(k);
    let pos = p0, cruces = 0; const ids = new Set<string>();
    for (const l of legs) { const q: V3 = [pos[0] + l.v[0] * l.len, pos[1] + l.v[1] * l.len, pos[2] + l.v[2] * l.len]; for (const o of op.otros) { if (ids.has(o.uid)) continue; if (distSeg(pos, q, o.p0 as V3, o.p1 as V3) < op.radio + radioDe(o) + 20) { ids.add(o.uid); cruces++; } } pos = q; }
    const codos = legs.filter((l, j) => (j === 0 ? l.i !== iAdel : true)).length, largo = legs.reduce((s, l) => s + l.len, 0);
    out.push({ legs, codos, largo, cruces, texto: legs.map(l => `${NOMBRE[l.i]} ${l.len}`).join(' → ') });
  }
  out.sort((a, b) => a.cruces - b.cruces || a.codos - b.codos || a.largo - b.largo);
  // alternativas distintas: la mejor, la mejor con otro primer sentido y la mejor con otro orden de ejes
  const pick: Ruta[] = out.slice(0, 1);
  for (const r of out.slice(1)) { if (pick.length >= 3) break; if (!pick.some(p => p.legs[0].i === r.legs[0].i && p.legs.length === r.legs.length) || pick.length < 2 && r.legs.map(l => l.i).join() !== pick[0].legs.map(l => l.i).join()) pick.push(r); }
  return pick;
}

/** Sustituye cada esquina de 90° por un chaflán de dos codos de 45° (un tramo diagonal de longitud c·√2). c se limita al 40 % del tramo recto adyacente más corto. */
export function chaflan45(legs: { v: V3; len: number }[], c: number): { v: V3; len: number }[] {
  if (legs.length < 2 || !(c > 0)) return legs.map(l => ({ ...l }));
  const L = legs.map(l => l.len), cs: number[] = [];
  for (let k = 0; k < legs.length - 1; k++) { const a = legs[k].v, b = legs[k + 1].v; cs.push(Math.abs(dot(a, b)) < 1e-6 ? Math.max(0, Math.min(c, 0.4 * Math.min(L[k], L[k + 1]))) : 0); }
  const out: { v: V3; len: number }[] = [];
  for (let k = 0; k < legs.length; k++) {
    const ini = k > 0 ? cs[k - 1] : 0, fin = k < legs.length - 1 ? cs[k] : 0, len = Math.round(L[k] - ini - fin);
    if (len > 0) out.push({ v: legs[k].v, len });
    if (k < legs.length - 1 && cs[k] > 0) { const a = legs[k].v, b = legs[k + 1].v, r = Math.SQRT1_2; out.push({ v: [(a[0] + b[0]) * r, (a[1] + b[1]) * r, (a[2] + b[2]) * r], len: Math.round(cs[k] * Math.SQRT2) }); }
  }
  return out;
}
