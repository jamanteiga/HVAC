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
