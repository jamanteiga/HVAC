// «Weather» screens: celosías con marco para mamparos (hojas 11A–11D marco de aluminio, 11E–11H marco de acero S 235 JR, 11I anillo de refuerzo).
// Dimensiones en mm. A = alto (vertical), B = ancho (horizontal), como en los planos.

/** Fila de la tabla 2 («Main dimensions»): guía, A×B, nº de lamas, piezas Ø20, tornillos verticales + horizontales, área libre (m²) y peso (kg, solo hoja 11D). */
export interface GuiaWS { id: string; A: number; B: number; lamas: number; piezas: number; tV: number; tH: number; area: number; peso?: number }
const g = (id: string, A: number, B: number, lamas: number, piezas: number, tV: number, tH: number, area: number, peso?: number): GuiaWS => ({ id, A, B, lamas, piezas, tV, tH, area, peso });
/** Hoja 11D (marco de aluminio). El peso de la guía 011 figura como «79,60 kg» en el plano: parece un error (pesa menos que la 010, más pequeña). */
export const GUIAS_AL: GuiaWS[] = [
  g('001', 800, 1200, 15, 1, 4, 4, 0.620, 69), g('002', 800, 1600, 15, 2, 4, 6, 0.830, 90), g('003', 1200, 800, 23, 1, 4, 4, 0.645, 69), g('004', 1200, 1200, 23, 1, 4, 4, 0.975, 93),
  g('005', 1200, 1600, 23, 2, 4, 6, 1.300, 120), g('006', 1200, 2000, 23, 3, 4, 8, 1.630, 146), g('007', 1200, 2400, 23, 3, 4, 8, 1.960, 170),
  g('008', 1600, 800, 31, 1, 6, 4, 0.875, 88), g('009', 1600, 1200, 31, 1, 6, 4, 1.325, 117), g('010', 1600, 1600, 31, 2, 6, 6, 1.770, 150), g('011', 1770, 1770, 35, 2, 6, 6, 2.140, 79.6),
  g('012', 2000, 1200, 39, 1, 6, 4, 1.675, 140), g('013', 2000, 1600, 39, 2, 6, 6, 2.245, 177), g('014', 2000, 2000, 39, 3, 6, 8, 2.810, 220),
  g('015', 2400, 1200, 47, 1, 8, 4, 2.025, 158), g('016', 2400, 1600, 47, 2, 8, 6, 2.710, 210), g('017', 2400, 2000, 47, 3, 8, 8, 3.400, 255), g('018', 2400, 2400, 47, 3, 8, 8, 4.085, 295),
  g('019', 3000, 1600, 59, 2, 10, 6, 3.420, 255), g('020', 3000, 2000, 59, 3, 10, 8, 4.280, 310), g('021', 3000, 2400, 59, 3, 10, 8, 5.145, 355),
];
/** Hoja 11H (marco de acero S 235 JR): igual que 11D salvo la guía 003 (750 × 1150, 14 lamas) y la 011 (1750 × 1750); sin columna de peso. */
export const GUIAS_AC: GuiaWS[] = GUIAS_AL.map(x => (x.id === '003' ? g('003', 750, 1150, 14, 1, 4, 4, 0.645) : x.id === '011' ? g('011', 1750, 1750, 35, 2, 6, 6, 2.140) : g(x.id, x.A, x.B, x.lamas, x.piezas, x.tV, x.tH, x.area)));

export type Variante = 'al' | 'ac';
export const guiasDe = (v: Variante) => (v === 'al' ? GUIAS_AL : GUIAS_AC);
export const guiaPorId = (v: Variante, id: string) => guiasDe(v).find(x => x.id === id) ?? null;

export const WS = {
  HOLG_HUECO: 30, HOLG_MARCO: 26, R_HUECO: 40, R_MARCO: 38, R_CELOSIA: 35,
  PASO_LAMA: 50, LAMA_ANCHO: 70, LAMA_ESP: 3, BORDE_ANCHO: 50, BORDE_ESP: 5, VARILLA_D: 20,
  MARCO_PROF: 100, MARCO_ESP: 8, ORELLANA: 50, TORNILLO: 'M12×70', ORELLANA_ESP: { al: 20, ac: 8 } as Record<Variante, number>, ORELLANA_D: { al: 15.5, ac: 14 } as Record<Variante, number>,
  INICIO_TORN: 263, // 8 (pared del marco) + 255 desde el borde exterior del marco hasta el primer tornillo (250 desde el borde de la celosía)
  ANILLO_ESP: 10, R_HUECO_ANILLO: 50, R_ANILLO_INT: 35, R_ANILLO_EXT: 5, HOLG_ANILLO: 38,
};
export interface DimsWS { hueco: [number, number]; marco: [number, number]; celosia: [number, number] }
/** Hueco en el mamparo (A+30 × B+30), marco exterior (A+26 × B+26) y celosía (A × B), todos como [alto, ancho]. */
export const dimsWS = (A: number, B: number): DimsWS => ({ hueco: [A + WS.HOLG_HUECO, B + WS.HOLG_HUECO], marco: [A + WS.HOLG_MARCO, B + WS.HOLG_MARCO], celosia: [A, B] });

/** Posiciones (mm desde el borde exterior del marco) de los n tornillos de un lado de longitud L: el primero y el último a 263, el resto repartido a partes iguales. */
export function posTornillos(L: number, n: number): number[] {
  if (n <= 0 || L <= 0) return [];
  if (n === 1) return [L / 2];
  const a = WS.INICIO_TORN, paso = (L - 2 * a) / (n - 1);
  return Array.from({ length: n }, (_, i) => Math.round((a + i * paso) * 10) / 10);
}
/** Tornillos por lado: la tabla da el total vertical y horizontal (los dos lados juntos). */
export const tornPorLado = (g: GuiaWS) => ({ v: g.tV / 2, h: g.tH / 2 });
/** Posiciones de lamas desde el borde superior de la celosía: la primera a 55 mm y el resto cada 50 mm. */
export const posLamas = (n: number): number[] => Array.from({ length: n }, (_, i) => 55 + i * WS.PASO_LAMA);
/** Posiciones (mm desde el borde de la celosía) de las varillas Ø20: n varillas que dividen el ancho en n + 1 partes iguales. */
export const posVarillas = (B: number, n: number): number[] => Array.from({ length: n }, (_, i) => Math.round((B * (i + 1)) / (n + 1) * 10) / 10);

/** Lista de piezas (tabla 1). El material de tornillos, tuercas y marco depende de la variante. */
export function listaPiezasWS(v: Variante) {
  return v === 'al'
    ? [[1, 1, 'Marco', 'Hoja 11B', 'Aluminio'], [2, 1, 'Celosía', 'Hoja 11C', 'Aluminio'], [3, 1, 'Malla antirratas de 12,3 × Ø1,5', 'Hoja 11A', 'Aluminio'], [4, '—', 'Tornillos M12×70', 'Hoja 11A', 'Aluminio (según la tabla del plano)'], [5, '—', 'Tuercas autoblocantes M12', 'Hoja 11B-4', 'AISI 316L'], [6, '—', 'Casquillo aislante «Korrex» de nailon', 'Hoja 11B-4', 'Nailon']]
    : [[1, 1, 'Marco', 'Hoja 11F', 'Acero S 235 JR'], [2, 1, 'Celosía', 'Hoja 11G', 'Aluminio'], [3, 1, 'Malla antirratas de 12,3 × Ø1,5', 'Hoja 11E-4', 'Aluminio'], [4, '—', 'Tornillos M12×70', 'Hoja 11F-4', 'AISI 316L'], [5, '—', 'Tuercas M12 (soldadas al soporte)', 'Hoja 11F-4', 'AISI 316L'], [6, '—', 'Casquillo aislante «Korrex» de nailon', 'Hoja 11F-4', 'Nailon']];
}

/** Anillo de refuerzo para celosías comerciales (hoja 11I): hueco en el casco (A+38 × B+38, R50) y anillo de chapa de 10 mm (R35 interior, R5 exterior). */
export function anilloWS(A: number, B: number) {
  return { hueco: [A + WS.HOLG_ANILLO, B + WS.HOLG_ANILLO] as [number, number], R: WS.R_HUECO_ANILLO, e: WS.ANILLO_ESP };
}
