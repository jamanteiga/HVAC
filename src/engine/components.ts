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
  return equiespaciados(L, a.length + mid.length + b.length - 1);
}
/** n tramos iguales entre taladros (esquinas incluidas): todos los taladros de un lado, centrales y exteriores, a igual paso. */
function equiespaciados(L: number, tramos: number): number[] {
  const n = Math.max(1, tramos);
  return Array.from({ length: n + 1 }, (_, i) => Math.round((i * L / n) * 1000) / 1000);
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
/** Serie de Ø de espirotubo: sin aislar (tabla 4A-2) o aislado (tabla 4S-1, solo 80…315) */
export const espiroSerie = (aislado?: boolean | null): number[] => [...(aislado ? ESPIRO_AIS_DN : ESPIRO_DIAMETROS)].sort((a, b) => a - b);
/** Diámetro de la serie igual o inmediatamente superior a d. Sin aislar, si se pasa devuelve el mayor; aislado, si se pasa del 315 devuelve d (no existe) */
export const espiroSup = (d: number, aislado?: boolean | null): number => { const l = espiroSerie(aislado); return l.find(x => x >= d - 1e-6) ?? (aislado ? d : l[l.length - 1]); };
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
  return equiespaciados(L, a.length + mid.length + b.length - 1);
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
export const PEN_THK = [0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 6]; // espesor del conducto (mm)
export const PEN_E1 = [0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35];
export const PEN_L_MIN = 150;
/** Penetración tipo 2 (det. 3D-1): longitud mínima del anillo = 200 mm + espesor e1 de la estructura que atraviesa (con e1 = 8 → 208 mm). La brida queda a ≥ 100 mm de la estructura: (L − e1)/2 ≥ 100. */
export const PEN2_L_BASE = 200, PEN2_DIST_BRIDA_MIN = 100;
export const penLMinTipo2 = (e1?: number | null) => PEN2_L_BASE + (e1 ?? 0);
/** R (radio de corte) según D exterior: 25 (D ≤ 200), 50 (200 < D ≤ 400), D/8 (D > 400); siempre múltiplo de 5 (se redondea hacia arriba). */
export function radioPenetracion(dExt: number): number {
  const r = dExt <= 200 ? 25 : dExt <= 400 ? 50 : dExt / 8;
  return Math.ceil(r / 5 - 1e-9) * 5;
}
export type PenTipo = 'rectangular' | 'oval' | 'circular';
/**
 * Penetración tipo 2. Ancho y alto son medidas nominales del conducto: C = ancho + 2·e1, D = alto + 2·e1 (exterior del anillo; si se indica `thk`, se usa 2·thk, p. ej. en el spool).
 * E = C + 5, F = D + 5 (corte en el mamparo) (rect./oval); R1 = R + e + 2,5 (rect.); ØD2 = Cext, ØD3 = ØD2 + 5 (circular).
 * e = máx(e1, e introducido); L = máx(200 + e1, L introducido) (det. 3D-1). Rect./oval exigen C ≥ D.
 */
export function penetracionTipo2({ tipo, c, d, thk, e1, e, l }: { tipo: PenTipo; c?: number | null; d?: number | null; thk?: number | null; e1?: number | null; e?: number | null; l?: number | null }) {
  const circ = tipo === 'circular';
  const k = thk ?? e1 ?? null; // espesor que se suma a cada lado: thk si se indica; si no, e1
  const cExt = c != null && k != null ? c + 2 * k : null;
  const dExt = circ ? cExt : d != null && k != null ? d + 2 * k : null;
  const cMenorD = !circ && c != null && d != null && c < d;
  const eAp = e1 != null ? Math.max(e1, e ?? 0) : null; // por defecto e = e1
  const R = tipo === 'rectangular' && dExt != null ? radioPenetracion(dExt) : null; // radio interior: solo rectangular
  const lMin = penLMinTipo2(e1), L = Math.max(lMin, l ?? 0);
  return {
    cExt, dExt, cMenorD,
    E: circ || cExt == null ? null : cExt + 5, F: circ || dExt == null ? null : dExt + 5,
    R, e: eAp, eCorregido: e1 != null && e != null && e < e1,
    R1: R != null && eAp != null ? R + eAp + 2.5 : null,
    D2: circ ? cExt : null, D3: circ && cExt != null ? cExt + 5 : null,
    L, lMin, lCorregido: l != null && l < lMin,
    lado: e1 != null ? (L - e1) / 2 : null, // L repartida a partes iguales a cada lado de la estructura
  };
}

// ───────────────────────── 6.2 · Codos ─────────────────────────
export const CODO_MAX_ASPECTO = 3.5;     // B/A máximo
export const CODO_RW_MIN = 0.5, CODO_RW_MAX = 1; // rango admitido de R/W cuando R ≠ W
export const CODO_X_DEFLECTORES = 44;    // por encima de este ángulo (°) y con R/A o R/B < 1,5 → deflectores
/** Tabla 1E-1 (splitters): código, rango de R/W y nº de álabes admitidos. */
export const TABLA_1E1 = [
  { cod: '01', min: 1, max: 1.5, txt: 'R/W de 1 a 1,5', alabes: [1] },
  { cod: '02', min: 0.8, max: 1, txt: 'R/W de 0,8 a 1', alabes: [1, 2, 3] },
  { cod: '03', min: 0.6, max: 0.8, txt: 'R/W de 0,6 a 0,8', alabes: [2, 3] },
  { cod: '04', min: 0.5, max: 0.6, txt: 'R/W de 0,5 a 0,6', alabes: [3] },
];
const rd = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const rad = (g: number) => g * Math.PI / 180;

export interface CodoRectIn { A: number | null; B: number | null; X: number | null; R: number | null; plano: 'A' | 'B'; thk: number | null; nAlabes: number | null; acero?: boolean }
/** Codo rectangular (fotos 2 y 3) con deflectores (splitters, fotos 4–7) cuando corresponde. W = dimensión en el plano de curvatura. */
export function codoRectangular(i: CodoRectIn) {
  const { A, B, X } = i; const avisos: string[] = []; const errores: string[] = [];
  const ok = A != null && B != null && A > 0 && B > 0;
  const W = ok ? (i.plano === 'A' ? A! : B!) : null;
  const R = i.R != null && i.R > 0 ? i.R : W;                 // por defecto R = dimensión en el plano de curvatura
  const RB = R != null && B ? R / B! : null, RA = R != null && A ? R / A! : null, RW = R != null && W ? R / W : null;
  const aspecto = ok ? B! / A! : null;
  if (ok && B! < A!) errores.push('B debe ser mayor o igual que A (B ≥ A).');
  if (aspecto != null && aspecto >= CODO_MAX_ASPECTO) errores.push(`La relación B/A = ${rd(aspecto)} debe ser inferior a ${CODO_MAX_ASPECTO}/1.`);
  if (X != null && (X <= 0 || X > 90)) errores.push('El ángulo X debe cumplir 0° < X ≤ 90°.');
  if (RW != null && Math.abs(RW - 1) > 1e-9) { if (RW < CODO_RW_MIN) errores.push(`R/W = ${rd(RW)} es inferior a ${CODO_RW_MIN}.`); else if (RW > CODO_RW_MAX) avisos.push(`R/W = ${rd(RW)} queda fuera del intervalo ${CODO_RW_MIN}–${CODO_RW_MAX} indicado cuando R ≠ W.`); }
  const Ri = R != null && W != null ? R - W / 2 : null, Ro = R != null && W != null ? R + W / 2 : null;
  if (Ri != null && Ri <= 0) errores.push('El radio interior R − W/2 debe ser positivo: aumenta R.');
  const requiere = X != null && X > CODO_X_DEFLECTORES && X <= 90 && ((RA != null && RA < 1.5) || (RB != null && RB < 1.5));
  const fila = RW == null ? undefined : RW > 1 ? TABLA_1E1[0] : RW > 0.8 ? TABLA_1E1[1] : RW > 0.6 ? TABLA_1E1[2] : RW >= 0.5 ? TABLA_1E1[3] : undefined;
  if (requiere && !fila && RW != null && RW >= 0.5) avisos.push('R/W ≥ 1,5 en el plano de curvatura: la tabla 1E-1 no da nº de álabes; revisa los deflectores.');
  const opciones = fila?.alabes ?? [];
  const N = opciones.length ? (i.nAlabes != null && opciones.includes(i.nAlabes) ? i.nAlabes : opciones[0]) : null;
  // Radios de los álabes: reparto geométrico entre el radio interior y el exterior (nomograma 1E-2): r_k = Ri·(Ro/Ri)^(k/(N+1)).
  const radios = requiere && N != null && Ri != null && Ro != null && Ri > 0 ? Array.from({ length: N }, (_, k) => Ri * Math.pow(Ro / Ri, (k + 1) / (N + 1))) : [];
  const sep = radios.length && Ri != null && Ro != null ? [...radios, Ro].map((r, k) => r - (k === 0 ? Ri : radios[k - 1])) : [];
  // Los álabes: mismo material y espesor que el codo, salvo codos de acero > 3 mm, donde se usa chapa de acero galvanizado de 3 mm.
  const aceroGrueso = !!i.acero && i.thk != null && i.thk > 3;
  const e = i.thk == null ? null : aceroGrueso ? 3 : i.thk;
  return { W, R, RB, RA, RW, aspecto, Ri, Ro, requiere, fila, opciones, N, radios, sep,
    eAlabe: e, aceroGrueso, cordon: e ? Math.min(3 * e, 10) : null, paso: e ? 25 * e : null, avisos, errores };
}

export interface CodoGajosIn { D: number | null; Z: number | null; R: number | null; n: number | null }
/** Codo circular por segmentos (foto 1): extremos a/2 – intermedios a – extremos a/2, con a = Z/(n−1). Hasta 30° → 3 piezas (a/2 – a – a/2). */
export function codoGajos(i: CodoGajosIn) {
  const { D, Z } = i; const errores: string[] = [];
  const nDef = Z == null ? 3 : Z <= 30 ? 3 : Z <= 60 ? 4 : 5;
  const n = Math.max(3, Math.min(9, Math.round(i.n ?? nDef)));
  const R = i.R != null && i.R > 0 ? i.R : D;
  if (Z != null && (Z <= 0 || Z > 90)) errores.push('El ángulo Z debe cumplir 0° < Z ≤ 90°.');
  if (D != null && R != null && R <= D / 2) errores.push('El radio R debe ser mayor que D/2.');
  const ok = D != null && D > 0 && Z != null && Z > 0 && Z <= 90 && R != null && R > D / 2;
  const a = Z != null ? Z / (n - 1) : null;
  const piezas = ok && a != null ? Array.from({ length: n }, (_, k) => {
    const extremo = k === 0 || k === n - 1; const Lc = (extremo ? 1 : 2) * R! * Math.tan(rad(a / 2));
    return { n: k + 1, tipo: extremo ? 'Extremo' : 'Intermedia', ang: extremo ? a / 2 : a, Lc, Lext: Lc * (1 + D! / (2 * R!)), Lint: Lc * (1 - D! / (2 * R!)) };
  }) : [];
  return { n, nDef, R, a, RD: R != null && D ? R / D : null, piezas, errores };
}

// ───────────────────────── 6.6 · Derivaciones ─────────────────────────
export type TipoDeriv = 'rr' | 'rc' | 'cc' | 'ccr';
export const DERIV_X_DEFECTO = 45;
/** Semiángulo máximo orientativo de la reducción cónica (aviso, no bloquea). */
export const DERIV_ALFA_AVISO = 15;

export interface DerivIn {
  tipo: TipoDeriv;
  X: number | null;
  A?: number | null; B?: number | null;          // conducto principal rectangular (A en el plano de la derivación, B perpendicular)
  D1?: number | null; D2?: number | null; L?: number | null; // principal circular (D2 y L solo en la reducción)
  A1?: number | null; B1?: number | null;        // derivación rectangular
  D3?: number | null;                            // derivación circular
}
export interface DerivOut {
  X: number | null; ok: boolean;
  largo: number | null;   // longitud de la abertura en el eje del principal = ancho de la derivación en el plano / sen X
  ancho: number | null;   // ancho de la abertura (perpendicular al plano)
  x0: number | null;      // distancia axial entre el cruce de ejes y el punto donde el eje de la derivación corta la pared del principal
  areaDeriv: number | null; areaPrinc: number | null; relArea: number | null;
  Dm: number | null;      // diámetro/alto del principal en la sección de la derivación
  alfa: number | null;    // semiángulo de la reducción (°)
  Lmin: number | null;    // longitud mínima de la reducción para que la abertura quepa
  avisos: string[]; errores: string[];
}

export function derivacion(i: DerivIn): DerivOut {
  const errores: string[] = [], avisos: string[] = [];
  const pos = (v?: number | null) => (v != null && v > 0 ? v : null);
  const X = i.X;
  const xOk = X != null && X > 0 && X <= 90;
  if (X != null && !xOk) errores.push('El ángulo X debe cumplir 0° < X ≤ 90°.');
  if (xOk && Math.abs(X! - DERIV_X_DEFECTO) > 1e-9) avisos.push(`X = ${DERIV_X_DEFECTO}° salvo que el cálculo permita otro ángulo (X = ${X}° ≠ ${DERIV_X_DEFECTO}°).`);
  const s = xOk ? Math.sin(X! * Math.PI / 180) : null, t = xOk ? Math.tan(X! * Math.PI / 180) : null;
  let wBr: number | null = null, anchoBr: number | null = null, altoPr: number | null = null, aD: number | null = null, aP: number | null = null;
  if (i.tipo === 'rr') {
    const A = pos(i.A), B = pos(i.B), A1 = pos(i.A1), B1 = pos(i.B1);
    wBr = A1; anchoBr = B1; altoPr = A;
    aD = A1 && B1 ? A1 * B1 : null; aP = A && B ? A * B : null;
    if (B1 && B && B1 > B) errores.push('B1 es mayor que B: la derivación no cabe en la cara del conducto principal.');
    if (A1 && A && A1 > A * 1.5) avisos.push('A1 es mucho mayor que A: revisar la derivación.');
  } else if (i.tipo === 'rc') {
    const A = pos(i.A), B = pos(i.B), D = pos(i.D3);
    wBr = D; anchoBr = D; altoPr = A;
    aD = D ? Math.PI * D * D / 4 : null; aP = A && B ? A * B : null;
    if (D && B && D > B) errores.push('D es mayor que B: la derivación no cabe en la cara del conducto principal.');
  } else {
    const D1 = pos(i.D1), D3 = pos(i.D3), D2 = pos(i.D2);
    wBr = D3; anchoBr = D3;
    const Dm = i.tipo === 'ccr' ? (D1 && D2 ? (D1 + D2) / 2 : null) : D1;
    altoPr = Dm;
    aD = D3 ? Math.PI * D3 * D3 / 4 : null; aP = Dm ? Math.PI * Dm * Dm / 4 : null;
    if (D3 && Dm && D3 > Dm) errores.push(i.tipo === 'ccr' ? 'D3 es mayor que el diámetro medio del tramo reducido: no cabe.' : 'D3 es mayor que D1: la derivación no cabe en el conducto principal.');
  }
  const largo = wBr != null && s ? wBr / s : null;
  const x0 = altoPr != null && t ? altoPr / 2 / t : null;
  let alfa: number | null = null, Lmin: number | null = null;
  if (i.tipo === 'ccr') {
    const D1 = pos(i.D1), D2 = pos(i.D2), L = pos(i.L);
    if (D1 && D2 && D2 > D1) avisos.push('D2 > D1: el esquema muestra la reducción de D1 (mayor) a D2 (menor).');
    if (largo != null && x0 != null) {
      Lmin = Math.ceil((2 * (x0 + largo / 2)) / 10) * 10;
      if (L && L < Lmin) errores.push(`L insuficiente: la abertura de la derivación no cabe en la reducción (L mínima ≈ ${Lmin} mm).`);
    }
    if (D1 && D2 && L) { alfa = Math.atan(Math.abs(D1 - D2) / 2 / L) * 180 / Math.PI; if (alfa > DERIV_ALFA_AVISO) avisos.push(`Semiángulo de la reducción ${alfa.toFixed(1)}° > ${DERIV_ALFA_AVISO}° (orientativo): reducción muy brusca.`); }
    if (!L && D1 && D2) avisos.push('Introduce L para comprobar la reducción.');
  }
  return {
    X: xOk ? X : null, ok: errores.length === 0 && xOk && largo != null && x0 != null, largo, ancho: anchoBr, x0,
    areaDeriv: aD, areaPrinc: aP, relArea: aD != null && aP ? aD / aP : null, Dm: i.tipo === 'ccr' ? altoPr : null, alfa, Lmin, avisos, errores,
  };
}

// ───────────────────────── 6.7 · Transiciones fabricadas y codo de dos radios ─────────────────────────
export const TRANS_L_STD = 150;
/** Pendiente máxima orientativa (°) de una generatriz de transición; aviso, no bloquea. */
export const TRANS_PEND_AVISO = 15;
const pn = (v?: number | null) => (v != null && v > 0 ? v : null);
const gradosDe = (dy: number, L: number) => Math.atan(Math.abs(dy) / L) * 180 / Math.PI;

export interface TransOut {
  ok: boolean; L: number; lGenMax: number | null; pendMax: number | null; relArea: number | null; areaIni: number | null; areaFin: number | null;
  gen: { nombre: string; largo: number; pend: number }[]; avisos: string[]; errores: string[]; extra: Record<string, number | null>;
}
function transBase(L0: number | null | undefined, gen: { nombre: string; dy: number }[], areaIni: number | null, areaFin: number | null, errores: string[], extra: Record<string, number | null>): TransOut {
  const avisos: string[] = [];
  const L = pn(L0) ?? TRANS_L_STD;
  if (L0 != null && L0 > 0 && L0 < TRANS_L_STD) avisos.push(`L < ${TRANS_L_STD} mm: donde sea posible L ≥ ${TRANS_L_STD} mm (valor estándar); el diseñador puede reducirla por razones de diseño.`);
  const g = gen.map(x => ({ nombre: x.nombre, largo: Math.hypot(L, x.dy), pend: gradosDe(x.dy, L) }));
  const pendMax = g.length ? Math.max(...g.map(x => x.pend)) : null;
  if (pendMax != null && pendMax > TRANS_PEND_AVISO) avisos.push(`Pendiente máxima de generatriz ${pendMax.toFixed(1)}° > ${TRANS_PEND_AVISO}° (orientativo): transición brusca; valorar aumentar L.`);
  return { ok: errores.length === 0 && g.length > 0, L, lGenMax: g.length ? Math.max(...g.map(x => x.largo)) : null, pendMax, relArea: areaIni && areaFin ? areaFin / areaIni : null, areaIni, areaFin, gen: g, avisos, errores, extra };
}
/** Ilustración 1: transición circular D1 → D2, longitud L y excentricidad X entre ejes (X = 0 → concéntrica). */
export function transicionCircular(i: { D1?: number | null; D2?: number | null; L?: number | null; X?: number | null }): TransOut {
  const D1 = pn(i.D1), D2 = pn(i.D2), X = i.X ?? 0, errores: string[] = [];
  if (i.X != null && i.X < 0) errores.push('X (desplazamiento entre ejes) no puede ser negativo.');
  const gen = D1 && D2 ? [{ nombre: 'Generatriz superior', dy: (X + D2 / 2) - D1 / 2 }, { nombre: 'Generatriz inferior', dy: (X - D2 / 2) + D1 / 2 }] : [];
  return transBase(i.L, gen, D1 ? Math.PI * D1 * D1 / 4 : null, D2 ? Math.PI * D2 * D2 / 4 : null, errores, { X });
}
/** Ilustración 2: transición rectangular A1×B1 → A2×B2; X = desplazamiento del lado inferior de A2 respecto al de A1. */
export function transicionRectangular(i: { A1?: number | null; B1?: number | null; A2?: number | null; B2?: number | null; L?: number | null; X?: number | null }): TransOut {
  const A1 = pn(i.A1), B1 = pn(i.B1), A2 = pn(i.A2), B2 = pn(i.B2), X = i.X ?? 0, errores: string[] = [];
  if (i.X != null && i.X < 0) errores.push('X (desplazamiento) no puede ser negativo.');
  const gen = A1 && A2 && B1 && B2 ? [{ nombre: 'Lado inferior', dy: X }, { nombre: 'Lado superior', dy: (X + A2) - A1 }, { nombre: 'Caras laterales (B)', dy: (B2 - B1) / 2 }] : [];
  return transBase(i.L, gen, A1 && B1 ? A1 * B1 : null, A2 && B2 ? A2 * B2 : null, errores, { X });
}
/** Ilustración 3: transición de circular D1 a rectangular A1×B1; X = distancia del eje del círculo al lado superior del rectángulo. */
export function transicionCircRect(i: { D1?: number | null; A1?: number | null; B1?: number | null; L?: number | null; X?: number | null }): TransOut {
  const D1 = pn(i.D1), A1 = pn(i.A1), B1 = pn(i.B1), errores: string[] = [];
  const X = i.X != null ? i.X : A1 ? A1 / 2 : null;   // por defecto, rectángulo centrado sobre el eje
  if (X != null && A1 && (X < 0 || X > A1)) errores.push('X debe estar entre 0 y A1 (el eje del círculo debe quedar dentro del rectángulo).');
  const gen = D1 && A1 && B1 && X != null ? [{ nombre: 'Lado superior (A1)', dy: X - D1 / 2 }, { nombre: 'Lado inferior (A1)', dy: (X - A1) + D1 / 2 }, { nombre: 'Caras laterales (B1)', dy: (B1 - D1) / 2 }] : [];
  const r = transBase(i.L, gen, D1 ? Math.PI * D1 * D1 / 4 : null, A1 && B1 ? A1 * B1 : null, errores, { X, Deq: A1 && B1 ? Math.sqrt(4 * A1 * B1 / Math.PI) : null, yc: X != null && A1 ? X - A1 / 2 : null });
  return r;
}
export interface Codo2RadiosOut { ok: boolean; R1: number | null; R2: number | null; xc2: number | null; altoTotal: number | null; anchoTotal: number | null; areaIni: number | null; areaFin: number | null; avisos: string[]; errores: string[] }
/** Ilustración 4: codo de 90° de dos radios. Entrada A×B (horizontal), salida A1×B (vertical). Radio interior R1; radio exterior R2 = A + R1 (centro desplazado A1 − A). */
export function codo2Radios(i: { A?: number | null; B?: number | null; A1?: number | null; R1?: number | null }): Codo2RadiosOut {
  const A = pn(i.A), B = pn(i.B), A1 = pn(i.A1), errores: string[] = [], avisos: string[] = [];
  const R1 = i.R1 != null ? (i.R1 > 0 ? i.R1 : null) : A ? A / 2 : null;
  if (i.R1 != null && !(i.R1 > 0)) errores.push('R1 debe ser mayor que 0.');
  if (A && A1 && A1 < A) avisos.push('A1 < A: el centro del radio exterior R2 queda a la izquierda del centro de R1.');
  const R2 = A && R1 ? A + R1 : null;
  return { ok: errores.length === 0 && A != null && B != null && A1 != null && R1 != null, R1, R2, xc2: A && A1 ? A1 - A : null, altoTotal: R2, anchoTotal: A1 && R1 ? A1 + R1 : null, areaIni: A && B ? A * B : null, areaFin: A1 && B ? A1 * B : null, avisos, errores };
}

// ---- 6.4 Juntas (conductos no estancos, no acústicas): tablas 2D-1…2D-5, 2E-1, 2G-1 y 2G-1a ----
export const JUNTA_COPIC = { chapa: '11614801', chapaAluminio: '14613326', sellador: '18452205', cinta: '18173132' } as const;
export type MatRemache = 'al-al' | 'ac-ac' | 'ac-al';
export const REMACHES: { mat: MatRemache; min: number; max: number; copic: string }[] = [
  { mat: 'al-al', min: 1.6, max: 3.2, copic: '21154207' }, { mat: 'al-al', min: 3.2, max: 6.4, copic: '21154204' },
  { mat: 'ac-ac', min: 0, max: 3.2, copic: '21151301' }, { mat: 'ac-al', min: 3.2, max: 6.4, copic: '21151302' },
];
export const REMACHE_SEP_MAX = 40; // mm entre centros
/** COPIC del remache pop cerrado Ø4,8 (tabla 2D-2) según materiales a unir y espesor de la unión; null si queda fuera de tabla. */
export function remache(mat: MatRemache, espesor: number | null): string | null {
  if (espesor == null || !(espesor > 0)) return null;
  return REMACHES.find(r => r.mat === mat && espesor >= r.min && espesor <= r.max)?.copic ?? null;
}
/** Junta circular no acústica: ØDe = ØDN − 2, ØDi = ØDN + 2; abrazadera y espirotubo flexible según ØDN (tablas 2D-3 y 2D-5). */
export function juntaCircularNoAcustica(dn: number) {
  return { De: dn - 2, Di: dn + 2, flexible: JUNTA_ESPIRO[dn] ?? null, abrazadera: ABRAZADERA[dn] ?? null };
}
/** Perímetro y nº mínimo de remaches por fila (separación ≤ 40 mm entre centros). */
export const remachesPorFila = (perimetro: number) => Math.ceil(perimetro / REMACHE_SEP_MAX - 1e-9);
/** Junta rectangular no acústica / junta con manguito: A×B nominal; E×F = (A+2)×(B+2); G×H = A×B exterior; J×K = (G+2)×(H+2). */
export function juntaRectNoAcustica(a: number, b: number) { const G = a, H = b; return { E: a + 2, F: b + 2, G, H, J: G + 2, K: H + 2, perim: 2 * (a + b) }; }
export const MANGUITO = { ancho: 60, minimoBorde: 40 }; // bushed joint, det. 2E-2
export const ACOPLAMIENTO = { ancho: 100, solape: 100 }; // coupling joint (hasta ND 250 equiv.), det. 2F-2
export const BRIDADA = { minBrida: 10, minManguito: 35 }; // flanged joint, det. 2F-1
// Unión METU M2/M3 (tabla 2G-1a): perfil según la dimensión del lado del conducto (desde X mm); presión de trabajo hasta 1000 Pa; separación máx. entre juntas intermedias 330 mm.
export type SerieMetu = 'M2' | 'M3';
export const METU_ESCALONES: Record<SerieMetu, { desde: number; perfiles: string[] }[]> = {
  M2: [{ desde: 1000, perfiles: ['M2-0,6'] }, { desde: 1200, perfiles: ['M2-0,7', 'M2-0,9'] }],
  M3: [{ desde: 1200, perfiles: ['M3-0,7'] }, { desde: 1300, perfiles: ['M3-0,8'] }, { desde: 1500, perfiles: ['M3-0,9', 'M3-1,2'] }],
};
export const METU_ALTURA: Record<SerieMetu, number> = { M2: 20, M3: 30 };
export const METU_COPIC: Record<SerieMetu, string> = { M2: '22759F11', M3: '22759D74' };
export const METU_SEP_MAX = 330, METU_PRESION = 1000;
/** Perfil METU recomendado para la mayor dimensión del conducto; null si queda por debajo del primer escalón de la tabla. */
export function perfilMetu(serie: SerieMetu, lado: number | null): string[] | null {
  if (lado == null) return null;
  const e = METU_ESCALONES[serie].filter(x => lado >= x.desde); return e.length ? e[e.length - 1].perfiles : null;
}
/** Juntas intermedias necesarias en un lado de longitud L (separación ≤ 330) y separación resultante. */
export function metuIntermedias(L: number) { const n = Math.max(0, Math.ceil(L / METU_SEP_MAX - 1e-9) - 1); return { n, paso: L / (n + 1) }; }

// ---- 6.7 Penetraciones: tipos 1, 3, 4 y 5, tubos (3S/3T) y codos (3U) de acero ----
const num = (v: number | null | undefined): v is number => v != null && Number.isFinite(v) && v > 0;
/** Dimensiones exteriores del conducto a partir de las interiores y el espesor de material. */
function extConducto(tipo: PenTipo, c: number | null | undefined, d: number | null | undefined, thk: number | null | undefined) {
  const circ = tipo === 'circular', ok = num(c) && thk != null && (circ || num(d));
  const A = ok ? c! + 2 * thk! : null, B = ok ? (circ ? A : d! + 2 * thk!) : null;
  return { A, B, cMenorD: !circ && num(c) && num(d) && c! < d! };
}
export const PEN1_L = 100, PEN3_D = 150, PEN3_E = 90, PEN3_PASO = 75, PEN45_E = 4;
/** Tipo 1 (aro de refuerzo, tabla 3B-2): A×B exterior · C×D = (A+GAP)×(B+GAP) · E×F = (C+2e+5)×(D+2e+5) · R1 = R+e+2,5 · ØD2 = ØD1+GAP · ØD3 = ØD2+2e+5 · e ≥ e1 · L = 100 mín. */
export function penetracionTipo1(i: { tipo: PenTipo; c?: number | null; d?: number | null; thk?: number | null; gap?: number | null; e1?: number | null; e?: number | null }) {
  const circ = i.tipo === 'circular', { A, B, cMenorD } = extConducto(i.tipo, i.c, i.d, i.thk), gap = i.gap ?? null;
  const e = i.e1 != null ? Math.max(i.e1, i.e ?? 0) : null;
  const Cc = A != null && gap != null ? A + gap : null, Dd = B != null && gap != null ? B + gap : null;
  const R = i.tipo === 'rectangular' && Dd != null ? radioPenetracion(Dd) : null;
  return {
    A, B, cMenorD, e, eCorregido: i.e1 != null && i.e != null && i.e < i.e1,
    C: circ ? null : Cc, D: circ ? null : Dd, E: !circ && Cc != null && e != null ? Cc + 2 * e + 5 : null, F: !circ && Dd != null && e != null ? Dd + 2 * e + 5 : null,
    R, R1: R != null && e != null ? R + e + 2.5 : null,
    D1: circ ? A : null, D2: circ && A != null && gap != null ? A + gap : null, D3: circ && A != null && gap != null && e != null ? A + gap + 2 * e + 5 : null, L: PEN1_L,
  };
}
/** Tipo 3 (chapas de collarín, tabla 3F-2): C×D = ext + 150 · E×F = ext + 90 · R según F · remaches Ø4,8 con taladros Ø5 cada ≈75 mm. */
export function penetracionTipo3(i: { tipo: PenTipo; c?: number | null; d?: number | null; thk?: number | null }) {
  const circ = i.tipo === 'circular', { A, B, cMenorD } = extConducto(i.tipo, i.c, i.d, i.thk);
  const E = A != null ? A + PEN3_E : null, F = B != null ? B + PEN3_E : null;
  const perim = E != null && F != null ? (circ ? Math.PI * E : 2 * (E + F)) : null; // línea de remaches ≈ borde del corte
  return {
    A, B, cMenorD, C: A != null ? A + PEN3_D : null, D: B != null ? B + PEN3_D : null, E, F,
    R: i.tipo === 'rectangular' && F != null ? radioPenetracion(F) : null,
    remaches: perim != null ? Math.max(4, Math.ceil(perim / PEN3_PASO - 1e-9)) : null,
  };
}
/** Tipos 4 y 5 (tabla 3Q-1): A×B = interior − 10 · C×D = exterior + 5 · e ≥ 4 · tipo 4 admisible si la sección no se reduce más del 5 % respecto al tipo 5. */
export function penetracionTipo45(i: { tipo: 'rectangular' | 'circular'; c?: number | null; d?: number | null; thk?: number | null }) {
  const circ = i.tipo === 'circular', { A: cE, B: dE, cMenorD } = extConducto(i.tipo, i.c, i.d, i.thk);
  const okI = num(i.c) && (circ || num(i.d));
  const A = okI && i.c! > 10 ? i.c! - 10 : null, B = okI ? (circ ? A : num(i.d) && i.d! > 10 ? i.d! - 10 : null) : null;
  const sec = (x: number | null, y: number | null) => (x == null || y == null ? null : circ ? Math.PI * x * x / 4 : x * y);
  const s5 = sec(i.c ?? null, circ ? i.c ?? null : i.d ?? null), s4 = sec(A, B);
  const reduccion = s5 != null && s4 != null ? (1 - s4 / s5) * 100 : null;
  return { cMenorD, A, B, C: cE != null ? cE + 5 : null, D: dE != null ? dE + 5 : null, D1: circ ? A : null, D2: circ && cE != null ? cE + 5 : null, e: PEN45_E, reduccion, tipo4Valido: reduccion != null ? reduccion <= 5 + 1e-9 : null };
}

// Tubos de acero para compensaciones (tablas 3S-1 y 3T-1)
export const TUBO_DN = [80, 100, 125, 160, 180, 200, 224, 250, 280, 300, 315, 355, 400];
export const TUBO_E1 = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11.5, 12, 14, 14.5];
export interface TuboAcero { copic: string; Di: number; De: number; e: number; sch?: number; tipo: 'tubo' | 'macizo' }
const tb = (copic: string, Di: number, De: number, e: number, sch: number, tipo: 'tubo' | 'macizo' = 'tubo'): TuboAcero => ({ copic, Di, De, e, sch: tipo === 'tubo' ? sch : undefined, tipo });
export const TUBOS_ACERO: TuboAcero[] = [
  tb('11168729', 73.66, 88.9, 7.62, 80), tb('11168730', 102.26, 114.3, 6.02, 40), tb('11168731', 97.18, 114.3, 8.56, 80), tb('11168732', 128.2, 141.3, 6.55, 40), tb('11168733', 154.07, 168.3, 7.1, 40),
  tb('11168735', 202.87, 219, 8.1, 40), tb('11168736', 193.6, 219, 12.7, 80), tb('11168741', 198.4, 219, 10.3, 60), tb('11168742', 247.6, 273, 12.7, 60), tb('11168743', 254.46, 273, 9.27, 40),
  tb('11168744', 336.54, 355.6, 9.53, 30), tb('11168745', 307.1, 323.9, 8.4, 30), tb('11168750', 303.2, 323.8, 10.3, 40), tb('11168753', 381, 406.4, 12.7, 40), tb('11168754', 122.26, 141.3, 9.52, 80),
  tb('11168757', 258.84, 273, 7.08, 30), tb('11168758', 333.4, 355.6, 11.1, 40), tb('11168759', 146.4, 168.2, 10.9, 80), tb('11168763', 330.2, 355.6, 12.7, 80), tb('11168771', 242.84, 273, 15.08, 80),
  tb('11168775', 206.47, 219.1, 6.3, 20), tb('11168776', 260.45, 273, 6.3, 20), tb('11168777', 311.25, 323.85, 6.3, 20), tb('11168778', 339.76, 355.6, 7.92, 20), tb('11168779', 295.4, 323.8, 14.2, 60),
  tb('11168780', 393.7, 406.4, 6.35, 10), tb('11168791', 390.56, 406.4, 7.92, 20), tb('11168793', 387.36, 406.4, 9.52, 30), tb('11168797', 92.1, 114.3, 11.1, 120), tb('11168809', 205.02, 219.1, 7.04, 30),
  tb('11168865', 373.2, 406.4, 16.6, 60), tb('11168884', 115.9, 141.3, 12.7, 120),
  tb('11247810', 143.3, 168.3, 12.5, 0, 'macizo'), tb('11247814', 161.7, 193.7, 16, 0, 'macizo'), tb('11247902', 80, 100, 10, 0, 'macizo'), tb('11247903', 100, 125, 12.5, 0, 'macizo'), tb('11247956', 80, 106, 13, 0, 'macizo'),
];
// Casillas combinadas de la tabla 3S-1: [DN desde, DN hasta, e1 desde, e1 hasta, COPIC]; las celdas sin casilla no tienen tubo en la tabla.
const SEL: [number, number, number, number, string][] = [
  [80, 80, 6, 7.5, '11168729'], [100, 100, 6, 6.5, '11168730'], [100, 100, 7, 9.5, '11168731'], [80, 80, 8, 9.5, '11168731'], [80, 80, 10, 11.5, '11247902'], [80, 80, 12, 14, '11247956'],
  [100, 100, 10, 12, '11168797'], [100, 100, 14, 14, '11247903'],
  [125, 125, 6, 7.5, '11168732'], [125, 125, 8, 10.5, '11168754'], [125, 125, 11.5, 12, '11168884'],
  [160, 160, 6, 8, '11168733'], [160, 160, 8.5, 10.5, '11168759'], [160, 160, 11.5, 12, '11247810'], [160, 160, 14, 14, '11247814'],
  [180, 200, 6, 6, '11168775'], [180, 200, 6.5, 7.5, '11168809'], [180, 200, 8, 8.5, '11168735'], [180, 200, 9, 10.5, '11168741'], [180, 200, 11.5, 12, '11168736'],
  [224, 250, 6, 6.5, '11168776'], [224, 250, 7, 8.5, '11168757'], [224, 250, 9, 10, '11168743'], [224, 250, 10.5, 12, '11168742'], [224, 250, 14, 14.5, '11168771'],
  [280, 315, 6, 6.5, '11168777'], [280, 315, 7, 8.5, '11168745'], [280, 315, 9, 10.5, '11168750'], [280, 315, 11.5, 14.5, '11168779'],
  [355, 355, 6, 8, '11168778'], [355, 355, 8.5, 10, '11168744'], [355, 355, 10.5, 11.5, '11168758'], [355, 355, 12, 12, '11168763'],
  [400, 400, 6, 6.5, '11168780'], [400, 400, 7, 8, '11168791'], [400, 400, 8.5, 10, '11168793'], [400, 400, 10.5, 12, '11168753'], [400, 400, 14, 14.5, '11168865'],
];
/** Tubo de acero para compensación: «para valores intermedios de e1 se elige el valor superior». null si no hay tubo en la tabla. */
export function tuboCompensacion(dn: number, e1: number | null): { copic: string; tubo: TuboAcero | null; e1Tabla: number } | 'fuera' | null {
  if (e1 == null || !(e1 > 0)) return null;
  const fila = TUBO_E1.find(v => v >= e1 - 1e-9); if (fila == null) return 'fuera';
  const col = SEL.find(q => dn >= q[0] && dn <= q[1] && fila >= q[2] && fila <= q[3]);
  return col ? { copic: col[4], tubo: TUBOS_ACERO.find(t => t.copic === col[4]) ?? null, e1Tabla: fila } : { copic: '', tubo: null, e1Tabla: fila };
}
// Codos de acero a 90° para soldar a tope (tabla 3U-2)
export const CODOS_ACERO_DN = [80, 100, 125, 150, 200, 250, 300, 355, 400];
export const CODOS_ACERO: Record<number, { De: number; Di: number; e: number; corto: { R: number; copic: string }; largo: { R: number; copic: string } }> = {
  80: { De: 88.9, Di: 77.92, e: 5.49, corto: { R: 76.2, copic: '24221132' }, largo: { R: 114.3, copic: '24221571' } },
  100: { De: 114.3, Di: 102.26, e: 6.02, corto: { R: 101.6, copic: '24221133' }, largo: { R: 152.4, copic: '24221566' } },
  125: { De: 141.3, Di: 128.2, e: 6.55, corto: { R: 127, copic: '24221180' }, largo: { R: 190.5, copic: '24221177' } },
  150: { De: 168.3, Di: 154.08, e: 7.11, corto: { R: 152.4, copic: '24221179' }, largo: { R: 228.6, copic: '24221570' } },
  200: { De: 219.1, Di: 202.74, e: 8.18, corto: { R: 203.2, copic: '24221552' }, largo: { R: 304.8, copic: '24221147' } },
  250: { De: 273, Di: 254.46, e: 9.27, corto: { R: 254, copic: '24221148' }, largo: { R: 381, copic: '24221569' } },
  300: { De: 323.8, Di: 304.74, e: 9.53, corto: { R: 304.8, copic: '24221198' }, largo: { R: 457.2, copic: '24221178' } },
  355: { De: 355.6, Di: 336.54, e: 9.53, corto: { R: 355.6, copic: '24221553' }, largo: { R: 533.4, copic: '24221189' } },
  400: { De: 406.4, Di: 387.34, e: 9.53, corto: { R: 406.4, copic: '24221134' }, largo: { R: 609.6, copic: '24221167' } },
};

// ---- 6.3 Conductos circulares no estancos (NWT): hojas 4A–4G ----
export const NWT_DN = [80, 100, 125, 160, 180, 200, 224, 250, 280, 300];          // tabla 4G-2
export const HELICOIDAL: Record<number, { e: number; copic: string }> = {         // tabla 4A-2 (acero galvanizado)
  80: { e: 0.5, copic: '11281113' }, 100: { e: 0.5, copic: '11281116' }, 125: { e: 0.5, copic: '11281111' }, 160: { e: 0.5, copic: '11281130' }, 180: { e: 0.5, copic: '11281104' }, 200: { e: 0.5, copic: '11281118' },
  224: { e: 0.8, copic: '11281117' }, 250: { e: 0.8, copic: '11281108' }, 280: { e: 0.8, copic: '11281134' }, 300: { e: 0.8, copic: '11281114' }, 315: { e: 0.8, copic: '11281133' },
};
export const HELICOIDAL_DN = Object.keys(HELICOIDAL).map(Number);
/** Tabla 4G-2: espesor e; la parte recta «a» de los accesorios de espirotubo es de 30 mm para todos los diámetros. */
export const nwtValores = (dn: number) => (NWT_DN.includes(dn) ? { e: dn <= 125 ? 0.5 : 0.8, a: 30 } : null);
/** Longitud mínima de inserción «a» (tabla 4G-2) también aplicable a manguitos de 6.5 para DN ≤ 300. */
export const aEmbocadura = (dn: number) => (dn <= 125 ? 30 : 40);
/** Reducción concéntrica / excéntrica (hoja 4B): ØDN1 > ØDN2, L = (ØDN1 − ØDN2)·2, longitud total = a + 10 + L + 10 + a. */
export function reduccionNWT(dn1: number, dn2: number) {
  const v1 = nwtValores(dn1), v2 = nwtValores(dn2), ok = dn1 > dn2 && v1 != null && v2 != null;
  const L = ok ? (dn1 - dn2) * 2 : null;
  return { ok, L, e1: v1?.e ?? null, a1: v1?.a ?? null, e2: v2?.e ?? null, a2: v2?.a ?? null, total: ok ? v1!.a + 10 + L! + 10 + v2!.a : null };
}
/** Acoplamiento (hoja 4C): tramo recto a = 30 mm en todos los diámetros; longitud total 2a + 10. */
export const ACOPLAMIENTO_A = 30;
export const acoplamientoNWT = (dn: number) => { const v = nwtValores(dn); return { e: v?.e ?? null, a: v ? ACOPLAMIENTO_A : null, total: v ? 2 * ACOPLAMIENTO_A + 10 : null }; };
export const CODO_NWT_ANGULOS = [15, 30, 45, 60, 90] as const;
/** Codos (hoja 4D): R = ØDN1 (corto), R1 = 1,5·ØDN1 (90° largo). */
export function codoNWT(dn: number, ang: number, largo: boolean) {
  const v = nwtValores(dn); const R = largo && ang === 90 ? 1.5 * dn : dn;
  return { e: v?.e ?? null, a: v?.a ?? null, R: v ? R : null };
}
/** Derivación a 45° (hoja 4E): L3 = 0,7·DN1 + 0,5·DN3 + 30 · L2 = 1,4·DN3 + 60 · ØDN1 ≥ ØDN3. */
export function derivacion45NWT(dn1: number, dn3: number) {
  const v1 = nwtValores(dn1), v3 = nwtValores(dn3), ok = dn1 >= dn3 && v1 != null && v3 != null;
  return { ok, L3: ok ? 0.7 * dn1 + 0.5 * dn3 + 30 : null, L2: ok ? 1.4 * dn3 + 60 : null, e: v1?.e ?? null, a: v1?.a ?? null };
}

/** Tabla 4H-1: derivaciones comerciales de 90° (T) para conductos circulares sin aislar. [Ød1 nom, Ød3, L, H, masa kg] */
export const DERIV90: [number, number, number, number, number][] = [
  [80,112,140,52,0.66],
  [100,112,97,60,0.62],
  [100,132,132,66,0.71],
  [125,112,97,72,0.78],
  [125,132,130,78,0.85],
  [125,157,165,83,1.02],
  [160,112,140,92,1.11],
  [160,132,130,95,1.03],
  [160,157,166,100,1.22],
  [160,192,209,105,1.43],
  [180,112,140,102,1.16],
  [180,132,175,105,1.42],
  [180,157,215,110,1.55],
  [180,192,260,115,1.81],
  [180,200,285,115,2.11],
  [200,112,140,112,1.34],
  [200,132,175,116,1.67],
  [200,157,215,116,1.91],
  [200,192,209,125,1.73],
  [200,200,285,125,2.47],
  [200,232,249,125,1.98],
  [224,112,140,124,1.75],
  [224,132,175,127,1.90],
  [224,157,215,132,2.18],
  [224,192,260,137,2.44],
  [224,200,285,137,2.77],
  [224,232,346,137,3.14],
  [224,260,346,137,3.26],
  [250,112,156,137,2.08],
  [250,132,175,140,2.24],
  [250,157,220,145,2.58],
  [250,192,256,150,2.77],
  [250,200,306,150,3.17],
  [250,232,306,150,3.27],
  [250,260,350,150,3.57],
  [250,280,296,150,3.21],
  [280,112,156,155,2.42],
  [280,132,175,155,2.45],
  [280,157,220,160,2.86],
  [280,192,256,165,3.11],
  [280,200,306,165,3.43],
  [280,232,306,165,3.51],
  [280,260,350,165,4.21],
  [280,280,350,165,4.04],
  [280,315,390,165,4.41],
  [300,112,156,162,2.91],
  [300,132,175,165,3.04],
  [300,157,220,170,3.45],
  [300,192,256,175,4],
  [300,200,306,175,4.26],
  [300,232,306,175,4.46],
  [300,260,350,175,4.69],
  [300,280,350,175,5.01],
  [300,315,390,175,5.21],
  [300,355,430,175,5.55],
];
export const DERIV90_D1 = [...new Set(DERIV90.map(r => r[0]))];
export const deriv90D3 = (d1: number) => DERIV90.filter(r => r[0] === d1).map(r => r[1]);
export function derivacion90Comercial(d1: number, d3: number) {
  const r = DERIV90.find(x => x[0] === d1 && x[1] === d3);
  return r ? { L: r[2], H: r[3], m: r[4] } : null;
}

/** Diámetros exteriores (ØD) de los accesorios aislados (tablas 4I-1, 4J-1 y 4K-1) según el diámetro nominal Ød. */
export const DIAM_D: Record<number, number> = { 80: 112, 100: 132, 125: 157, 160: 192, 180: 200, 200: 232, 224: 260, 250: 280, 280: 315, 300: 355 };
/** Derivación comercial de 90° para ductos aislados (tabla 4I-1): Ød1 y Ød3 nominales; ØD1 y ØD3 exteriores. */
export function derivacion90Aislada(d1: number, d3: number) {
  const r = DIAM_D[d3] != null ? derivacion90Comercial(d1, DIAM_D[d3]) : null;
  return r && DIAM_D[d1] != null ? { D1: DIAM_D[d1], D3: DIAM_D[d3], ...r } : null;
}
export const DERIV90A_D3 = (d1: number) => deriv90D3(d1).map(D => Number(Object.keys(DIAM_D).find(k => DIAM_D[Number(k)] === D)));
/** Codos aislados de 90° (4J-1) y 60° (4K-1): [Ød, L, m kg, COPIC]; ØD = DIAM_D[Ød]. */
export const CODO_AIS: Record<15 | 30 | 45 | 60 | 90, Record<number, [number, number, string]>> = {
  45: { 80: [41, 0.43, '22758034'], 100: [41, 0.5, '22758035'], 125: [52, 0.68, '22758036'], 160: [66, 1.04, '22758037'], 180: [76, 1.22, '22758038'], 200: [83, 1.46, '22758039'], 224: [93, 1.79, '22758040'], 250: [104, 2.26, '22758041'], 280: [116, 3.24, '22758042'], 300: [124, 3.61, '22758043'] },
  // 30° (4M-1): el COPIC de Ød 80 es ilegible en la imagen (se deduce 22758017)
  30: { 80: [27, 0.35, '22758017'], 100: [27, 0.41, '22758018'], 125: [33, 0.55, '22758019'], 160: [43, 0.77, '22758020'], 180: [48, 0.89, '22758021'], 200: [54, 1.11, '22758022'], 224: [60, 1.37, '22758023'], 250: [67, 1.86, '22758024'], 280: [75, 2.59, '22758031'], 300: [95, 2.85, '22758032'] },
  // 15° (4N-1): en la imagen faltan las primeras cifras de ØD y L; ØD = DIAM_D y L reconstruida (80 y 100 → 13; 250 → 30 dudosa)
  15: { 80: [13, 0.3, '22758007'], 100: [13, 0.33, '22758008'], 125: [16, 0.42, '22758009'], 160: [21, 0.58, '22758010'], 180: [24, 0.73, '22758011'], 200: [26, 0.79, '22758012'], 224: [30, 1.02, '22758013'], 250: [30, 1.46, '22758014'], 280: [37, 1.94, '22758015'], 300: [39, 2.12, '22758016'] },
  90: { 80: [100, 0.65, '22758060'], 100: [100, 0.72, '22758061'], 125: [125, 1.08, '22758062'], 160: [160, 1.62, '22758063'], 180: [180, 1.96, '22758064'], 200: [200, 2.22, '22758065'], 224: [225, 3.02, '22758066'], 250: [242, 3.6, '22758067'], 280: [280, 5.18, '22758068'], 300: [300, 5.82, '22758069'] },
  60: { 80: [58, 0.5, '22758045'], 100: [58, 0.68, '22758046'], 125: [72, 0.86, '22758047'], 160: [92, 1.24, '22758048'], 180: [104, 1.67, '22758049'], 200: [115, 1.78, '22758054'], 224: [130, 2.22, '22758055'], 250: [144, 2.79, '22758056'], 280: [162, 3.91, '22758057'], 300: [173, 4.31, '22758058'] },
};
export const CODO_AIS_DN = Object.keys(DIAM_D).map(Number);
export function codoAislado(ang: 15 | 30 | 45 | 60 | 90, d: number) {
  const r = CODO_AIS[ang][d]; return r ? { D: DIAM_D[d], L: r[0], m: r[1], copic: r[2], rm: d } : null;
}

/** Reducciones hembra-hembra aisladas (tabla 4Ñ-1): [Ød1, Ød2, L, masa kg]; ØD1 y ØD2 = DIAM_D. */
export const REDUC_HH: [number, number, number, number][] = [
  [100,80,26,0.32],
  [125,80,36,0.41],
  [125,100,27,0.39],
  [160,80,55,0.63],
  [160,100,46,0.56],
  [160,125,34,0.54],
  [180,80,167,1.10],
  [180,100,140,1.03],
  [180,125,106,0.95],
  [180,160,58,0.77],
  [200,80,195,1.34],
  [200,100,52,0.78],
  [200,125,55,0.76],
  [200,160,39,0.68],
  [200,180,58,0.86],
  [224,80,232,1.51],
  [224,100,200,1.59],
  [224,125,166,1.50],
  [224,160,118,1.29],
  [224,180,90,1.13],
  [224,200,63,1.02],
  [250,80,267,1.98],
  [250,100,75,2.09],
  [250,125,70,1.36],
  [250,160,60,1.17],
  [250,180,126,1.79],
  [250,200,42,1.10],
  [250,224,29,1.14],
  [280,80,314,2.31],
  [280,100,282,2.39],
  [280,125,243,2.54],
  [280,160,195,2.32],
  [280,180,167,2.16],
  [280,200,140,2.05],
  [280,224,107,1.89],
  [280,250,71,1.83],
  [300,80,345,2.65],
  [300,100,314,2.73],
  [300,125,270,2.93],
  [300,160,222,2.7],
  [300,180,195,2.53],
  [300,200,167,2.43],
  [300,224,135,2.25],
  [300,250,99,2.08],
  [300,280,58,2.05],
];
export const REDUC_HH_D1 = [...new Set(REDUC_HH.map(r => r[0]))];
export const reduccionHHd2 = (d1: number) => REDUC_HH.filter(r => r[0] === d1).map(r => r[1]);
export function reduccionHH(d1: number, d2: number) {
  const r = REDUC_HH.find(x => x[0] === d1 && x[1] === d2);
  return r ? { D1: DIAM_D[d1], D2: DIAM_D[d2], L: r[2], m: r[3] } : null;
}

/** Acoplamiento macho aislado (tabla 40-1): [Ød1 nominal, masa kg]; ØD1 = DIAM_D. */
export const ACOP_MACHO: [number, number][] = [[80,0.20],[100,0.25],[125,0.31],[160,0.38],[180,0.41],[200,0.51],[224,0.60],[250,0.92],[280,1.10],[300,1.13]];
export const ACOP_MACHO_DN = ACOP_MACHO.map(r => r[0]);
export function acoplamientoMacho(d: number) {
  const r = ACOP_MACHO.find(x => x[0] === d);
  return r ? { D1: DIAM_D[d], m: r[1] } : null;
}

/** Acoplamiento hembra con aislamiento (tabla 4P-1): [Ød1 nominal, L, masa kg]; ØD1 = DIAM_D. */
export const ACOP_HEMBRA: [number, number, number][] = [[80,97,0.29],[100,97,0.32],[125,97,0.38],[160,97,0.47],[180,97,0.54],[200,97,0.57],[224,97,0.72],[250,139,1.13],[280,139,1.2],[300,139,1.27]];
export const ACOP_HEMBRA_DN = ACOP_HEMBRA.map(r => r[0]);
export function acoplamientoHembra(d: number) {
  const r = ACOP_HEMBRA.find(x => x[0] === d);
  return r ? { D1: DIAM_D[d], L: r[1], m: r[2] } : null;
}

/** Tapón macho aislado (tabla 4Q-1): [Ød nominal, L, masa kg]; ØD = DIAM_D. */
export const TAPON_MACHO: [number, number, number][] = [[80,60,0.22],[100,60,0.26],[125,60,0.35],[160,60,0.46],[180,60,0.54],[200,60,0.67],[224,60,0.82],[250,80,0.96],[280,80,1.23],[300,80,1.3]];
export const TAPON_MACHO_DN = TAPON_MACHO.map(r => r[0]);
export function taponMacho(d: number) {
  const r = TAPON_MACHO.find(x => x[0] === d);
  return r ? { D: DIAM_D[d], L: r[1], m: r[2] } : null;
}
/** Tapón hembra aislado (tabla 4R-1): [Ød nominal, masa kg]; ØD = DIAM_D; parte recta 30 mm. */
export const TAPON_HEMBRA: [number, number][] = [[80,0.23],[100,0.27],[125,0.35],[160,0.48],[180,0.60],[200,0.67],[224,0.78],[250,1.00],[280,1.25],[300,1.36]];
export const TAPON_HEMBRA_DN = TAPON_HEMBRA.map(r => r[0]);
export function taponHembra(d: number) {
  const r = TAPON_HEMBRA.find(x => x[0] === d);
  return r ? { D: DIAM_D[d], m: r[1] } : null;
}

/** Conducto espirotubo aislado (tabla 4S-1): [Ød nominal, ØD, masa kg para L = 3000 mm, COPIC]. */
export const ESPIRO_AIS: [number, number, number, number][] = [
  [80,112,9,14274000],[100,132,11.2,14274001],[125,157,13.2,14274002],[160,192,16.4,14274003],[180,200,18,14274004],
  [200,232,20.6,14274005],[224,260,22.7,14274006],[250,280,25.2,14274007],[280,315,28.1,14274008],[300,355,30.1,14274009],[315,355,30.1,14274010],
];
export const ESPIRO_AIS_DN = ESPIRO_AIS.map(r => r[0]);
export const ESPIRO_AIS_L_MIN = 80, ESPIRO_AIS_L_MAX = 3000;
/** Masa para la longitud L: M · L / 3000 (la tabla da la masa del tramo de 3000 mm). */
export function espiroAislado(d: number, L: number | null) {
  const r = ESPIRO_AIS.find(x => x[0] === d);
  if (!r) return null;
  const ok = L != null && L >= ESPIRO_AIS_L_MIN && L <= ESPIRO_AIS_L_MAX;
  return { D: r[1], M: r[2], copic: r[3], ok, m: ok ? (r[2] * L!) / ESPIRO_AIS_L_MAX : null };
}

/** Conducto espirotubo con aislamiento acústico (tabla 4T-1): [Ød nominal, ØD, masa kg para L = 3000 mm, COPIC]. */
export const ESPIRO_AC: [number, number, number, number][] = [
  [80,112,8.7,14274011],[100,132,10.8,14274012],[125,157,12.7,14274013],[160,192,15.7,14274014],[180,200,17.3,14274015],
  [200,232,19.8,14274016],[224,260,21.6,14274017],[250,280,24.2,14274018],[280,315,26.8,14274019],[300,355,28.7,14274020],
];
export const ESPIRO_AC_DN = ESPIRO_AC.map(r => r[0]);
export function espiroAcustico(d: number, L: number | null) {
  const r = ESPIRO_AC.find(x => x[0] === d);
  if (!r) return null;
  const ok = L != null && L >= ESPIRO_AIS_L_MIN && L <= ESPIRO_AIS_L_MAX;
  return { D: r[1], M: r[2], copic: r[3], ok, m: ok ? (r[2] * L!) / ESPIRO_AIS_L_MAX : null };
}

/** Ducto estanco al agua (tabla 4U-2): [Ød nominal, ØD, masa kg/m, e, COPIC]. */
export const DUCTO_ESTANCO: [number, number, number, number, number][] = [
  [80,88.9,6.81,3.2,11168011],[90,101.6,8.76,3.6,11168010],[100,114.3,9.9,3.6,11168009],
  [125,139.7,13.5,4,11168008],[150,168.3,18.1,4.5,11168007],[180,193.7,25,5.4,11168006],
];
export const DUCTO_ESTANCO_DN = DUCTO_ESTANCO.map(r => r[0]);
/** Masa total = M (kg/m) · L / 1000. */
export function ductoEstanco(d: number, L: number | null) {
  const r = DUCTO_ESTANCO.find(x => x[0] === d);
  if (!r) return null;
  return { D: r[1], M: r[2], e: r[3], copic: r[4], m: L != null && L > 0 ? (r[2] * L) / 1000 : null };
}

/** Codos soldables de radio corto (tablas 4V-2 y 4W-2): [Ød nominal, ØD, e, a, M90, COPIC90, M45, COPIC45]; a = radio a la línea media. */
export const CODO_SOLD: [number, number, number, number, number, string, number, string][] = [
  [80, 88.9, 3.2, 114, 1.22, '24206066', 1.22, '24221R46'],
  [100, 114.3, 3.6, 152, 8.76, '24206063', 2.36, '24221R43'],
  [125, 139.7, 4, 190, 9.9, '24206061', 4.01, '24221R41'],
  [150, 168.3, 4.5, 229, 13.5, '24206059', 6.53, '24221R39'],
  [175, 193.7, 5.6, 270, 18.1, '24206058', 11, '24221R38'],
];
export const CODO_SOLD_DN = CODO_SOLD.map(r => r[0]);
/** Masa teórica del codo de acero (7850 kg/m³): π(ØD−e)·e·ρ·R·θ. */
export function codoSoldableMasaCalc(ang: number, D: number, e: number, a: number) {
  return Math.PI * (D - e) * e * 7850e-9 * (a * ang * Math.PI / 180) / 1;
}
export function codoSoldable(ang: 45 | 90, d: number) {
  const r = CODO_SOLD.find(x => x[0] === d);
  if (!r) return null;
  return { D: r[1], e: r[2], a: r[3], M: ang === 90 ? r[4] : r[6], copic: ang === 90 ? r[5] : r[7], mCalc: codoSoldableMasaCalc(ang, r[1], r[2], r[3]) };
}

/** Malla metálica circular no comercial (hoja 8A): n = (ØA + 30)·π / 150 redondeado por exceso, mínimo 3 (taladros Ø7 en el círculo ØA + 30). */
export function mallaCircular(A: number) {
  if (!(A > 0)) return null;
  const Dp = A + 30, n = Math.max(3, Math.ceil(Math.round(Math.PI * Dp / 150 * 1e9) / 1e9));
  return { Dp, n, De: A + 60, paso: (Math.PI * Dp) / n };
}
export interface MatMalla { id: number; copic: string; desc: string; nota?: number }
/** Materiales (tablas 8A-1, interior, y 8A-2, exterior o húmedo). */
export const MALLA_MAT_INT: MatMalla[] = [
  { id: 1, copic: '11614803', desc: 'Chapa de acero galvanizado de 1,5 mm' },
  { id: 2, copic: '11841136', desc: 'Malla metálica de acero galvanizado 30×30×2', nota: 1 },
  { id: 3, copic: '21411365', desc: 'Tornillo de cabeza ranurada, acero galvanizado M6×20', nota: 2 },
  { id: 4, copic: '21621445', desc: 'Tuerca hexagonal de acero galvanizado M6', nota: 2 },
  { id: 5, copic: '11615B32', desc: 'Pletina de acero galvanizado 30×3' },
  { id: 6, copic: '', desc: 'Tuerca no giratoria abierta con avellanado, acero «AERBLOC» M6 6TF35' },
  { id: 7, copic: '', desc: 'Arandela plana de acero galvanizado M6 DIN 125 forma A', nota: 3 },
];
export const MALLA_MAT_EXT: MatMalla[] = [
  { id: 1, copic: '12666522', desc: 'Chapa de acero inoxidable de 1,5 mm' },
  { id: 2, copic: '12847145', desc: 'Malla metálica de acero inoxidable 30×30×2', nota: 1 },
  { id: 3, copic: '', desc: 'Tornillo de cabeza ranurada, acero inoxidable M6×20 DIN 84 AISI-316', nota: 2 },
  { id: 4, copic: '', desc: 'Tuerca hexagonal de acero inoxidable M6 DIN 934 AISI-316', nota: 2 },
];

/** Malla metálica rectangular no comercial (hojas 8B y 8C): C×D = hueco; E×F = (C+60)×(D+60) exterior del marco y la malla (8C: C×D = (E−60)×(F−60)).
 *  Taladros Ø7 a 15 mm del borde exterior, es decir sobre el rectángulo (C+30)×(D+30); disposición según la regla de la hoja 6P (posicionesLado4). */
export function mallaRectangular(C: number, D: number) {
  if (!(C > 0) || !(D > 0)) return null;
  const M = C + 30, N = D + 30, nM = posicionesLado4(M).length, nN = posicionesLado4(N).length;
  return { E: C + 60, F: D + 60, M, N, nM, nN, n: 2 * (nM + nN) - 4 };
}
/** Desde las dimensiones exteriores E×F del marco y la malla (8C-1): C = E − 60, D = F − 60. */
export function mallaRectangularDesdeEF(E: number, F: number) { return E > 60 && F > 60 ? mallaRectangular(E - 60, F - 60) : null; }

/** Terminal «JA» circular (hoja 9A, tabla 9A-1): ØA = L = 1,5·ØDN (por exceso, entero); n = (ØA + 30)·π / 150 por exceso y par. ØD = boca del terminal (diámetro del dispositivo). */
export function terminalCircular(DN: number, D?: number) {
  if (!(DN > 0)) return null;
  const A = Math.ceil(Math.round(1.5 * DN * 1e9) / 1e9), L = A, Dd = D != null && D > 0 ? D : DN;
  let n = Math.ceil(Math.round(Math.PI * (A + 30) / 150 * 1e9) / 1e9); if (n % 2) n++; n = Math.max(4, n);
  const x = Math.atan((A - Dd) / 2 / L) * 180 / Math.PI;
  return { A, L, D: Dd, n, De: A + 60, x };
}
/** Terminal «JA» rectangular (hoja 9B, tabla 9B-2): C = 1,23·A y D = 1,23·B (por exceso, enteros), A ≥ B; L = 1,5·DN equivalente (Huebscher), por exceso; taladros según hoja 6P. */
export function terminalRectangular(A: number, B: number) {
  if (!(A > 0) || !(B > 0) || A < B) return null;
  const up = (v: number) => Math.ceil(Math.round(v * 1e9) / 1e9);
  const C = up(1.23 * A), D = up(1.23 * B), DNeq = (1.3 * Math.pow(A * B, 0.625)) / Math.pow(A + B, 0.25), L = up(1.5 * DNeq), m = mallaRectangular(C, D)!;
  return { C, D, DNeq, L, E: m.E, F: m.F, nM: m.nM, nN: m.nN, n: m.n, xa: Math.atan((C - A) / 2 / L) * 180 / Math.PI, xb: Math.atan((D - B) / 2 / L) * 180 / Math.PI };
}

/** Terminales comerciales LINDAB con malla (hoja 21A; tablas 21B-1, 21B-2 y 21B-3). Fila: [ØDN1, ØA, L, a, e, COPIC]; L = 0 cuando la tabla no lo da (ESNU). */
export interface TermCom { DN: number; A: number; L: number; a: number; e: number; copic: string }
const tc = (f: [number, number, number, number, number, string][]): TermCom[] => f.map(([DN, A, L, a, e, copic]) => ({ DN, A, L, a, e, copic }));
export const TERM_ILKNF = tc([[100, 305, 142, 40, 0.6, '22759600'], [125, 320, 137, 40, 0.6, '22759601'], [160, 360, 140, 40, 0.6, '22759602'], [200, 405, 142, 40, 0.6, '22759603'], [250, 455, 162, 60, 0.6, '22759604'], [315, 495, 155, 60, 0.6, '22759605'], [400, 605, 182, 80, 0.6, '22759606'], [500, 715, 187, 80, 0.7, '22759607']]);
export const TERM_ILRNU = tc([[80, 122, 52, 40, 0.6, '22759620'], [100, 150, 55, 40, 0.6, '22759621'], [125, 165, 60, 40, 0.6, '22759622'], [160, 250, 65, 40, 0.6, '22759623'], [180, 270, 65, 40, 0.6, '22759624'], [200, 290, 65, 40, 0.6, '22759625'], [224, 314, 65, 40, 0.6, '22759626'], [250, 340, 85, 60, 0.6, '22759627'], [300, 390, 85, 60, 0.6, '22759629'], [315, 425, 85, 60, 0.6, '22759630'], [355, 465, 85, 60, 0.6, '22759631'], [400, 510, 105, 80, 0.6, '22759632']]);
export const TERM_ESNU = tc([[80, 90, 0, 40, 0.6, '22759608'], [100, 110, 0, 40, 0.6, '22759609'], [125, 135, 0, 40, 0.6, '22759610'], [160, 170, 0, 40, 0.6, '22759611'], [180, 190, 0, 40, 0.6, '22759612'], [200, 210, 0, 40, 0.6, '22759613'], [224, 234, 0, 40, 0.6, '22759614'], [250, 260, 0, 60, 0.6, '22759615'], [300, 310, 0, 60, 0.6, '22759616'], [315, 330, 0, 60, 0.6, '22759617'], [355, 370, 0, 60, 0.6, '22759618'], [400, 415, 0, 80, 0.6, '22759619']]);
export const terminalComercial = (tab: TermCom[], DN: number) => tab.find(r => r.DN === DN) ?? null;

/** Tabla 1A-1: espesor y COPIC de la chapa de acero según el diámetro (o dimensión nominal mayor) del conducto y su estanquidad. */
export function chapa1A1(dim: number, estanco: boolean) {
  const i = dim <= 150 ? 0 : dim <= 300 ? 1 : dim <= 450 ? 2 : dim <= 760 ? 3 : 4;
  const no: [string, number][] = [['11613201', 1], ['11613201', 1], ['11613201', 1], ['11613202', 1.5], ['11613202', 1.5]];
  const si: [string, number][] = [['11613203', 2], ['11613204', 2.5], ['11613205', 3], ['11613205', 3], ['11613205', 3]];
  const [copic, e] = (estanco ? si : no)[i]; return { copic, e };
}
export const BELL_R_D = 0.125;
/** Terminal bellmouth circular (hoja 10A, tabla 10A-1): R = 0,125·ØDN; ØA = ØDN + 2R; n = ((ØA + 20)·3,14 / 60) / 2 por exceso. */
export function bellmouthCircular(DN: number) {
  if (!(DN > 0)) return null;
  const R = BELL_R_D * DN, A = DN + 2 * R, n = Math.ceil(Math.round(((A + 20) * 3.14 / 60) / 2 * 1e9) / 1e9);
  return { R, A, n, De: A + 60 };
}
/** Terminal bellmouth rectangular (hoja 10B, tabla 10B-2): C×D = (A + 2R)×(B + 2R). R = 0,125·ØDN equivalente (tabla 10A-2, R/D = 0,125). Taladros: hoja 6P. */
export function bellmouthRectangular(A: number, B: number) {
  if (!(A > 0) || !(B > 0) || A < B) return null;
  const DNeq = (1.3 * Math.pow(A * B, 0.625)) / Math.pow(A + B, 0.25), R = BELL_R_D * DNeq, C = A + 2 * R, D = B + 2 * R, m = mallaRectangular(C, D)!;
  return { DNeq, R, C, D, E: m.E, F: m.F, nM: m.nM, nN: m.nN, n: m.n };
}

/** Difusores no comerciales de 2, 3 y 4 salidas (hoja 12A, tabla 12A-1): dimensión nominal → C–D, E–F y G–H (mm). */
export const DIFUSOR_NOM = [150, 225, 300, 375, 450, 525, 600];
const DIF_TAB: Record<number, { CD: number; EF: number; GH: number }> = { 150: { CD: 150, EF: 225, GH: 294 }, 225: { CD: 225, EF: 300, GH: 369 }, 300: { CD: 300, EF: 375, GH: 444 }, 375: { CD: 375, EF: 450, GH: 519 }, 450: { CD: 450, EF: 525, GH: 594 }, 525: { CD: 525, EF: 600, GH: 669 }, 600: { CD: 600, EF: 675, GH: 744 } };
export const DIF_RELACION_MAX = 3.5, DIF_VEL_MAX = 2, DIF_HOLGURA = 25, DIF_EXTREMO = 100;
/** A×B = conducto NWT. Comprobaciones: A ≤ 3,5·B; velocidad en el conducto < 2 m/s (Q en m³/h, opcional); A ≥ D + 2·25 (holgura mínima de 25 mm a cada lado del cuello D). */
export function difusorNoComercial(nom: number, A: number, B: number, Q?: number | null) {
  const t = DIF_TAB[nom]; if (!t || !(A > 0) || !(B > 0)) return null;
  return { ...t, ...comprobacionesDifusor(t.CD, A, B, Q, DIF_EXTREMO) };
}
/** Comprobaciones comunes (hojas 12A–12C): relación de aspecto, holgura de 25 mm, velocidad en el cuello C×D (Q en m³/h) y en el conducto, y longitud mínima del conducto. */
function comprobacionesDifusor(CD: number, A: number, B: number, Q: number | null | undefined, extremo: number, C = CD) {
  const rel = A / B, q = Q != null && Q > 0 ? Q / 3600 : null, v = q != null ? q / (A * B / 1e6) : null, vCuello = q != null ? q / (CD * C / 1e6) : null;
  return { rel, v, vCuello, okRel: rel <= DIF_RELACION_MAX, okVel: vCuello == null ? null : vCuello < DIF_VEL_MAX, okHolg: A >= CD + 2 * DIF_HOLGURA, largoMin: C + 2 * extremo };
}
/** Terminales con rejilla no comerciales (hojas 12B, impulsión, y 12C, extracción; tablas 12B-1 y 12C-1): C–D = nominal − 8; E–F = nominal + 28. */
export const REJ_SUM_NOM = [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 750, 900, 1000, 1100, 1200];
export const REJ_EXT_NOM = [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1100, 1250, 1350, 1650];
/** nom = dimensión nominal a lo ancho (D y F); nom2 = dimensión nominal a lo largo del conducto (C y E; por defecto = nom, rejilla cuadrada). */
export function terminalRejilla(tipo: 'sum' | 'ext', nom: number, A: number, B: number, Q?: number | null, nom2: number = nom) {
  const lista = tipo === 'sum' ? REJ_SUM_NOM : REJ_EXT_NOM;
  if (!lista.includes(nom) || !lista.includes(nom2) || !(A > 0) || !(B > 0)) return null;
  const CD = nom - 8, C = nom2 - 8, extremo = tipo === 'sum' ? 100 : 25;
  // La caja (conducto NWT) se dimensiona con el mayor de C y D: A ≥ mayor + 2·25; B ≥ A/3,5 (con A como mínimo Amin); longitud ≥ mayor + 2·extremo.
  const mayor = Math.max(CD, C), Amin = mayor + 2 * DIF_HOLGURA, Bmin = Math.ceil(Math.max(A, Amin) / DIF_RELACION_MAX - 1e-9);
  return { CD, C, EF: nom + 28, E: nom2 + 28, ...comprobacionesDifusor(CD, A, B, Q, extremo, C), mayor, Amin, Bmin, okHolg: A >= Amin, largoMin: mayor + 2 * extremo };
}
/** Caja del terminal de suministro con rejilla (hoja 12B). Solo cuentan los valores C–D de la tabla 12B-1 (E–F son para conducto circular). Lado mayor de la rejilla → D (a lo ancho de la caja); lado menor → C (a lo largo del conducto):
 *  A = 25 + D + 25 (lado), fondo = 100 + C + 100, B ≥ A/3,5. Son medidas nominales; a ellas se suma el espesor de la chapa (1,5 mm en cajas) por cada lado. */
export const CAJA_ESP = 1.5;
/** La transformación que entra en la caja es 25 mm menor por cada lado que A y que B finales (con espesor, redondeadas a 0 o 5) en el lado de la caja. */
export const TRANSF_MENOS = 25; // por cada lado: la transformación mide A final − 2·25 y B final − 2·25
export function cajaSuministro(nom: number, nom2: number, B: number, e: number = CAJA_ESP, Q?: number | null, tipo: 'sum' | 'ext' = 'sum') {
  const lista = tipo === 'sum' ? REJ_SUM_NOM : REJ_EXT_NOM, extremo = tipo === 'sum' ? DIF_EXTREMO : 25; // hoja 12B: 100 mm a cada extremo; hoja 12C: 25 mm
  if (!lista.includes(nom) || !lista.includes(nom2) || !(B > 0) || !(e >= 0)) return null;
  const CD = nom - 8, C = nom2 - 8, mayor = Math.max(CD, C), menor = Math.min(CD, C), A = mayor + 2 * DIF_HOLGURA, fondo = menor + 2 * extremo;
  // Medidas finales (con espesor): nominal + 2·e, redondeadas hacia arriba a 0 o 5.
  const c5 = (x: number) => Math.ceil(Math.round(x * 100) / 100 / 5 - 1e-9) * 5;
  const Aext = c5(A + 2 * e), Bext = c5(B + 2 * e), fondoExt = c5(fondo + 2 * e);
  // Velocidad en la caja A × B (< 2 m/s) y B mínima que cumple a la vez A ≤ 3,5·B y v < 2 m/s (BminTotal, en mm enteros; el redondeo a 0 o 5 se aplica solo a las medidas finales con espesor).
  const q = Q != null && Q > 0 ? Q / 3600 : null, vCaja = q != null ? q / (A * B / 1e6) : null;
  const BminRel = Math.ceil(A / DIF_RELACION_MAX - 1e-9), BminVel = q != null ? Math.floor(q * 1e6 / (DIF_VEL_MAX * A) + 1e-9) + 1 : null;
  // Transformación contra la caja: A final − 2·25 por B final − 2·25. Su velocidad también debe ser < 2 m/s; como At depende de A (fijo), se obtiene el Bt mínimo, de ahí el B final mínimo (a 0 o 5) y el B nominal mínimo que lo da.
  const At = Aext - 2 * TRANSF_MENOS, Bt = Bext - 2 * TRANSF_MENOS;
  const vTrans = q != null && At > 0 && Bt > 0 ? q / (At * Bt / 1e6) : null, okVelTrans = vTrans == null ? null : vTrans < DIF_VEL_MAX;
  let BminTrans: number | null = null;
  if (q != null && At > 0) { const BtMin = Math.floor(q * 1e6 / (DIF_VEL_MAX * At) + 1e-9) + 1, BextMin = c5(BtMin + 2 * TRANSF_MENOS); BminTrans = Math.floor(BextMin - 5 - 2 * e + 1e-9) + 1; }
  const okB = B >= A / DIF_RELACION_MAX - 1e-9, okVelCaja = vCaja == null ? null : vCaja < DIF_VEL_MAX;
  return { CD, C, mayor, menor, A, fondo, At, Bt, Bmin: BminRel, okB, vCaja, okVelCaja, vTrans, okVelTrans, BminVel, BminTrans, BminTotal: Math.max(BminRel, BminVel ?? 0, BminTrans ?? 0), okTotal: okB && okVelCaja !== false && okVelTrans !== false, e, Aext, Bext, fondoExt };
}
/** Tabla 15J-1: materiales del aislamiento de las cajas (hoja 15G). */
export const MAT_15J: { id: number; desc: string; nota?: string }[] = [
  { id: 1, desc: 'Cinta adhesiva de aluminio, ignífuga «FN TAPE»', nota: '1' },
  { id: 2, desc: 'Masilla plástica adhesiva «SIKAFLEX-211»', nota: '2' },
  { id: 3, desc: 'Chapa perforada de acero galvanizado, 1 mm de espesor, taladros Ø5 mm a 10 mm entre centros' },
  { id: 4, desc: 'Placa de espuma de poliamida, 25 mm de espesor' },
  { id: 4, desc: 'Panel aislante de fibra de vidrio revestido con «VBDG» «Pelican Hull Board», 25 mm de espesor' },
  { id: 5, desc: 'Espárrago de soldar de acero, sin ranuras, tipo «IS» (para fijar el aislamiento), D3×35 mm' },
  { id: 6, desc: 'Arandela redonda con tapa de plástico para fijar el aislamiento, M3' },
  { id: 7, desc: 'Cinta de aluminio «PELICAN» «USCG», ancho de 3 pulgadas' },
];

/** Tabla 12D-1: materiales de los terminales no comerciales con rejilla o difusor (hoja 12D). */
export const MAT_12D: { id: number; copic: string; desc: string; nota?: string }[] = [
  { id: 1, copic: 'Catálogo', desc: 'Difusor de aluminio, serie 50 QF «Koolair» o similar', nota: '1' },
  { id: 2, copic: '21154207', desc: 'Remache pop cerrado Ø4,8, aluminio', nota: '2' },
  { id: 2, copic: '21151301', desc: 'Remache pop cerrado Ø4,8, acero galvanizado', nota: '2' },
  { id: 3, copic: '18452205', desc: 'Sellador EC-750 «N» de «3M»' },
  { id: 4, copic: '18173132', desc: 'Cinta adhesiva Tesaband-655, 38 mm' },
  { id: 5, copic: '11614803', desc: 'Chapa de acero galvanizado S275JR (aluminio 5754-H111: ver tabla 1A-2)' },
  { id: 6, copic: 'Catálogo', desc: 'Rejilla de impulsión con aletas regulables, aluminio, serie 20SH/DH «Koolair» o similar' },
  { id: 7, copic: 'Catálogo', desc: 'Rejilla de ventilación (retorno), aluminio, serie 22-S «Koolair» o similar' },
];

/** Rejilla de extracción Koolair 21-SVC-RFS-06 para conducto circular (hoja 12E, tabla 12E-1). Posiciones de regulación 1, 2 y 3. */
export interface Koolair { L: number; H: number; dMin: number; dMax: number; Q: [number, number, number]; v: [number, number, number]; Lwa: [number, number, number]; A: number; B: number; area: number; copic: string }
const kr = (L: number, H: number, dMin: number, dMax: number, Q: [number, number, number], v: [number, number, number], A: number, B: number, area: number, copic: string): Koolair => ({ L, H, dMin, dMax, Q, v, Lwa: [24, 32, 40], A, B, area, copic });
export const KOOLAIR_21SVC: Koolair[] = [
  kr(225, 75, 160, 400, [130, 190, 260], [4.2, 6.0, 8.2], 25, 50, 0.0069, '22751326'),
  kr(325, 75, 160, 400, [180, 250, 340], [4.0, 5.5, 7.7], 25, 50, 0.0099, '22751327'),
  kr(425, 75, 160, 400, [220, 310, 430], [3.8, 5.2, 7.3], 25, 50, 0.0130, '22751328'),
  kr(525, 75, 160, 400, [260, 370, 500], [3.6, 5.0, 7.0], 25, 50, 0.0160, '22751329'),
  kr(625, 75, 160, 400, [300, 420, 580], [3.5, 4.9, 6.8], 25, 50, 0.0190, '22751330'),
  kr(425, 125, 315, 900, [370, 520, 720], [3.3, 4.6, 6.4], 34, 60, 0.0250, '22751331'),
  kr(525, 125, 315, 900, [440, 620, 860], [3.2, 4.4, 6.2], 34, 60, 0.0310, '22751332'),
  kr(625, 125, 315, 900, [510, 710, 990], [3.1, 4.3, 5.9], 34, 60, 0.0370, '22751333'),
  kr(425, 225, 630, 1400, [640, 890, 1240], [2.9, 4.0, 5.6], 43, 70, 0.0490, '22751334'),
  kr(525, 225, 630, 1400, [770, 1060, 1480], [2.8, 3.9, 5.4], 43, 70, 0.0610, '22751335'),
  kr(625, 225, 630, 1400, [880, 1230, 1710], [2.7, 3.7, 5.2], 43, 70, 0.0730, '22751336'),
  kr(825, 225, 630, 1400, [1110, 1540, 2150], [2.5, 3.5, 4.9], 43, 70, 0.0970, '22751337'),
  kr(1025, 225, 630, 1400, [1340, 1860, 2580], [2.4, 3.4, 4.7], 43, 70, 0.1220, '22751338'),
];
/** Selección: recorte del conducto (L−5)×(H−5) y comprobación del diámetro del conducto circular (dMin ≤ Ø ≤ dMax). */
export function koolairSeleccion(L: number, H: number, d: number | null) {
  const r = KOOLAIR_21SVC.find(k => k.L === L && k.H === H); if (!r) return null;
  return { ...r, corteL: L - 5, corteH: H - 5, okD: d == null ? null : d >= r.dMin && d <= r.dMax };
}

// ---- Dampers (hojas 20F, 20G, 20H, 20I y diafragma 20B) ----
export type DamperTipo = 'reg' | 'est' | 'anti' | 'regAis' | 'estAis' | 'antiAis';
/** Fila: [Ød nominal, L, masa kg, COPIC, ØD (solo regAis)]. Las tablas del plano 20F, 20G e 20I están rotuladas «4N-1»; la 20H, «20H-1». */
export const DAMPER_DN = [80, 100, 125, 160, 180, 200, 224, 250, 280, 300, 315];
const dmpFilas = (m: number[], c0: number, L: number | number[], D?: number[]): [number, number, number, string, number?][] =>
  DAMPER_DN.map((d, i) => [d, Array.isArray(L) ? L[i] : L, m[i], String(c0 + i), D?.[i]]);
export const DAMPER: Record<DamperTipo, { hoja: string; nombre: string; filas: [number, number, number, string, number?][]; aviso?: string }> = {
  reg: { hoja: '20F', nombre: 'Damper regulador de caudal', filas: dmpFilas([0.64, 0.76, 0.96, 1.11, 1.31, 1.46, 2.04, 2.48, 2.77, 2.96, 3.22], 24742001, 100) },
  est: { hoja: '20G', nombre: 'Damper estanco', filas: dmpFilas([0.72, 0.87, 1.04, 1.3, 1.42, 1.72, 2.19, 2.68, 3, 3.25, 3.5], 24742023, 100) },
  anti: { hoja: '20H', nombre: 'Damper antirretorno', filas: dmpFilas([0.36, 0.81, 1.02, 1.25, 1.34, 1.59, 1.82, 3.09, 3.4, 3.6, 3.98], 24742056, [130, 130, 130, 130, 130, 130, 130, 245, 245, 245, 245]) },
  estAis: { hoja: '20J', nombre: 'Damper estanco aislado', filas: dmpFilas([0.36, 0.81, 1.02, 1.25, 1.34, 1.59, 1.82, 3.09, 3.4, 3.6, 3.98], 24742034, [130, 130, 130, 130, 130, 130, 130, 245, 245, 245, 245], [112, 132, 157, 192, 200, 232, 260, 280, 315, 355, 355]) },
  antiAis: { hoja: '20K', nombre: 'Damper antirretorno aislado', filas: dmpFilas([0.36, 0.81, 1.02, 1.25, 1.34, 1.59, 1.82, 3.09, 3.4, 3.6, 3.98], 24742045, [130, 130, 130, 130, 130, 130, 130, 245, 245, 245, 245], [112, 132, 157, 192, 200, 232, 260, 280, 315, 355, 355]),
    aviso: 'Ø80: en el plano la fila está tapada por otro texto; se adopta ØD 112, L 130 (correlativo) y la masa 0,36 kg de la hoja 20J.' },
  regAis: { hoja: '20I', nombre: 'Damper regulador de caudal aislado', filas: dmpFilas([0.72, 0.87, 1.04, 1.3, 1.42, 1.72, 2.19, 2.68, 3, 3.25, 3.5], 24742012, 100, [112, 132, 157, 192, 200, 232, 260, 280, 315, 355, 355]) },
};
export function damper(tipo: DamperTipo, d: number) {
  const r = DAMPER[tipo].filas.find(x => x[0] === d);
  return r ? { L: r[1], m: r[2], copic: r[3], D: r[4] ?? null } : null;
}
/** Diafragma rectangular (hoja 20B, tabla 20B-2): A/B = C/D y F = (A − C)/2. D (abertura) se fija en las pruebas del sistema. */
export const DIAFRAGMA_MAT = [
  { id: 1, copic: '11614805', desc: 'Chapa de acero galvanizado de 1 mm' },
  { id: 2, copic: '17161203', desc: 'Junta de goma con inserción de tela de 1/8"' },
];
export function diafragmaRect(A: number | null, B: number | null, D: number | null) {
  const errores: string[] = [];
  if (!A || !B || !D) return { C: null as number | null, F: null as number | null, errores };
  if (D >= B) errores.push('D debe ser menor que B.');
  const C = (A * D) / B, F = (A - C) / 2;
  return { C, F, errores };
}

/** Hoja 20L: distancias de seguridad del equipo PRA respecto a perturbaciones del flujo, en función del diámetro D del conducto. */
export function distanciasPRA(D: number) { return { arriba4D: 4 * D, d1: D, d3: 3 * D }; }

// ---- Plenum MBB, difusor PKA, rejilla GS23-V, uniones del plenum (hojas 22A–22D) ----
/** Tabla 22A-2: [ØDN1, ØDN2, F, D, E, A, L, B, Hmín, Hmáx, prolongación MBZ (+mm), COPIC]. */
export const PLENUM_MBB: [number, number, number, number, number, number, number, number, number, number, number, string][] = [
  [100, 100, 62, 245, 78, 40, 310, 260, 200, 240, 40, '22759D55'], [100, 125, 62, 245, 78, 40, 310, 260, 200, 240, 40, '22759D56'], [100, 160, 62, 245, 78, 40, 310, 260, 200, 240, 40, '22759D57'],
  [125, 125, 75, 291, 78, 40, 376, 310, 225, 265, 40, '22759D45'], [125, 160, 75, 291, 78, 40, 376, 310, 225, 265, 40, '22759D58'], [125, 200, 75, 291, 78, 40, 376, 310, 225, 265, 40, '22759D59'],
  [160, 160, 92, 352, 78, 40, 459, 380, 259, 299, 40, '22759D46'], [160, 200, 92, 352, 78, 40, 459, 380, 259, 299, 40, '22759D60'], [160, 250, 92, 352, 78, 40, 459, 380, 259, 299, 60, '22759D61'],
  [200, 200, 112, 425, 78, 40, 565, 460, 300, 340, 40, '22759D47'], [200, 250, 112, 425, 78, 40, 565, 460, 300, 340, 60, '22759D62'], [200, 315, 112, 425, 78, 40, 565, 460, 300, 340, 80, '22759D63'],
  [250, 250, 137, 514, 118, 60, 698, 540, 350, 390, 60, '22759D48'], [250, 315, 137, 514, 118, 60, 698, 540, 350, 390, 60, '22759D64'], [250, 400, 137, 514, 118, 60, 698, 540, 350, 390, 80, '22759D65'],
  [315, 315, 170, 675, 118, 60, 858, 540, 415, 455, 60, '22759D49'], [315, 400, 170, 675, 118, 60, 858, 540, 415, 455, 80, '22759D50'],
];
export const PLENUM_DN1 = [...new Set(PLENUM_MBB.map(r => r[0]))];
export const plenumDn2 = (dn1: number) => PLENUM_MBB.filter(r => r[0] === dn1).map(r => r[1]);
export function plenumMBB(dn1: number, dn2: number) {
  const r = PLENUM_MBB.find(x => x[0] === dn1 && x[1] === dn2);
  return r ? { F: r[2], D: r[3], E: r[4], A: r[5], L: r[6], B: r[7], Hmin: r[8], Hmax: r[9], ext: r[10], copic: r[11] } : null;
}
/** Tabla 22B-2: [ØDN1, A, U, COPIC]. */
export const DIF_PKA: [number, number, number, string][] = [[125, 235, 200, '22759891'], [160, 295, 260, '22759892'], [200, 395, 360, '22759893'], [250, 495, 460, '22759894'], [315, 595, 560, '22759895'], [400, 595, 560, '22759896']];
/** Difusor PKA + plenum: [ØDN PKA, ØDN1 del plenum, caudal máx. 2 salidas m³/h, caudal máx. 4 salidas m³/h, posición del corte respecto a la lama]. */
export const PKA_RANGO: [number, number, number, number, 'mitad' | 'entre'][] = [
  [125, 125, 125, 180, 'mitad'], [160, 160, 195, 260, 'mitad'], [200, 200, 275, 370, 'mitad'],
  [250, 250, 400, 540, 'entre'], [315, 315, 560, 725, 'entre'], [400, 315, 680, 920, 'entre'],
];
export function pkaRango(dn: number) {
  const r = PKA_RANGO.find(x => x[0] === dn);
  return r ? { dn1: r[1], q2: r[2], q4: r[3], pos: r[4] === 'mitad' ? 'En mitad de la lama' : 'Entre dos lamas' } : null;
}
export const DIF_PKA_DN = DIF_PKA.map(r => r[0]);
export function difusorPKA(dn1: number) { const r = DIF_PKA.find(x => x[0] === dn1); return r ? { A: r[1], U: r[2], copic: r[3] } : null; }
/** Tabla 22C-2: [tamaño, ØDN1, A, B, COPIC]. */
export const REJ_GS23: [number, number, number, number, string][] = [[350, 160, 595, 384, '22759D27'], [400, 200, 595, 384, '22759D28'], [500, 250, 595, 464, '22759D29'], [600, 315, 595, 575, '22759D30']];
export const REJ_GS23_TAM = REJ_GS23.map(r => r[0]);
export function rejillaGS23(tam: number) { const r = REJ_GS23.find(x => x[0] === tam); return r ? { dn1: r[1], A: r[2], B: r[3], copic: r[4] } : null; }

/** Tabla 22D-2 (unión rectangular del plenum/difusor): [ØDN, B, C, nº taladros M, N, T, COPIC]. M×N = (B+40)×(C+40) y D×E = (B+70)×(C+70). */
export const UNION_22D2: [number, number, number, number, number, number, string][] = [
  [300, 362, 237, 8, 6, 24, 'K2244109'],
  [315, 512, 187, 10, 5, 26, 'K2244110'],
  [315, 437, 212, 9, 5, 24, 'K2244111'],
  [315, 387, 237, 8, 6, 24, 'K2244112'],
  [355, 587, 212, 11, 5, 28, 'K2244113'],
  [355, 512, 237, 10, 6, 28, 'K2244114'],
  [355, 412, 287, 9, 7, 28, 'K2244115'],
  [400, 662, 237, 13, 6, 34, 'K2244116'],
  [400, 587, 262, 11, 6, 30, 'K2244117'],
  [400, 512, 287, 10, 7, 30, 'K2244118'],
  [450, 737, 262, 14, 6, 36, 'K2244119'],
  [450, 662, 287, 13, 7, 36, 'K2244120'],
  [450, 612, 312, 12, 7, 34, 'K2244121'],
  [500, 837, 287, 16, 6, 40, 'K2244122'],
  [500, 687, 337, 13, 7, 36, 'K2244123'],
  [560, 962, 312, 18, 7, 46, 'K2244124'],
  [560, 787, 362, 15, 8, 42, 'K2244125'],
  [600, 1012, 337, 19, 7, 48, 'K2244126'],
  [600, 787, 412, 15, 9, 44, 'K2244127'],
  [630, 1137, 337, 21, 7, 52, 'K2244128'],
];

/** Rejillas de extracción AVR (tamaño GSV): [GSV, modelo, caudal máx. m³/h, ØDN, A, corte (lado del cuadrado), posición del corte respecto a la lama]. */
export const REJ_AVR: [number, string, number, number, number, number, 'mitad' | 'entre'][] = [
  [160, 'AVR-R 300', 210, 125, 295, 260, 'mitad'], [160, 'AVR-R 350', 270, 160, 345, 310, 'mitad'],
  [200, 'AVR-R 400', 420, 200, 395, 360, 'mitad'], [250, 'AVR-R 500', 600, 250, 495, 460, 'entre'], [315, 'AVR-R 600', 900, 315, 595, 560, 'entre'],
];
/** Velocidad (m/s) en el conducto circular ØDN (mm) para un caudal q (m³/h). */
export const velocidadCirc = (q: number, dn: number) => q / 3600 / (Math.PI * (dn / 1000) ** 2 / 4);
/** Modelo AVR más pequeño cuyo rango cubre el caudal q (m³/h); null si ninguno. */
export function avrParaCaudal(q: number) { const r = REJ_AVR.find(x => q <= x[2]); return r ? r[1] : null; }
export const REJ_AVR_MODELOS = REJ_AVR.map(r => r[1]);
export function rejillaAVR(modelo: string) {
  const r = REJ_AVR.find(x => x[1] === modelo);
  return r ? { gsv: r[0], qMax: r[2], dn: r[3], A: r[4], corte: r[5], pos: r[6] === 'mitad' ? 'En mitad de la lama' : 'Entre dos lamas' } : null;
}

// ---- Válvulas de mariposa (hojas 24A–24D) ----
/** Tabla 24B-1: [ND, ØD1, ØD2, Ød, S°, e acero, e aluminio, C, X, Da, Db, n]. */
export const VALVULA_MAR: [number, number, number, number, number, number, number, number, number, number, number, number][] = [
  [80, 160, 200, 18, 45, 6, 10, 46, 18, 74, 92, 8], [100, 180, 220, 18, 45, 6, 10, 52, 25, 92, 117, 8], [125, 210, 250, 18, 45, 6, 10, 56, 35, 117, 145, 8],
  [150, 240, 285, 23, 45, 6, 10, 56, 48, 143, 172, 8], [200, 295, 340, 23, 45, 10, 15, 60, 68, 191, 223, 8], [250, 350, 395, 23, 30, 10, 15, 68, 89, 241, 278, 12],
  [300, 400, 445, 23, 30, 10, 15, 78, 110, 290, 329, 12], [350, 460, 505, 23, 22.5, 10, 15, 78, 127, 326, 361, 16], [400, 515, 565, 27, 22.5, 13, 20, 102, 140, 370, 412, 16],
  [450, 565, 615, 27, 18, 13, 20, 114, 160, 428, 463, 20], [500, 620, 670, 27, 18, 15, 25, 127, 180, 477, 514, 20], [600, 725, 780, 30, 18, 15, 25, 154, 210, 570, 615, 20],
  [700, 840, 895, 30, 15, 15, 25, 165, 270, 666, 718, 24], [800, 950, 1015, 33, 15, 19, 25, 190, 300, 765, 819, 24],
];
export const VALVULA_ND = VALVULA_MAR.map(r => r[0]);
/** Tabla 24B-2: [ND, tornillo acero-acero, tornillo «acero», tuerca] (COPIC); cantidades: n tornillos y 2n tuercas. */
const TORN_24B2: [number, string, string, string][] = [
  [80, '21563998', '21561126', '21621452'], [100, '21561126', '21561126', '21621452'], [125, '21561126', '21563978', '21621452'], [150, '21563911', '21563967', '21621454'],
  [200, '21563902', '21563999', '21621454'], [250, '21563999', '21563975', '21621454'], [300, '21563975', '21563901', '21621454'], [350, '21563975', '21563901', '21621454'],
  [400, '21563960', '21563961', '21621456'], [450, '21563961', '21563811', '21621456'], [500, '21563962', '21563804', '21621456'], [600, '21563964', '21563809', '21621457'],
  [700, '21563907', '21563919', '21621457'], [800, '21563996', '21563996', '21621458'],
];
/** Tabla 24D-1: COPIC → medida. */
export const PERNO_24D: Record<string, string> = {
  '21563998': 'M16×100', '21561126': 'M16×110', '21563978': 'M16×120', '21563911': 'M20×115', '21563967': 'M20×120', '21563902': 'M20×125', '21563999': 'M20×135', '21563975': 'M20×140', '21563901': 'M20×160', '21563960': 'M24×180',
  '21563961': 'M24×200', '21563811': 'M24×210', '21563962': 'M24×220', '21563804': 'M24×240', '21563964': 'M27×240', '21563907': 'M27×250', '21563809': 'M27×265', '21563919': 'M27×270', '21563996': 'M30×290',
};
export const TUERCA_24D: Record<string, string> = { '21621452': 'M16', '21621454': 'M20', '21621456': 'M24', '21621457': 'M27', '21621458': 'M30', '21621459': 'M33', '21621461': 'M39' };
export const ARANDELA_24D: Record<string, string> = { M16: '21311288', M20: '21311290', M24: '21311292', M27: '21311259', M30: '21311296', M33: '21311298', M39: '21311178' };
export const TORNILLO_APOYO_24D: [string, string][] = [['21422325', 'M24×35'], ['21422317', 'M27×35'], ['21422318', 'M30×35'], ['21422320', 'M33×45'], ['21422314', 'M33×50'], ['21422316', 'M39×55'], ['21422616', 'M24×40'], ['21422600', 'M27×40'], ['21422319', 'M30×45']];
export const PLACA_AL_24D: [string, number][] = [['14613327', 10], ['14613566', 15], ['14613563', 20], ['14613598', 25]];
export const PLACA_AC_24D: [string, number][] = [['11614926', 6], ['11613410', 10], ['11614900', 13], ['11614914', 15], ['11614919', 19]];
export function valvulaMariposa(nd: number) {
  const v = VALVULA_MAR.find(x => x[0] === nd), t = TORN_24B2.find(x => x[0] === nd);
  if (!v || !t) return null;
  const rosca = TUERCA_24D[t[3]];
  return {
    D1: v[1], D2: v[2], d: v[3], S: v[4], eAc: v[5], eAl: v[6], C: v[7], X: v[8], Da: v[9], Db: v[10], n: v[11],
    tornAcAc: t[1], tornAcAcMed: PERNO_24D[t[1]], tornAc: t[2], tornAcMed: PERNO_24D[t[2]], tuerca: t[3], rosca, nTuercas: 2 * v[11], arandela: ARANDELA_24D[rosca],
    placaAc: PLACA_AC_24D.find(p => p[1] === v[5])?.[0] ?? null, placaAl: PLACA_AL_24D.find(p => p[1] === v[6])?.[0] ?? null,
  };
}
/** Tabla 24C-2: codo de 90° de radio corto soldable para las válvulas hasta ND150: [diámetro nominal del spool, ØExt, espesor, R, COPIC]. */
export const CODO_VALVULA: [string, number, number, number, string][] = [['80', 88.9, 7.62, 76.2, '24221543'], ['80, 100', 114.3, 6.02, 101.6, '24221133'], ['125', 141.3, 6.55, 127, '24221180'], ['160', 168.3, 7.11, 152.4, '24221179']];

// ---- Notas generales 41A/41B: comprobaciones sobre un conducto ----
/** Área interior (m²), diámetro equivalente (nota 14) y exigencia de acero por sección > 0,075 m² (nota 3e). Dimensiones en mm. */
export const AREA_ACERO_M2 = 0.075;
export function notasConducto(p: { d?: number | null; a?: number | null; b?: number | null }) {
  const circ = p.d != null && p.d > 0, rect = p.a != null && p.b != null && p.a > 0 && p.b > 0;
  if (!circ && !rect) return null;
  const area = circ ? Math.PI * p.d! ** 2 / 4 / 1e6 : (p.a! * p.b!) / 1e6;
  const dEq = circ ? p.d! : 1.3 * (p.a! * p.b!) ** 0.625 / (p.a! + p.b!) ** 0.25;
  return { area, dEq, acero: area > AREA_ACERO_M2, espiroComercial: circ && ESPIRO_DIAMETROS.includes(p.d!) };
}

// ---- Juntas flexibles (hojas 13A–13E) y tapas de acceso e inspección (hojas 14A–14K y 27A–27C) ----
/** Tabla 13E-1: materiales de las juntas flexibles. */
export const MAT_13E: { id: number; copic: string; desc: string; nota?: string }[] = [
  { id: 1, copic: '14613308', desc: 'Chapa de aluminio de 4 mm' },
  { id: 2, copic: '14613326', desc: 'Chapa de aluminio de 3 mm' },
  { id: 3, copic: '17161203', desc: 'Plancha de caucho con tela insertada de 1/8″ (3 mm)' },
  { id: 4, copic: '14613323', desc: 'Chapa de aluminio de 2 mm' },
  { id: 5, copic: 'Según equipo', desc: 'Tornillo de cabeza hexagonal, DIN 933', nota: '3' },
  { id: 6, copic: 'Según equipo', desc: 'Arandela plana', nota: '3, 1' },
  { id: 7, copic: 'Según equipo', desc: 'Tuerca autoblocante', nota: '3' },
  { id: 8, copic: '21154204', desc: 'Remache pop cerrado de aluminio Ø4,8', nota: '2' },
  { id: 9, copic: 'Catálogo', desc: 'Junta flexible no estanca (NWT)' },
  { id: 10, copic: 'Catálogo', desc: 'Junta flexible estanca (WT)' },
];
/** Tabla 14C-2 (tapas estancas para conductos de acero, hoja 14A). */
export const MAT_14C2: { id: number; copic: string; desc: string; nota?: string }[] = [
  { id: 1, copic: '11614801', desc: 'Chapa de acero galvanizado de 3 mm' },
  { id: 2, copic: '17161203', desc: 'Plancha de caucho con tela insertada de 1/8″' },
  { id: 2, copic: '16238919', desc: 'Plancha de fibra de vidrio con caucho (NBR) (Klingersil)', nota: '2' },
  { id: 3, copic: '11614926', desc: 'Chapa de acero de 6 mm' },
  { id: 4, copic: '21421309', desc: 'Tornillo de cabeza hexagonal, acero galvanizado, M10×16, DIN 933 / DIN 267-5.6' },
  { id: 4, copic: '21421313', desc: 'Tornillo de cabeza hexagonal, acero galvanizado, M10×20, DIN 933 / DIN 267-5.6' },
];
/** Tabla 14C-3 (tapas estancas para conductos estructurales y plenums, hoja 14B). */
export const MAT_14C3: { id: number; copic: string; desc: string; nota?: string }[] = [
  { id: 1, copic: 'Ver tabla 19C-1 (así figura en el plano)', desc: 'Chapa de acero', nota: '1' },
  { id: 2, copic: '22138606', desc: 'Tornillo para unión, M10×20, ST37-3K' },
  { id: 3, copic: '21621448', desc: 'Tuerca hexagonal, acero galvanizado, M10' },
  { id: 4, copic: '17161203', desc: 'Plancha de caucho con tela insertada de 1/8″' },
  { id: 4, copic: '16238919', desc: 'Plancha de fibra de vidrio con caucho (NBR) (Klingersil)', nota: '2' },
  { id: 5, copic: '11614915', desc: 'Chapa de acero de 8 mm' },
];
/** Tabla 14E-1 (tapas de acceso rápido no estancas, hoja 14E). */
export const MAT_14E1: { id: number; copic: string; desc: string }[] = [
  { id: 1, copic: '11614801', desc: 'Chapa de acero de 3 mm' },
  { id: 2, copic: '12664106', desc: 'Chapa laminada de acero inoxidable de 1,5 mm' },
  { id: 3, copic: '21564559', desc: 'Tornillo de acero inoxidable M6×35' },
  { id: 4, copic: '22542557', desc: 'Tuerca de mariposa de acero inoxidable M6' },
  { id: 5, copic: '17161203', desc: 'Plancha de caucho con tela insertada de 1″, para junta estanca' },
  { id: 6, copic: '11614802', desc: 'Chapa de acero galvanizado de 2 mm' },
  { id: 7, copic: '21151302', desc: 'Remache pop cerrado de acero, cabeza Covex, con vástago de acero galvanizado de 6,4 mm máx.' },
];
/** Tabla 14E-2: [diámetro nominal, A, B, C, nº de pernos N, paso angular (°)]. */
export const TAPA_RAPIDA: [number, number, number, number, number, number][] = [
  [100, 115, 123, 130, 4, 90], [125, 140, 148, 155, 4, 90], [150, 165, 173, 180, 4, 90], [200, 215, 223, 230, 5, 72], [300, 315, 323, 330, 6, 60],
];
export const TAPA_RAPIDA_ND = TAPA_RAPIDA.map(r => r[0]);
export function tapaRapida(nd: number) { const r = TAPA_RAPIDA.find(x => x[0] === nd); return r ? { A: r[1], B: r[2], C: r[3], N: r[4], ang: r[5] } : null; }
/** Tapas de inspección con sistema SKK («METU»): COPIC por tipo (tablas 27A-1, 27B-1 y 27C-1). */
export const TAPA_INSP = { rd21: { copic: '22759931', desc: 'Tapa de inspección «RD 21 con SKK», acero galvanizado (200×100), sistema «METU»' }, ird21: { copic: '22759933', desc: 'Tapa de inspección aislada «IRD 21-2», acero galvanizado (200×100), sistema «METU»' }, irrd: { copic: '22759A33', desc: 'Tapa de inspección aislada «IRRD-3PL», sistema «METU»' } };
/** Tabla 27C-2 (tapa IRRD-3PL para conductos circulares): [ØND, corte A, corte B, C, D, COPIC]. */
export const TAPA_IRRD: [string, number, number, number, number, string][] = [
  ['80', 186, 86, 200, 100, '22759635'], ['100', 186, 86, 200, 100, '22759636'], ['125', 186, 86, 200, 100, '22759637'], ['160', 186, 86, 200, 100, '22759638'], ['180', 186, 86, 200, 100, '22759639'],
  ['200', 206, 106, 220, 120, '22759640'], ['224', 206, 106, 220, 120, '22759641'], ['250', 206, 106, 220, 120, '22759642'], ['315/350', 206, 106, 220, 120, '22759A33'], ['400', 206, 106, 220, 120, '22759A34'],
];
export function tapaIRRD(nd: string) { const r = TAPA_IRRD.find(x => x[0] === nd); return r ? { A: r[1], B: r[2], C: r[3], D: r[4], copic: r[5] } : null; }
/** Hoja 14C-1: radio de las esquinas de la tapa rectangular = 1/8 de la dimensión menor (mínimo 50 mm). */
export const radioTapaEstanca = (A: number, B: number) => (A > 0 && B > 0 ? Math.max(50, Math.min(A, B) / 8) : null);
/** Separación máxima entre taladros Ø12 de las tapas estancas (mm). */
export const TAPA_SEP_TALADROS = 50;
