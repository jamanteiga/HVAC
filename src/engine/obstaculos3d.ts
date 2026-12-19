// Obstáculos del trazado: estructura (acero), cenefa de habilitación (aluminio), tuberías, bandejas, equipos… y la holgura de 50 mm de los ductos respecto a ellos.
import type { Tramo3d } from './ductos3d';
import type { DuctRow, Dir3 } from './types';

export type V3 = [number, number, number];
export type TipoObst = 'estructura' | 'refuerzo' | 'cubierta' | 'cenefa' | 'tuberia' | 'bandeja' | 'equipo' | 'ducto';
export interface Obstaculo3d {
  /** acero estructural (AH36 / DH36), aluminio… */ material?: string; /** dibujo del que procede (para copiar o borrar de una vez) */ grupo?: string; /** elemento inclinado: se representa por su caja envolvente */ inclinado?: boolean;
  id: string; tipo: TipoObst; nombre: string; forma: 'caja' | 'cilindro';
  /** caja: dos esquinas opuestas · cilindro: extremos del eje */ a: V3; b: V3;
  /** cilindro: diámetro exterior (mm) */ d?: number; /** tubería: espesor de aislante (mm) */ ais?: number;
  /** el ducto puede atravesarlo (siempre perpendicular al elemento y con penetración estanca) */ atravesable: boolean; /** zona de fuego (junta de fibra de vidrio en lugar de goma) */ fuego?: boolean;
}
export const TIPO_OBST: Record<TipoObst, { nombre: string; color: number; material: string }> = {
  estructura: { nombre: 'Estructura', color: 0x8b1e3f, material: 'Acero' }, refuerzo: { nombre: 'Refuerzo / perfil', color: 0xa3294d, material: 'Acero' }, cubierta: { nombre: 'Cubierta / refuerzos', color: 0x8b1e3f, material: 'Acero' }, cenefa: { nombre: 'Cenefa de habilitación', color: 0xbcc6d0, material: 'Aluminio' },
  tuberia: { nombre: 'Tubería', color: 0x2563eb, material: 'Tubería' }, bandeja: { nombre: 'Bandeja eléctrica', color: 0xf59e0b, material: 'Bandeja' }, equipo: { nombre: 'Equipo', color: 0x475569, material: 'Equipo' }, ducto: { nombre: 'Otro ducto', color: 0x16a34a, material: 'Ducto' },
};
export interface Caja { lo: V3; hi: V3 }
const eje = (d: V3) => Math.abs(d[0]) > 0.5 ? 0 : Math.abs(d[1]) > 0.5 ? 1 : 2;

/** Caja envolvente (alineada con los ejes) de un obstáculo; el cilindro se toma como su caja envolvente (exacta para tuberías paralelas a un eje). */
export function cajaDe(o: Obstaculo3d): Caja {
  if (o.forma === 'cilindro') { const r = (o.d ?? 100) / 2 + (o.ais ?? 0); return { lo: [0, 1, 2].map(i => Math.min(o.a[i], o.b[i]) - r) as V3, hi: [0, 1, 2].map(i => Math.max(o.a[i], o.b[i]) + r) as V3 }; }
  return { lo: [0, 1, 2].map(i => Math.min(o.a[i], o.b[i])) as V3, hi: [0, 1, 2].map(i => Math.max(o.a[i], o.b[i])) as V3 };
}
/** Eje del menor espesor (0=X, 1=Y, 2=Z): la dirección en que se atraviesa una chapa */
export function ejeFino(c: Caja): 0 | 1 | 2 { const d = [0, 1, 2].map(i => c.hi[i] - c.lo[i]); return (d[0] <= d[1] && d[0] <= d[2] ? 0 : d[1] <= d[2] ? 1 : 2) as 0 | 1 | 2; }

/** Distancia entre dos cajas (0 si se solapan) */
export function distCajas(a: Caja, b: Caja): number { let s = 0; for (let i = 0; i < 3; i++) { const g = Math.max(0, b.lo[i] - a.hi[i], a.lo[i] - b.hi[i]); s += g * g; } return Math.sqrt(s); }

/** Caja envolvente del cuerpo de un tramo (sección y aislante incluidos) */
export function cajaTramo(t: Tramo3d): Caja {
  const u = t.v, ex = (t.ex ?? [0, 0, 0]) as V3, circ = t.forma === 'circ', ext: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) { if (circ) ext[i] = (t.d / 2) * Math.sqrt(Math.max(0, 1 - u[i] * u[i])); else { const ey: V3 = [u[1] * ex[2] - u[2] * ex[1], u[2] * ex[0] - u[0] * ex[2], u[0] * ex[1] - u[1] * ex[0]]; ext[i] = Math.abs(ex[i]) * t.a / 2 + Math.abs(ey[i]) * t.h / 2; } ext[i] += t.ais ?? 0; }
  return { lo: [0, 1, 2].map(i => Math.min(t.p0[i], t.p1[i]) - ext[i]) as V3, hi: [0, 1, 2].map(i => Math.max(t.p0[i], t.p1[i]) + ext[i]) as V3 };
}

const DIR: Record<number, Dir3> = { 0: '+X', 1: '+Y', 2: '+Z' };
/** Un obstáculo como tramo (para reutilizar vértices, aristas, caras y osnap) */
export function obstaculoATramo(o: Obstaculo3d): Tramo3d {
  const c = cajaDe(o), dim = [0, 1, 2].map(i => c.hi[i] - c.lo[i]); let ax: number;
  if (o.forma === 'cilindro') ax = eje([o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]]); else ax = dim[0] >= dim[1] && dim[0] >= dim[2] ? 0 : dim[1] >= dim[2] ? 1 : 2;
  const otros = [0, 1, 2].filter(i => i !== ax).sort((p, q) => dim[q] - dim[p]), w = otros[0], hh = otros[1], u: V3 = [0, 0, 0]; u[ax] = 1;
  const p0: V3 = o.forma === 'cilindro' ? (o.a[ax] <= o.b[ax] ? [...o.a] as V3 : [...o.b] as V3) : [(c.lo[0] + c.hi[0]) / 2, (c.lo[1] + c.hi[1]) / 2, (c.lo[2] + c.hi[2]) / 2], p1: V3 = [...p0] as V3;
  if (o.forma === 'cilindro') { p1[ax] = Math.max(o.a[ax], o.b[ax]); p0[ax] = Math.min(o.a[ax], o.b[ax]); } else { p0[ax] = c.lo[ax]; p1[ax] = c.hi[ax]; }
  const exv: V3 = [0, 0, 0]; exv[w] = 1;
  return { uid: `obst:${o.id}`, p0, p1, dir: DIR[ax], v: u, libre: false, long: dim[ax], forma: o.forma === 'cilindro' ? 'circ' : 'rect', d: o.forma === 'cilindro' ? (o.d ?? 100) + 2 * (o.ais ?? 0) : 0, a: dim[w], h: dim[hh], pared: 1, aire: 'impulsion', flujo: 1, linea: o.nombre, ex: exv } as unknown as Tramo3d;
}

export interface Incumple { uid: string; obst: string; nombre: string; dist: number }
/** Tramos de la red a menos de `min` mm de un obstáculo (o dentro de él). Los atravesables se cruzan en perpendicular sin incumplir. */
export function holguras(D: DuctRow[], lay: Map<string, Tramo3d>, obst: Obstaculo3d[], min = 50): Incumple[] {
  const out: Incumple[] = [], cs = obst.map(o => ({ o, c: cajaDe(o) }));
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.long < 1) continue; const ct = cajaTramo(t), ax = eje(t.v);
    for (const { o, c } of cs) {
      const d = distCajas(ct, c); if (d >= min - 1e-6) continue;
      if (o.atravesable && ax === ejeFino(c) && cruzaEnPerpendicular(ct, c, ax)) continue;
      out.push({ uid: r.uid, obst: o.id, nombre: o.nombre, dist: Math.round(d * 10) / 10 });
    }
  }
  return out;
}
/** El tramo, que va según el eje fino del obstáculo, lo cruza por dentro de su contorno (sin salirse por los lados) */
function cruzaEnPerpendicular(ct: Caja, c: Caja, ax: number): boolean { for (let i = 0; i < 3; i++) if (i !== ax && (ct.lo[i] < c.lo[i] - 1e-6 || ct.hi[i] > c.hi[i] + 1e-6)) return false; return true; }
