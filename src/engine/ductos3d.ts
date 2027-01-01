import type { DuctRow, Dir3, TipoAire } from './types';
import { ESPIRO_AIS, ESPIRO_AIS_L_MAX } from './components';
import { espesorEspiro } from './components';

/** Sentidos de la nave: proa +X, popa −X, babor +Y, estribor −Y, arriba +Z, abajo −Z. */
export const DIRS: { d: Dir3; nombre: string; v: [number, number, number] }[] = [
  { d: '+X', nombre: 'Proa (+X)', v: [1, 0, 0] }, { d: '-X', nombre: 'Popa (−X)', v: [-1, 0, 0] },
  { d: '+Y', nombre: 'Babor (+Y)', v: [0, 1, 0] }, { d: '-Y', nombre: 'Estribor (−Y)', v: [0, -1, 0] },
  { d: '+Z', nombre: 'Arriba (+Z)', v: [0, 0, 1] }, { d: '-Z', nombre: 'Abajo (−Z)', v: [0, 0, -1] },
];
export const vecDir = (d: Dir3 | undefined): [number, number, number] => DIRS.find(x => x.d === d)?.v ?? [1, 0, 0];
/** Vector unitario válido (o null) */
export function unitario(v: readonly number[] | null | undefined): [number, number, number] | null {
  if (!v || v.length !== 3 || v.some(x => !Number.isFinite(x))) return null; const n = Math.hypot(v[0], v[1], v[2]); return n < 1e-9 ? null : [v[0] / n, v[1] / n, v[2] / n];
}
/** Eje (sentido de la nave) más cercano a un vector */
export function ejeCercano(v: readonly number[]): Dir3 { const a = [Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])], k = a.indexOf(Math.max(...a)); return ((v[k] >= 0 ? '+' : '-') + 'XYZ'[k]) as Dir3; }
/** Vector a partir de acimut (0° = +X, 90° = +Y babor) y elevación (+90° = arriba), en grados */
export function vectorAE(az: number, el: number): [number, number, number] { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; }
export function aeDeVector(v: readonly number[]): { az: number; el: number } { return { az: Math.atan2(v[1], v[0]) * 180 / Math.PI, el: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI }; }
/** Si el vector coincide con un eje (tolerancia 0,05°) devuelve ese sentido; si no, null (sentido libre) */
export function comoEje(v: readonly number[]): Dir3 | null { const u = unitario(v); if (!u) return null; const d = ejeCercano(u), e = vecDir(d); return u[0] * e[0] + u[1] * e[1] + u[2] * e[2] > Math.cos(0.05 * Math.PI / 180) ? d : null; }
export const nombreDir = (d: Dir3 | undefined) => DIRS.find(x => x.d === d)?.nombre ?? DIRS[0].nombre;

/** Clases de conducto según el aire. `haciaFin`: el aire va del origen del tramo a su final (impulsión y ventilación natural); el resto (retorno, extracción, desenfumaje) va hacia el origen, es decir, hacia el equipo. */
export const AIRES: { id: TipoAire; nombre: string; abr: string; color: number; haciaFin: boolean }[] = [
  { id: 'impulsion', nombre: 'Impulsión', abr: 'IMP', color: 0x2e7d32, haciaFin: true },
  { id: 'recirculacion', nombre: 'Recirculación', abr: 'REC', color: 0x1565c0, haciaFin: false },
  { id: 'exhaustacion', nombre: 'Exhaustación', abr: 'EXH', color: 0xc62828, haciaFin: false },
  { id: 'desenfumaje', nombre: 'Desenfumaje (smoke duct)', abr: 'DES', color: 0xef6c00, haciaFin: false },
  { id: 'natural', nombre: 'Ventilación natural', abr: 'NAT', color: 0x00bcd4, haciaFin: true },
  { id: 'nbq', nombre: 'Protección NBQ', abr: 'NBQ', color: 0x111111, haciaFin: true },
];
export const infoAire = (t: TipoAire | undefined) => AIRES.find(x => x.id === t) ?? AIRES[0];
/** Nomenclatura de línea: 100VENT5616 → Ø hidráulico 100 (diagrama), servicio VENT (ventilación) y nº de línea 5616; ACON = aire acondicionado. */
export function nomenclatura(linea?: string | null): { dh: number | null; servicio: 'ACON' | 'VENT' | null; num: string | null } {
  const m = /^\s*(\d+)?\s*(ACON|VENT)\s*0*(\d+)?/i.exec(linea ?? ''); if (!m) return { dh: null, servicio: null, num: null };
  return { dh: m[1] ? Number(m[1]) : null, servicio: m[2].toUpperCase() as 'ACON' | 'VENT', num: m[3] ?? null };
}
export const nombreServicio = (s: 'ACON' | 'VENT' | null) => (s === 'ACON' ? 'Aire acondicionado (ACON)' : s === 'VENT' ? 'Ventilación (VENT)' : '—');

/** Ajustes globales del visor (radio de codo por defecto, en múltiplos del ancho o Ø). */
export const AJUSTES3D = { radioK: 1 };
export interface Tramo3d { uid: string; p0: [number, number, number]; p1: [number, number, number]; dir: Dir3; /** vector unitario del sentido (coincide con el eje de `dir` salvo en sentido libre) */ v: [number, number, number]; /** sentido libre (no ortogonal) */ libre: boolean; long: number; forma: 'circ' | 'rect' | 'oval'; /** espirotubo (circular con costura helicoidal) */ espiro?: boolean; d: number; a: number; h: number; /** espesor de chapa (mm) */ pared: number; aire: TipoAire; /** +1: el aire va de p0 a p1; −1: de p1 a p0 */ flujo: 1 | -1; linea: string; /** tramo del que cuelga como ramal (padre) o del que es continuación (cont) */ padre?: string | null; cont?: string | null; /** sale de una cara del padre (toma lateral), no de su final */ toma?: boolean; /** componente de ficha (damper, valvula, junta, reduccion, tapon…) */ comp?: string; /** penetración tipo 2 (el tramo es el anillo con sus bridas) */ rej?: NonNullable<DuctRow['comp']>['rej']; pen?: { e1: number | null; quita?: string[]; estanca?: boolean }; pzQuita?: string[]; /** bridas en el inicio y en el final, y puntos (penetración, tapa, sonda) a una distancia del inicio */ brIni?: string; brFin?: string; pts?: { id: string; cat: string; d: number; e1?: number; estanca?: boolean; junta?: "goma" | "fibra"; contra?: "estanca" | "no" }[]; /** eje del ancho de la sección (unitario, perpendicular al sentido): se arrastra de un tramo al siguiente al girar */ ex?: [number, number, number]; /** espesor del aislamiento (mm) si el tramo está aislado */ ais?: number; /** radio del codo de entrada en múltiplos del ancho/Ø */ radK?: number; /** tipo de codo de entrada */ codoTipo?: 'arco' | 'recto' | 'dosRadios'; /** pieza de derivación del ramal */ derivTipo?: 'zapato' | 'tRadio' | 'pantalon'; /** álabes puestos a mano en el codo de entrada */ alabes?: { n: number; pos?: number[] }; }
const LONG_DEF = 1000, DIAM_DEF = 200;

/** Perfil del tramo: rectangular si la fila lo es (Alto/Ancho), circular en otro caso; usa las medidas de conducto y, si faltan, las del esquema. */
export function perfil3d(r: DuctRow): Pick<Tramo3d, 'forma' | 'espiro' | 'd' | 'a' | 'h' | 'pared'> {
  const circ = r.forma === 'Circular' || r.forma === 'Circular-espiro';
  const rect = r.forma === 'Rectangular' || r.forma === 'Oval' || (!r.forma && !circ && ((r.fAlto ?? r.eAlto) != null && (r.fAncho ?? r.eAncho) != null));
  const e = r.espesor3d && r.espesor3d > 0 ? r.espesor3d : 1;
  if (rect) { const a = r.fAncho ?? r.eAncho ?? DIAM_DEF, h = r.fAlto ?? r.eAlto ?? DIAM_DEF; return { forma: r.forma === 'Oval' ? 'oval' : 'rect', d: 0, a, h, pared: e }; }
  const d = r.fDiam ?? r.eDiam ?? DIAM_DEF; return { forma: 'circ', espiro: r.forma === 'Circular-espiro', d, a: d, h: d, pared: r.forma === 'Circular-espiro' ? espesorEspiro(d) : e };
}

/**
 * Posición de cada tramo en el espacio (mm). Una línea principal arranca en (x0, y0, z0); un ramal y una continuación arrancan
 * donde acaba su padre / su tramo de origen. Sentido propio (dir); la continuación hereda el de su tramo si no tiene.
 * Protegido contra ciclos y referencias rotas.
 */
export const AISLAMIENTO_MM = 30;
/** Espesor del aislamiento: 30 mm; en espirotubo, el de la serie aislada (camisa ØD de la tabla 4S-1). */
export function espesorAislamiento(t: Pick<Tramo3d, 'forma' | 'espiro' | 'd'>): number {
  if (t.forma === 'circ' && t.espiro) { const f = ESPIRO_AIS.find(x => x[0] === t.d); if (f) return (f[1] - f[0]) / 2; }
  return AISLAMIENTO_MM;
}
/** Espesor mínimo de aislamiento (mm) RITE IT 1.2.4.2.1 para conductos (λ = 0,04 W/m·K): interior/exterior × calor/frío. */
export const riteMin = (ubic: 'int' | 'ext', modo: 'frio' | 'calor') => (ubic === 'int' ? (modo === 'calor' ? 20 : 30) : modo === 'calor' ? 30 : 50);
/** Eje del ancho por defecto: horizontal (u × Z); en tramos verticales, a lo largo de X. */
/** Desplazamiento lateral (mm) del eje de una sección nueva `pf` respecto al de `A` para que la pared del lado `lado` quede alineada (reducción o ampliación excéntrica). */
export function offsetExcentrico(A: Pick<Tramo3d, 'v' | 'ex' | 'forma' | 'd' | 'a' | 'h'>, pf: Pick<Tramo3d, 'forma' | 'd' | 'a' | 'h'>, lado: 'arriba' | 'abajo' | 'babor' | 'estribor'): [number, number, number] | null {
  const s: [number, number, number] = lado === 'arriba' ? [0, 0, 1] : lado === 'abajo' ? [0, 0, -1] : lado === 'babor' ? [0, 1, 0] : [0, -1, 0], u = A.v, k = s[0] * u[0] + s[1] * u[1] + s[2] * u[2];
  let w: [number, number, number] = [s[0] - k * u[0], s[1] - k * u[1], s[2] - k * u[2]]; const l = Math.hypot(...w); if (l < 0.3) return null; w = [w[0] / l, w[1] / l, w[2] / l];
  let dA: number, dB: number;
  if (A.forma === 'circ' || pf.forma === 'circ') { dA = A.forma === 'circ' ? A.d : Math.max(A.a, A.h); dB = pf.forma === 'circ' ? pf.d : Math.max(pf.a, pf.h); }
  else { const ex = A.ex ?? ejeAnchoBase(u), c = ex[0] * w[0] + ex[1] * w[1] + ex[2] * w[2]; if (Math.abs(c) > 0.7) { w = c > 0 ? [ex[0], ex[1], ex[2]] : [-ex[0], -ex[1], -ex[2]]; dA = A.a; dB = pf.a; } else { const ey: [number, number, number] = [u[1] * ex[2] - u[2] * ex[1], u[2] * ex[0] - u[0] * ex[2], u[0] * ex[1] - u[1] * ex[0]], c2 = ey[0] * w[0] + ey[1] * w[1] + ey[2] * w[2]; w = c2 > 0 ? ey : [-ey[0], -ey[1], -ey[2]]; dA = A.h; dB = pf.h; } }
  const m = (dA - dB) / 2; return [w[0] * m, w[1] * m, w[2] * m];
}
export function ejeAnchoBase(u: readonly number[]): [number, number, number] {
  if (Math.abs(u[2]) > 0.9) return [1, 0, 0]; const x = u[1] * 1 - 0, y = 0 - u[0] * 1, l = Math.hypot(x, y) || 1; return [x / l, y / l, 0];
}
/** Lleva el eje del ancho de un tramo (sentido u0) al siguiente (sentido u1) girándolo con el mismo giro que el codo, de modo que la sección sea continua. */
export function ejeAnchoSigue(ex: readonly number[], u0: readonly number[], u1: readonly number[]): [number, number, number] {
  const c = u0[0] * u1[0] + u0[1] * u1[1] + u0[2] * u1[2]; let e: [number, number, number] = [ex[0], ex[1], ex[2]];
  if (c < 1 - 1e-9 && c > -1 + 1e-9) {
    let kx = u0[1] * u1[2] - u0[2] * u1[1], ky = u0[2] * u1[0] - u0[0] * u1[2], kz = u0[0] * u1[1] - u0[1] * u1[0]; const l = Math.hypot(kx, ky, kz); kx /= l; ky /= l; kz /= l;
    const th = Math.acos(c), cs = Math.cos(th), sn = Math.sin(th), kd = kx * e[0] + ky * e[1] + kz * e[2], cx = ky * e[2] - kz * e[1], cy = kz * e[0] - kx * e[2], cz = kx * e[1] - ky * e[0];
    e = [e[0] * cs + cx * sn + kx * kd * (1 - cs), e[1] * cs + cy * sn + ky * kd * (1 - cs), e[2] * cs + cz * sn + kz * kd * (1 - cs)];
  }
  const d = e[0] * u1[0] + e[1] * u1[1] + e[2] * u1[2]; e = [e[0] - d * u1[0], e[1] - d * u1[1], e[2] - d * u1[2]]; const n = Math.hypot(...e);
  return n < 1e-6 ? ejeAnchoBase(u1) : [e[0] / n, e[1] / n, e[2] / n];
}
/** Caras (normales) por las que se puede sacar una toma lateral de un tramo: las que son perpendiculares a su eje. */
export function carasToma(v: readonly number[]): Dir3[] { const c: [Dir3, number[]][] = [['+Z', [0, 0, 1]], ['-Z', [0, 0, -1]], ['+Y', [0, 1, 0]], ['-Y', [0, -1, 0]], ['+X', [1, 0, 0]], ['-X', [-1, 0, 0]]]; return c.filter(([, n]) => Math.abs(n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) < 0.3).map(([k]) => k); }
/** Geometría de una toma lateral: punto medio de la cara `cara` del tramo A a `d` mm de su inicio, eje del ramal (ang° respecto al eje de A) y su eje del ancho. */
export function tomaGeom(A: Tramo3d, tm: NonNullable<DuctRow['toma']>): { p0: [number, number, number]; v: [number, number, number]; ex: [number, number, number] } | null {
  if (!carasToma(A.v).includes(tm.cara)) return null;
  const n = vecDir(tm.cara), u = A.v, d = Math.max(0, Math.min(A.long, tm.d)), ex = A.ex ?? ejeAnchoBase(u);
  const half = A.forma === 'circ' ? A.d / 2 : Math.abs(n[0] * ex[0] + n[1] * ex[1] + n[2] * ex[2]) > 0.7 ? A.a / 2 : A.h / 2;
  const th = tm.ang * Math.PI / 180, cs = Math.cos(th) * tm.hacia, sn = Math.sin(th);
  const v: [number, number, number] = [n[0] * sn + u[0] * cs, n[1] * sn + u[1] * cs, n[2] * sn + u[2] * cs];
  // eje del ancho del ramal: el que va a lo largo del tramo padre (en el plano del giro), perpendicular al eje del ramal
  const k = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; let e: [number, number, number] = [u[0] - k * v[0], u[1] - k * v[1], u[2] - k * v[2]]; const l = Math.hypot(...e);
  e = l < 1e-6 ? ejeAnchoBase(v) : [e[0] / l, e[1] / l, e[2] / l];
  return { p0: [A.p0[0] + u[0] * d + n[0] * half, A.p0[1] + u[1] * d + n[1] * half, A.p0[2] + u[2] * d + n[2] * half], v, ex: e };
}
export function layout3d(rows: DuctRow[]): Map<string, Tramo3d> {
  const por = new Map(rows.map(r => [r.uid, r])); const out = new Map<string, Tramo3d>(); const en = new Set<string>();
  const calc = (r: DuctRow): Tramo3d => {
    const hecho = out.get(r.uid); if (hecho) return hecho;
    const origen = r.continuaDe && por.has(r.continuaDe) ? por.get(r.continuaDe)! : r.padre && por.has(r.padre) ? por.get(r.padre)! : null;
    let p0: [number, number, number], dir: Dir3 = r.dir ?? '+X', heredaV: [number, number, number] | null = null, exO: [number, number, number] | null = null, vO: [number, number, number] | null = null;
    if (origen && !en.has(origen.uid)) {
      en.add(r.uid); const o = calc(origen); en.delete(r.uid); p0 = [...o.p1] as [number, number, number]; exO = o.ex ?? null; vO = o.v; if (!r.dir && !r.dirV && r.continuaDe) { dir = o.dir; if (o.libre) heredaV = o.v; }
      if (r.reducDesp && !r.padre && (r.reducDesp[0] || r.reducDesp[1])) { const o2 = calc(origen), u = o2.v; let up: [number, number, number] = [-u[2] * u[0], -u[2] * u[1], 1 - u[2] * u[2]]; const lu = Math.hypot(...up); if (lu < 0.3) up = [1, 0, 0]; else up = [up[0] / lu, up[1] / lu, up[2] / lu]; const kk = up[0] * u[0] + up[1] * u[1] + up[2] * u[2]; up = [up[0] - kk * u[0], up[1] - kk * u[1], up[2] - kk * u[2]]; const lq = Math.hypot(...up) || 1; up = [up[0] / lq, up[1] / lq, up[2] / lq]; const lat: [number, number, number] = [up[1] * u[2] - up[2] * u[1], up[2] * u[0] - up[0] * u[2], up[0] * u[1] - up[1] * u[0]], [dh, dv] = r.reducDesp; p0 = [p0[0] + dh * lat[0] + dv * up[0], p0[1] + dh * lat[1] + dv * up[1], p0[2] + dh * lat[2] + dv * up[2]]; }
      if (r.reducExc && !r.padre) { const o2 = calc(origen), pf = perfil3d(r), off = offsetExcentrico(o2, pf, r.reducExc); if (off) p0 = [p0[0] + off[0], p0[1] + off[1], p0[2] + off[2]]; }
    } else p0 = [r.x0 ?? 0, r.y0 ?? 0, r.z0 ?? 0];
    let vToma: [number, number, number] | null = null, exToma: [number, number, number] | null = null;
    if (r.toma && r.padre && !r.continuaDe && origen && !en.has(origen.uid)) { const tm = tomaGeom(calc(origen), r.toma); if (tm) { p0 = tm.p0; vToma = tm.v; exToma = tm.ex; } }
    const long = r.longitud && r.longitud > 0 ? r.longitud : LONG_DEF; const vl = vToma ?? unitario(r.dirV) ?? heredaV, v = vl ?? vecDir(dir); if (vl) dir = ejeCercano(vl);
    const ai = infoAire(r.aire), flujo: 1 | -1 = (ai.haciaFin ? 1 : -1) * (r.aireInv ? -1 : 1) as 1 | -1;
    const t: Tramo3d = { alabes: r.alabes, radK: r.radioK && r.radioK > 0 ? r.radioK : AJUSTES3D.radioK !== 1 ? AJUSTES3D.radioK : undefined, codoTipo: r.codoTipo && r.codoTipo !== 'arco' ? r.codoTipo : undefined, derivTipo: r.derivTipo === 'zapato' || r.derivTipo === 'tRadio' || r.derivTipo === 'pantalon' ? r.derivTipo : undefined, uid: r.uid, p0, p1: [p0[0] + v[0] * long, p0[1] + v[1] * long, p0[2] + v[2] * long], dir, v: [v[0], v[1], v[2]], libre: !!vl, long, ...perfil3d(r), aire: ai.id, flujo, linea: r.linea ?? '', padre: r.padre ?? null, cont: r.continuaDe ?? null, toma: vToma ? true : undefined, comp: r.comp?.kind, pen: r.comp?.pen, rej: r.comp?.rej, pzQuita: r.pzQuita, brIni: r.bridaIni, brFin: r.bridaFin, pts: r.puntos?.map(q => ({ id: q.id, cat: q.cat, d: q.d, e1: q.e1 ?? undefined, junta: q.junta, contra: q.contra })) };
    if (r.aislado) t.ais = r.aisMm && r.aisMm > 0 ? r.aisMm : espesorAislamiento(t);
    t.ex = exToma ?? (exO && vO ? ejeAnchoSigue(exO, vO, t.v) : ejeAnchoBase(t.v));
    out.set(r.uid, t); return t;
  };
  rows.forEach(calc); return out;
}

/** Sentido por defecto de un tramo nuevo: la continuación sigue al tramo; un ramal sale en perpendicular (estribor, o proa si el padre ya va por Y). */
export function dirPorDefecto(base: DuctRow | undefined, continuacion: boolean): Dir3 {
  if (!base) return '+X'; const d = base.dir ?? '+X'; if (continuacion) return d;
  return d === '+Y' || d === '-Y' ? '+X' : '-Y';
}

// ───────── Utilidades del visor 3D: avisos, colores y espejo ─────────
export interface Aviso3d { uid: string; tipo: 'cruce' | 'seccion' | 'medidas' | 'longitud' | 'flecha' | 'abierto' | 'mantenimiento'; texto: string }
type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Distancia mínima entre dos segmentos (Ericson, Real-Time Collision Detection). */
export function distSegmentos(p1: V3, q1: V3, p2: V3, q2: V3): number {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), cl = (x: number) => Math.max(0, Math.min(1, x));
  let s: number, t: number;
  if (a < 1e-9 && e < 1e-9) { s = t = 0; } else if (a < 1e-9) { s = 0; t = cl(f / e); } else {
    const c = dot(d1, r);
    if (e < 1e-9) { t = 0; s = cl(-c / a); } else {
      const b = dot(d1, d2), den = a * e - b * b; s = den > 1e-9 ? cl((b * f - c * e) / den) : 0; t = (b * s + f) / e;
      if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); }
    }
  }
  const c1: V3 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2: V3 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t], d = sub(c1, c2);
  return Math.sqrt(dot(d, d));
}
const radio = (t: Tramo3d) => Math.max(t.forma === 'circ' ? t.d : t.a, t.forma === 'circ' ? t.d : t.h) / 2;
const areaT = (t: Tramo3d) => (t.forma === 'circ' ? Math.PI * t.d * t.d / 4 : t.a * t.h);
/** Tramo creado solo para alojar un codo y no alargado después: no es tubo recto (ni en el árbol ni en materiales). */
export const esSoloCodo = (r: { soloCodoL?: number; longitud?: number | null }) => !!r.soloCodoL && (r.longitud ?? 0) <= r.soloCodoL + 1;
/** ¿Las dos secciones son distintas aunque tengan la misma área? (otra forma, o ancho/alto distintos más de un 2 %: 500×200 → 400×250). */
const distintaSeccion = (p: Tramo3d, t: Tramo3d) => p.forma !== t.forma || (p.forma === 'circ' ? Math.abs(p.d - t.d) > 0.02 * p.d : Math.abs(p.a - t.a) > 0.02 * p.a || Math.abs(p.h - t.h) > 0.02 * p.h);
/** Avisos de la red: cruces entre conductos, cambios de sección sin transición, medidas por defecto y longitudes dudosas. */
export function validar(D: DuctRow[], lay: Map<string, Tramo3d>): Aviso3d[] {
  const out: Aviso3d[] = [], T = D.map(r => lay.get(r.uid)).filter((t): t is Tramo3d => !!t), cod = (u: string) => D.find(r => r.uid === u)?.codigo || '';
  const cerca = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1;
  /** Dos tramos de la misma línea recta (unidos por continuaciones alineadas, p. ej. con un damper o una reducción en medio) no se cruzan aunque sus ejes queden a menos de la suma de radios. */
  const porUid = new Map(D.map(r => [r.uid, r])), par = (a: Tramo3d, b: Tramo3d) => { const u = sub(a.p1, a.p0), w = sub(b.p1, b.p0), l = Math.hypot(...u) * Math.hypot(...w); return l > 0 && Math.abs(dot(u, w)) / l > 0.999; };
  const mismaLinea = (A: Tramo3d, B: Tramo3d) => { for (const [x, y] of [[A, B], [B, A]]) { let u = porUid.get(y.uid)?.continuaDe, n = 0; while (u && n++ < 60) { if (u === x.uid) return true; const t = lay.get(u); if (!t || !par(t, x)) break; u = porUid.get(u)?.continuaDe; } } return false; };
  const origen = (u: string) => { const r = porUid.get(u); return r?.continuaDe || r?.padre || null; };
  const conectados = (a: string, b: string) => { const ra = porUid.get(a), rb = porUid.get(b); return !!ra && !!rb && (ra.continuaDe === b || ra.padre === b || rb.continuaDe === a || rb.padre === a || (!!origen(a) && origen(a) === origen(b))); };
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const A = T[i], B = T[j];
    // Comparten un nudo y están conectados (continuación, ramal, o hermanos de un mismo origen: salidas de un pantalón, tramo recto y ramal de una Te): es una unión, no un cruce.
    // Si comparten un nudo SIN estar conectados (la red vuelve sobre sí misma), sí se comprueba: se solapan.
    if (cerca(A.p0, B.p0) || cerca(A.p0, B.p1) || cerca(A.p1, B.p0) || cerca(A.p1, B.p1)) { if (conectados(A.uid, B.uid)) continue; }
    if (par(A, B) && mismaLinea(A, B)) continue;
    // Una toma lateral nace en la cara de su tramo padre: sus ejes quedan a medio ancho por construcción, no es un cruce.
    if ((porUid.get(A.uid)?.toma && porUid.get(A.uid)?.padre === B.uid) || (porUid.get(B.uid)?.toma && porUid.get(B.uid)?.padre === A.uid)) continue;
    if (distSegmentos(A.p0, A.p1, B.p0, B.p1) < radio(A) + radio(B) - 1e-6) { out.push({ uid: A.uid, tipo: 'cruce', texto: `Cruza con el tramo ${cod(B.uid)}` }); out.push({ uid: B.uid, tipo: 'cruce', texto: `Cruza con el tramo ${cod(A.uid)}` }); }
  }
  for (const r of D) {
    const t = lay.get(r.uid); if (!t) continue;
    if (!(r.longitud && r.longitud > 0)) out.push({ uid: r.uid, tipo: 'longitud', texto: 'Longitud nula o sin definir' });
    else if (!r.comp && r.longitud < radio(t) * 2) out.push({ uid: r.uid, tipo: 'longitud', texto: 'Longitud menor que su propia sección' });
    const rect = r.forma === 'Rectangular' || r.forma === 'Oval', hay = rect ? (r.fAncho ?? r.eAncho) != null && (r.fAlto ?? r.eAlto) != null : (r.fDiam ?? r.eDiam) != null;
    if (!hay) out.push({ uid: r.uid, tipo: 'medidas', texto: 'Sin medidas: se dibuja con 200 mm por defecto' });
    if (r.aislado && r.forma === 'Circular-espiro' && !r.comp) {
      if (!ESPIRO_AIS.some(x => x[0] === t.d)) out.push({ uid: r.uid, tipo: 'medidas', texto: `Espirotubo aislado: no existe en Ø${t.d} (serie 4S-1: ${ESPIRO_AIS.map(x => x[0]).join(', ')})` });
      if (t.long > ESPIRO_AIS_L_MAX) out.push({ uid: r.uid, tipo: 'longitud', texto: `Espirotubo aislado: máximo ${ESPIRO_AIS_L_MAX} mm por tubo (parte el tramo)` });
    }
    const par = r.continuaDe || r.padre, pt = par ? lay.get(par) : undefined;
    if (pt && pt.flujo !== t.flujo) out.push({ uid: r.uid, tipo: 'flecha', texto: `Flecha incongruente con ${cod(par!)}: el aire va en sentido contrario al de su tramo de origen` });
    else if (pt && pt.aire !== t.aire) out.push({ uid: r.uid, tipo: 'flecha', texto: `Tipo de aire distinto al de su tramo de origen ${cod(par!)}` });
    if (r.continuaDe) { const p = lay.get(r.continuaDe); if (p && r.comp?.kind !== 'reduccion' && r.comp?.kind !== 'transicion' && (Math.abs(areaT(p) - areaT(t)) / Math.max(areaT(p), 1) > 0.02 || distintaSeccion(p, t))) out.push({ uid: r.uid, tipo: 'seccion', texto: `Cambia de sección respecto a ${cod(r.continuaDe)}: falta reducción o transición` }); }
    else if (r.padre) { const p = lay.get(r.padre); if (p && areaT(t) > areaT(p) * 1.02) out.push({ uid: r.uid, tipo: 'seccion', texto: `Ramal mayor que su tramo de origen ${cod(r.padre)}` }); }
  }
  return out;
}
/** Paleta de categorías (colores legibles sobre fondo blanco). */
export const PALETA = [0x1f77b4, 0xff7f0e, 0x2ca02c, 0xd62728, 0x9467bd, 0x8c564b, 0xe377c2, 0x7f7f7f, 0xbcbd22, 0x17becf];
export const espejoDir = (d: Dir3): Dir3 => (d === '+Y' ? '-Y' : d === '-Y' ? '+Y' : d);

/** Línea principal de la que cuelga un tramo (sube por padre / continuaDe). */
export function raizDe(D: DuctRow[], uid: string): DuctRow | undefined {
  let r = D.find(x => x.uid === uid), n = 0; while (r && (r.padre || r.continuaDe) && n++ < 1000) { const up = r.continuaDe || r.padre; const p = D.find(x => x.uid === up); if (!p) break; r = p; } return r;
}
/** Giro de la rama completa (línea principal y todo lo que cuelga) alrededor de uno de los ejes del origen de la línea, en múltiplos de 90°. Devuelve el parche {uid: {dir}} de cada tramo. */
export function giroRama(D: DuctRow[], raiz: string, eje: 'x' | 'y' | 'z', grados: number): Record<string, { dir: Dir3; dirV?: [number, number, number] | null }> {
  const lay = layout3d(D), ids = new Set<string>([raiz]); let ch = true; while (ch) { ch = false; for (const r of D) { const up = r.continuaDe || r.padre; if (up && ids.has(up) && !ids.has(r.uid)) { ids.add(r.uid); ch = true; } } }
  const k = ((Math.round(grados / 90) % 4) + 4) % 4, out: Record<string, { dir: Dir3; dirV?: [number, number, number] | null }> = {};
  const rot = (v: [number, number, number]): [number, number, number] => { let [x, y, z] = v; for (let i = 0; i < k; i++) { if (eje === 'z') [x, y] = [-y, x]; else if (eje === 'x') [y, z] = [-z, y]; else [z, x] = [-x, z]; } return [x, y, z]; };
  for (const u of ids) {
    const t = lay.get(u); if (!t) continue;
    if (t.libre) { const w = rot(t.v), nd = ejeCercano(w); out[u] = { dir: nd, dirV: w }; continue; }
    const v = DIRS.find(d => d.d === t.dir)!.v, w = rot(v as [number, number, number]), nd = DIRS.find(d => d.v[0] === w[0] && d.v[1] === w[1] && d.v[2] === w[2]); if (nd) out[u] = { dir: nd.d };
  }
  return out;
}
