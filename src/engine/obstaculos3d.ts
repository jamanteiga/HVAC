// Obstáculos del trazado: estructura (acero), cenefa de habilitación (aluminio), tuberías, bandejas, equipos… y la holgura de 50 mm de los ductos respecto a ellos.
import type { Tramo3d } from './ductos3d';
import type { DuctRow, Dir3 } from './types';

export type V3 = [number, number, number];
export type TipoObst = 'estructura' | 'refuerzo' | 'cubierta' | 'cenefa' | 'tuberia' | 'bandeja' | 'equipo' | 'ducto' | 'mantenimiento' | 'montaje';
export interface Obstaculo3d {
  /** acero estructural (AH36 / DH36), aluminio… */ material?: string; /** dibujo del que procede (para copiar o borrar de una vez) */ grupo?: string; /** elemento inclinado: se representa por su caja envolvente */ inclinado?: boolean;
  /** caja girada (elemento inclinado): centro, eje longitudinal u, eje del ancho w (unitarios) y medidas L (a lo largo de u), W (a lo largo de w) y H (el tercero); `a`/`b` guardan su caja envolvente */ or?: CajaGirada;
  id: string; tipo: TipoObst; nombre: string; forma: 'caja' | 'cilindro';
  /** caja: dos esquinas opuestas · cilindro: extremos del eje */ a: V3; b: V3;
  /** cilindro: diámetro exterior (mm) */ d?: number; /** tubería: espesor de aislante (mm) */ ais?: number;
  /** el ducto puede atravesarlo (siempre perpendicular al elemento y con penetración estanca) */ atravesable: boolean; /** zona de fuego (junta de fibra de vidrio en lugar de goma) */ fuego?: boolean;
  /** zona de mantenimiento o montaje que acompaña a un elemento de la línea: al moverlo se traslada con él (p0 = su inicio cuando se creó o se actualizó la zona) */ ancla?: { uid: string; p0: V3 };
}
export interface CajaGirada { c: V3; u: V3; w: V3; L: number; W: number; H: number }
/** Tercer eje de una caja girada (u × w) */
export const ejeN = (or: CajaGirada): V3 => [or.u[1] * or.w[2] - or.u[2] * or.w[1], or.u[2] * or.w[0] - or.u[0] * or.w[2], or.u[0] * or.w[1] - or.u[1] * or.w[0]];
/** Las 8 esquinas de una caja girada */
export function esquinasGirada(or: CajaGirada): V3[] { const n = ejeN(or), out: V3[] = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) out.push([0, 1, 2].map(m => or.c[m] + or.u[m] * i * or.L / 2 + or.w[m] * j * or.W / 2 + n[m] * k * or.H / 2) as V3); return out; }
/** Caja envolvente (alineada con los ejes) de una caja girada */
export function envolventeGirada(or: CajaGirada): { a: V3; b: V3 } { const q = esquinasGirada(or); return { a: [0, 1, 2].map(m => Math.min(...q.map(x => x[m]))) as V3, b: [0, 1, 2].map(m => Math.max(...q.map(x => x[m]))) as V3 }; }
/** Distancia de un punto a una caja girada (0 dentro) */
export function distPuntoGirada(p: V3, or: CajaGirada): number { const n = ejeN(or), d: V3 = [p[0] - or.c[0], p[1] - or.c[1], p[2] - or.c[2]], ls = [or.u, or.w, n], hs = [or.L / 2, or.W / 2, or.H / 2]; let s = 0; for (let i = 0; i < 3; i++) { const x = Math.abs(d[0] * ls[i][0] + d[1] * ls[i][1] + d[2] * ls[i][2]) - hs[i]; if (x > 0) s += x * x; } return Math.sqrt(s); }
export const TIPO_OBST: Record<TipoObst, { nombre: string; color: number; material: string }> = {
  estructura: { nombre: 'Estructura', color: 0x8b1e3f, material: 'Acero' }, refuerzo: { nombre: 'Refuerzo / perfil', color: 0xa3294d, material: 'Acero' }, cubierta: { nombre: 'Cubierta / refuerzos', color: 0x8b1e3f, material: 'Acero' }, cenefa: { nombre: 'Cenefa de habilitación', color: 0xbcc6d0, material: 'Aluminio' },
  mantenimiento: { nombre: 'Zona de mantenimiento', color: 0x8b5cf6, material: 'Zona' }, montaje: { nombre: 'Zona de montaje', color: 0x38bdf8, material: 'Zona' },
  tuberia: { nombre: 'Tubería', color: 0x2563eb, material: 'Tubería' }, bandeja: { nombre: 'Bandeja eléctrica', color: 0xf59e0b, material: 'Bandeja' }, equipo: { nombre: 'Equipo', color: 0x475569, material: 'Equipo' }, ducto: { nombre: 'Otro ducto', color: 0x16a34a, material: 'Ducto' },
};
/** Zona de mantenimiento o montaje: el ducto puede tocar sus caras pero no entrar en ella */
export const esZona = (o: Obstaculo3d) => o.tipo === 'mantenimiento' || o.tipo === 'montaje';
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
  if (o.or) { const r = o.or, p0: V3 = [r.c[0] - r.u[0] * r.L / 2, r.c[1] - r.u[1] * r.L / 2, r.c[2] - r.u[2] * r.L / 2], p1: V3 = [r.c[0] + r.u[0] * r.L / 2, r.c[1] + r.u[1] * r.L / 2, r.c[2] + r.u[2] * r.L / 2];  const ax = eje(r.u);
    return { uid: `obst:${o.id}`, p0, p1, dir: DIR[ax], v: [...r.u] as V3, libre: true, long: r.L, forma: 'rect', d: 0, a: r.W, h: r.H, pared: 1, aire: 'impulsion', flujo: 1, linea: o.nombre, ex: [...r.w] as V3 } as Tramo3d; }
  const c = cajaDe(o), dim = [0, 1, 2].map(i => c.hi[i] - c.lo[i]); let ax: number;
  if (o.forma === 'cilindro') ax = eje([o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]]); else ax = dim[0] >= dim[1] && dim[0] >= dim[2] ? 0 : dim[1] >= dim[2] ? 1 : 2;
  const otros = [0, 1, 2].filter(i => i !== ax).sort((p, q) => dim[q] - dim[p]), w = otros[0], hh = otros[1], u: V3 = [0, 0, 0]; u[ax] = 1;
  const p0: V3 = o.forma === 'cilindro' ? (o.a[ax] <= o.b[ax] ? [...o.a] as V3 : [...o.b] as V3) : [(c.lo[0] + c.hi[0]) / 2, (c.lo[1] + c.hi[1]) / 2, (c.lo[2] + c.hi[2]) / 2], p1: V3 = [...p0] as V3;
  if (o.forma === 'cilindro') { p1[ax] = Math.max(o.a[ax], o.b[ax]); p0[ax] = Math.min(o.a[ax], o.b[ax]); } else { p0[ax] = c.lo[ax]; p1[ax] = c.hi[ax]; }
  const exv: V3 = [0, 0, 0]; exv[w] = 1;
  return { uid: `obst:${o.id}`, p0, p1, dir: DIR[ax], v: u, libre: false, long: dim[ax], forma: o.forma === 'cilindro' ? 'circ' : 'rect', d: o.forma === 'cilindro' ? (o.d ?? 100) + 2 * (o.ais ?? 0) : 0, a: dim[w], h: dim[hh], pared: 1, aire: 'impulsion', flujo: 1, linea: o.nombre, ex: exv } as unknown as Tramo3d;
}

/** Distancia del cuerpo de un tramo a una caja girada: se muestrea su eje y se resta su radio equivalente (circunscrito en rectangulares: del lado de la seguridad) */
export function distTramoGirada(t: Tramo3d, or: CajaGirada): number {
  const rEq = (t.forma === 'circ' ? t.d / 2 : Math.hypot(t.a, t.h) / 2) + (t.ais ?? 0), n = Math.max(2, Math.ceil(t.long / 50)); let m = Infinity;
  for (let i = 0; i <= n; i++) { const f = i / n; m = Math.min(m, distPuntoGirada([t.p0[0] + (t.p1[0] - t.p0[0]) * f, t.p0[1] + (t.p1[1] - t.p0[1]) * f, t.p0[2] + (t.p1[2] - t.p0[2]) * f], or)); }
  return Math.max(0, m - rEq);
}
export interface Incumple { uid: string; obst: string; nombre: string; dist: number }
/** Tramos de la red a menos de `min` mm de un obstáculo (o dentro de él). Los atravesables se cruzan en perpendicular sin incumplir. */
export function holguras(D: DuctRow[], lay: Map<string, Tramo3d>, obst: Obstaculo3d[], min = 50): Incumple[] {
  const out: Incumple[] = [], cs = obst.map(o => ({ o, c: cajaDe(o) }));
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.long < 1) continue; const ct = cajaTramo(t), ax = eje(t.v);
    for (const { o, c } of cs) {
      if (esZona(o)) continue; // las zonas tienen su propia regla (se toca, no se entra)
      if (o.or) { const d = distTramoGirada(t, o.or); if (d < min - 1e-6) out.push({ uid: r.uid, obst: o.id, nombre: o.nombre, dist: Math.round(d * 10) / 10 }); continue; }
      const d = distCajas(ct, c); if (d >= min - 1e-6) continue;
      if (o.atravesable && ax === ejeFino(c) && cruzaEnPerpendicular(ct, c, ax)) continue;
      out.push({ uid: r.uid, obst: o.id, nombre: o.nombre, dist: Math.round(d * 10) / 10 });
    }
  }
  return out;
}
/** El tramo, que va según el eje fino del obstáculo, lo cruza por dentro de su contorno (sin salirse por los lados) */
function cruzaEnPerpendicular(ct: Caja, c: Caja, ax: number): boolean { for (let i = 0; i < 3; i++) if (i !== ax && (ct.lo[i] < c.lo[i] - 1e-6 || ct.hi[i] > c.hi[i] + 1e-6)) return false; return true; }

export interface Invasion { uid: string; obst: string; nombre: string; tipo: 'mantenimiento' | 'montaje'; /** mm que el ducto entra en la zona */ prof: number }
/** Tramos que penetran en una zona de mantenimiento o montaje. Tocar la cara (≤ 0,5 mm) es válido. */
export function invasionZonas(D: DuctRow[], lay: Map<string, Tramo3d>, obst: Obstaculo3d[]): Invasion[] {
  const out: Invasion[] = [], zs = obst.filter(esZona); if (!zs.length) return out;
  // El elemento al que está anclada la zona y los tramos pegados a él (saltando componentes) no la invaden: la zona los rodea
  const vecinos = (u: string) => D.filter(x => x.uid !== u && (x.continuaDe === u || x.padre === u || D.find(y => y.uid === u)?.continuaDe === x.uid || D.find(y => y.uid === u)?.padre === x.uid));
  const exentos = new Map<string, Set<string>>(); for (const o of zs) if (o.ancla) { const e = new Set<string>([o.ancla.uid]); let fr = [o.ancla.uid]; for (let n = 0; n < 4 && fr.length; n++) { const nx: string[] = []; for (const u of fr) for (const v of vecinos(u)) if (!e.has(v.uid)) { e.add(v.uid); if (v.comp) nx.push(v.uid); } fr = nx; } exentos.set(o.id, e); }
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.long < 1) continue; const ct = cajaTramo(t), rad = (t.forma === 'circ' ? t.d / 2 : Math.max(t.a, t.h) / 2) + (t.ais ?? 0);
    for (const o of zs) {
      if (exentos.get(o.id)?.has(r.uid)) continue; let prof = 0;
      if (o.or) { const d = distTramoGirada(t, o.or); prof = rad - d; }
      else { const c = cajaDe(o); let m = Infinity; for (let i = 0; i < 3; i++) m = Math.min(m, Math.min(ct.hi[i], c.hi[i]) - Math.max(ct.lo[i], c.lo[i])); prof = m; }
      if (prof > 0.5) out.push({ uid: r.uid, obst: o.id, nombre: o.nombre, tipo: o.tipo as Invasion['tipo'], prof: Math.round(prof * 10) / 10 });
    }
  }
  return out;
}
