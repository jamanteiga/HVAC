// Geometría selectable del visor 3D: aristas, vértices, caras y puntos de referencia de objeto (osnap estilo CAD).
// Todo es analítico (sección circular/ovalada/rectangular sobre el eje del tramo): no depende de las mallas de three.js.
import type { Tramo3d } from './ductos3d';
import { ejeAnchoBase } from './ductos3d';

export type V3 = [number, number, number];
export type SnapTipo = 'extremo' | 'medio' | 'centro' | 'cuadrante' | 'cercano';
export const SNAPS_TODOS: SnapTipo[] = ['extremo', 'medio', 'centro', 'cuadrante', 'cercano'];
export const SNAP_NOMBRE: Record<SnapTipo, string> = { extremo: 'Extremo', medio: 'Punto medio', centro: 'Centro', cuadrante: 'Cuadrante', cercano: 'Cercano' };
/** Prioridad al empatar en pantalla (menor = gana) */
const PRIO: Record<SnapTipo, number> = { extremo: 0, centro: 1, cuadrante: 2, medio: 3, cercano: 4 };

export interface Marca { tipo: SnapTipo; p: V3; uid: string; txt: string }
export interface Arista { uid: string; id: string; kind: 'recta' | 'circulo'; a: V3; b: V3; c?: V3; r?: number; n?: V3; long: number; pts: V3[]; txt: string }
export interface Cara { uid: string; id: string; c: V3; n: V3; area: number; borde: V3[][]; txt: string }
export interface GeoTramo { uid: string; vertices: Marca[]; snaps: Marca[]; aristas: Arista[]; caras: Cara[]; marco: { p0: V3; u: V3; ex: V3; ey: V3; s0: number; s1: number; circ: boolean; ra: number; rb: number } }

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const r1 = (x: number) => Math.round(x * 10) / 10;
const N_ARCO = 40;

/** Sistema de ejes de la sección de un tramo: u = sentido, ex = eje del ancho, ey = u × ex */
export function marcoTramo3d(t: Tramo3d): { u: V3; ex: V3; ey: V3 } {
  const u = norm(t.v); let ex = (t.ex ?? ejeAnchoBase(u)) as V3; const k = dot(ex, u); ex = norm([ex[0] - k * u[0], ex[1] - k * u[1], ex[2] - k * u[2]]); if (!Number.isFinite(ex[0]) || Math.hypot(...ex) < 0.5) ex = ejeAnchoBase(u) as V3;
  return { u, ex, ey: cross(u, ex) };
}

/** Geometría de un tramo. `trim` = [recorte al inicio, recorte al final] por codos, reducciones y derivaciones (la parte recta visible). */
import { penetracion2De, bridaDeSub, type UnionBrida } from './bridas3d';
const penetracionDe = (t: Tramo3d) => penetracion2De(t, t.pen?.e1 ?? null, null, t.pen?.estanca !== false);
export function geoTramo(t: Tramo3d, trim: [number, number] = [0, 0], un?: UnionBrida): GeoTramo {
  const { u, ex, ey } = marcoTramo3d(t), s0 = Math.max(0, trim[0]), s1 = Math.max(s0, t.long - Math.max(0, trim[1])), circ = t.forma !== 'rect', ra = (circ ? (t.forma === 'circ' ? t.d : t.a) : t.a) / 2, rb = (circ ? (t.forma === 'circ' ? t.d : t.h) : t.h) / 2;
  const e0 = add(t.p0, u, s0), e1 = add(t.p0, u, s1), cm = mid(e0, e1), L = s1 - s0, vertices: Marca[] = [], snaps: Marca[] = [], aristas: Arista[] = [], caras: Cara[] = [];
  const lab = (x: string) => x;
  const sn = (tipo: SnapTipo, p: V3, txt: string) => snaps.push({ tipo, p, uid: t.uid, txt: lab(txt) });
  sn('centro', e0, 'Centro del inicio'); sn('centro', e1, 'Centro del final'); sn('medio', cm, 'Punto medio del eje');
  if (!circ) {
    const P = (e: V3, sx: number, sy: number): V3 => add(add(e, ex, sx * ra), ey, sy * rb), esq: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const c0 = esq.map(([x, y]) => P(e0, x, y)), c1 = esq.map(([x, y]) => P(e1, x, y)), nm = ['+ancho +alto', '−ancho +alto', '−ancho −alto', '+ancho −alto'];
    c0.forEach((p, i) => { vertices.push({ tipo: 'extremo', p, uid: t.uid, txt: `Vértice inicio (${nm[i]})` }); sn('extremo', p, `Vértice inicio (${nm[i]})`); });
    c1.forEach((p, i) => { vertices.push({ tipo: 'extremo', p, uid: t.uid, txt: `Vértice final (${nm[i]})` }); sn('extremo', p, `Vértice final (${nm[i]})`); });
    const ar = (id: string, a: V3, b: V3, txt: string) => { aristas.push({ uid: t.uid, id, kind: 'recta', a, b, long: dist(a, b), pts: [a, b], txt: `${txt} · ${r1(dist(a, b))} mm` }); sn('medio', mid(a, b), `Punto medio de ${txt.toLowerCase()}`); };
    for (let i = 0; i < 4; i++) ar(`l${i}`, c0[i], c1[i], `Arista longitudinal ${nm[i]}`);
    for (let i = 0; i < 4; i++) { ar(`i${i}`, c0[i], c0[(i + 1) % 4], `Arista del inicio ${i + 1}`); ar(`f${i}`, c1[i], c1[(i + 1) % 4], `Arista del final ${i + 1}`); }
    const cara = (id: string, c: V3, n: V3, loop: V3[], area: number, txt: string) => { caras.push({ uid: t.uid, id, c, n, area, borde: [[...loop, loop[0]]], txt: `${txt} · ${Math.round(area / 100) / 100} dm²` }); sn('centro', c, `Centro de ${txt.toLowerCase()}`); };
    cara('ini', e0, [-u[0], -u[1], -u[2]], c0, 4 * ra * rb, 'Cara del inicio'); cara('fin', e1, u, c1, 4 * ra * rb, 'Cara del final');
    cara('+x', add(cm, ex, ra), ex, [c0[0], c1[0], c1[3], c0[3]], 2 * rb * L, 'Cara lateral +ancho'); cara('-x', add(cm, ex, -ra), [-ex[0], -ex[1], -ex[2]], [c0[1], c1[1], c1[2], c0[2]], 2 * rb * L, 'Cara lateral −ancho');
    cara('+y', add(cm, ey, rb), ey, [c0[0], c1[0], c1[1], c0[1]], 2 * ra * L, 'Cara lateral +alto'); cara('-y', add(cm, ey, -rb), [-ey[0], -ey[1], -ey[2]], [c0[3], c1[3], c1[2], c0[2]], 2 * ra * L, 'Cara lateral −alto');
  } else {
    const Q = (e: V3, th: number): V3 => add(add(e, ex, ra * Math.cos(th)), ey, rb * Math.sin(th)), circ0: V3[] = [], circ1: V3[] = [];
    for (let i = 0; i <= N_ARCO; i++) { const th = (i / N_ARCO) * 2 * Math.PI; circ0.push(Q(e0, th)); circ1.push(Q(e1, th)); }
    const quad = ['+ancho', '+alto', '−ancho', '−alto'], rr = Math.max(ra, rb), per = Math.PI * (3 * (ra + rb) - Math.sqrt((3 * ra + rb) * (ra + 3 * rb)));
    for (let k = 0; k < 4; k++) {
      const q0 = Q(e0, (k * Math.PI) / 2), q1 = Q(e1, (k * Math.PI) / 2);
      vertices.push({ tipo: 'cuadrante', p: q0, uid: t.uid, txt: `Cuadrante inicio (${quad[k]})` }, { tipo: 'cuadrante', p: q1, uid: t.uid, txt: `Cuadrante final (${quad[k]})` }); sn('cuadrante', q0, `Cuadrante inicio (${quad[k]})`); sn('cuadrante', q1, `Cuadrante final (${quad[k]})`);
      aristas.push({ uid: t.uid, id: `g${k}`, kind: 'recta', a: q0, b: q1, long: L, pts: [q0, q1], txt: `Generatriz ${quad[k]} · ${r1(L)} mm` }); sn('medio', mid(q0, q1), `Punto medio de la generatriz ${quad[k]}`);
    }
    aristas.push({ uid: t.uid, id: 'c0', kind: 'circulo', a: circ0[0], b: circ0[0], c: e0, r: rr, n: [-u[0], -u[1], -u[2]], long: per, pts: circ0, txt: `Circunferencia del inicio · Ø${r1(2 * rr)} mm` }, { uid: t.uid, id: 'c1', kind: 'circulo', a: circ1[0], b: circ1[0], c: e1, r: rr, n: u, long: per, pts: circ1, txt: `Circunferencia del final · Ø${r1(2 * rr)} mm` });
    const ar = Math.PI * ra * rb;
    caras.push({ uid: t.uid, id: 'ini', c: e0, n: [-u[0], -u[1], -u[2]], area: ar, borde: [circ0], txt: `Cara del inicio · ${Math.round(ar / 100) / 100} dm²` }, { uid: t.uid, id: 'fin', c: e1, n: u, area: ar, borde: [circ1], txt: `Cara del final · ${Math.round(ar / 100) / 100} dm²` });
    const lat = per * L; caras.push({ uid: t.uid, id: 'lat', c: cm, n: ex, area: lat, borde: [circ0, circ1, ...[0, 1, 2, 3].map(k => [Q(e0, (k * Math.PI) / 2), Q(e1, (k * Math.PI) / 2)])], txt: `Superficie lateral · ${Math.round(lat / 100) / 100} dm²` });
  }
  // Bridas, contrabridas y juntas de las uniones: punto central en cada una de sus dos caras
  { const JG = 1.5, pq = new Set(t.pzQuita ?? []), pzf = (id: string, nom: string, d: number, th: number) => { if (pq.has(id)) return; sn('centro', add(t.p0, u, d - th / 2), `Centro de ${nom} · cara A`); sn('centro', add(t.p0, u, d + th / 2), `Centro de ${nom} · cara B`); };
    if (t.brIni) { const b = bridaDeSub(t, t.brIni); pzf('brIni', 'la brida del inicio', trim[0] + b.t / 2 + JG, b.t); } else if (un) pzf('brIni', 'la contrabrida del inicio', trim[0] + un.caraB.t / 2 + JG, un.caraB.t);
    if (un && !t.brIni && trim[0] < 1e-6) pzf('junta', 'la junta', 0, 2 * JG);
    if (t.brFin) { const b = bridaDeSub(t, t.brFin); pzf('brFin', 'la brida del final', t.long - trim[1] - b.t / 2 - JG, b.t); } }
  // Penetración: punto central en las dos caras de cada pieza (anillo, bridas, juntas)
  if (t.pen) {
    const pn = penetracionDe(t), Lp = pn?.L ?? 208, bt = pn?.brida.t ?? 6, c = t.long / 2, qt = new Set(t.pen.quita ?? []);
    const pieza = (id: string, nom: string, a: number, b: number) => { if (qt.has(id)) return; sn('centro', add(t.p0, u, a), `Centro de ${nom} · cara A`); sn('centro', add(t.p0, u, b), `Centro de ${nom} · cara B`); };
    pieza('anillo', 'el anillo de la penetración', c - Lp / 2, c + Lp / 2);
    for (const [k, sg] of [[1, -1], [2, 1]] as const) { const x = (d0: number, d1: number): [number, number] => (sg < 0 ? [c - d1, c - d0] : [c + d0, c + d1]), lado = k === 1 ? 'inicio' : 'final';
      pieza(`br${k}`, `la brida del anillo (${lado})`, ...x(Lp / 2 - bt, Lp / 2)); pieza(`ju${k}`, `la junta (${lado})`, ...x(Lp / 2, Lp / 2 + 3)); pieza(`bd${k}`, `la brida del ducto (${lado})`, ...x(Lp / 2 + 3, Lp / 2 + 3 + bt)); }
  }
  return { uid: t.uid, vertices, snaps, aristas, caras, marco: { p0: t.p0, u, ex, ey, s0, s1, circ, ra, rb } };
}

/** Cara de un tramo que contiene (o está más cerca de) un punto de su superficie. */
export function caraEn(g: GeoTramo, p: V3): Cara | null {
  const m = g.marco, w = sub(p, m.p0), s = dot(w, m.u), x = dot(w, m.ex), y = dot(w, m.ey), tol = Math.max(2, 0.004 * (m.s1 - m.s0));
  const get = (id: string) => g.caras.find(c => c.id === id) ?? null;
  if (s <= m.s0 + tol) return get('ini'); if (s >= m.s1 - tol) return get('fin');
  if (m.circ) { const c = get('lat'); if (!c) return null; const q = norm([m.ex[0] * x + m.ey[0] * y, m.ex[1] * x + m.ey[1] * y, m.ex[2] * x + m.ey[2] * y]); return { ...c, n: q }; }
  return Math.abs(x) / m.ra >= Math.abs(y) / m.rb ? get(x >= 0 ? '+x' : '-x') : get(y >= 0 ? '+y' : '-y');
}

/** Proyección mundo → pantalla (px); null si queda detrás de la cámara */
export type Proy = (p: V3) => [number, number] | null;

/** Marca de objeto más cercana al puntero (px) entre las activas; null si ninguna está a menos de `radio` px. */
export function mejorMarca(gs: GeoTramo[], proy: Proy, mx: number, my: number, tipos: ReadonlySet<SnapTipo>, radio = 14, solo?: 'vertices'): Marca | null {
  let best: Marca | null = null, bs = Infinity;
  for (const g of gs) for (const m of solo === 'vertices' ? g.vertices : g.snaps) {
    if (!solo && !tipos.has(m.tipo)) continue; const q = proy(m.p); if (!q) continue; const d = Math.hypot(q[0] - mx, q[1] - my); if (d > radio) continue;
    const sc = d + PRIO[m.tipo] * 0.6; if (sc < bs) { best = m; bs = sc; }
  }
  return best;
}

/** Punto más cercano a (mx,my) sobre un segmento en pantalla y su parámetro */
function cercaSeg(a: [number, number], b: [number, number], mx: number, my: number): { d: number; t: number } {
  const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy, t = l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((mx - a[0]) * vx + (my - a[1]) * vy) / l2));
  return { d: Math.hypot(a[0] + vx * t - mx, a[1] + vy * t - my), t };
}
/** Arista más cercana al puntero (px) y el punto de ella bajo el cursor (en el modelo). */
export function mejorArista(gs: GeoTramo[], proy: Proy, mx: number, my: number, radio = 10): { arista: Arista; p: V3; d: number } | null {
  let best: { arista: Arista; p: V3; d: number } | null = null;
  for (const g of gs) for (const a of g.aristas) for (let i = 0; i + 1 < a.pts.length; i++) {
    const A = proy(a.pts[i]), B = proy(a.pts[i + 1]); if (!A || !B) continue; const { d, t } = cercaSeg(A, B, mx, my); if (d > radio || (best && d >= best.d)) continue;
    best = { arista: a, p: add(a.pts[i], sub(a.pts[i + 1], a.pts[i]), t), d };
  }
  return best;
}
/** Punto 'cercano' (osnap): el más cercano sobre cualquier arista */
export function marcaCercana(gs: GeoTramo[], proy: Proy, mx: number, my: number, radio = 12): Marca | null {
  const r = mejorArista(gs, proy, mx, my, radio); return r ? { tipo: 'cercano', p: r.p, uid: r.arista.uid, txt: 'Cercano (sobre arista)' } : null;
}

/** Lo que devuelve la herramienta de selección geométrica al hacer clic */
export interface GeoRes { modo: 'punto' | 'vertice' | 'arista' | 'cara'; uid: string; /** punto de referencia (el marcado; en arista su punto medio o el clicado; en cara su centro) */ p: V3; txt: string; /** arista recta: su sentido; cara: su normal */ dir?: V3; /** cara: punto del plano */ c?: V3; /** tipo de marca de objeto, si es un punto */ snap?: SnapTipo; resaltado?: V3[][]; extra?: string }

export function resDeMarca(m: Marca): GeoRes { return { modo: m.tipo === 'extremo' || m.tipo === 'cuadrante' ? 'vertice' : 'punto', snap: m.tipo, uid: m.uid, p: m.p, txt: `${SNAP_NOMBRE[m.tipo]} · ${m.txt}` }; }
export function resDeArista(a: Arista, p: V3): GeoRes {
  if (a.kind === 'circulo') return { modo: 'arista', uid: a.uid, p: a.c!, txt: a.txt, dir: a.n, extra: `centro (${a.c!.map(Math.round).join(', ')})`, resaltado: [a.pts] };
  const d = norm(sub(a.b, a.a)); return { modo: 'arista', uid: a.uid, p: mid(a.a, a.b), txt: a.txt, dir: d, extra: `de (${a.a.map(Math.round).join(', ')}) a (${a.b.map(Math.round).join(', ')})`, resaltado: [[a.a, a.b]], c: p };
}
export function resDeCara(c: Cara): GeoRes { return { modo: 'cara', uid: c.uid, p: c.c, c: c.c, dir: c.n, txt: c.txt, resaltado: c.borde }; }

/** Posición (mm) sobre un eje (origen o, sentido u) a la que lleva un resultado geométrico; texto de error si no se puede (cara paralela al eje). */
export function posicionSobreEje(res: GeoRes, o: V3, u: V3): number | string {
  if (res.modo === 'cara') { const n = res.dir!, c = res.c ?? res.p, den = dot(n, u); if (Math.abs(den) < 0.05) return 'La cara es paralela al eje del tramo: elige otra cara, una arista o un punto'; return dot(sub(c, o), n) / den; }
  return dot(sub(res.p, o), u);
}
