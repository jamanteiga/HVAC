import { bridaCircularNoEstanca, bridaCircularTipo2, bridaCircularTipo4, bridaRectangularTipo1, bridaRectangularTipo2, bridaRectangularTipo4, posicionesLado, posicionesLado4, penetracionTipo2, type PenTipo } from './components';
import type { Tramo3d } from './ductos3d';

/** Geometría de una brida (mm): contorno exterior, hueco interior, patrón de taladros y espesor. Las bridas estancas siguen los tipos 2/3; las no estancas, los tipos 1/4. */
export interface BridaGeo {
  forma: 'circ' | 'rect'; sub: string; estanca: boolean; /** espesor de la brida */ t: number; /** Ø de los taladros */ dTal: number; n: number;
  /** circular: ØDe, ØDi, ØDb (círculo de taladros) */ De?: number; Di?: number; Db?: number;
  /** rectangular: exterior D×E, hueco B×C, rectángulo de taladros M×N */ D?: number; E?: number; B?: number; C?: number; M?: number; N?: number; nM?: number; nN?: number;
  /** rectangular: radio de las esquinas del hueco B×C (si falta, esquinas vivas) */ R?: number;
}
const ESTANCAS = new Set(['brCirc2', 'brRect2', 'brRect3', 'brRect6']);
export const subEstanca = (sub: string) => ESTANCAS.has(sub);
export const F_BRIDA = 35;

/** Brida del tipo `sub` para un tramo (sus medidas nominales). 'corte' (spooleado) = la del tipo de ducto: no estanca. */
export function bridaDeSub(t: Pick<Tramo3d, 'forma' | 'd' | 'a' | 'h' | 'espiro'>, sub: string): BridaGeo {
  const circ = t.forma === 'circ', s = sub === 'corte' ? (circ ? 'brCirc1' : 'brRect1') : sub;
  if (circ) {
    if (s === 'brCirc2') { const b = bridaCircularTipo2({ dDucto: t.d, f: F_BRIDA }); return { forma: 'circ', sub: s, estanca: true, t: 6, dTal: 12, n: b.n, De: b.De, Di: b.D1, Db: b.Db }; }
    const tipo4 = s === 'brCirc4', b = tipo4 ? bridaCircularTipo4({ dDucto: t.d, espiro: !!t.espiro, f: F_BRIDA }) : bridaCircularNoEstanca({ dDucto: t.d, espiro: !!t.espiro, f: F_BRIDA });
    return { forma: 'circ', sub: s, estanca: false, t: tipo4 ? 4 : 6, dTal: tipo4 ? 7 : 12, n: b.n, De: b.De, Di: b.Di, Db: b.Db };
  }
  const par = { alto: t.h, ancho: t.a };
  if (s === 'brRect4' || s === 'brRect6') { const b = bridaRectangularTipo4(par); return { forma: 'rect', sub: s, estanca: s === 'brRect6', t: 4, dTal: 7, n: b.n, D: b.D, E: b.E, B: b.B, C: b.C, M: b.M, N: b.N, nM: b.nM, nN: b.nN }; }
  const est = s === 'brRect2' || s === 'brRect3', b = est ? bridaRectangularTipo2({ ...par, f1: F_BRIDA, f2: F_BRIDA }) : bridaRectangularTipo1({ ...par, f1: F_BRIDA, f2: F_BRIDA });
  return { forma: 'rect', sub: s, estanca: est, t: b.espesor, dTal: 12, n: b.n, D: b.D, E: b.E, B: b.B, C: b.C, M: b.M, N: b.N, nM: b.nM, nN: b.nN };
}

/**
 * Contrabrida: la cara contraria de una unión con una brida estanca puede ser no estanca (contraducto), pero debe coincidir con ella en medidas exteriores,
 * patrón de taladros, número de taladros y Ø de taladro. Solo el hueco interior sigue al contraducto.
 */
export function contrabridaDe(maestra: BridaGeo, propia: BridaGeo): BridaGeo {
  if (maestra.forma !== propia.forma) return propia;
  return maestra.forma === 'circ'
    ? { ...propia, De: maestra.De, Db: maestra.Db, n: maestra.n, dTal: maestra.dTal, t: propia.t }
    : { ...propia, D: maestra.D, E: maestra.E, M: maestra.M, N: maestra.N, nM: maestra.nM, nN: maestra.nN, n: maestra.n, dTal: maestra.dTal, t: propia.t };
}
/** Diferencias de exterior / patrón / taladros entre dos caras de una unión (vacío = coinciden). */
export function diferenciasPar(a: BridaGeo, b: BridaGeo): string[] {
  const d: string[] = []; if (a.forma !== b.forma) return ['una es circular y la otra rectangular'];
  const c = (n: string, x?: number, y?: number) => { if (x !== y) d.push(`${n} ${x} ≠ ${y}`); };
  if (a.forma === 'circ') { c('ØDe', a.De, b.De); c('ØDb', a.Db, b.Db); } else { c('D', a.D, b.D); c('E', a.E, b.E); c('M', a.M, b.M); c('N', a.N, b.N); }
  c('nº taladros', a.n, b.n); c('Ø taladro', a.dTal, b.dTal); return d;
}
/** Posiciones (x, y) de los taladros respecto al centro de la brida, en mm. */
export function taladros(b: BridaGeo): [number, number][] {
  if (b.forma === 'circ') return Array.from({ length: b.n }, (_, i) => { const a = (2 * Math.PI * i) / b.n; return [(b.Db! / 2) * Math.cos(a), (b.Db! / 2) * Math.sin(a)] as [number, number]; });
  const pos = b.dTal === 7 ? posicionesLado4 : posicionesLado, M = b.M!, N = b.N!, xs = pos(M), ys = pos(N), out: [number, number][] = [];
  for (const x of xs) { out.push([x - M / 2, -N / 2]); out.push([x - M / 2, N / 2]); }
  for (const y of ys.slice(1, -1)) { out.push([-M / 2, y - N / 2]); out.push([M / 2, y - N / 2]); }
  return out;
}

/** Unión embridada entre un tramo y lo que cuelga de su final: cara de A (brida elegida) y cara de B (la de su propio tipo de ducto, que se adapta a la de A si esta es estanca). */
export interface UnionBrida { a: string; b: string; caraA: BridaGeo; caraB: BridaGeo; estanca: boolean; adaptada: boolean; dif: string[] }
export function unionesBridadas(D: { uid: string; bridaFin?: string; padre?: string | null; continuaDe?: string | null; codigo?: string; elemento?: string }[], lay: Map<string, Tramo3d>): UnionBrida[] {
  const out: UnionBrida[] = [], porUid = new Map(D.map(r => [r.uid, r]));
  for (const rb of D) {
    const ua = rb.continuaDe || rb.padre; if (!ua) continue; const ra = porUid.get(ua), A = lay.get(ua), B = lay.get(rb.uid); if (!ra?.bridaFin || !A || !B || B.toma) continue;
    if (/^codo/i.test(rb.elemento ?? '')) continue; // un codo no hereda la unión embridada del tramo anterior
    const ca = bridaDeSub(A, ra.bridaFin); let cb = bridaDeSub(B, B.forma === 'circ' ? 'brCirc1' : 'brRect1'), ad = false;
    if (ca.forma === cb.forma && (ca.estanca !== cb.estanca || diferenciasPar(ca, cb).length)) { cb = contrabridaDe(ca, cb); ad = true; }
    out.push({ a: ua, b: rb.uid, caraA: ca, caraB: cb, estanca: ca.estanca, adaptada: ad, dif: diferenciasPar(ca, cb) });
  }
  return out;
}

/**
 * Anillo de una penetración tipo 2 (apartado 8.2) a partir de las medidas del ducto: C = ancho + 2·e1, D = alto + 2·e1 (circular: ØD2 = ØD + 2·e1),
 * L = máx(200 + e1, L introducida), estanca; con brida estanca (tipo 2) en cada extremo. e1 = espesor de la estructura que atraviesa.
 */
export interface Pen2 { tipo: PenTipo; cExt: number; dExt: number; L: number; e: number; e1: number; lado: number; E: number | null; F: number | null; R: number | null; D3: number | null; estanca: boolean; brida: BridaGeo; aviso?: string }
export function penetracion2De(t: Pick<Tramo3d, 'forma' | 'd' | 'a' | 'h' | 'espiro'>, e1: number | null | undefined, l?: number | null, estanca = true): Pen2 | null {
  const circ = t.forma === 'circ', tipo: PenTipo = circ ? 'circular' : t.forma === 'oval' ? 'oval' : 'rectangular', e1v = e1 && e1 > 0 ? e1 : 8;
  const c = circ ? t.d : t.a, d = circ ? t.d : t.h, r = penetracionTipo2({ tipo, c, d, e1: e1v, l: l ?? null }); if (r.cExt == null || r.dExt == null) return null;
  // la brida es la estanca (tipo 2) sobre las medidas EXTERIORES del anillo
  const ring: Pick<Tramo3d, 'forma' | 'd' | 'a' | 'h' | 'espiro'> = circ ? { forma: 'circ', d: r.cExt, a: r.cExt, h: r.cExt, espiro: false } : { forma: 'rect', d: 0, a: r.cExt, h: r.dExt, espiro: false };
  return { tipo, cExt: r.cExt, dExt: r.dExt, L: r.L, e: r.e ?? e1v, e1: e1v, lado: r.lado ?? 0, E: r.E, F: r.F, R: r.R, D3: r.D3, estanca, brida: bridaDeSub(ring, estanca ? (circ ? 'brCirc2' : 'brRect2') : (circ ? 'brCirc1' : 'brRect1')), aviso: r.cMenorD ? 'C < D: en un anillo rectangular el ancho debe ser ≥ alto (gira el ducto 90°)' : undefined };
}

/** Tornillería de una unión embridada: un juego (tornillo, tuerca y 2 arandelas) por taladro. Tornillo = métrica por el Ø del taladro (Ø7 → M6, Ø12 → M10);
 *  longitud = 2 espesores de brida + junta + tuerca (8) + 2 de rosca libre, redondeada a 5 mm. */
export function tornilleriaDe(b: BridaGeo, junta = 3): { m: string; largo: number; n: number; copic?: string } {
  // Tabla 6A-1 (selección de tornillos): rectangular tipos 1 y 2 → M10×25, tipo 3 → M10×30
  if (b.sub === 'brRect1' || b.sub === 'brRect2') return { m: 'M10', largo: 25, n: b.n, copic: '21422641' };
  if (b.sub === 'brRect3') return { m: 'M10', largo: 30, n: b.n, copic: '21421516' };
  const m = b.dTal <= 7 ? 6 : b.dTal <= 9 ? 8 : b.dTal <= 12 ? 10 : 12, tuerca = m <= 6 ? 5 : m <= 8 ? 6.5 : m <= 10 ? 8 : 10;
  return { m: `M${m}`, largo: Math.ceil((2 * b.t + junta + tuerca + 2) / 5) * 5, n: b.n };
}
/** Material de una unión embridada (tabla 6A-2): junta de goma con tela de 1/8"; en bridas tipo 1 además sellador y cinta adhesiva. */
export const materialUnion = (b: BridaGeo): { nombre: string; copic: string }[] => [
  { nombre: 'Plancha de goma con inserción de tela 1/8" (junta)', copic: '17161203' },
  ...(b.sub.endsWith('1') ? [{ nombre: 'Sellador EC-750 "3M"', copic: '18452205' }, { nombre: 'Cinta adhesiva Tesaband-655 38 mm', copic: '18173132' }] : []),
];
