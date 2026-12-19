// Revisión de una ruta (polilínea) editada a mano: choques con obstáculos y otros ductos, cruces de obstáculos atravesables (penetraciones),
// codos demasiado cerca de una penetración, cambios de sección demasiado cerca de un codo y reubicación de los cambios de sección al mover vértices.
import { cajaDe, ejeFino, esZona, type Obstaculo3d, type Caja, type V3 } from './obstaculos3d';
import type { Cruce, BloqueExtra } from './autoruta3d';

export interface AvisoRuta { tipo: 'choque' | 'codo' | 'seccion' | 'oblicuo'; texto: string }
export interface RevisionRuta { cruces: Cruce[]; avisos: AvisoRuta[]; /** puntos de la ruta con el choque más fuerte (para marcarlos en el 3D) */ puntos: V3[] }
export interface OpcionesRevision { obst: Obstaculo3d[]; extra?: BloqueExtra[]; /** ancho y alto de la mayor sección (aislamiento incluido) */ a: number; h: number; holgura: number; margenPen: number; /** tramo recto mínimo (100 mm rectangular, 80 mm espirotubo) */ minTramo: number }

const EPS = 0.01;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norma = (v: V3) => Math.hypot(v[0], v[1], v[2]);
const distPuntoCaja = (p: V3, c: Caja) => { let s = 0; for (let i = 0; i < 3; i++) { const g = Math.max(0, c.lo[i] - p[i], p[i] - c.hi[i]); s += g * g; } return Math.sqrt(s); };
/** Tramo [t0, t1] (0..1) del segmento a→b dentro de la caja, o null */
function recorta(a: V3, b: V3, c: Caja): [number, number] | null {
  let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-9) { if (a[i] < c.lo[i] - EPS || a[i] > c.hi[i] + EPS) return null; continue; } let u0 = (c.lo[i] - a[i]) / d, u1 = (c.hi[i] - a[i]) / d; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) return null; }
  return [t0, t1];
}
const ortogonal = (d: V3) => d.filter(x => Math.abs(x) > EPS).length === 1;

export function revisaRuta(pts: V3[], o: OpcionesRevision, marcas: V3[] = []): RevisionRuta {
  const cruces: Cruce[] = [], avisos: AvisoRuta[] = [], puntos: V3[] = [], rOrto = Math.max(o.a, o.h) / 2, rObl = Math.hypot(o.a, o.h) / 2;
  const peor = new Map<string, { dist: number; p: V3; seg: number; nombre: string }>();
  const bloques: { id: string; nombre: string; caja: Caja; pas: boolean }[] = [...o.obst.filter(x => !esZona(x)).map(x => ({ id: x.id, nombre: x.nombre, caja: cajaDe(x), pas: !!x.atravesable })), ...(o.extra ?? []).map(x => ({ id: x.id, nombre: x.nombre, caja: x.caja, pas: false }))];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = sub(b, a), L = norma(d); if (L < EPS) continue; const r = ortogonal(d) ? rOrto : rObl, n = Math.max(2, Math.ceil(L / 25));
    for (const bl of bloques) {
      if (bl.pas) { // atravesable: si el segmento la cruza de lado a lado, es un cruce (penetración) y no un choque
        const t = ejeFino(bl.caja), rc = recorta(a, b, bl.caja);
        if (rc && rc[0] > 1e-6 && rc[1] < 1 - 1e-6 && Math.abs(d[t]) / L > 0.2) {
          const pe: V3 = [a[0] + d[0] * rc[0], a[1] + d[1] * rc[0], a[2] + d[2] * rc[0]], ps: V3 = [a[0] + d[0] * rc[1], a[1] + d[1] * rc[1], a[2] + d[2] * rc[1]];
          const cara = (x: number) => Math.abs(x - bl.caja.lo[t]) < 0.5 || Math.abs(x - bl.caja.hi[t]) < 0.5;
          if (cara(pe[t]) && cara(ps[t])) {
            cruces.push({ obst: bl.id, nombre: bl.nombre, eje: t, entra: pe, sale: ps });
            const ang = Math.acos(Math.min(1, Math.abs(d[t]) / L)) * 180 / Math.PI; if (ang > 5) avisos.push({ tipo: 'oblicuo', texto: `Cruza «${bl.nombre}» en oblicuo (${Math.round(ang)}° respecto a la normal): la penetración irá inclinada` });
            const antes = rc[0] * L, despues = (1 - rc[1]) * L; if (i > 0 && antes < o.margenPen - EPS) avisos.push({ tipo: 'codo', texto: `Codo a ${Math.round(antes)} mm de «${bl.nombre}» (recto mínimo ${o.margenPen} mm antes de la penetración)` });
            if (i + 2 < pts.length && despues < o.margenPen - EPS) avisos.push({ tipo: 'codo', texto: `Codo a ${Math.round(despues)} mm de «${bl.nombre}» (recto mínimo ${o.margenPen} mm después de la penetración)` });
            continue;
          }
        }
      }
      let m = Infinity, pm: V3 = a; for (let k = 0; k <= n; k++) { const f = k / n, p: V3 = [a[0] + d[0] * f, a[1] + d[1] * f, a[2] + d[2] * f], dd = distPuntoCaja(p, bl.caja) - r; if (dd < m) { m = dd; pm = p; } }
      if (m < o.holgura - 0.5) { const k = bl.id, q = peor.get(k); if (!q || m < q.dist) peor.set(k, { dist: m, p: pm, seg: i + 1, nombre: bl.nombre }); }
    }
  }
  for (const q of peor.values()) { avisos.unshift({ tipo: 'choque', texto: q.dist <= 0 ? `Choca con «${q.nombre}» (tramo ${q.seg}): el ducto lo invade ${Math.round(-q.dist)} mm` : `A ${Math.round(q.dist)} mm de «${q.nombre}» (tramo ${q.seg}); holgura pedida ${o.holgura} mm` }); puntos.push(q.p); }
  // tramo recto mínimo entre vértices
  for (let i = 0; i + 1 < pts.length; i++) { const L = norma(sub(pts[i + 1], pts[i])); if (L > EPS && L < o.minTramo - EPS) avisos.push({ tipo: 'codo', texto: `Tramo ${i + 1} de ${Math.round(L)} mm: por debajo del recto mínimo (${o.minTramo} mm)` }); }
  // cambios de sección: no pueden quedar a menos del recto mínimo de un codo
  marcas.forEach((m, k) => { let dmin = Infinity; for (let i = 1; i + 1 < pts.length; i++) dmin = Math.min(dmin, norma(sub(m, pts[i]))); if (Number.isFinite(dmin) && dmin < o.minTramo - EPS) avisos.push({ tipo: 'seccion', texto: `Cambio de sección ${k + 1} a ${Math.round(dmin)} mm de un codo (recto mínimo ${o.minTramo} mm)` }); });
  return { cruces, avisos, puntos };
}

/** Distancia de un punto a un segmento y fracción (0..1) del punto más cercano */
function sobreSegmento(p: V3, a: V3, b: V3): { dist: number; f: number } {
  const d = sub(b, a), L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; const f = L2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L2));
  const q: V3 = [a[0] + d[0] * f, a[1] + d[1] * f, a[2] + d[2] * f]; return { dist: norma(sub(p, q)), f };
}
/** Cambios de sección tras editar la ruta: si solo se han movido vértices, cada marca conserva su posición relativa en su segmento; si se han añadido o quitado vértices, se proyecta sobre la ruta nueva */
export function reubicaMarcas(marcas: V3[], antes: V3[], despues: V3[]): V3[] {
  return marcas.map(m => {
    let mejor = { i: 0, dist: Infinity, f: 0 }; for (let i = 0; i + 1 < antes.length; i++) { const s = sobreSegmento(m, antes[i], antes[i + 1]); if (s.dist < mejor.dist) mejor = { i, dist: s.dist, f: s.f }; }
    if (antes.length === despues.length && mejor.i + 1 < despues.length) { const a = despues[mejor.i], b = despues[mejor.i + 1]; return [a[0] + (b[0] - a[0]) * mejor.f, a[1] + (b[1] - a[1]) * mejor.f, a[2] + (b[2] - a[2]) * mejor.f] as V3; }
    let best: { dist: number; q: V3 } = { dist: Infinity, q: m }; for (let i = 0; i + 1 < despues.length; i++) { const s = sobreSegmento(m, despues[i], despues[i + 1]), a = despues[i], b = despues[i + 1]; if (s.dist < best.dist) best = { dist: s.dist, q: [a[0] + (b[0] - a[0]) * s.f, a[1] + (b[1] - a[1]) * s.f, a[2] + (b[2] - a[2]) * s.f] as V3 }; }
    return best.q;
  });
}

/** Ángulos de desvío permitidos en un codo (grados) */
export const ANGULOS_CODO = [0, 15, 30, 45, 60, 90];
const desvio = (a: V3, b: V3, c: V3): number | null => { const u = sub(b, a), v = sub(c, b), lu = norma(u), lv = norma(v); if (lu < 1 || lv < 1) return null; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv)))) * 180 / Math.PI; };
const errAng = (d: number) => Math.min(...ANGULOS_CODO.map(a => Math.abs(d - a)));
/** Error angular máximo (°) en los codos que afecta mover el vértice k a q */
export function errorCodos(pts: V3[], k: number, q: V3): number {
  const t = pts.map((x, i) => (i === k ? q : x)); let m = 0;
  for (const j of [k - 1, k, k + 1]) { if (j < 1 || j > t.length - 2) continue; const d = desvio(t[j - 1], t[j], t[j + 1]); if (d !== null) m = Math.max(m, errAng(d)); }
  return m;
}
/** Ajusta la posición de un vértice arrastrado para que los codos que lo rodean queden en 15/30/45/60/90°: el punto de la malla (10 mm) más cercano al cursor que lo cumpla; en vertical solo varía Z */
export function ajustaVertice(pts: V3[], k: number, p: V3, vert: boolean, tol = 0.6, radio = 400, malla = 5): V3 {
  const redondea = (v: number) => Math.round(v / malla) * malla; let mejor: { q: V3; err: number; d: number } | null = null;
  const prueba = (q: V3) => { const err = errorCodos(pts, k, q), d = norma(sub(q, p)), ok = err <= tol; if (!mejor || (ok ? (mejor.err > tol || d < mejor.d) : mejor.err > tol && (err < mejor.err - 1e-9 || (Math.abs(err - mejor.err) < 1e-9 && d < mejor.d)))) mejor = { q, err, d }; };
  if (vert) for (let z = redondea(p[2]) - radio; z <= p[2] + radio; z += malla) prueba([p[0], p[1], z]);
  else for (let x = redondea(p[0]) - radio; x <= p[0] + radio; x += malla) for (let y = redondea(p[1]) - radio; y <= p[1] + radio; y += malla) prueba([x, y, p[2]]);
  const r = mejor as { q: V3; err: number; d: number } | null; return r && r.err <= tol ? r.q : p;
}
