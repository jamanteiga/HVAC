// Huecos que las penetraciones estancas abren en las chapas (mamparos, cubiertas…) que atraviesan: el corte E×F (circular: Ø D3) del plano de la penetración.
import { ejeAnchoBase, type Tramo3d } from './ductos3d';
import { penetracion2De } from './bridas3d';
import { cajaDe, distPuntoGirada, type Obstaculo3d, type V3 } from './obstaculos3d';

export interface HuecoObst { /** centro del corte (punto medio de la penetración) */ c: V3; /** eje de paso del ducto */ dir: V3; ex: V3; ey: V3; /** medidas del corte (mm) */ w: number; h: number; circ: boolean; uid: string }

const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** ¿Está el punto en el interior (o a ≤ tol de) la chapa? */
export function dentroDeObst(p: V3, o: Obstaculo3d, tol = 1): boolean {
  if (o.or) return distPuntoGirada(p, o.or) <= tol;
  if (o.forma === 'cilindro') return false;
  const c = cajaDe(o); return [0, 1, 2].every(i => p[i] >= c.lo[i] - tol && p[i] <= c.hi[i] + tol);
}

/** Para cada obstáculo atravesable, los cortes de las penetraciones de ducto que lo cruzan. */
export function huecosDeObstaculos(tr: readonly Tramo3d[], obst: readonly Obstaculo3d[]): Map<string, HuecoObst[]> {
  const out = new Map<string, HuecoObst[]>();
  const cruzV = cruz;
  for (const t of tr) {
    const dir = t.v as V3, ex = (t.ex ?? ejeAnchoBase(dir)) as V3, ey = cruzV(dir, ex), circ = t.forma === 'circ';
    // la penetración puede ser el propio tramo (centro en su punto medio) o un punto "pen" a una distancia del inicio
    const cs: { c: V3; e1?: number | null; estanca?: boolean }[] = [];
    if (t.pen) cs.push({ c: [(t.p0[0] + t.p1[0]) / 2, (t.p0[1] + t.p1[1]) / 2, (t.p0[2] + t.p1[2]) / 2], e1: t.pen.e1, estanca: t.pen.estanca !== false });
    for (const p of t.pts ?? []) if (p.cat === 'pen') cs.push({ c: [t.p0[0] + dir[0] * p.d, t.p0[1] + dir[1] * p.d, t.p0[2] + dir[2] * p.d], e1: p.e1, estanca: p.estanca !== false });
    for (const q of cs) {
      const pn = penetracion2De(t, q.e1, null, q.estanca); if (!pn) continue;
      const w = circ ? (pn.D3 ?? pn.cExt + 5) : (pn.E ?? pn.cExt + 5), h = circ ? w : (pn.F ?? pn.dExt + 5);
      for (const o of obst) { if (!o.atravesable || !dentroDeObst(q.c, o)) continue; const l = out.get(o.id) ?? []; l.push({ c: q.c, dir, ex, ey, w, h, circ, uid: t.uid }); out.set(o.id, l); }
    }
  }
  return out;
}
