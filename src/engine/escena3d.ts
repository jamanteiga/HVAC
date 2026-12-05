// Descripción geométrica (sin dependencias gráficas) de los componentes del módulo 6, para la vista 3D. Unidades: mm. Eje del conducto = Z.
import { posicionesLado, posicionesLado4, espesorEspiro } from './components';

export type Forma = { t: 'rect'; w: number; h: number; r?: number } | { t: 'circ'; d: number } | { t: 'oval'; w: number; h: number };
export interface Agujero { x: number; y: number; d: number }
export type Pieza =
  | { k: 'placa'; nombre: string; forma: Forma; hueco?: Forma; agujeros?: Agujero[]; t: number; z: number; color: string }
  | { k: 'tubo'; nombre: string; forma: Forma; pared: number; largo: number; z: number; color: string }
  | { k: 'codoRect'; nombre: string; W: number; H: number; R: number; X: number; pared: number; color: string }
  | { k: 'alabe'; nombre: string; r: number; c: number; X: number; H: number; e: number; color: string }
  | { k: 'gajos'; nombre: string; D: number; R: number; Z: number; n: number; color: string };
export interface Escena { piezas: Pieza[]; nota?: string }

const PIEZA = '#d5dbe1', ACERO = '#9aa7b4', DUCTO = '#8fb4d9', JUNTA = '#2b2b2b', ESTRUCTURA = '#b9b2a4', ALABE = '#d9a441';
const rd = (x: number) => Math.round(x * 1000) / 1000;

/** Agujeros sobre la circunferencia de diámetro Db. */
export const agujerosCirculo = (Db: number, n: number, d: number): Agujero[] =>
  Array.from({ length: Math.max(0, n) }, (_, i) => { const a = (2 * Math.PI * i) / n; return { x: rd(Db / 2 * Math.cos(a)), y: rd(Db / 2 * Math.sin(a)), d }; });

/** Agujeros sobre el rectángulo M×N (esquinas incluidas). `pos` da las posiciones de cada lado, medidas desde un extremo. */
export function agujerosRect(M: number, N: number, d: number, pos: (L: number) => number[]): Agujero[] {
  const a: Agujero[] = []; const px = pos(M).map(v => v - M / 2), py = pos(N).map(v => v - N / 2);
  px.forEach(x => { a.push({ x, y: -N / 2, d }); a.push({ x, y: N / 2, d }); });
  py.filter(y => Math.abs(Math.abs(y) - N / 2) > 1e-6).forEach(y => { a.push({ x: -M / 2, y, d }); a.push({ x: M / 2, y, d }); });
  return a;
}

/** Brida circular (tipos 1, 2 y 4): corona ØDe/ØDi con n taladros en ØDb, y un tramo de conducto circular que la atraviesa. */
export function escenaBridaCircular(p: { De: number; Di: number; Db: number; n: number; t: number; dTal: number; dDucto: number; paredDucto?: number }): Escena {
  const L = 260;
  return { piezas: [
    { k: 'placa', nombre: 'Brida', forma: { t: 'circ', d: p.De }, hueco: { t: 'circ', d: p.Di }, agujeros: agujerosCirculo(p.Db, p.n, p.dTal), t: p.t, z: 0, color: ACERO },
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'circ', d: p.dDucto }, pared: p.paredDucto ?? 1, largo: L, z: -L / 2 + p.t / 2 + 10, color: DUCTO },
  ] };
}

/** Brida rectangular (tipos 1, 2, 3, 4 y 6): placa D×E con esquinas R15, hueco B×C (con radio R en tipo 3 y 6), taladros en M×N y tramo de conducto A×W. */
export function escenaBridaRect(p: { D: number; E: number; B: number; C: number; M: number; N: number; t: number; dTal: number; alto: number; ancho: number; R?: number | null; malla?: boolean }): Escena {
  const L = 260;
  return { piezas: [
    { k: 'placa', nombre: 'Brida', forma: { t: 'rect', w: p.D, h: p.E, r: 15 }, hueco: { t: 'rect', w: p.B, h: p.C, r: p.R ?? 0 }, agujeros: agujerosRect(p.M, p.N, p.dTal, p.malla ? posicionesLado4 : posicionesLado), t: p.t, z: 0, color: ACERO },
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'rect', w: p.ancho, h: p.alto, r: p.R ?? 0 }, pared: 1, largo: L, z: -L / 2 + p.t / 2 + 10, color: DUCTO },
  ] };
}

/** Penetración tipo 2: plancha de la estructura (e) con paso E×F (esquinas R1) u ØD3, y conducto de espesor thk que lo atraviesa (L). */
export function escenaPenetracion(p: { tipo: 'rectangular' | 'oval' | 'circular'; cExt: number; dExt: number; thk: number; E: number | null; F: number | null; R1: number | null; D3: number | null; e: number; L: number }): Escena {
  const circ = p.tipo === 'circular', ov = p.tipo === 'oval';
  const paso: Forma = circ ? { t: 'circ', d: p.D3 ?? p.cExt + 5 } : ov ? { t: 'oval', w: p.E ?? p.cExt + 5, h: p.F ?? p.dExt + 5 } : { t: 'rect', w: p.E ?? p.cExt + 5, h: p.F ?? p.dExt + 5, r: p.R1 ?? 0 };
  const ext: Forma = circ ? { t: 'circ', d: p.cExt } : ov ? { t: 'oval', w: p.cExt, h: p.dExt } : { t: 'rect', w: p.cExt, h: p.dExt };
  const lado = Math.max(p.cExt, p.dExt) * 2.2 + 100;
  return { piezas: [
    { k: 'placa', nombre: 'Estructura', forma: { t: 'rect', w: lado, h: lado * (circ ? 1 : Math.max(0.7, (p.dExt * 2.2 + 100) / lado)) }, hueco: paso, t: p.e, z: 0, color: ESTRUCTURA },
    { k: 'tubo', nombre: 'Conducto', forma: ext, pared: p.thk, largo: p.L * 2 + p.e, z: 0, color: DUCTO },
  ], nota: 'Esquema: la longitud del conducto a cada lado de la estructura es L.' };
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
