// ---- Hojas 17U–17Z (soportes), 18H/18J/18R, 19A–19C, 23A–23C, 28A–28C, 29A–29K, 30A, 31A y 34A ----

/** Tabla 17Y-1: separación máxima entre soportes según el espesor del conducto (mm). */
export function sopSeparacionMax(espesor: number): number | null {
  if (!(espesor > 0)) return null;
  if (espesor <= 3) return 2100;
  if (espesor <= 4) return 1500;
  if (espesor <= 5) return 1200;
  return null;
}
/** Nº mínimo de vanos y de soportes (ambos extremos apoyados) para una longitud de conducto. */
export function sopNumero(longitud: number, sep: number) {
  if (!(longitud > 0) || !(sep > 0)) return null;
  const vanos = Math.max(1, Math.ceil(longitud / sep - 1e-9));
  return { vanos, soportes: vanos + 1 };
}
/** Tabla 17X-2: tipo de soporte y fijación del conducto al soporte. */
export type TipoSop = { tipo: string; fijacion: string; hojas: string };
export function sopTipo(o: { clase: 'normal' | 'acustico' | 'bridas'; estanco: boolean; dim: number }): TipoSop | null {
  if (o.clase === 'acustico') return { tipo: 'Tipo 2 (brace)', fijacion: 'Brace con pletina 25×3 y tornillería M10 (det. 17V-13, 17W-2)', hojas: '17V, 17W' };
  if (o.clase === 'bridas') return { tipo: 'Tipo 5 (soporte de brida con torsión)', fijacion: 'Soporte de brida con torsión; agujero Ø11 ajustado en obra (det. 17V-14/15)', hojas: '17V' };
  if (!(o.dim > 0)) return null;
  if (!o.estanco) return o.dim < 300
    ? { tipo: 'Tipo 4 no estanco', fijacion: 'Pletina 25×3 remachada (det. 17V-4 a 17V-6)', hojas: '17V' }
    : { tipo: 'Tipo 1', fijacion: 'Pletina 35×4 remachada (det. 17V-1 a 17V-3)', hojas: '17V' };
  return o.dim <= 150
    ? { tipo: 'Tipo 4 estanco', fijacion: 'Pletina 25×3 soldada (det. 17V-7 a 17V-9)', hojas: '17V' }
    : { tipo: 'Tipo 3', fijacion: 'Pletina 35×4 soldada (det. 17V-10 a 17V-12)', hojas: '17V' };
}
export const SOP_ANGULOS = [5, 10, 15, 20, 25, 30];
/** Ángulo admisible más alto que no supere el disponible (apdo. 11A: se usa siempre el máximo posible). */
export function sopAngulo(disponible: number): number | null {
  const v = SOP_ANGULOS.filter(a => a <= disponible + 1e-9);
  return v.length ? v[v.length - 1] : null;
}
/** Apdo. 11B/C: con distancia al forjado/mamparo < 400 mm se admite 0° o 5°. */
export const sopAdmite0o5 = (distCentro: number) => distCentro > 0 && distCentro < 400;
/** Apdo. 10A: el estándar aplica si el eje del conducto está a menos de 1000 mm del forjado superior. */
export const sopAplica = (distCubierta: number) => distCubierta > 0 && distCubierta < 1000;

/** Hojas 18H: longitud L del manguito para termopozo (mm) y COPIC. */
export function manguitoSonda(aislado: boolean) {
  return aislado ? { L: 50, copic: '24236052' } : { L: 24, copic: '24236006' };
}

/** Hojas 19A/19B: B = H + 25 mín.; L = C + 100 mín.; área E mínima para 5 m/s (rejilla a medida). */
export function weatherAirLift(o: { H: number; C: number; Q?: number }) {
  return { Bmin: o.H > 0 ? o.H + 25 : null, Lmin: o.C > 0 ? o.C + 100 : null, areaEmin: o.Q && o.Q > 0 ? o.Q / 3600 / 5 : null };
}
export const WAL_VMAX = 5;

/** Hoja 23C-1: dimensiones del aislamiento sobre tapas (A+20 × B+20; D+20). */
export const aisTapa = (a: number, b: number) => (a > 0 && b > 0 ? { A: a + 20, B: b + 20 } : null);

/** Tabla 28A-2: valores del filtro EMC. */
export function filtroEMC(o: { kind: 'circ' | 'rect'; D1?: number; C?: number; E?: number; R1?: number }) {
  if (o.kind === 'circ') return o.D1 && o.D1 > 0 ? { D2: o.D1 - 2 } : null;
  if (!(o.C && o.E && o.C > 2 && o.E > 2)) return null;
  return { A: o.C - 2, B: o.E - 2, R2: o.R1 != null && o.R1 > 1 ? o.R1 - 1 : null };
}
export const EMC_FACTOR_AREA_LIBRE = 0.84;

/** Tabla 29J-1: espesor mínimo de acero de manguitos y conductos cortafuegos según su mayor dimensión (mm). */
export function cfEspesor(dmax: number): number | null {
  if (!(dmax > 0)) return null;
  if (dmax <= 300) return 3;
  if (dmax < 531) return 4;
  return 5;
}
export const cfAreaCirc = (d: number) => (Math.PI * (d / 1000) ** 2) / 4;
export const cfAreaRect = (a: number, b: number) => (a / 1000) * (b / 1000);
export type CfDiv = 'mamparoA' | 'cubiertaA' | 'mamparoB';
/** Hojas 29A–29G: detalle aplicable según división y sección libre (m²). */
export function cfDetalle(div: CfDiv, area: number) {
  if (!(area > 0)) return null;
  if (div === 'mamparoA') {
    if (area <= 0.02) return { hoja: '29A (det. 29A-1)', longMin: '200 mm', compuerta: false };
    if (area <= 0.075) return { hoja: '29B (det. 29B-1)', longMin: '900 mm', compuerta: false };
    return { hoja: '29C (det. 29C-1)', longMin: '900 mm', compuerta: true };
  }
  if (div === 'cubiertaA') {
    if (area <= 0.02) return { hoja: '29D (det. 29D-1)', longMin: '200 mm', compuerta: false };
    if (area <= 0.075) return { hoja: '29E (det. 29E-1)', longMin: 'L1 + L2 ≥ 900 mm', compuerta: false };
    return { hoja: '29F (det. 29F-1)', longMin: 'L1 + L2 ≥ 900 mm', compuerta: true };
  }
  if (area <= 0.02) return null; // la hoja 29G solo cubre secciones > 0,02 m²
  return { hoja: '29G (det. 29G-1)', longMin: '900 mm', compuerta: false };
}
/** Hoja 29K: aislamiento de la envolvente cuando hay compuerta cortafuegos. */
export function cfAisCompuerta(clase: 'A0' | 'A15' | 'A30' | 'A60', dist: number): string | null {
  if (!(dist > 0)) return null;
  if (clase === 'A0') return dist >= 150 ? 'No hace falta aislar el brocal ni la carcasa de la compuerta.' : null;
  if (clase === 'A15' || clase === 'A30') return dist >= 150 ? 'Brocal + carcasa de la compuerta totalmente aislados en 900 mm.' : null;
  if (dist >= 450) return 'Brocal de 3 a 5 mm (según tamaño), totalmente aislado.';
  if (dist >= 240) return 'Brocal de 3 a 5 mm (según tamaño); brocal + carcasa de la compuerta totalmente aislados en 1100 mm (mamparos o cubiertas).';
  return null;
}

/** Tabla 30A-2: válvula de extracción «GPD»: [ØDN, D1, D2, COPIC] (125: sin COPIC en el plano). */
export const GPD: [number, number, number, string][] = [[100, 137.5, 103, '22759936'], [125, 164, 129, '—'], [160, 195, 163, '22759884']];

/** Penetración estructural: separación mínima «d» entre dos pasos (PNR = paso no reforzado, PR = paso reforzado) a través de un elemento estructural de espesor «e». */
export const PE_ESPESORES = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
export type PeClase = 1 | 2 | 3;
export type PePar = '2PNR' | '2PR' | '1PNR1PR';
export const PE_D_FIJA = 50;
/** d mínima (≥) por clase de la estructura y espesor e (mm): clases 1 y 2 según e; clase 3: 50 mm. */
export function peDClase(clase: PeClase, e: number): number | null {
  if (clase === 3) return PE_D_FIJA;
  if (!(e > 0)) return null;
  const [lim, dMax] = clase === 1 ? [100, 200] : [50, 100]; // límite superior de la banda «d ≥ 2e» y valor para e mayor
  if (e <= 25) return 50;
  return e <= lim ? 2 * e : dMax;
}
/** d mínima (>) por diámetros: entre 2 PNR o 2 PR: (D1 + D2)/2; entre 1 PNR y 1 PR: D_NI/2. */
export function peDDiametros(par: PePar, o: { D1?: number; D2?: number; DNI?: number }): number | null {
  if (par === '1PNR1PR') return o.DNI && o.DNI > 0 ? o.DNI / 2 : null;
  return o.D1 && o.D2 && o.D1 > 0 && o.D2 > 0 ? (o.D1 + o.D2) / 2 : null;
}
/** Configuración: entre dos pasos (PNR/PR) o un paso junto a una soldadura de la plancha, a un refuerzo soldado o a una unión soldada a tope (atado de cuadernas). */
export type PeConfig = 'pasos' | 'soldadura' | 'refuerzo' | 'union';
export function penetracionEstructural(o: { clase: PeClase; e: number; par: PePar; D1?: number; D2?: number; DNI?: number; config?: PeConfig; D?: number; /** dimensión del paso en el sentido de d (A de la norma de refuerzos): dp ≥ A, solo entre dos pasos */ A?: number }) {
  const dClase = peDClase(o.clase, o.e);
  // paso junto a una soldadura, un refuerzo o una unión a tope: d > D / 2 (todas las clases)
  const dDiam = (o.config ?? 'pasos') === 'pasos' ? peDDiametros(o.par, o) : o.D && o.D > 0 ? o.D / 2 : null;
  if (dClase == null || dDiam == null) return null;
  const dA = (o.config ?? 'pasos') === 'pasos' && o.A && o.A > 0 ? o.A : null, base = Math.max(dClase, PE_D_FIJA, dA ?? 0);
  const dMin = Math.max(base, dDiam), rige = dDiam >= base ? 'diámetros' as const : dA != null && dA >= Math.max(dClase, PE_D_FIJA) ? 'dp' as const : 'clase' as const;
  return { dClase, dFija: PE_D_FIJA, dDiam, dA, dMin, rige, estricta: rige === 'diámetros' };
}
/** ¿Cumple la separación «d» del proyecto? (la condición por diámetros es estricta: d > valor; las demás, d ≥ valor). */
export function peCumple(r: NonNullable<ReturnType<typeof penetracionEstructural>>, d: number): boolean {
  return d >= Math.max(r.dClase, r.dFija, r.dA ?? 0) - 1e-9 && d > r.dDiam + 1e-9;
}
