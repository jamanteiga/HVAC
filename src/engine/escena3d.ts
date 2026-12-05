// Descripción geométrica (sin dependencias gráficas) de los componentes del módulo 6, para la vista 3D. Unidades: mm. Eje del conducto = Z.
import { posicionesLado, posicionesLado4, espesorEspiro } from './components';

export type Forma = { t: 'rect'; w: number; h: number; r?: number } | { t: 'circ'; d: number } | { t: 'oval'; w: number; h: number };
/** Sección de una transición: círculo (d) o rectángulo (h = vertical, w = horizontal), con el centro desplazado cy en vertical. */
export type SecT = { t: 'circ'; d: number; cy: number } | { t: 'rect'; h: number; w: number; cy: number };
export interface Agujero { x: number; y: number; d: number }
export type Pieza =
  | { k: 'placa'; nombre: string; forma: Forma; hueco?: Forma; agujeros?: Agujero[]; t: number; z: number; color: string }
  | { k: 'tubo'; nombre: string; forma: Forma; pared: number; largo: number; z: number; color: string }
  | { k: 'codoRect'; nombre: string; W: number; H: number; R: number; X: number; pared: number; color: string }
  | { k: 'alabe'; nombre: string; r: number; c: number; X: number; H: number; e: number; color: string }
  | { k: 'deriv'; nombre: string; tipo: 'rr' | 'rc' | 'cc' | 'ccr'; X: number; A: number; B: number; D1: number; D2: number; L: number; A1: number; B1: number; D3: number; color: string; color2: string }
  | { k: 'loft'; nombre: string; s1: SecT; s2: SecT; L: number; stub: number; color: string }
  | { k: 'codo2r'; nombre: string; A: number; B: number; A1: number; R1: number; color: string }
  | { k: 'gajos'; nombre: string; D: number; R: number; Z: number; n: number; color: string };
export interface Escena { piezas: Pieza[]; nota?: string }

const PIEZA = '#d5dbe1', ACERO = '#9aa7b4', DUCTO = '#8fb4d9', JUNTA = '#2b2b2b', ESTRUCTURA = '#b9b2a4', ALABE = '#d9a441';
const rd = (x: number) => Math.round(x * 1000) / 1000;

/** Agujeros sobre la circunferencia de diámetro Db. */
export const agujerosCirculo = (Db: number, n: number, d: number): Agujero[] =>
  Array.from({ length: Math.max(0, n) }, (_, i) => { const a = (2 * Math.PI * (i + 0.5)) / n; // a caballo de los ejes: ningún taladro sobre ellos
    return { x: rd(Db / 2 * Math.cos(a)), y: rd(Db / 2 * Math.sin(a)), d }; });

/** Agujeros sobre el rectángulo M×N (esquinas incluidas). `pos` da las posiciones de cada lado, medidas desde un extremo. */
export function agujerosRect(M: number, N: number, d: number, pos: (L: number) => number[]): Agujero[] {
  const a: Agujero[] = []; const px = pos(M).map(v => v - M / 2), py = pos(N).map(v => v - N / 2);
  px.forEach(x => { a.push({ x, y: -N / 2, d }); a.push({ x, y: N / 2, d }); });
  py.filter(y => Math.abs(Math.abs(y) - N / 2) > 1e-6).forEach(y => { a.push({ x: -M / 2, y, d }); a.push({ x: M / 2, y, d }); });
  return a;
}

/** Corona (placa con hueco) + collarín opcional: pieza de acero formada por la placa de espesor t y, si `collar` > 0, un faldón de esa altura y espesor t que abraza el conducto por fuera. */
function bridaConCollar(forma: Forma, hueco: Forma, ag: Agujero[], t: number, collar: number): Pieza[] {
  const piezas: Pieza[] = [{ k: 'placa', nombre: 'Brida', forma, hueco, agujeros: ag, t, z: t / 2, color: ACERO }];
  if (collar > 0) {
    const ext: Forma = hueco.t === 'circ' ? { t: 'circ', d: hueco.d + 2 * t } : hueco.t === 'oval' ? { t: 'oval', w: hueco.w + 2 * t, h: hueco.h + 2 * t }
      : { t: 'rect', w: hueco.w + 2 * t, h: hueco.h + 2 * t, r: (hueco.r ?? 0) + t };
    piezas.push({ k: 'placa', nombre: 'Collarín', forma: ext, hueco, t: collar, z: t + collar / 2, color: ACERO });
  }
  return piezas;
}

/** Brida circular (tipos 1, 2 y 4). La cara de acoplamiento es z=0; el conducto termina enrasado con ella y se extiende hacia +z.
 *  Tipos 1 y 4 llevan collarín (35 y 30 mm) por fuera del conducto; el tipo 2 es una placa soldada al conducto. */
export function escenaBridaCircular(p: { De: number; Di: number; Db: number; n: number; t: number; dTal: number; dDucto: number; paredDucto?: number; collar?: number }): Escena {
  const L = 260;
  return { piezas: [
    ...bridaConCollar({ t: 'circ', d: p.De }, { t: 'circ', d: p.Di }, agujerosCirculo(p.Db, p.n, p.dTal), p.t, p.collar ?? 0),
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'circ', d: p.dDucto }, pared: p.paredDucto ?? 1, largo: L, z: L / 2, color: DUCTO },
  ], nota: 'Cara de acoplamiento en z = 0: el conducto queda enrasado con ella.' };
}

/** Brida rectangular (tipos 1, 2, 3, 4 y 6): placa D×E con esquinas R15, hueco B×C (con radio en tipo 3 y 6) y taladros en M×N.
 *  Los tipos 1 y 4 llevan collarín (35 y 30 mm); el conducto (B×C exterior) queda enrasado con la cara de acoplamiento. */
export function escenaBridaRect(p: { D: number; E: number; B: number; C: number; M: number; N: number; t: number; dTal: number; alto: number; ancho: number; R?: number | null; malla?: boolean; collar?: number }): Escena {
  const L = 260, hueco: Forma = { t: 'rect', w: p.B, h: p.C, r: p.R ?? 0 };
  return { piezas: [
    ...bridaConCollar({ t: 'rect', w: p.D, h: p.E, r: 15 }, hueco, agujerosRect(p.M, p.N, p.dTal, p.malla ? posicionesLado4 : posicionesLado), p.t, p.collar ?? 0),
    { k: 'tubo', nombre: 'Conducto', forma: hueco, pared: 1, largo: L, z: L / 2, color: DUCTO },
  ], nota: 'Cara de acoplamiento en z = 0: el conducto queda enrasado con ella.' };
}

/** Penetración tipo 2: plancha de la estructura (e) con paso E×F (esquinas R1) u ØD3, y conducto de espesor thk que lo atraviesa (L). */
export function escenaPenetracion(p: { tipo: 'rectangular' | 'oval' | 'circular'; cExt: number; dExt: number; thk: number; E: number | null; F: number | null; R: number | null; R1: number | null; D3: number | null; e: number; e1?: number | null; L: number }): Escena {
  const circ = p.tipo === 'circular', ov = p.tipo === 'oval';
  const paso: Forma = circ ? { t: 'circ', d: p.D3 ?? p.cExt + 5 } : ov ? { t: 'oval', w: p.E ?? p.cExt + 5, h: p.F ?? p.dExt + 5 } : { t: 'rect', w: p.E ?? p.cExt + 5, h: p.F ?? p.dExt + 5, r: p.R1 ?? 0 };
  // conducto: radio interior R y exterior R + Thk (cota R del plano); el corte en la estructura lleva R1
  const ext: Forma = circ ? { t: 'circ', d: p.cExt } : ov ? { t: 'oval', w: p.cExt, h: p.dExt } : { t: 'rect', w: p.cExt, h: p.dExt, r: (p.R ?? 0) + p.thk };
  const lado = Math.max(p.cExt, p.dExt) * 2.2 + 100;
  // L = longitud de penetración (mín. 100 mm desde la estructura hacia el extremo libre); a la izquierda continúa el conducto
  const der = 100, izq = Math.max(0, p.L - der) + 150, largo = der + izq, e1 = p.e1 ?? p.e;
  return { piezas: [
    { k: 'placa', nombre: 'Estructura', forma: { t: 'rect', w: lado, h: lado * (circ ? 1 : Math.max(0.7, (p.dExt * 2.2 + 100) / lado)) }, hueco: paso, t: e1, z: 0, color: ESTRUCTURA },
    { k: 'tubo', nombre: 'Conducto', forma: ext, pared: p.thk, largo, z: (der - izq) / 2, color: DUCTO },
  ], nota: 'Esquema: conducto con radio interior R y exterior R + Thk; corte de la estructura E×F con radio R1.' };
}

/** Junta pasamuros: dos tramos de conducto unidos por un manguito/junta de 100 mm. */
export function escenaJuntaCirc(dn: number): Escena {
  const De = dn - 2, Di = dn + 2;
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto (ØDe)', forma: { t: 'circ', d: De }, pared: 1, largo: 300, z: 0, color: DUCTO },
    { k: 'tubo', nombre: 'Junta (ØDi)', forma: { t: 'circ', d: Di + 6 }, pared: 3, largo: 100, z: 0, color: JUNTA },
  ], nota: 'Esquema de la junta: conducto ØDe = ØDN − 2 y manguito de ØDi = ØDN + 2 (100 mm).' };
}
export function escenaJuntaRect(G: number, H: number, J: number, K: number): Escena {
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto (G×H)', forma: { t: 'rect', w: H, h: G }, pared: 1, largo: 300, z: 0, color: DUCTO },
    { k: 'tubo', nombre: 'Junta (J×K)', forma: { t: 'rect', w: K + 6, h: J + 6 }, pared: 3, largo: 100, z: 0, color: JUNTA },
  ], nota: 'Esquema de la junta: conducto G×H y manguito J×K (100 mm).' };
}

/** Codo rectangular: sección W (en el plano de curvatura) × H, radio R a eje, ángulo X, con álabes si los hay. */
export function escenaCodoRect(p: { W: number; H: number; R: number; X: number; radios: number[]; e: number }): Escena {
  return { piezas: [
    { k: 'codoRect', nombre: 'Codo', W: p.W, H: p.H, R: p.R, X: p.X, pared: Math.max(1, p.e), color: PIEZA },
    ...p.radios.map((r, i): Pieza => ({ k: 'alabe', nombre: `Álabe ${i + 1}`, r, c: p.R, X: p.X, H: p.H, e: Math.max(1.5, p.e), color: ALABE })),
  ] };
}

/** Codo circular por gajos: n piezas (a/2 – a … a – a/2). */
export function escenaGajos(p: { D: number; R: number; Z: number; n: number }): Escena {
  return { piezas: [{ k: 'gajos', nombre: 'Codo por segmentos', D: p.D, R: p.R, Z: p.Z, n: p.n, color: PIEZA }] };
}

export { espesorEspiro };

/** Derivación: conducto principal (eje X) con la derivación inclinada X° respecto a su eje, cruzándose los ejes en el origen. */
export function escenaDerivacion(p: { tipo: 'rr' | 'rc' | 'cc' | 'ccr'; X: number; A?: number | null; B?: number | null; D1?: number | null; D2?: number | null; L?: number | null; A1?: number | null; B1?: number | null; D3?: number | null }): Escena {
  const n = (v?: number | null) => v ?? 0;
  return { piezas: [{ k: 'deriv', nombre: 'Derivación', tipo: p.tipo, X: p.X, A: n(p.A), B: n(p.B), D1: n(p.D1), D2: n(p.D2), L: n(p.L), A1: n(p.A1), B1: n(p.B1), D3: n(p.D3), color: DUCTO, color2: PIEZA }],
    nota: 'Conducto principal en azul y derivación en gris; los ejes se cruzan en el origen.' };
}

const TRANS = '#8fb4d9';
export function escenaTransicion(p: { s1: SecT; s2: SecT; L: number }): Escena {
  const mx = (s: SecT) => (s.t === 'circ' ? s.d : Math.max(s.h, s.w));
  return { piezas: [{ k: 'loft', nombre: 'Transición', s1: p.s1, s2: p.s2, L: p.L, stub: Math.max(mx(p.s1), mx(p.s2)) * 0.6, color: TRANS }], nota: 'Se añaden tramos rectos a ambos lados para ver el encaje.' };
}
export function escenaCodo2R(p: { A: number; B: number; A1: number; R1: number }): Escena {
  return { piezas: [{ k: 'codo2r', nombre: 'Codo de dos radios', ...p, color: PIEZA }], nota: 'Entrada horizontal A×B, salida vertical A1×B, con tramos rectos a ambos lados.' };
}

const FLEX = '#a9c5a0', SELLO = '#c9a26b';
/** Junta circular no acústica. tipo 'flex': espirotubo DN + abrazadera sobre el extremo macho De del conducto (det. 2A-2);
 *  'macho': conducto comercial DN con el extremo macho De del conducto fabricado insertado 50 mm (2A-1);
 *  'hembra': accesorio comercial DN insertado 50 mm en el manguito hembra Di del conducto fabricado (2A-3). */
export function escenaJuntaCircNoAc(p: { dn: number; tipo: 'flex' | 'macho' | 'hembra' }): Escena {
  const { dn } = p, De = dn - 2, ins = 50;
  if (p.tipo === 'hembra') return { piezas: [
    { k: 'tubo', nombre: 'Accesorio comercial (ØDN)', forma: { t: 'circ', d: dn }, pared: 1, largo: 200, z: -100, color: PIEZA },
    { k: 'tubo', nombre: 'Conducto fabricado (manguito hembra ØDi)', forma: { t: 'circ', d: dn + 4 }, pared: 1, largo: 300, z: 100, color: DUCTO },
  ], nota: 'Esquema: el accesorio comercial ØDN entra 50 mm en el manguito hembra ØDi = ØDN + 2 del conducto fabricado.' };
  const exterior = p.tipo === 'flex';
  return { piezas: [
    { k: 'tubo', nombre: exterior ? 'Espirotubo flexible (ØDN)' : 'Conducto comercial (ØDN)', forma: { t: 'circ', d: dn }, pared: 1, largo: 200, z: -100, color: exterior ? FLEX : PIEZA },
    { k: 'tubo', nombre: 'Conducto fabricado (extremo macho ØDe)', forma: { t: 'circ', d: De }, pared: 1, largo: 300, z: 100, color: DUCTO },
    ...(exterior ? [{ k: 'tubo', nombre: 'Abrazadera', forma: { t: 'circ', d: dn + 10 }, pared: 5, largo: 12, z: -25, color: JUNTA } as Pieza] : []),
  ], nota: exterior ? 'Esquema: espirotubo ØDN sobre el extremo macho ØDe = ØDN − 2 (50 mm de solape) y abrazadera.' : 'Esquema: el extremo macho ØDe = ØDN − 2 entra 50 mm en el conducto comercial ØDN.' };
}
/** Juntas rectangulares no acústicas: bridada (2F-1), acoplamiento (2F-2, hasta ND 250 equiv.), soldada (2F-3), manguito/bushed (2E-2, también circular) y METU (2F-4). */
export function escenaJuntaRectNoAc(p: { tipo: 'bridada' | 'acoplamiento' | 'soldada' | 'manguito' | 'metu'; A: number; B: number; circ?: boolean; dn?: number; h?: number }): Escena {
  const { A, B } = p, L = 250;
  const duct = (z: number, largo: number, color = DUCTO, nombre = 'Conducto'): Pieza => ({ k: 'tubo', nombre, forma: p.circ && p.dn ? { t: 'circ', d: p.dn } : { t: 'rect', w: B, h: A }, pared: 1, largo, z, color });
  if (p.tipo === 'acoplamiento') return escenaJuntaRect(A, B, A + 2, B + 2); // J×K = (G+2)×(H+2)
  if (p.tipo === 'soldada') return { piezas: [duct(0, 2 * L), { k: 'tubo', nombre: 'Cordón de soldadura', forma: { t: 'rect', w: B + 4, h: A + 4 }, pared: 2, largo: 6, z: 0, color: JUNTA }], nota: 'Esquema: unión soldada a tope de dos conductos fabricados A×B.' };
  if (p.tipo === 'manguito') {
    const forma: Forma = p.circ && p.dn ? { t: 'circ', d: p.dn + 2 + 2 } : { t: 'rect', w: B + 2 + 2, h: A + 2 + 2 };
    return { piezas: [duct(0, 2 * L), { k: 'tubo', nombre: 'Manguito (bushed joint)', forma, pared: 1, largo: MANGUITO_ANCHO, z: 0, color: JUNTA }], nota: 'Esquema: manguito de 60 mm centrado en la unión; Di = DN + 2 (E×F = (A+2)×(B+2)). Espesor del manguito 1 mm solo a efectos de dibujo.' };
  }
  const f = p.tipo === 'metu' ? (p.h ?? 20) : 30, t = p.tipo === 'metu' ? 6 : 4;
  const marco = (z: number): Pieza => ({ k: 'placa', nombre: p.tipo === 'metu' ? 'Perfil METU' : 'Brida', forma: { t: 'rect', w: B + 2 * f, h: A + 2 * f }, hueco: { t: 'rect', w: B, h: A }, t, z, color: ACERO });
  if (p.tipo === 'metu') return { piezas: [duct(-L / 2 - t, L), duct(L / 2 + t, L), marco(-t / 2 - 0.5), marco(t / 2 + 0.5)], nota: `Esquema: unión de dos conductos con perfil METU de ${f} mm de altura (dibujo simplificado).` };
  return { piezas: [duct(-L / 2, L, PIEZA, 'Conducto / equipo'), marco(t / 2), duct(L / 2 + t, L, DUCTO, 'Conducto fabricado')], nota: 'Esquema: brida entre conducto/equipo y conducto fabricado (mín. 10 mm y 35 mm a cada lado según el detalle; dibujo simplificado).' };
}
const MANGUITO_ANCHO = 60;
