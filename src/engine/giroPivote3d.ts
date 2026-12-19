// Giro de un ducto (y de todo lo que cuelga de él) alrededor de un punto cualquiera: centro de una cara o de un extremo, vértice, o un cuadrante de una arista circular.
import type { DuctRow, Dir3 } from './types';
import { layout3d, ejeCercano } from './ductos3d';
export type V3 = [number, number, number];
/** Rotación de Rodrigues del vector v alrededor del eje unitario k un ángulo th (rad) */
export function rotaVec(v: readonly number[], k: readonly number[], th: number): V3 {
  const c = Math.cos(th), s = Math.sin(th), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = k[1] * v[2] - k[2] * v[1], y = k[2] * v[0] - k[0] * v[2], z = k[0] * v[1] - k[1] * v[0];
  return [v[0] * c + x * s + k[0] * d * (1 - c), v[1] * c + y * s + k[1] * d * (1 - c), v[2] * c + z * s + k[2] * d * (1 - c)];
}
export interface PlanGiro { parches: Record<string, Partial<DuctRow>>; /** segmentos del resultado (para previsualizar) */ previa: [V3, V3][]; /** el tramo pasa a ser independiente */ separa: boolean; error?: string }
const EJES: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], NOMBRE: Dir3[] = ['+X', '+Y', '+Z', '-X', '-Y', '-Z'];
/** Plan del giro de `uid` y su rama (lo que cuelga de él y sus continuaciones) `grados` alrededor de `eje` pasando por `pivote`. Si el pivote no es el inicio del tramo y el tramo cuelga de otro, hay que separarlo: solo se hace con `permiteSeparar`. */
export function planGiro(D: DuctRow[], uid: string, pivote: V3, eje: V3, grados: number, permiteSeparar = true): PlanGiro {
  const vacio: PlanGiro = { parches: {}, previa: [], separa: false }, lay = layout3d(D), r = D.find(x => x.uid === uid), t = lay.get(uid); if (!r || !t) return { ...vacio, error: 'No existe el tramo' };
  const l = Math.hypot(...eje); if (l < 1e-9) return { ...vacio, error: 'Eje no válido' }; const k: V3 = [eje[0] / l, eje[1] / l, eje[2] / l], th = grados * Math.PI / 180; if (!Number.isFinite(th) || !th) return { ...vacio, error: 'Indica un ángulo' };
  const ids = new Set<string>([uid]); let ch = true; while (ch) { ch = false; for (const x of D) { const up = x.continuaDe || x.padre; if (up && ids.has(up) && !ids.has(x.uid)) { ids.add(x.uid); ch = true; } } }
  const rp = (p: readonly number[]): V3 => { const d = rotaVec([p[0] - pivote[0], p[1] - pivote[1], p[2] - pivote[2]], k, th); return [pivote[0] + d[0], pivote[1] + d[1], pivote[2] + d[2]]; };
  const enInicio = Math.hypot(t.p0[0] - pivote[0], t.p0[1] - pivote[1], t.p0[2] - pivote[2]) < 1, conectado = !!(r.padre || r.continuaDe), separa = conectado && !enInicio;
  if (separa && !permiteSeparar) return { ...vacio, error: 'El tramo cuelga de otro: el giro solo puede ser sobre su punto de inicio, o hay que permitir separarlo' };
  const cadena = new Set<string>([uid]); for (let m = true; m;) { m = false; for (const x of D) if (x.continuaDe && cadena.has(x.continuaDe) && !cadena.has(x.uid)) { cadena.add(x.uid); m = true; } }
  const parches: Record<string, Partial<DuctRow>> = {}, previa: [V3, V3][] = [];
  for (const u of ids) {
    const tu = lay.get(u); if (!tu) continue; const w = rotaVec(tu.v, k, th), c = w.map(Math.round), eje6 = c.every((x, i) => Math.abs(w[i] - x) < 1e-6) ? EJES.findIndex(e => e[0] === c[0] && e[1] === c[1] && e[2] === c[2]) : -1;
    const p: Partial<DuctRow> = eje6 >= 0 ? { dir: NOMBRE[eje6], dirV: null } : { dir: ejeCercano(w), dirV: w };
    if (u === uid) { if (separa || !conectado) { const q = rp(tu.p0); Object.assign(p, { x0: Math.round(q[0] * 10) / 10, y0: Math.round(q[1] * 10) / 10, z0: Math.round(q[2] * 10) / 10 }); } if (separa) Object.assign(p, { padre: undefined, continuaDe: undefined }); }
    else if (separa && cadena.has(u) && D.find(x => x.uid === u)?.padre) Object.assign(p, { padre: undefined }); // las continuaciones arrastran el padre del tramo
    parches[u] = p; previa.push([rp(tu.p0), rp(tu.p1)]);
  }
  return { parches, previa, separa };
}
