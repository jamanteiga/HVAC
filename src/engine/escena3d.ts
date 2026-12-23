// Descripción geométrica (sin dependencias gráficas) de los componentes del módulo 6, para la vista 3D. Unidades: mm. Eje del conducto = Z.
import { posicionesLado, posicionesLado4, espesorEspiro, bridaCircularNoEstanca, bridaCircularTipo2, bridaRectangularTipo1, bridaRectangularTipo2, bridaRectangularRadio } from './components';

export type Forma = { t: 'rect'; w: number; h: number; r?: number } | { t: 'circ'; d: number } | { t: 'oval'; w: number; h: number };
/** Sección de una transición: círculo (d) o rectángulo (h = vertical, w = horizontal), con el centro desplazado cy en vertical. */
export type SecT = { t: 'circ'; d: number; cy: number } | { t: 'rect'; h: number; w: number; cy: number };
export interface Agujero { x: number; y: number; d: number }
export type Pieza =
  | { k: 'placa'; nombre: string; forma: Forma; hueco?: Forma; agujeros?: Agujero[]; t: number; z: number; color: string; /** perpendicular al eje X (el eje de los loft) en lugar del Z; z pasa a ser la posición en X */ ejeX?: boolean; /** desplazamiento de la placa en su plano (x, y) */ ox?: number; oy?: number }
  | { k: 'tubo'; nombre: string; forma: Forma; pared: number; largo: number; z: number; color: string }
  | { k: 'cil'; nombre: string; d: number; largo: number; eje: 'x' | 'y' | 'z'; c: [number, number, number]; tapas?: boolean; di?: number; color: string }
  | { k: 'barra'; nombre: string; a: [number, number, number]; b: [number, number, number]; ancho: number; esp: number; color: string }
  | { k: 'codoRect'; nombre: string; W: number; H: number; R: number; X: number; pared: number; color: string }
  | { k: 'alabe'; nombre: string; r: number; c: number; X: number; H: number; e: number; color: string }
  | { k: 'deriv'; nombre: string; tipo: 'rr' | 'rc' | 'cc' | 'ccr'; X: number; A: number; B: number; D1: number; D2: number; L: number; A1: number; B1: number; D3: number; color: string; a?: number; H?: number; color2: string; /** tronco cónico excéntrico con la generatriz superior recta (det. 4E-3) */ exc?: boolean }
  | { k: 'loft'; nombre: string; s1: SecT; s2: SecT; L: number; stub: number; stub2?: number; cordones?: boolean | 'mayor'; color: string }
  | { k: 'espiral'; nombre: string; d: number; pared: number; largo: number; z: number; paso: number; color: string }
  | { k: 'cordon'; nombre: string; d: number; z: number; ancho: number; color: string }
  | { k: 'secciones'; nombre: string; secs: { s: SecT; z: number }[]; eje?: 'x'; color: string }
  | { k: 'revol'; nombre: string; perfil: [number, number][]; color: string }
  | { k: 'tronco'; nombre: string; s1: SecT; s2: SecT; z1: number; z2: number; color: string; cx?: number }
  | { k: 'codo2r'; nombre: string; A: number; B: number; A1: number; R1: number; color: string }
  | { k: 'grupo'; nombre: string; piezas: Pieza[]; dz: number; giro: boolean; /** giro alrededor de X (rad) y desplazamiento en Y, aplicados antes de dz */ rotX?: number; dy?: number }
  | { k: 'codoLiso'; nombre: string; De: number; e: number; R: number; Z: number; color: string }
  | { k: 'gajos'; nombre: string; D: number; R: number; Z: number; n: number; a?: number; tope?: boolean; D0?: number; cierre?: number; color: string };
export interface Escena { piezas: Pieza[]; nota?: string; /** giro de todo el modelo alrededor de Z (rad) */ rotZ?: number; /** punto de interés (coordenadas de la escena, antes del giro rotZ) y radio que debe caber en pantalla: la vista 3D arranca centrada en él y ofrece un botón «Detalle» */ foco?: { c: [number, number, number]; r: number; nombre?: string } }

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
/** Brida que corresponde a una unión (hojas 6A/7A: tipo 1 no estanca, tipo 2 estanca) calculada con las medidas EXTERIORES del ducto; solo las placas (sin conducto), con la cara de acoplamiento en z = 0. */
export function escenaBridaUnion(p: { forma: 'circular' | 'rectangular'; cExt: number; dExt: number; estanco: boolean; f: number; /** radio exterior de la esquina del ducto: brida rectangular tipo 3 con radio interior (6.2.6) */ rExt?: number | null }): Escena | null {
  if (!(p.cExt > 0) || !(p.f > 0)) return null;
  let e: Escena;
  if (p.forma === 'circular') {
    const r = p.estanco ? bridaCircularTipo2({ dDucto: p.cExt, f: p.f }) : bridaCircularNoEstanca({ dDucto: p.cExt, espiro: false, f: p.f });
    e = escenaBridaCircular({ De: r.De, Di: 'D1' in r ? r.D1 : r.Di, Db: r.Db, n: r.n, t: p.estanco ? 6 : 3, dTal: 12, dDucto: p.cExt, collar: p.estanco ? 0 : 35 });
  } else {
    if (!(p.dExt > 0)) return null;
    const radio = p.estanco && p.rExt != null && p.rExt >= 0;
    const r = radio ? bridaRectangularRadio({ alto: p.dExt, ancho: p.cExt, f1: p.f, f2: p.f, rExt: p.rExt! }) : (p.estanco ? bridaRectangularTipo2 : bridaRectangularTipo1)({ alto: p.dExt, ancho: p.cExt, f1: p.f, f2: p.f });
    e = escenaBridaRect({ D: r.D, E: r.E, B: r.B, C: r.C, M: r.M, N: r.N, t: r.espesor, dTal: 12, alto: p.dExt, ancho: p.cExt, R: radio ? (r as unknown as { R: number }).R : null, collar: p.estanco ? 0 : 35 });
  }
  return { piezas: e.piezas.filter(q => q.nombre !== 'Conducto') };
}

export function escenaPenetracion(p: { tipo: 'rectangular' | 'oval' | 'circular'; cExt: number; dExt: number; thk: number; E: number | null; F: number | null; R: number | null; R1: number | null; D3: number | null; e: number; e1?: number | null; L: number; bridas?: Escena | null }): Escena {
  const circ = p.tipo === 'circular', ov = p.tipo === 'oval';
  const paso: Forma = circ ? { t: 'circ', d: p.D3 ?? p.cExt + 5 } : ov ? { t: 'oval', w: p.E ?? p.cExt + 5, h: p.F ?? p.dExt + 5 } : { t: 'rect', w: p.E ?? p.cExt + 5, h: p.F ?? p.dExt + 5, r: p.R1 ?? 0 };
  // conducto: radio interior R y exterior R + Thk (cota R del plano); el corte en la estructura lleva R1
  const ext: Forma = circ ? { t: 'circ', d: p.cExt } : ov ? { t: 'oval', w: p.cExt, h: p.dExt } : { t: 'rect', w: p.cExt, h: p.dExt, r: (p.R ?? 0) + p.thk };
  const lado = Math.max(p.cExt, p.dExt) * 2.2 + 100, e1 = p.e1 ?? p.e, tr = 150;
  // L (compensación) repartida a partes iguales a cada lado del mamparo; el conducto continúa a ambos lados
  return { piezas: [
    { k: 'placa', nombre: 'Estructura', forma: { t: 'rect', w: lado, h: lado * (circ ? 1 : Math.max(0.7, (p.dExt * 2.2 + 100) / lado)) }, hueco: paso, t: e1, z: 0, color: ESTRUCTURA },
    { k: 'tubo', nombre: 'Compensación (espesor e)', forma: ext, pared: p.e, largo: p.L, z: 0, color: ACERO },
    { k: 'tubo', nombre: 'Conducto', forma: ext, pared: p.thk, largo: tr, z: -(p.L / 2 + tr / 2), color: DUCTO },
    { k: 'tubo', nombre: 'Conducto', forma: ext, pared: p.thk, largo: tr, z: p.L / 2 + tr / 2, color: DUCTO },
    ...(p.bridas ? [
      { k: 'grupo' as const, nombre: 'Brida (extremo +)', piezas: p.bridas.piezas, dz: p.L / 2, giro: true },
      { k: 'grupo' as const, nombre: 'Brida (extremo −)', piezas: p.bridas.piezas, dz: -p.L / 2, giro: false },
    ] : []),
  ], nota: `Compensación de longitud L = ${Math.round(p.L)} mm centrada en la estructura (mitad a cada lado): cada brida queda a (L − e1) / 2 = ${Math.round(((p.L - e1) / 2) * 10) / 10} mm de la cara de la estructura (mínimo 100 mm, det. 3D-1). Conducto con radio interior R y exterior R + Thk; corte E×F con radio R1.${p.bridas && !circ ? ' Brida rectangular tipo 3 con radio interior (6.2.6): R = radio exterior del conducto + 1.' : ''}` };
}

/** Junta para brida circular (hoja 6B, «flanged joint assy»): conducto WT/NWT con brida plana, collarín de ≥ 35 mm y conducto NWT fabricado con el extremo acampanado. */
export function escenaJuntaCirc(dn: number): Escena {
  const De = dn - 2, Di = dn + 2, col = 35, t = 5;
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto WT / NWT (ØDN)', forma: { t: 'circ', d: dn }, pared: 1, largo: 150, z: -col - t - 75, color: DUCTO },
    { k: 'placa', nombre: 'Brida plana', forma: { t: 'circ', d: dn + 70 }, hueco: { t: 'circ', d: De }, t, z: -col - t / 2, color: ACERO },
    { k: 'cil', nombre: 'Collarín (ØDi = ØDN + 2)', d: Di + 2, di: Di, largo: col, eje: 'z', c: [0, 0, -col / 2], tapas: false, color: DUCTO },
    { k: 'tronco', nombre: 'Conducto NWT acampanado', s1: { t: 'circ', d: Di, cy: 0 }, s2: { t: 'circ', d: Math.round(dn * 1.43), cy: 0 }, z1: 0, z2: Math.round(dn * 0.83), color: DUCTO },
    { k: 'cil', nombre: 'Tramo recto NWT', d: Math.round(dn * 1.43), di: Math.round(dn * 1.43) - 2, largo: 60, eje: 'z', c: [0, 0, Math.round(dn * 0.83) + 30], tapas: false, color: DUCTO },
  ], nota: 'Junta para brida circular (det. «flanged joint assy»): conducto ØDN con brida plana, collarín de 35 mm (mín.) de ØDi = ØDN + 2 y conducto NWT fabricado que se acampana a continuación. Las proporciones del acampanado están tomadas del dibujo (sin cotas); ØDe = ØDN − 2 es el paso de la brida.' };
}
export function escenaJuntaRect(G: number, H: number, J: number, K: number): Escena {
  // dos tramos de conducto enfrentados (hueco de 4 mm) unidos por el manguito, que los abraza 50 mm a cada lado
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto 1 (G×H)', forma: { t: 'rect', w: H, h: G }, pared: 1.5, largo: 148, z: -76, color: DUCTO },
    { k: 'tubo', nombre: 'Conducto 2 (G×H)', forma: { t: 'rect', w: H, h: G }, pared: 1.5, largo: 148, z: 76, color: DUCTO },
    { k: 'tubo', nombre: 'Manguito (J×K interior, 100 mm)', forma: { t: 'rect', w: Math.max(K, H + 2) + 8, h: Math.max(J, G + 2) + 8 }, pared: 4, largo: 100, z: 0, color: JUNTA },
  ], nota: 'Esquema de la junta: dos tramos de conducto G×H unidos por un manguito J×K de 100 mm (interior (G+2)×(H+2)).' };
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
  return { piezas: [{ k: 'gajos', nombre: 'Codo por segmentos', D: p.D, R: p.R, Z: p.Z, n: p.n, a: 30, color: PIEZA }] };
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
export function escenaJuntaCircNoAc(p: { dn: number; tipo: 'flex' | 'macho' | 'hembra'; a?: number }): Escena {
  const { dn } = p, De = dn - 2, ins = p.a ?? 50;
  if (p.tipo === 'hembra') {
    // Det. 2A-4: accesorio comercial (codo, ØDN) cuyo extremo recto entra «a» mm en el manguito hembra ØDi = ØDN + 2 del conducto fabricado.
    const R = Math.round(1.5 * dn), Lt = ins + 40, Lcol = ins + 10, Lcono = 2 * 60, Dd = dn + 120, Ld = 200;
    const zs = -Lt + ins - Lcol; // fin del manguito hembra (lado conducto)
    return { piezas: [
      { k: 'gajos', nombre: 'Accesorio comercial (codo ØDN)', D: dn, R, Z: 90, n: 10, a: Lt, color: PIEZA },
      { k: 'cil', nombre: 'Manguito hembra (ØDi = ØDN + 2)', d: dn + 4, di: dn + 2, largo: Lcol, eje: 'z', c: [R, 0, -Lt + ins - Lcol / 2], tapas: false, color: DUCTO },
      { k: 'tronco', nombre: 'Transformación del conducto fabricado', s1: { t: 'circ', d: Dd, cy: 0 }, s2: { t: 'circ', d: dn + 4, cy: 0 }, z1: zs - Lcono, z2: zs, color: DUCTO, cx: R },
      { k: 'tronco', nombre: 'Conducto fabricado NWT', s1: { t: 'circ', d: Dd, cy: 0 }, s2: { t: 'circ', d: Dd, cy: 0 }, z1: zs - Lcono - Ld, z2: zs - Lcono, color: DUCTO, cx: R },
    ], nota: `Esquema (det. 2A-4): el extremo recto del accesorio comercial (codo) ØDN entra «a» = ${ins} mm (tabla 4G-2) en el manguito hembra ØDi = ØDN + 2, que continúa con la transformación del conducto fabricado.` };
  }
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
/** Det. 2A-3: conducto/equipo ØDN con brida plana + conducto fabricado NWT con transformación cónica (35 mín. y 10 mín. desde la brida). */
export function escenaJuntaBridaFab(p: { dn: number }): Escena {
  const dn = p.dn, e = 4, Df = dn + 80, L1 = 250, Lc = 35, Lcono = 120, Dd = dn + 120, Ld = 200;
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto / equipo (ØDN)', forma: { t: 'circ', d: dn }, pared: 1, largo: L1, z: -L1 / 2 - e / 2, color: PIEZA },
    { k: 'placa', nombre: 'Brida', forma: { t: 'circ', d: Df }, hueco: { t: 'circ', d: dn }, t: e, z: 0, color: ACERO },
    { k: 'tubo', nombre: 'Collar del conducto fabricado', forma: { t: 'circ', d: dn + 4 }, pared: 1, largo: Lc, z: e / 2 + Lc / 2, color: DUCTO },
    { k: 'tronco', nombre: 'Transformación del conducto fabricado', s1: { t: 'circ', d: dn + 4, cy: 0 }, s2: { t: 'circ', d: Dd, cy: 0 }, z1: e / 2 + Lc, z2: e / 2 + Lc + Lcono, color: DUCTO },
    { k: 'tronco', nombre: 'Conducto fabricado NWT', s1: { t: 'circ', d: Dd, cy: 0 }, s2: { t: 'circ', d: Dd, cy: 0 }, z1: e / 2 + Lc + Lcono, z2: e / 2 + Lc + Lcono + Ld, color: DUCTO },
  ], nota: 'Esquema (det. 2A-3): unión bridada entre conducto/equipo ØDN y conducto fabricado NWT; la transformación empieza a ≥ 35 mm de la brida (dibujo simplificado).' };
}
/** Conjunto de montaje: penetración estanca (tipo 2) con brida estanca en ambos extremos + junta bridada 2F-1 + contrabrida + ducto rectangular.
 *  La contrabrida tiene el exterior y los taladros de la brida estanca; su hueco interior se ajusta al ducto de salida (cExt × dExt). */
export function escenaConjuntoPen(p: { pen: Parameters<typeof escenaPenetracion>[0]; contra: { D: number; E: number; B: number; C: number; M: number; N: number; t: number }; duct: { cExt: number; dExt: number; thk: number }; estancoDucto: boolean }): Escena {
  const base = escenaPenetracion(p.pen), L = p.pen.L, k = p.contra, ext: Forma = { t: 'rect', w: p.duct.cExt, h: p.duct.dExt, r: (p.pen.R ?? 0) + p.duct.thk };
  const piezas = base.piezas.filter(q => !(q.k === 'tubo' && q.nombre === 'Conducto' && q.z > 0));
  const cb = escenaBridaRect({ D: k.D, E: k.E, B: k.B, C: k.C, M: k.M, N: k.N, t: k.t, dTal: 12, alto: p.duct.dExt, ancho: p.duct.cExt, R: null, collar: p.estancoDucto ? 0 : 35 });
  piezas.push({ k: 'grupo', nombre: 'Contrabrida', piezas: cb.piezas.filter(q => q.nombre !== 'Conducto'), dz: L / 2, giro: false });
  piezas.push({ k: 'tubo', nombre: p.estancoDucto ? 'Ducto rectangular estanco' : 'Ducto rectangular no estanco', forma: ext, pared: p.duct.thk, largo: 260, z: L / 2 + 130, color: DUCTO });
  return { piezas, nota: `Esquema: penetración estanca tipo 2 con brida estanca en cada extremo (det. 6F-2); en el extremo + se une, con la junta bridada 2F-1 (sellador y cinta), la contrabrida ${p.estancoDucto ? 'estanca' : 'no estanca'}: mismo exterior y taladros que la brida estanca, hueco interior ajustado al ducto.` };
}
const MANGUITO_ANCHO = 60;

const lado3d = (a: number, b: number) => Math.max(a, b) * 2.2 + 120;
const placaEstr = (ancho: number, alto: number, hueco: Forma, t: number): Pieza => ({ k: 'placa', nombre: 'Estructura', forma: { t: 'rect', w: lado3d(ancho, alto), h: lado3d(ancho, alto) * (hueco.t === 'circ' ? 1 : 0.75) }, hueco, t, z: 0, color: ESTRUCTURA });
const formaExt = (tipo: 'rectangular' | 'oval' | 'circular', w: number, h: number, r = 0): Forma => (tipo === 'circular' ? { t: 'circ', d: w } : tipo === 'oval' ? { t: 'oval', w, h } : { t: 'rect', w, h, r });
/** Tipo 1: aro de refuerzo de espesor e y longitud L = 100 alrededor del conducto (A×B), con holgura GAP; corte E×F (R1) / ØD3 en la estructura. */
export function escenaPenTipo1(p: { tipo: 'rectangular' | 'oval' | 'circular'; A: number; B: number; thk: number; gap: number; e: number; e1: number; R: number | null; E: number | null; F: number | null; R1: number | null; D3: number | null; L: number }): Escena {
  const circ = p.tipo === 'circular', C = p.A + p.gap, D = p.B + p.gap, tr = 150;
  const corte: Forma = circ ? { t: 'circ', d: p.D3 ?? C + 2 * p.e + 5 } : formaExt(p.tipo, p.E ?? C + 2 * p.e + 5, p.F ?? D + 2 * p.e + 5, p.R1 ?? 0);
  return { piezas: [
    placaEstr(C, D, corte, p.e1),
    { k: 'tubo', nombre: 'Aro de refuerzo', forma: formaExt(p.tipo, C + 2 * p.e, D + 2 * p.e, (p.R ?? 0) + p.e), pared: p.e, largo: p.L, z: 0, color: ACERO },
    { k: 'tubo', nombre: 'Conducto', forma: formaExt(p.tipo, p.A, p.B, (p.R ?? 0) + p.thk), pared: p.thk, largo: p.L + 2 * tr, z: 0, color: DUCTO },
  ], nota: 'Esquema: aro de refuerzo centrado en la estructura; el conducto pasa por su interior con la holgura GAP.' };
}
/** Tipo 3: chapas de collarín (C×D) a ambos lados del mamparo, ajustadas al conducto sin holgura; corte E×F (R) en la estructura. */
export function escenaPenTipo3(p: { tipo: 'rectangular' | 'oval' | 'circular'; A: number; B: number; thk: number; C: number; D: number; E: number; F: number; R: number | null; chapa: number; e1?: number }): Escena {
  const e1 = p.e1 ?? 8, tr = 200, r = p.R ?? 0, paso = formaExt(p.tipo, p.E, p.F, r), duct = formaExt(p.tipo, p.A, p.B, r > 0 ? r + p.thk : 0);
  const collar = (z: number): Pieza => ({ k: 'placa', nombre: 'Chapa de collarín', forma: formaExt(p.tipo === 'circular' ? 'circular' : 'rectangular', p.C, p.D, 15), hueco: duct, t: p.chapa, z, color: '#c9d1d9' });
  return { piezas: [
    placaEstr(p.C, p.D, paso, e1),
    { k: 'tubo', nombre: 'Conducto', forma: duct, pared: p.thk, largo: 2 * tr, z: 0, color: DUCTO },
    collar(-(e1 / 2 + p.chapa / 2)), collar(e1 / 2 + p.chapa / 2),
  ], nota: 'Esquema: una chapa de collarín a cada lado del mamparo (espesor de chapa a escala; espesor de la estructura solo ilustrativo). Los taladros Ø5 no se dibujan.' };
}
/** Tipos 4 y 5: tipo 4 = conducto/spool soldado a la cara de la estructura con el paso A×B (interior − 10); tipo 5 = spool que atraviesa el paso C×D (exterior + 5). */
export function escenaPenTipo45(p: { sub: 4 | 5; tipo: 'rectangular' | 'circular'; cInt: number; dInt: number; thk: number; e: number; e1: number; A: number; B: number; C: number; D: number }): Escena {
  const circ = p.tipo === 'circular', L = 250, e1 = p.e1;
  const ext = circ ? { w: p.cInt + 2 * p.thk, h: p.cInt + 2 * p.thk } : { w: p.cInt + 2 * p.thk, h: p.dInt + 2 * p.thk };
  if (p.sub === 4) {
    const paso = formaExt(p.tipo, p.A, p.B, 0), forma = formaExt(p.tipo, p.cInt + 2 * p.e, circ ? p.cInt + 2 * p.e : p.dInt + 2 * p.e);
    return { piezas: [placaEstr(ext.w, ext.h, paso, e1), { k: 'tubo', nombre: 'Conducto / spool (e)', forma, pared: p.e, largo: L, z: e1 / 2 + L / 2, color: ACERO }],
      nota: 'Tipo 4: el spool o conducto estanco se suelda a la cara de la estructura; el paso es A×B = interior − 10 mm.' };
  }
  return { piezas: [placaEstr(ext.w, ext.h, formaExt(p.tipo, p.C, p.D, 0), e1), { k: 'tubo', nombre: 'Spool de compensación (e)', forma: formaExt(p.tipo, ext.w, ext.h), pared: p.e, largo: L, z: L / 2 - e1 / 2 - 10, color: ACERO }],
    nota: 'Tipo 5: el spool atraviesa el paso C×D = exterior + 5 mm y sobresale 10 mm mín. de la cara de la estructura.' };
}
export function escenaTuboAcero(p: { De: number; e: number }): Escena {
  return { piezas: [{ k: 'tubo', nombre: 'Tubo de acero', forma: { t: 'circ', d: p.De }, pared: p.e, largo: Math.max(300, p.De * 1.5), z: 0, color: ACERO }], nota: 'Tubo de acero ASTM A-106 Gr. B / barra hueca ST-52 (sección en ØDe y espesor e).' };
}
/** Codo de acero de 90° para soldar a tope (det. 3U-1, tabla 3U-2): curva lisa de ØDe y espesor e, radio R a la línea media, extremos planos (sin tramos rectos). */
export function escenaCodoAcero(p: { De: number; e: number; R: number }): Escena {
  return { piezas: [{ k: 'codoLiso', nombre: 'Codo de acero 90°', De: p.De, e: p.e, R: p.R, Z: 90, color: ACERO }], nota: 'Codo de 90° para soldar a tope (det. 3U-1): curva lisa de diámetro exterior ØDe y espesor e, radio R medido a la línea media, con los extremos planos para la soldadura a tope.' };
}

const GALV = '#b8c4d0';
/** Conductos circulares no estancos (hojas 4A–4E). */
export function escenaNWT(p: { tipo: 'helicoidal'; dn: number; e: number } | { tipo: 'reduccion'; dn1: number; dn2: number; L: number; a1: number; a2: number; excentrica: boolean; ex?: number }
  | { tipo: 'acoplamiento'; dn: number; a: number } | { tipo: 'codo'; dn: number; ang: number; R: number; a?: number } | { tipo: 'derivacion'; dn1: number; dn3: number; recta: boolean; dn2: number; L2: number; a?: number; L3?: number }): Escena {
  if (p.tipo === 'helicoidal') return { piezas: [{ k: 'espiral', nombre: 'Conducto espirotubo', d: p.dn + 2 * p.e, pared: p.e, largo: Math.max(500, p.dn * 4), z: 0, paso: Math.min(200, Math.max(60, p.dn * 0.55)), color: GALV }], nota: 'Conducto espirotubo (det. 4A-1) con el rizado helicoidal.' };
  if (p.tipo === 'reduccion') {
    const c = p.ex ?? (p.dn1 - p.dn2) / 2;
    return { piezas: [{ k: 'loft', nombre: 'Reducción', s1: { t: 'circ', d: p.dn1, cy: 0 }, s2: { t: 'circ', d: p.dn2, cy: p.excentrica ? -c : 0 }, L: p.L, stub: p.a1 + 10, stub2: p.a2 + 10, cordones: true, color: GALV }], nota: `Det. 4B-${p.excentrica ? 2 : 1}: tramo recto a + cordón de 10 mm en ØDN1, cono de longitud L, cordón de 10 mm + tramo recto a en ØDN2${p.excentrica ? ' (generatriz superior recta)' : ''}.` };
  }
  if (p.tipo === 'acoplamiento') { const a = p.a, Lc = 2 * a + 10, ext = 60, e = 1; return { piezas: [
    { k: 'tubo', nombre: 'Acoplamiento', forma: { t: 'circ', d: p.dn + 2 * e }, pared: e, largo: Lc, z: 0, color: PIEZA },
    { k: 'cordon', nombre: 'Cordón central', d: p.dn + 2 * e, z: 0, ancho: 10, color: PIEZA },
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'circ', d: p.dn }, pared: e, largo: ext + a, z: -(5 + (ext + a) / 2), color: GALV },
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'circ', d: p.dn }, pared: e, largo: ext + a, z: 5 + (ext + a) / 2, color: GALV },
  ], nota: 'Det. 4C-1: acoplamiento de longitud a + 10 + a con cordón central de 10 mm; cada conducto entra «a» mm hasta el cordón.' }; }
  if (p.tipo === 'codo') { const n = Math.max(4, Math.ceil(p.ang / 7.5) + 1); return { piezas: [{ k: 'gajos', nombre: `Codo ${p.ang}°`, D: p.dn, R: p.R, Z: p.ang, n, a: p.a, tope: true, color: GALV }], nota: `Codo de ${p.ang}° con R = ${p.R} mm.` }; }
  return { piezas: [{ k: 'deriv', nombre: 'Derivación 45°', tipo: p.recta ? 'cc' : 'ccr', X: 45, A: 0, B: 0, D1: p.dn1, D2: p.recta ? p.dn1 : p.dn2, L: p.L2, A1: 0, B1: 0, D3: p.dn3, a: p.a, ...(p.L3 ? { H: p.L3 } : {}), exc: !p.recta, color: GALV, color2: PIEZA }], nota: p.recta ? 'Det. 4E-2: principal ØDN1 con topes separados L2 y derivación a 45° ØDN3 en el punto medio; el tope de la derivación está a L3 del eje del principal.' : 'Det. 4E-3: tronco cónico excéntrico ØDN1 → ØDN2 a lo largo de L2 con la generatriz superior recta (lado de la derivación); derivación a 45° ØDN3 en el punto medio, con su tope a L3 del eje del principal.' };
}

/** Derivación comercial de 90° (hoja 4H): principal Ød1 con topes a distancia L; rama Ød3 con tope a la altura H del eje. */
export function escenaDeriv90(p: { d1: number; d3: number; L: number; H: number }): Escena {
  return { piezas: [{ k: 'deriv', nombre: 'Derivación 90°', tipo: 'cc', X: 90, A: 0, B: 0, D1: p.d1, D2: p.d1, L: p.L, A1: 0, B1: 0, D3: p.d3, a: 30, H: p.H, color: GALV, color2: GALV }], nota: 'Derivación comercial de 90° (hoja 4H): topes del principal separados L, tope de la rama a la altura H del eje, con 30 mm de parte recta tras cada tope.' };
}

/** Derivación comercial de 90° aislada (hoja 4I): se modela la envolvente exterior ØD1 / ØD3. */
export function escenaDeriv90Ais(p: { D1: number; D3: number; L: number; H: number }): Escena {
  const e = escenaDeriv90({ d1: p.D1, d3: p.D3, L: p.L, H: p.H }); return { ...e, nota: 'Derivación comercial de 90° aislada (hoja 4I): se muestra la envolvente exterior ØD1 / ØD3, con topes separados L, tope de la rama a la altura H y 30 mm de parte recta tras cada tope.' };
}
/** Codo aislado (hojas 4J y 4K): radio a eje = Ød, extremo de entrada con el diámetro exterior ØD. */
export function escenaCodoAislado(p: { ang: number; d: number; D: number }): Escena {
  const n = p.ang >= 90 ? 5 : p.ang > 30 ? 4 : 3;
  return { piezas: [
    { k: 'gajos', nombre: `Envolvente aislada ØD (codo ${p.ang}°)`, D: p.D, R: p.d, Z: p.ang, n, a: 30, tope: true, cierre: p.d, color: GALV },
    { k: 'gajos', nombre: `Conducto interior Ød (codo ${p.ang}°)`, D: p.d, R: p.d, Z: p.ang, n, a: 30, color: DUCTO },
  ], nota: `Codo aislado de ${p.ang}° con radio a eje rm = Ød: el aislamiento (ØD) cubre todo el componente, codo y 30 mm de parte recta en cada extremo, y termina en un tope de 10 mm; el conducto interior Ød recorre toda la pieza.` };
}

const AISL = '#d9d2b8';
/** Conducto interior Ød y aislamiento (de Ød a ØD − 2, en contacto con el conducto y con la envolvente) de longitud L centrados en z. */
const interior = (d: number, D: number, L: number, z = 0, ext = 20): Pieza[] => [
  { k: 'tubo', nombre: 'Conducto interior Ød', forma: { t: 'circ', d }, pared: 1, largo: L + ext, z, color: DUCTO },
  { k: 'tubo', nombre: 'Aislamiento', forma: { t: 'circ', d: D - 2 }, pared: (D - 2 - d) / 2, largo: L, z, color: AISL },
];
/** Reducción hembra-hembra aislada (hoja 4Ñ): envolvente exterior ØD1 → ØD2, topes separados L y 30 mm de parte recta tras cada tope. */
export function escenaReduccionHH(p: { d1: number; d2: number; D1: number; D2: number; L: number }): Escena {
  return { piezas: [
    { k: 'loft', nombre: 'Reducción hembra-hembra', s1: { t: 'circ', d: p.D1, cy: 0 }, s2: { t: 'circ', d: p.D2, cy: 0 }, L: p.L, stub: 40, stub2: 40, cordones: 'mayor', color: GALV },
    { k: 'loft', nombre: 'Conducto interior', s1: { t: 'circ', d: p.d1, cy: 0 }, s2: { t: 'circ', d: p.d2, cy: 0 }, L: p.L, stub: 50, stub2: 50, color: DUCTO },
    { k: 'placa', nombre: 'Aislamiento (extremo mayor)', forma: { t: 'circ', d: p.D1 - 2 }, hueco: { t: 'circ', d: p.d1 }, t: 2, z: -39, ejeX: true, color: AISL },
    { k: 'placa', nombre: 'Aislamiento (extremo menor)', forma: { t: 'circ', d: p.D2 - 2 }, hueco: { t: 'circ', d: p.d2 }, t: 2, z: p.L + 39, ejeX: true, color: AISL },
  ], nota: 'Reducción hembra-hembra aislada (hoja 4Ñ): envolvente exterior ØD1 → ØD2 con el conducto interior Ød1 → Ød2 y el aislamiento entre ambos (visible en las caras de los extremos), topes separados L y 30 mm de parte recta tras cada tope.' };
}

/** Acoplamiento macho aislado (hoja 40): manguito ØD1 con cordón central de 10 mm; la longitud es esquemática (≈0,75·ØD1, múltiplo de 5). */
export function escenaAcopMacho(p: { d: number; D1: number }): Escena {
  const L = Math.round((0.75 * p.D1) / 5) * 5;
  return { piezas: [
    ...interior(p.d, p.D1, L),
    { k: 'tubo', nombre: 'Acoplamiento macho aislado', forma: { t: 'circ', d: p.D1 }, pared: 1, largo: L, z: 0, color: GALV },
    { k: 'cordon', nombre: 'Cordón central', d: p.D1, z: 0, ancho: 10, color: GALV },
  ], nota: 'Acoplamiento macho aislado (hoja 40): manguito de diámetro exterior ØD1 con cordón central. Longitud esquemática.' };
}

/** Acoplamiento hembra con aislamiento (hoja 4P): manguito ØD1 de longitud L (tabla 4P-1). */
export function escenaAcopHembra(p: { d: number; D1: number; L: number }): Escena {
  return { piezas: [
    ...interior(p.d, p.D1, p.L),
    { k: 'tubo', nombre: 'Acoplamiento hembra aislado', forma: { t: 'circ', d: p.D1 }, pared: 1, largo: p.L, z: 0, color: GALV },
  ], nota: 'Acoplamiento hembra con aislamiento (hoja 4P): manguito de diámetro exterior ØD1 y longitud L. La ranura central del dibujo no está modelada.' };
}

/** Tapón macho aislado (hoja 4Q): manguito ØD de longitud L cerrado por un extremo, con cordón en el borde. */
export function escenaTaponMacho(p: { d: number; D: number; L: number }): Escena {
  return { piezas: [
    ...interior(p.d, p.D, p.L - 2, 0, 0),
    { k: 'tubo', nombre: 'Tapón macho aislado', forma: { t: 'circ', d: p.D }, pared: 1, largo: p.L, z: 0, color: GALV },
    { k: 'placa', nombre: 'Fondo del tapón', forma: { t: 'circ', d: p.D }, t: 1, z: -p.L / 2, color: GALV },
    { k: 'cordon', nombre: 'Cordón del borde', d: p.D, z: -p.L / 2 + 5, ancho: 10, color: GALV },
  ], nota: 'Tapón macho aislado (hoja 4Q): manguito de diámetro exterior ØD y longitud L, cerrado por un extremo. Modelo esquemático.' };
}
/** Tapón hembra aislado (hoja 4R): manguito ØD con 30 mm de parte recta, cerrado por un extremo; longitud esquemática ≈ 0,4·ØD. */
export function escenaTaponHembra(p: { d: number; D: number }): Escena {
  const L = Math.round((0.4 * p.D) / 5) * 5;
  return { piezas: [
    ...interior(p.d, p.D, L - 2, 0, 0),
    { k: 'tubo', nombre: 'Tapón hembra aislado', forma: { t: 'circ', d: p.D }, pared: 1, largo: L, z: 0, color: GALV },
    { k: 'placa', nombre: 'Fondo del tapón', forma: { t: 'circ', d: p.D }, t: 1, z: -L / 2, color: GALV },
    { k: 'cordon', nombre: 'Cordón del borde', d: p.D, z: -L / 2 + 5, ancho: 10, color: GALV },
    { k: 'cordon', nombre: 'Tope', d: p.D, z: -L / 2 + 35, ancho: 10, color: GALV },
  ], nota: 'Tapón hembra aislado (hoja 4R): manguito de diámetro exterior ØD con 30 mm de parte recta entre el borde y el tope, cerrado por un extremo. Longitud esquemática.' };
}

/** Conducto espirotubo con aislamiento (hojas 4S y 4T): conducto Ød con el rizado helicoidal y aislamiento ØD (de Ød a ØD, en contacto con él) de longitud L. */
export function escenaEspiroAis(p: { d: number; D: number; L: number }): Escena {
  return { piezas: [
    { k: 'espiral', nombre: 'Conducto espirotubo Ød', d: p.d, pared: 1, largo: p.L, z: 0, paso: Math.min(200, Math.max(60, p.d * 0.55)), color: GALV },
    { k: 'tubo', nombre: 'Aislamiento (ØD)', forma: { t: 'circ', d: p.D }, pared: (p.D - p.d) / 2, largo: p.L, z: 0, color: '#d9d2b8' },
  ], nota: 'Conducto espirotubo con aislamiento (hojas 4S y 4T): conducto Ød con el rizado helicoidal y aislamiento exterior ØD en contacto con él, de longitud L.' };
}

/** Ducto estanco al agua (hoja 4U): tubo de acero ØD con espesor e y longitud L. */
export function escenaDuctoEstanco(p: { D: number; e: number; L: number }): Escena {
  return { piezas: [{ k: 'tubo', nombre: 'Ducto estanco al agua', forma: { t: 'circ', d: p.D }, pared: p.e, largo: p.L, z: 0, color: ACERO }], nota: 'Ducto estanco al agua (hoja 4U): tubo de acero de diámetro exterior ØD y espesor e.' };
}

/** Conducto rectangular fabricado (detalle 1A-1): tubo de chapa A × B con espesor e. */
export function escenaDuctoRect(p: { a: number; b: number; e: number; L: number }): Escena {
  return { piezas: [{ k: 'tubo', nombre: 'Conducto rectangular', forma: { t: 'rect', w: p.b, h: p.a }, pared: p.e, largo: p.L, z: 0, color: ACERO }], nota: `Conducto rectangular de chapa de acero galvanizado ${p.a}×${p.b} mm, espesor ${p.e} mm (detalle 1A-1).` };
}

/** Codo soldable de radio corto (hojas 4V/4W): codo de acero ØD con radio a la línea media R = a, sin espesor. */
export function escenaCodoSoldable(p: { ang: 45 | 90; D: number; a: number }): Escena {
  return { piezas: [{ k: 'gajos', nombre: `Codo soldable de ${p.ang}°`, D: p.D, R: p.a, Z: p.ang, n: p.ang === 90 ? 10 : 6, a: 30, color: ACERO }], nota: `Codo de acero soldable de ${p.ang}°, radio a la línea media R = a (superficie exterior, sin espesor), con 30 mm de tramo recto en cada extremo.` };
}

/** Malla metálica circular no comercial (hoja 8A): marco en U de chapa de 1,5 mm (30 mm de ala) alrededor de una malla de 4 mm; taladros Ø7 en el círculo ØA + 30. */
export function escenaMallaCircular(p: { A: number; n: number }): Escena {
  const De = p.A + 60, ag = agujerosCirculo(p.A + 30, p.n, 7), hueco: Forma = { t: 'circ', d: p.A };
  return { piezas: [
    { k: 'placa', nombre: 'Marco (cara 1)', forma: { t: 'circ', d: De }, hueco, agujeros: ag, t: 1.5, z: 2.75, color: GALV },
    { k: 'placa', nombre: 'Marco (cara 2)', forma: { t: 'circ', d: De }, hueco, agujeros: ag, t: 1.5, z: -2.75, color: GALV },
    { k: 'placa', nombre: 'Malla 30×30×2', forma: { t: 'circ', d: De }, agujeros: ag, t: 4, z: 0, color: DUCTO },
  ], nota: 'Malla metálica circular no comercial (hoja 8A): marco en U de chapa de 1,5 mm con 30 mm de ala y malla de 4 mm de espesor, representada como lámina maciza. n taladros Ø7 en el círculo ØA + 30.' };
}

/** Malla metálica rectangular no comercial (hoja 8B): marco en U de chapa de 1,5 mm (30 mm de ala, esquinas R15) alrededor de una malla de 4 mm; taladros Ø7 a 15 mm del borde. */
export function escenaMallaRect(p: { C: number; D: number }): Escena {
  const w = p.C + 60, h = p.D + 60, ag = agujerosRect(p.C + 30, p.D + 30, 7, posicionesLado4), hueco: Forma = { t: 'rect', w: p.C, h: p.D };
  const ext: Forma = { t: 'rect', w, h, r: 15 };
  return { piezas: [
    { k: 'placa', nombre: 'Marco (cara 1)', forma: ext, hueco, agujeros: ag, t: 1.5, z: 2.75, color: GALV },
    { k: 'placa', nombre: 'Marco (cara 2)', forma: ext, hueco, agujeros: ag, t: 1.5, z: -2.75, color: GALV },
    { k: 'placa', nombre: 'Malla 30×30×2', forma: ext, agujeros: ag, t: 4, z: 0, color: DUCTO },
  ], nota: 'Malla metálica rectangular no comercial (hoja 8B): marco en U de chapa de 1,5 mm con 30 mm de ala y malla de 4 mm, representada como lámina maciza. Taladros Ø7 a 15 mm del borde exterior.' };
}

/** Terminal «JA» circular (hoja 9A): tronco de cono ØA → ØD de altura L sobre brida de 30 mm (n taladros Ø7) con malla circular, y tramo recto de conducto en la boca ØD. */
export function escenaTerminalCircular(p: { A: number; D: number; L: number; n: number }): Escena {
  const ag = agujerosCirculo(p.A + 30, p.n, 7), hueco: Forma = { t: 'circ', d: p.A };
  return { piezas: [
    { k: 'tronco', nombre: 'Cuerpo del terminal', s1: { t: 'circ', d: p.A, cy: 0 }, s2: { t: 'circ', d: p.D, cy: 0 }, z1: 0, z2: p.L, color: GALV },
    { k: 'placa', nombre: 'Brida', forma: { t: 'circ', d: p.A + 60 }, hueco, agujeros: ag, t: 1.5, z: 0.75, color: GALV },
    { k: 'placa', nombre: 'Malla', forma: { t: 'circ', d: p.A + 60 }, agujeros: ag, t: 4, z: -2, color: DUCTO },
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'circ', d: p.D }, pared: 1.5, largo: 30, z: p.L + 15, color: DUCTO },
  ], nota: 'Terminal circular tipo JA (hoja 9A): cuerpo troncocónico de chapa galvanizada (ØA en la base, ØD en la boca, altura L), brida de 30 mm con n taladros Ø7 en el círculo ØA + 30 y malla circular no comercial (hoja 8A), representada como lámina maciza.' };
}

/** Terminal «JA» rectangular (hoja 9B): tronco de pirámide C×D → A×B de altura L sobre brida de 30 mm (esquinas R15) con malla rectangular, y tramo recto de conducto. */
export function escenaTerminalRect(p: { A: number; B: number; C: number; D: number; L: number }): Escena {
  const ag = agujerosRect(p.C + 30, p.D + 30, 7, posicionesLado4), hueco: Forma = { t: 'rect', w: p.C, h: p.D }, ext: Forma = { t: 'rect', w: p.C + 60, h: p.D + 60, r: 15 };
  return { piezas: [
    { k: 'tronco', nombre: 'Cuerpo del terminal', s1: { t: 'rect', w: p.C, h: p.D, cy: 0 }, s2: { t: 'rect', w: p.A, h: p.B, cy: 0 }, z1: 0, z2: p.L, color: GALV },
    { k: 'placa', nombre: 'Brida', forma: ext, hueco, agujeros: ag, t: 1.5, z: 0.75, color: GALV },
    { k: 'placa', nombre: 'Malla', forma: ext, agujeros: ag, t: 4, z: -2, color: DUCTO },
    { k: 'tubo', nombre: 'Conducto', forma: { t: 'rect', w: p.A, h: p.B }, pared: 1.5, largo: 30, z: p.L + 15, color: DUCTO },
  ], nota: 'Terminal rectangular tipo JA (hoja 9B): cuerpo troncopiramidal de chapa galvanizada (C × D en la base, A × B en la boca, altura L), brida de 30 mm con taladros Ø7 a 15 mm del borde (regla de la hoja 6P) y malla rectangular no comercial (hoja 8B), representada como lámina maciza.' };
}

const mallaDisco = (d: number, z: number): Pieza => ({ k: 'placa', nombre: 'Malla metálica', forma: { t: 'circ', d }, t: 1, z, color: DUCTO });
/** Terminal de suministro ILKNF 100 (hoja 21A-1): cuello ØDN1 de altura a y difusor cónico hasta ØA; altura total L; malla en la base del cuello. */
export function escenaTermILKNF(p: { DN: number; A: number; L: number; a: number; e: number }): Escena {
  const h = p.L - p.a;
  return { piezas: [
    { k: 'tubo', nombre: 'Cuello', forma: { t: 'circ', d: p.DN }, pared: Math.max(p.e, 1), largo: p.a, z: h + p.a / 2, color: GALV },
    { k: 'tronco', nombre: 'Difusor', s1: { t: 'circ', d: p.A, cy: 0 }, s2: { t: 'circ', d: p.DN, cy: 0 }, z1: 0, z2: h, color: GALV },
    mallaDisco(p.DN, h),
  ], nota: 'Terminal de suministro ILKNF 100 (LINDAB, det. 21A-1): cuello cilíndrico de altura a, difusor troncocónico hasta ØA, altura total L y malla en la base del cuello. Esquemático; chapa dibujada sin espesor.' };
}
/** Terminal de extracción ILRNU (hoja 21A-2): cuello ØDN1 de altura a, embocadura acampanada hasta una pestaña plana ØA; altura total L. */
export function escenaTermILRNU(p: { DN: number; A: number; L: number; a: number; e: number }): Escena {
  const h = p.L - p.a, rho = h, r0 = p.DN / 2, perfil: [number, number][] = [[r0, p.L], [r0, h]];
  for (let i = 1; i <= 16; i++) { const th = (Math.PI / 2) * i / 16; perfil.push([r0 + rho * (1 - Math.cos(th)), h - rho * Math.sin(th)]); }
  perfil.push([p.A / 2, 0]);
  return { piezas: [{ k: 'revol', nombre: 'Terminal', perfil, color: GALV }, mallaDisco(p.A, -1.5)],
    nota: 'Terminal de extracción ILRNU (LINDAB, det. 21A-2): cuello ØDN1 de altura a, embocadura acampanada y pestaña plana ØA con malla; altura total L. Esquemático (radio de la embocadura = L − a).' };
}
/** Terminal de suministro ESNU (hoja 21A-3): cuello ØDN1 de altura a sobre pestaña plana ØA con malla. */
export function escenaTermESNU(p: { DN: number; A: number; a: number; e: number }): Escena {
  return { piezas: [
    { k: 'tubo', nombre: 'Cuello', forma: { t: 'circ', d: p.DN }, pared: Math.max(p.e, 1), largo: p.a, z: p.a / 2, color: GALV },
    { k: 'placa', nombre: 'Pestaña', forma: { t: 'circ', d: p.A }, hueco: { t: 'circ', d: p.DN - 2 * Math.max(p.e, 1) }, t: 1.5, z: 0.75, color: GALV },
    mallaDisco(p.A, -0.5),
  ], nota: 'Terminal de suministro ESNU (LINDAB, det. 21A-3): cuello ØDN1 de altura a sobre pestaña plana ØA con malla. Esquemático.' };
}

/** Terminal bellmouth circular (hoja 10A): cuello ØD, embocadura de radio R y pestaña de 30 mm con n taladros Ø7 y malla circular. */
export function escenaBellCirc(p: { D: number; R: number; A: number; n: number }): Escena {
  const r0 = p.D / 2, neck = p.R, perfil: [number, number][] = [[r0, p.R + neck], [r0, p.R]];
  for (let i = 1; i <= 16; i++) { const th = (Math.PI / 2) * i / 16; perfil.push([r0 + p.R * (1 - Math.cos(th)), p.R - p.R * Math.sin(th)]); }
  const ag = agujerosCirculo(p.A + 30, p.n, 7);
  return { piezas: [
    { k: 'revol', nombre: 'Bellmouth', perfil, color: GALV },
    { k: 'placa', nombre: 'Pestaña', forma: { t: 'circ', d: p.A + 60 }, hueco: { t: 'circ', d: p.A }, agujeros: ag, t: 1.5, z: 0.75, color: GALV },
    { k: 'placa', nombre: 'Malla', forma: { t: 'circ', d: p.A + 60 }, agujeros: ag, t: 4, z: -2, color: DUCTO },
  ], nota: 'Terminal bellmouth circular (hoja 10A): cuello ØD, embocadura acampanada de radio R = 0,125·ØD (longitud del cuello esquemática), pestaña de 30 mm con n taladros Ø7 en el círculo ØA + 30 y malla circular (hoja 8A), representada como lámina maciza.' };
}
/** Terminal bellmouth rectangular (hoja 10B): cuello A×B, embocadura de radio R hasta C×D y pestaña de 30 mm (esquinas R15) con malla rectangular. */
export function escenaBellRect(p: { A: number; B: number; C: number; D: number; R: number }): Escena {
  const secs: { s: SecT; z: number }[] = [{ s: { t: 'rect', w: p.A, h: p.B, cy: 0 }, z: 2 * p.R }, { s: { t: 'rect', w: p.A, h: p.B, cy: 0 }, z: p.R }];
  for (let i = 1; i <= 14; i++) { const th = (Math.PI / 2) * i / 14, d = p.R * (1 - Math.cos(th)); secs.push({ s: { t: 'rect', w: p.A + 2 * d, h: p.B + 2 * d, cy: 0 }, z: p.R - p.R * Math.sin(th) }); }
  const ag = agujerosRect(p.C + 30, p.D + 30, 7, posicionesLado4), hueco: Forma = { t: 'rect', w: p.C, h: p.D }, ext: Forma = { t: 'rect', w: p.C + 60, h: p.D + 60, r: 15 };
  return { piezas: [
    { k: 'secciones', nombre: 'Bellmouth', secs, color: GALV },
    { k: 'placa', nombre: 'Pestaña', forma: ext, hueco, agujeros: ag, t: 1.5, z: 0.75, color: GALV },
    { k: 'placa', nombre: 'Malla', forma: ext, agujeros: ag, t: 4, z: -2, color: DUCTO },
  ], nota: 'Terminal bellmouth rectangular (hoja 10B): cuello A × B, embocadura acampanada de radio R hasta C × D = (A + 2R) × (B + 2R) y pestaña de 30 mm con taladros Ø7 (regla de la hoja 6P) y malla rectangular (hoja 8B). Longitud del cuello esquemática.' };
}

/** Difusor no comercial de 2, 3 y 4 salidas (hoja 12A): conducto NWT A×B horizontal (eje X) y, bajo él, cuello C×D, tronco de pirámide hasta E×F y marco G×H. */
export function escenaDifusor(p: { N: number; EF: number; GH: number; A: number; B: number }): Escena {
  const L = p.N + 2 * 100, neck = 40, cono = 40, ALU = '#c9d1d9';
  return { piezas: [
    { k: 'secciones', nombre: 'Conducto NWT', secs: [{ s: { t: 'rect', w: p.A, h: p.B, cy: -p.B / 2 }, z: -L / 2 }, { s: { t: 'rect', w: p.A, h: p.B, cy: -p.B / 2 }, z: L / 2 }], eje: 'x', color: TRAMO3 },
    { k: 'tubo', nombre: 'Cuello C×D', forma: { t: 'rect', w: p.N, h: p.N }, pared: 1.5, largo: neck, z: neck / 2, color: GALV },
    { k: 'tronco', nombre: 'Difusor', s1: { t: 'rect', w: p.N, h: p.N, cy: 0 }, s2: { t: 'rect', w: p.EF, h: p.EF, cy: 0 }, z1: neck, z2: neck + cono, color: ALU },
    { k: 'placa', nombre: 'Marco G×H', forma: { t: 'rect', w: p.GH, h: p.GH }, hueco: { t: 'rect', w: p.EF, h: p.EF }, t: 2, z: neck + cono + 1, color: ALU },
  ], nota: 'Difusor no comercial de 2, 3 y 4 salidas (hoja 12A): conducto NWT A × B (dibujado detrás del difusor) con ≥ 100 mm de conducto a cada lado del cuello C, cuello C × D (= dimensión nominal), tronco de pirámide hasta E × F y marco G × H. Esquemático: sin aletas ni cierre de salidas; el conducto se dibuja sin la abertura del cuello.' };
}
const TRAMO3 = '#8fb4d9';

/** Terminal con rejilla no comercial (hojas 12B y 12C): conducto NWT A×B (eje X), cuello C×D y marco de rejilla E×F con panel perforado. */
export function escenaRejilla(p: { N: number; EF: number; A: number; B: number; extremo: number; C?: number; E?: number; L?: number; e?: number; At?: number; Bt?: number }): Escena {
  const C = p.C ?? p.N, E = p.E ?? p.EF, L = p.L ?? C + 2 * p.extremo, e = p.e ?? 1.5, neck = 40, ALU = '#c9d1d9', w = p.EF - 24, h = E - 24, g = 10, gy = Math.max(2, Math.round(g * h / w)), d = (Math.min(w / g, h / gy)) * 0.55;
  const At = p.At ?? p.A - 50, Bt = p.Bt ?? p.B - 50, yt = p.B / 2;
  const ag = Array.from({ length: g * gy }, (_, i) => ({ x: ((i % g) - (g - 1) / 2) * (w / g), y: (Math.floor(i / g) - (gy - 1) / 2) * (h / gy), d }));
  // Caja A (x) × B (y) × fondo L (z), centrada; la rejilla va en la cara superior A × fondo y la transformación en el extremo z = −L/2.
  const cara = { t: 'rect' as const, w: p.A, h: L };
  return { piezas: [
    { k: 'placa', nombre: 'Lateral de la caja (x +)', forma: { t: 'rect', w: L, h: p.B }, t: e, z: p.A / 2 - e / 2, color: GALV, ejeX: true },
    { k: 'placa', nombre: 'Lateral de la caja (x −)', forma: { t: 'rect', w: L, h: p.B }, t: e, z: -p.A / 2 + e / 2, color: GALV, ejeX: true },
    { k: 'placa', nombre: 'Fondo cerrado de la caja', forma: { t: 'rect', w: p.A, h: p.B }, t: e, z: L / 2 - e / 2, color: GALV },
    { k: 'placa', nombre: 'Extremo de la caja con la transformación', forma: { t: 'rect', w: p.A, h: p.B }, hueco: { t: 'rect', w: At, h: Bt }, t: e, z: -L / 2 + e / 2, color: GALV },
    { k: 'tubo', nombre: 'Transformación a la caja (A − 50 × B − 50)', forma: { t: 'rect', w: At, h: Bt }, pared: 1.5, largo: 150, z: -L / 2 - 75, color: TRAMO3 },
    { k: 'grupo', nombre: 'Cara inferior y superior con la rejilla', dz: 0, dy: 0, giro: false, rotX: -Math.PI / 2, piezas: [
      { k: 'placa', nombre: 'Cara inferior de la caja', forma: cara, t: e, z: -yt + e / 2, color: GALV },
      { k: 'placa', nombre: 'Cara superior de la caja', forma: cara, hueco: { t: 'rect', w: p.N, h: C }, t: e, z: yt - e / 2, color: GALV },
      { k: 'tubo', nombre: 'Cuello C×D', forma: { t: 'rect', w: p.N, h: C }, pared: 1.5, largo: neck, z: yt + neck / 2, color: GALV },
      { k: 'placa', nombre: 'Marco E×F', forma: { t: 'rect', w: p.EF, h: E }, hueco: { t: 'rect', w, h }, t: 3, z: yt + neck + 1.5, color: ALU },
      { k: 'placa', nombre: 'Rejilla', forma: { t: 'rect', w, h }, agujeros: ag, t: 1.5, z: yt + neck + 1.5, color: ALU },
    ] },
  ], nota: `Terminal con rejilla no comercial (hojas 12B/12C): caja ${p.A} × ${p.B} × ${L} mm (A × B × fondo finales, con chapa de ${e} mm), rejilla de aletas en la cara A × fondo (cuello C × D, marco E × F; aletas como panel perforado) y transformación ${At} × ${Bt} mm en un extremo. Esquemático.` };
}

/** Rejilla Koolair 21SVC sobre conducto circular (hoja 12E): conducto ØD (eje X) con la rejilla L×H de espesor A en su generatriz superior. */
export function escenaKoolair(p: { D: number; L: number; H: number; A: number }): Escena {
  const long = p.L + 200, ALU = '#c9d1d9', f = 10, nx = Math.max(8, Math.round(p.L / 14)), wL = p.L - 2 * f, wH = p.H - 2 * f;
  const ag = Array.from({ length: nx }, (_, i) => ({ x: (i - (nx - 1) / 2) * (wL / nx), y: 0, d: Math.min(wH * 0.6, (wL / nx) * 0.6) }));
  return { piezas: [
    { k: 'secciones', nombre: 'Conducto circular', secs: [{ s: { t: 'circ', d: p.D, cy: 0 }, z: -long / 2 }, { s: { t: 'circ', d: p.D, cy: 0 }, z: long / 2 }], eje: 'x', color: TRAMO3 },
    { k: 'placa', nombre: 'Marco', forma: { t: 'rect', w: p.L, h: p.H }, hueco: { t: 'rect', w: wL, h: wH }, t: p.A, z: p.D / 2 + p.A / 2, color: ALU },
    { k: 'placa', nombre: 'Lamas', forma: { t: 'rect', w: wL, h: wH }, agujeros: ag, t: Math.min(p.A, 6), z: p.D / 2 + p.A / 2, color: ALU },
  ], nota: 'Rejilla de extracción Koolair 21SVC (hoja 12E) sobre conducto circular: marco L × H de espesor A y lamas, esquemático. El conducto se dibuja sin el recorte (L − 5) × (H − 5) y la rejilla sobre la generatriz superior.' };
}

/** Damper (hojas 20F–20K): cuerpo Ød de longitud L entre cordones, con un manguito ondulado de 30 mm a cada lado; los de regulación y estanco llevan la carcasa del mando arriba
 *  (cilindro con brida) y un casquillo abajo. Con envolvente (D), el aislamiento ØD rodea el cuerpo (de Ød a ØD, en contacto con él) en toda la longitud L; los manguitos asoman por los extremos. */
export function escenaDamper(p: { d: number; L: number; D?: number | null; tipo: 'reg' | 'est' | 'anti' | 'regAis' | 'estAis' | 'antiAis' }): Escena {
  const { d, L } = p, a = 30, anti = p.tipo === 'anti' || p.tipo === 'antiAis', yTope = p.D ? p.D / 2 : d / 2;
  const piezas: Pieza[] = [
    { k: 'tubo', nombre: 'Cuerpo del damper', forma: { t: 'circ', d }, pared: 1, largo: L, z: 0, color: GALV },
    { k: 'espiral', nombre: 'Manguito de conducto (extremo 1)', d, pared: 1, largo: a, z: -L / 2 - a / 2, paso: 10, color: GALV },
    { k: 'espiral', nombre: 'Manguito de conducto (extremo 2)', d, pared: 1, largo: a, z: L / 2 + a / 2, paso: 10, color: GALV },
    { k: 'cordon', nombre: 'Cordón de unión (extremo 1)', d: d + 4, z: -L / 2, ancho: 8, color: GALV },
    { k: 'cordon', nombre: 'Cordón de unión (extremo 2)', d: d + 4, z: L / 2, ancho: 8, color: GALV },
    { k: 'placa', nombre: anti ? 'Lámina antirretorno' : 'Lámina del damper', forma: { t: 'circ', d: d - 4 }, t: 1.5, z: 0, color: '#8896a4' },
  ];
  if (p.D) piezas.push({ k: 'tubo', nombre: 'Aislamiento (ØD)', forma: { t: 'circ', d: p.D }, pared: (p.D - d) / 2, largo: L, z: 0, color: '#d9d2b8' });
  if (!anti) {
    const y0 = d / 2 - 2, y1 = p.D ? p.D / 2 + 0.2 * d : d / 2 + 0.43 * d;
    piezas.push({ k: 'cil', nombre: 'Carcasa del mando', d: 0.67 * d, largo: y1 - y0, eje: 'y', c: [0, (y0 + y1) / 2, 0], color: GALV },
      { k: 'cil', nombre: 'Brida de la carcasa', d: 0.85 * d, largo: 4, eje: 'y', c: [0, y1 - 2, 0], tapas: true, color: ACERO });
  }
  piezas.push({ k: 'cil', nombre: 'Casquillo del eje', d: 0.3 * d, largo: 0.14 * d, eje: 'y', c: [0, -(yTope + 0.07 * d - 1), 0], tapas: true, color: ACERO });
  return { piezas, nota: `Damper (hojas 20F–20K): cuerpo de diámetro Ød y longitud L entre cordones, con manguitos ondulados de ${a} mm a cada lado${p.D ? ' y aislamiento ØD en contacto con el cuerpo' : ''}${anti ? '' : ', carcasa del mando con brida (arriba)'} y casquillo del eje (abajo). Las proporciones del mando son aproximadas (tomadas del dibujo, sin cotas).` };
}

/** Diafragma regulador rectangular (hoja 20B-2): placa A × B con abertura C × D centrada. */
export function escenaDiafragma(p: { A: number; B: number; C: number; D: number }): Escena {
  return { piezas: [{ k: 'placa', nombre: 'Diafragma', forma: { t: 'rect', w: p.A, h: p.B }, hueco: { t: 'rect', w: p.C, h: p.D }, t: 3, z: 0, color: ACERO }], nota: 'Diafragma rectangular (hoja 20B): placa A × B (brida del conducto) con la abertura C × D centrada, con A/B = C/D.' };
}

/** Plenum MBB (hojas 22A-1 a 22A-3): caja L × B × H con el cuello de entrada ØDN1 (saliente E) en una cara de extremo y el cuello de salida ØDN2 en la cara inferior, a la distancia D del extremo del cuello de entrada; el cuello de salida sobresale A por debajo (posición externa) o queda A dentro de la caja (interna). */
export function escenaPlenumMBB(p: { dn1: number; dn2: number; D: number; E: number; A: number; L: number; B: number; H: number; externo: boolean }): Escena {
  const { dn1, dn2, D, E, A, L, B, H } = p, yb = -H / 2;
  return { piezas: [
    { k: 'tubo', nombre: 'Cuello de entrada ØDN1', forma: { t: 'circ', d: dn1 }, pared: 1, largo: E + 2, z: E / 2 + 1, color: GALV },
    { k: 'tubo', nombre: 'Caja del plenum', forma: { t: 'rect', w: B, h: H }, pared: 1, largo: L, z: E + L / 2, color: GALV },
    { k: 'placa', nombre: 'Cara de entrada', forma: { t: 'rect', w: B, h: H }, hueco: { t: 'circ', d: dn1 - 2 }, t: 1, z: E + 0.5, color: GALV },
    { k: 'placa', nombre: 'Cara posterior', forma: { t: 'rect', w: B, h: H }, t: 1, z: E + L - 0.5, color: GALV },
    { k: 'cil', nombre: p.externo ? 'Cuello de salida ØDN2 (posición externa)' : 'Cuello de salida ØDN2 (posición interna)', d: dn2, di: dn2 - 2, largo: A + 2, eje: 'y', c: [0, p.externo ? yb - A / 2 + 1 : yb + A / 2 - 1, D], color: ACERO },
  ], nota: `Plenum MBB (det. 22A-1 a 22A-3): caja ${L} × ${B} × ${H} mm, cuello de entrada ØDN1 con saliente E = ${E} mm y cuello de salida ØDN2 a D = ${D} mm del extremo del cuello de entrada, en posición ${p.externo ? 'externa (sobresale' : 'interna (entra'} A = ${A} mm). El saliente del cuello de salida se ha tomado igual a A, y el cuello de entrada centrado en la altura (los dibujos no lo acotan).` };
}

/** Difusor PKA (hoja 22B): marco A×A con cuello ØDN y altura 70 mm. */
export function escenaPKA(p: { dn: number; A: number; U: number }): Escena {
  return { piezas: [
    { k: 'placa', nombre: 'Marco del difusor', forma: { t: 'rect', w: p.A, h: p.A }, hueco: { t: 'circ', d: p.dn - 2 }, t: 3, z: 0, color: '#d5dbe1' },
    { k: 'tubo', nombre: 'Cuello ØDN', forma: { t: 'circ', d: p.dn }, pared: 1, largo: 70, z: 36.5, color: '#9aa7b4' },
    { k: 'placa', nombre: 'Cuerpo U×U', forma: { t: 'rect', w: p.U, h: p.U }, hueco: { t: 'circ', d: p.dn - 2 }, t: 2, z: 38, color: '#b9b2a4' },
  ], nota: 'Difusor PKA (hoja 22B): marco A×A, cuello ØDN de 70 mm y chapa U×U. Lamas, amortiguador DRZ y soportes DKZ no modelados.' };
}
/** Rejilla de retorno GS23-V (hoja 22C): marco A×A, caja B×B de 95 mm y cuello DN. */
export function escenaGS23(p: { dn: number; A: number; B: number }): Escena {
  return { piezas: [
    { k: 'placa', nombre: 'Marco A×A', forma: { t: 'rect', w: p.A, h: p.A }, hueco: { t: 'rect', w: p.B - 20, h: p.B - 20 }, t: 3, z: 0, color: '#d5dbe1' },
    { k: 'tubo', nombre: 'Caja B×B', forma: { t: 'rect', w: p.B, h: p.B }, pared: 1, largo: 95, z: 48.5, color: '#9aa7b4' },
    { k: 'tubo', nombre: 'Cuello DN', forma: { t: 'circ', d: p.dn }, pared: 1, largo: 60, z: 125, color: '#8fb4d9' },
  ], nota: 'Rejilla de retorno GS23-V (hoja 22C): marco A×A (10 mm sobre el falso techo), caja B×B de 95 mm y cuello DN. Esquemático.' };
}

/** Válvula de mariposa con codo soldado (hoja 24A-2): codo de 90° ØExt (radio R) con un tramo vertical que atraviesa la cubierta hasta su brida y, por el otro extremo, un tramo corto hasta la válvula (brida – cuerpo – contrabrida) y el conducto. */
export function escenaCodoValvula(p: { ext: number; e: number; R: number }): Escena {
  const { ext, R } = p, L1 = 220, sp = 60, fl = 12, fo = Math.round(ext * 1.9), cuerpo = 50;
  const xv = -sp; // posición de la cara de la brida de la válvula
  return { piezas: [
    { k: 'gajos', nombre: 'Codo de acero 90° soldado', D: ext, R, Z: 90, n: 10, a: 0, color: ACERO },
    { k: 'cil', nombre: 'Tramo hasta la cubierta', d: ext, di: ext - 2 * p.e, largo: L1, eje: 'z', c: [R, 0, -L1 / 2], color: ACERO },
    { k: 'cil', nombre: 'Brida superior', d: ext + 90, di: ext - 2 * p.e, largo: 10, eje: 'z', c: [R, 0, -L1 - 5], color: PIEZA },
    { k: 'cil', nombre: 'Cubierta o mamparo', d: ext * 3.2, di: ext + 2, largo: 6, eje: 'z', c: [R, 0, -L1 * 0.62], color: ESTRUCTURA },
    { k: 'cil', nombre: 'Tramo hasta la válvula', d: ext, di: ext - 2 * p.e, largo: sp, eje: 'x', c: [-sp / 2, 0, R], color: ACERO },
    { k: 'cil', nombre: 'Brida de la válvula', d: fo, di: ext - 2 * p.e, largo: fl, eje: 'x', c: [xv - fl / 2, 0, R], color: PIEZA },
    { k: 'cil', nombre: 'Cuerpo de la válvula', d: Math.round(ext * 1.25), di: ext - 2 * p.e, largo: cuerpo, eje: 'x', c: [xv - fl - cuerpo / 2, 0, R], color: ACERO },
    { k: 'cil', nombre: 'Contrabrida', d: fo, di: ext - 2 * p.e, largo: fl, eje: 'x', c: [xv - fl - cuerpo - fl / 2, 0, R], color: PIEZA },
    { k: 'cil', nombre: 'Conducto', d: ext, di: ext - 2 * p.e, largo: 150, eje: 'x', c: [xv - 2 * fl - cuerpo - 75, 0, R], color: DUCTO },
  ], nota: 'Válvula de mariposa con codo soldado (det. 24A-2): codo de 90° ØExt con radio R (tabla 24C-2); tramo recto hasta la cubierta con su brida y, por el otro extremo, spool corto hasta la válvula. Longitudes de los tramos y cuerpo de la válvula esquemáticos (el dibujo no tiene cotas).' };
}

/** Válvula de mariposa (hojas 24A/24B): brida y contrabrida de espesor e (taladros n × Ød en ØD1, exterior ØD2) separadas la anchura C del cuerpo. */
export function escenaValvula(p: { nd: number; D1: number; D2: number; d: number; n: number; e: number; C: number }): Escena {
  const od = p.D1 - p.d - 4;
  return { piezas: [
    { k: 'placa', nombre: 'Brida', forma: { t: 'circ', d: p.D2 }, hueco: { t: 'circ', d: p.nd }, agujeros: agujerosCirculo(p.D1, p.n, p.d), t: p.e, z: p.e / 2, color: PIEZA },
    { k: 'tubo', nombre: 'Cuerpo de la válvula (esquemático)', forma: { t: 'circ', d: od }, pared: Math.max(2, (od - p.nd) / 2), largo: p.C, z: p.e + p.C / 2, color: ACERO },
    { k: 'placa', nombre: 'Contrabrida', forma: { t: 'circ', d: p.D2 }, hueco: { t: 'circ', d: p.nd }, agujeros: agujerosCirculo(p.D1, p.n, p.d), t: p.e, z: p.e + p.C + p.e / 2, color: PIEZA },
  ], nota: 'Válvula de mariposa (24A-1): brida y contrabrida de acero (e) separadas la anchura C del cuerpo. Cuerpo, eje y mariposa esquemáticos (solo el cuerpo como tubo).' };
}

/** Rejilla de impulsión rectangular KOOLAIR serie 20/21 (catálogo 20.1, págs. 2–3 y 8): marco exterior (L+28)×(H+28) de 6 mm sobre el paramento, zona de lamas (L−20)×(H−20),
 *  fondo de 33 mm (69 mm con la compuerta 29-O) y, opcional, marco metálico MM. Aletas a 0°, de 14 mm de cuerda cada 20 mm (esquemático: el catálogo no acota las aletas). */
export function escenaRejillaImpulsion(p: { L: number; H: number; aletas: 'H' | 'V'; doble: boolean; acero: boolean; comp: boolean; marco: boolean }): Escena {
  const { L, H } = p, wL = L - 20, wH = H - 20, MAT = p.acero ? '#e8ebee' : '#c9d1d9', GALV = '#b8bfc6', PASO = 20;
  const piezas: Pieza[] = [
    { k: 'placa', nombre: `Marco exterior (L+28)×(H+28) = ${L + 28}×${H + 28}, 6 mm`, forma: { t: 'rect', w: L + 28, h: H + 28 }, hueco: { t: 'rect', w: wL, h: wH }, t: 6, z: 3, color: MAT },
    { k: 'tubo', nombre: 'Cuerpo de la rejilla (L−20)×(H−20), fondo 27 mm', forma: { t: 'rect', w: wL, h: wH }, pared: 1.5, largo: 27, z: 19.5, color: MAT },
  ];
  if (p.marco) piezas.push({ k: 'tubo', nombre: `Marco metálico de montaje MM (hueco ${L}×${H})`, forma: { t: 'rect', w: L, h: H }, pared: 1.5, largo: 27, z: 19.5, color: GALV });
  const bancoH = (z: number, cuerda: number, nombre: string, color: string) => { const n = Math.max(2, Math.floor(wH / PASO)), s = wH / n; for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * s; piezas.push({ k: 'barra', nombre: `${nombre} ${i + 1}`, a: [-wL / 2 + 1, y, z], b: [wL / 2 - 1, y, z], ancho: cuerda, esp: 1.5, color }); } };
  const bancoV = (z: number, cuerda: number, nombre: string, color: string) => { const n = Math.max(2, Math.floor(wL / PASO)), s = wL / n; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * s; piezas.push({ k: 'barra', nombre: `${nombre} ${i + 1}`, a: [x, -wH / 2 + 1, z], b: [x, wH / 2 - 1, z], ancho: cuerda, esp: 1.5, color }); } };
  const [b1, b2] = p.aletas === 'H' ? [bancoH, bancoV] : [bancoV, bancoH];
  b1(13, 14, p.aletas === 'H' ? 'Aleta horizontal' : 'Aleta vertical', MAT);
  if (p.doble) b2(26, 12, p.aletas === 'H' ? 'Aleta vertical (2ª deflexión)' : 'Aleta horizontal (2ª deflexión)', MAT);
  if (p.comp) {
    piezas.push({ k: 'tubo', nombre: 'Compuerta 29-O: bastidor (acero galvanizado)', forma: { t: 'rect', w: wL, h: wH }, pared: 1, largo: 36, z: 51, color: GALV });
    const n = Math.max(2, Math.floor(wH / 28)), s = wH / n;
    for (let i = 0; i < n; i++) piezas.push({ k: 'barra', nombre: `Aleta opuesta ${i + 1}`, a: [-wL / 2 + 1, (i - (n - 1) / 2) * s, 51], b: [wL / 2 - 1, (i - (n - 1) / 2) * s, 51], ancho: 24, esp: 1.2, color: GALV });
  }
  return { piezas, nota: `Rejilla de impulsión KOOLAIR ${p.acero ? '21 (acero)' : '20 (aluminio)'} ${L}×${H} ${p.doble ? 'de doble' : 'de simple'} deflexión: marco exterior (L+28)×(H+28) y 6 mm, zona de lamas (L−20)×(H−20), fondo 33 mm${p.comp ? ' (69 mm con compuerta 29-O)' : ''}. Cotas del catálogo 20.1 (págs. 2 y 8); aletas esquemáticas (a 0°, cuerda 14 mm cada 20 mm).` };
}
