// Dimensionado de componentes. Brida circular para ducto no estanco (medidas en mm).
export const F_MIN = 35;
export const PI_BRIDA = 3.14;
export interface BridaIn { dDucto: number; espiro: boolean; f: number }
export interface BridaOut { holgura: number; fAplicado: number; fCorregido: boolean; nCalc: number; Di: number; De: number; Db: number; n: number }
/** Par superior: menor número par ≥ v. */
export const parSuperior = (v: number) => { const c = Math.ceil(v - 1e-9); return c % 2 === 0 ? c : c + 1; };
/**
 * ØDi = ØDducto + 2 (ducto circular) o + 5 (espirotubo); ØDe = ØDi + 2·F (F ≥ 35); ØDb = ØDe − 30;
 * n = ØDb·3,14/60, mínimo 4, redondeado al alza al número par superior.
 */
export function bridaCircularNoEstanca({ dDucto, espiro, f }: BridaIn): BridaOut {
  const holgura = espiro ? 5 : 2, fAplicado = Math.max(f, F_MIN);
  const Di = dDucto + holgura, De = Di + 2 * fAplicado, Db = De - 30;
  const nCalc = Db * PI_BRIDA / 60;
  return { holgura, fAplicado, fCorregido: f < F_MIN, nCalc, Di, De, Db, n: Math.max(4, parSuperior(nCalc)) };
}

// ── Brida rectangular tipo 1 (unión ducto no estanco – ducto estanco) ──
export const F_MIN_RECT = 30;
export interface BridaRectIn { alto: number; ancho: number; f1: number; f2: number }
export interface BridaRectOut {
  B: number; C: number; F1: number; F2: number; f1Corregido: boolean; f2Corregido: boolean;
  D: number; E: number; M: number; N: number; nM: number; nN: number; n: number;
  espesor: number; copic: string; material: string;
}
/**
 * Nº de taladros en un lado de longitud L entre centros de taladros extremos (a 15 mm del borde).
 * Desde cada extremo se colocan taladros cada 60 mm mientras el vano central supere 150 mm
 * (así el vano restante nunca queda < 30 mm); con vano central entre 75 y 150 mm se añade
 * un taladro en el punto medio (vanos ≤ 75 mm y > 37,5 mm). Vano ≤ 75 mm: no se añade nada.
 */
export function taladrosLado(L: number): number {
  if (!(L > 0)) return 1;
  let n = 2, g = L;
  while (g > 150) { n += 2; g -= 120; }
  if (g > 75) n += 1;
  return n;
}
/** Posiciones (mm desde un extremo) de los taladros de un lado. */
export function posicionesLado(L: number): number[] {
  if (!(L > 0)) return [0];
  const a: number[] = [0], b: number[] = [L]; let g = L;
  while (g > 150) { a.push(a[a.length - 1] + 60); b.unshift(b[0] - 60); g -= 120; }
  const mid = g > 75 ? [(a[a.length - 1] + b[0]) / 2] : [];
  return [...a, ...mid, ...b];
}
/**
 * B = W+2, C = A+2, D = B+2·F2, E = C+2·F1 (F1, F2 ≥ 30), M = D−30, N = E−30.
 * n = 2·(nM + nN) − 4. Espesor de la brida 4 mm. Material: chapa de 6 mm (COPIC 11614926) si F > 35;
 * perfil 35x6 (COPIC 11412198) si F1 = F2 = 35.
 */
export function bridaRectangularTipo1(i: BridaRectIn): BridaRectOut { return bridaRectangular(i, 1); }
/** Tipo 2 (estanco-estanco): misma geometría; espesor 6 mm; pletina 35x6 (COPIC 11412168) si F1 = F2 = 35, si no chapa de 6 mm (11614926). */
export function bridaRectangularTipo2(i: BridaRectIn): BridaRectOut { return bridaRectangular(i, 2); }
/** Brida rectangular con radio de curvatura interior (estanco-estanco): R = radio exterior del ducto + 1 mm; chapa de 6 mm. */
export function bridaRectangularRadio(i: BridaRectIn & { rExt: number }): BridaRectOut & { R: number } {
  return { ...bridaRectangular(i, 3), R: i.rExt + 1 };
}
function bridaRectangular({ alto, ancho, f1, f2 }: BridaRectIn, tipo: 1 | 2 | 3): BridaRectOut {
  const F1 = Math.max(f1, F_MIN_RECT), F2 = Math.max(f2, F_MIN_RECT);
  const B = ancho + 2, C = alto + 2, D = B + 2 * F2, E = C + 2 * F1, M = D - 30, N = E - 30;
  const nM = taladrosLado(M), nN = taladrosLado(N);
  const perfil = tipo !== 3 && F1 === 35 && F2 === 35;
  return {
    B, C, F1, F2, f1Corregido: f1 < F_MIN_RECT, f2Corregido: f2 < F_MIN_RECT, D, E, M, N, nM, nN, n: 2 * (nM + nN) - 4,
    espesor: tipo === 1 ? 4 : 6,
    copic: perfil ? (tipo === 1 ? '11412198' : '11412168') : '11614926',
    material: perfil ? (tipo === 1 ? 'Perfil 35x6' : 'Pletina de 35x6') : 'Chapa de 6 mm',
  };
}

// ── Brida circular tipo 2 (unión ducto estanco – ducto estanco) ──
export interface BridaT2Out { fAplicado: number; fCorregido: boolean; nCalc: number; D1: number; De: number; Db: number; n: number }
/** ØD1 = ØDducto + 2; ØDe = ØD1 + 2·F (F ≥ 35); ØDb = ØDe − 30; n = ØDb·3,14/60 redondeado al alza (entero), mínimo 4. */
export function bridaCircularTipo2({ dDucto, f }: { dDucto: number; f: number }): BridaT2Out {
  const fAplicado = Math.max(f, F_MIN), D1 = dDucto + 2, De = D1 + 2 * fAplicado, Db = De - 30;
  const nCalc = Db * PI_BRIDA / 60;
  return { fAplicado, fCorregido: f < F_MIN, nCalc, D1, De, Db, n: Math.max(4, Math.ceil(nCalc - 1e-9)) };
}

/** Espirotubo: diámetro nominal → [espesor (mm), COPIC]. Espesor 0,5 mm hasta Ø200 y 0,8 mm por encima. */
export const ESPIRO_COPIC: Record<number, string> = {
  80: '11281113', 100: '11281116', 125: '11281111', 160: '11281130', 180: '11281104', 200: '11281118',
  224: '11281117', 250: '11281108', 280: '11281134', 300: '11281114', 315: '11281133',
};
export const ESPIRO_DIAMETROS = Object.keys(ESPIRO_COPIC).map(Number);
export const espesorEspiro = (d: number) => (d <= 200 ? 0.5 : 0.8);

// ── Peso de la brida (acero, 7850 kg/m³) ──
export const RHO_ACERO = 7850; // kg/m³
const kg = (areaMm2: number, e: number) => Math.max(0, areaMm2) * e * RHO_ACERO * 1e-9;
const AGUJERO = Math.PI * 12 * 12 / 4; // taladro Ø12
const agujero = (d: number) => Math.PI * d * d / 4;
/** Corona circular ØDe/ØDi con n taladros Ø12 y espesor e (mm). */
export const pesoBridaCircular = (De: number, Di: number, n: number, e: number, dTaladro = 12) => kg(Math.PI / 4 * (De * De - Di * Di) - n * agujero(dTaladro), e);
/** Rectangular D×E con hueco B×C, esquinas R15, n taladros Ø12 y espesor e (mm). */
/** Rectangular con hueco B×C de esquinas redondeadas (radio R) y esquinas exteriores R15. */
export const pesoBridaRectangularRadio = (D: number, E: number, B: number, C: number, R: number, n: number, e: number, dTaladro = 12) =>
  kg(D * E - (4 - Math.PI) * 15 * 15 - (B * C - (4 - Math.PI) * R * R) - n * agujero(dTaladro), e);
export const pesoBridaRectangular = (D: number, E: number, B: number, C: number, n: number, e: number, dTaladro = 12) =>
  kg(D * E - B * C - (4 - Math.PI) * 15 * 15 - n * agujero(dTaladro), e);

/**
 * Brida circular tipo 4 (mallas y espirotubo): mismas medidas que el tipo 1 (ØDi = ØDe ducto + 2 / + 5, ØDe = ØDi + 2·F, F ≥ 35, ØDb = ØDe − 30)
 * pero n = ØDb·3,14/150, mínimo 3, redondeado al alza (entero). Taladros Ø7.
 */
export function bridaCircularTipo4(i: BridaIn): BridaOut {
  const b = bridaCircularNoEstanca(i), nCalc = b.Db * PI_BRIDA / 150;
  return { ...b, nCalc, n: Math.max(3, Math.ceil(nCalc - 1e-9)) };
}

// ── Brida rectangular tipo 4 (mallas) ──
/**
 * Hoja 6P (tipos 4, 5 y 6): taladros extremos a 15 mm del borde; los siguientes cada 120 mm desde ellos y sucesivamente
 * mientras el vano central no quede < 31 mm; si el vano central supera 120 mm se añade un taladro en el punto medio.
 */
export function posicionesLado4(L: number): number[] {
  if (!(L > 0)) return [0];
  const a: number[] = [0], b: number[] = [L]; let g = L;
  while (g >= 271) { a.push(a[a.length - 1] + 120); b.unshift(b[0] - 120); g -= 240; }
  const mid = g > 120 ? [(a[a.length - 1] + b[0]) / 2] : [];
  return [...a, ...mid, ...b];
}
export const taladrosLado4 = (L: number) => posicionesLado4(L).length;
export interface BridaRect4Out { B: number; C: number; D: number; E: number; M: number; N: number; nM: number; nN: number; n: number }
/** B = W+2, C = A+2 (B ≥ C), D = B+60, E = C+60, M = D−30, N = E−30, taladros Ø7, n = 2·(nM+nN) − 4. */
export function bridaRectangularTipo4({ alto, ancho }: { alto: number; ancho: number }): BridaRect4Out {
  const B = ancho + 2, C = alto + 2, D = B + 60, E = C + 60, M = D - 30, N = E - 30;
  const nM = taladrosLado4(M), nN = taladrosLado4(N);
  return { B, C, D, E, M, N, nM, nN, n: 2 * (nM + nN) - 4 };
}

/** Tipo 6 (montaje en mallas y penetraciones): como el tipo 4 más R = radio exterior del ducto + 1; chapa de acero de 4 mm; taladros Ø7. */
export function bridaRectangularTipo6({ alto, ancho, rExt }: { alto: number; ancho: number; rExt: number }): BridaRect4Out & { R: number; espesor: number } {
  return { ...bridaRectangularTipo4({ alto, ancho }), R: rExt + 1, espesor: 4 };
}

// ---- 6.3 Juntas pasamuros ----
// Juntas flexibles para espirotubo (COPIC) y abrazaderas (rango de espesor de unión + COPIC) por ØDN.
export const JUNTA_ESPIRO: Record<number, string> = { 80: '16832950', 100: '16832951', 125: '16832953', 160: '16832960', 180: '16832956', 200: '16832957', 250: '16832961' };
export const ABRAZADERA: Record<number, { espesor: string; copic: string }> = {
  80: { espesor: '70–90', copic: '22112330' }, 100: { espesor: '90–110', copic: '22112318' }, 125: { espesor: '120–140', copic: '22112382' },
  160: { espesor: '150–170', copic: '22112336' }, 180: { espesor: '160–180', copic: '22112307' }, 200: { espesor: '190–210', copic: '22112361' },
  250: { espesor: '240–260', copic: '22112326' },
};
export const JUNTA_DN = Object.keys(JUNTA_ESPIRO).map(Number);
/** Junta circular/espirotubo: ØDe = ØDN − 2, ØDi = ØDN + 2. */
export function juntaCircular(dn: number) { return { De: dn - 2, Di: dn + 2 }; }
/** Junta rectangular: E = A+2, F = B+2, G = A, H = B, J = G+2, K = J+2. */
export function juntaRectangular(alto: number, ancho: number) { const G = alto, H = ancho, J = G + 2; return { E: alto + 2, F: ancho + 2, G, H, J, K: J + 2 }; }

// ---- 6.4 Penetraciones tipo 2 ----
export const PEN_THK = [0.5, 0.8, 1, 1.5, 2, 3, 4, 5];
export const PEN_E1 = [0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35];
export const PEN_L_MIN = 150;
/** R (radio de corte) según D exterior: 25 (D ≤ 200), 50 (200 < D ≤ 400), D/8 (D > 400); siempre múltiplo de 5 (se redondea hacia arriba). */
export function radioPenetracion(dExt: number): number {
  const r = dExt <= 200 ? 25 : dExt <= 400 ? 50 : dExt / 8;
  return Math.ceil(r / 5 - 1e-9) * 5;
}
export type PenTipo = 'rectangular' | 'oval' | 'circular';
/**
 * Penetración tipo 2. C y D son medidas interiores del conducto: exterior = C + 2·Thk, D + 2·Thk.
 * E = Cext + 5, F = Dext + 5 (rect./oval); R1 = R + e + 2,5 (rect.); ØD2 = Cext, ØD3 = ØD2 + 5 (circular).
 * e = máx(e1, e introducido); L = máx(150, L introducido). Rect./oval exigen C ≥ D.
 */
export function penetracionTipo2({ tipo, c, d, thk, e1, e, l }: { tipo: PenTipo; c?: number | null; d?: number | null; thk?: number | null; e1?: number | null; e?: number | null; l?: number | null }) {
  const circ = tipo === 'circular';
  const cExt = c != null && thk != null ? c + 2 * thk : null;
  const dExt = circ ? cExt : d != null && thk != null ? d + 2 * thk : null;
  const cMenorD = !circ && c != null && d != null && c < d;
  const eAp = e1 != null ? Math.max(e1, e ?? 0) : null; // por defecto e = e1
  const R = tipo === 'rectangular' && dExt != null ? radioPenetracion(dExt) : null; // radio interior: solo rectangular
  return {
    cExt, dExt, cMenorD,
    E: circ || cExt == null ? null : cExt + 5, F: circ || dExt == null ? null : dExt + 5,
    R, e: eAp, eCorregido: e1 != null && e != null && e < e1,
    R1: R != null && eAp != null ? R + eAp + 2.5 : null,
    D2: circ ? cExt : null, D3: circ && cExt != null ? cExt + 5 : null,
    L: Math.max(PEN_L_MIN, l ?? 0), lCorregido: l != null && l < PEN_L_MIN,
  };
}
