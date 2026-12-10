import { ESPIRO_DIAMETROS, ESPIRO_AIS_DN, ESPIRO_AC_DN, DUCTO_ESTANCO_DN, NWT_DN, CODO_AIS_DN, CODO_SOLD_DN, CODOS_ACERO_DN, DERIV90_D1, REDUC_HH_D1, ACOP_MACHO_DN, ACOP_HEMBRA_DN, TAPON_MACHO_DN, JUNTA_DN, DAMPER_DN, VALVULA_ND, ESPIRO_COPIC, ESPIRO_AIS, JUNTA_ESPIRO, damper, bridaRectangularTipo1, bridaRectangularTipo2, type DamperTipo } from './components';

/** Matriz de compatibilidad entre tipos de ducto y componentes del módulo 6 (lectura de las fichas actuales). */
export type TipoId = 'espiro' | 'espiroAis' | 'espiroAc' | 'estanco' | 'rect' | 'rectEst' | 'oval';
export const TIPOS: { id: TipoId; nombre: string; circ: boolean }[] = [
  { id: 'espiro', nombre: 'Circular espiro no estanco', circ: true }, { id: 'espiroAis', nombre: 'Circular espiro aislado', circ: true },
  { id: 'espiroAc', nombre: 'Circular espiro acústico', circ: true }, { id: 'estanco', nombre: 'Circular estanco al agua', circ: true },
  { id: 'rect', nombre: 'Rectangular no estanco', circ: false }, { id: 'rectEst', nombre: 'Rectangular estanco', circ: false }, { id: 'oval', nombre: 'Oval', circ: false },
];
export type Estado = 'si' | 'parcial' | 'no';
export type CompId = 'conducto' | 'codos' | 'derivaciones' | 'reducciones' | 'acoplamientos' | 'tapones' | 'juntas' | 'juntasFlex' | 'bridas' | 'dampers' | 'valvulas' | 'tapas' | 'penetraciones' | 'penCF' | 'aisClaseA' | 'soportes' | 'emcFiltro' | 'terminales';
type Cel = [Estado, string];
const S = (t: string): Cel => ['si', t], P = (t: string): Cel => ['parcial', t], N = (t = 'sin ficha'): Cel => ['no', t];
export interface Comp { id: CompId; nombre: string; sub: string; celdas: Record<TipoId, Cel>; dn?: Partial<Record<TipoId, number[]>> }
const uni = (...a: number[][]) => [...new Set(a.flat())].sort((x, y) => x - y);
export const COMPONENTES: Comp[] = [
  { id: 'conducto', nombre: 'Conducto base', sub: 'conductos', celdas: { espiro: S('4A-2'), espiroAis: S('4S-1'), espiroAc: S('4T-1'), estanco: S('4U-2'), rect: S('chapa 1A-1'), rectEst: S('chapa 1A-1 (estanco)'), oval: P('tabla de ovales provisional') }, dn: { espiro: ESPIRO_DIAMETROS, espiroAis: ESPIRO_AIS_DN, espiroAc: ESPIRO_AC_DN, estanco: DUCTO_ESTANCO_DN } },
  { id: 'codos', nombre: 'Codos', sub: 'codos', celdas: { espiro: S('4D-1…4D-6'), espiroAis: S('aislados 15–90°'), espiroAc: N(), estanco: S('soldables 45/90°'), rect: S('rectangulares 1E, doble radio'), rectEst: P('sin ficha específica estanca'), oval: N() }, dn: { espiro: uni(NWT_DN, CODOS_ACERO_DN), espiroAis: CODO_AIS_DN, estanco: CODO_SOLD_DN } },
  { id: 'derivaciones', nombre: 'Derivaciones', sub: 'derivaciones', celdas: { espiro: S('45°, 90° (4H), cónica'), espiroAis: S('90° aislada (4I)'), espiroAc: N(), estanco: N(), rect: S('sobre conducto'), rectEst: N(), oval: N() }, dn: { espiro: uni(DERIV90_D1, NWT_DN) } },
  { id: 'reducciones', nombre: 'Reducciones / transiciones', sub: 'reducciones', celdas: { espiro: S('reducción no estanca'), espiroAis: S('reducción HH aislada'), espiroAc: N(), estanco: N(), rect: S('transición rect. y circ.-rect.'), rectEst: N(), oval: N() }, dn: { espiroAis: REDUC_HH_D1 } },
  { id: 'acoplamientos', nombre: 'Acoplamientos', sub: 'acoplamientos', celdas: { espiro: S('6.1.3'), espiroAis: S('macho / hembra'), espiroAc: N(), estanco: N('va con brida tipo 2'), rect: S('acoplamiento 2F-2'), rectEst: N(), oval: N() }, dn: { espiroAis: uni(ACOP_MACHO_DN, ACOP_HEMBRA_DN) } },
  { id: 'tapones', nombre: 'Tapones', sub: 'tapones', celdas: { espiro: N('solo existe aislado'), espiroAis: S('macho / hembra'), espiroAc: N(), estanco: N(), rect: N(), rectEst: N(), oval: N() }, dn: { espiroAis: TAPON_MACHO_DN } },
  { id: 'juntas', nombre: 'Juntas no acústicas (2D/2F/2G)', sub: 'juntas', celdas: { espiro: S('flex / macho / hembra'), espiroAis: P('sin ficha propia'), espiroAc: N(), estanco: N(), rect: S('bridada, acoplamiento, soldada, manguito, METU'), rectEst: P('bridada'), oval: N() }, dn: { espiro: JUNTA_DN } },
  { id: 'juntasFlex', nombre: 'Junta flexible (13A–13D)', sub: 'juntasFlex', celdas: { espiro: S('13A'), espiroAis: P('sin ficha propia'), espiroAc: N(), estanco: S('13C'), rect: S('13B'), rectEst: S('13D'), oval: N() } },
  { id: 'bridas', nombre: 'Brida (hojas 6A/7A)', sub: 'bridas', celdas: { espiro: S('circ. tipo 1 (+5 mm espiro) o tipo 4'), espiroAis: P('sin ficha sobre ØD aislado'), espiroAc: N(), estanco: S('circ. tipo 2'), rect: S('rect. tipo 1 (no estanco–estanco)'), rectEst: S('rect. tipo 2'), oval: N('sin hoja de brida') } },
  { id: 'dampers', nombre: 'Dampers (hoja 20)', sub: 'dampers', celdas: { espiro: S('reg. / estanco / antirretorno'), espiroAis: S('versiones aisladas'), espiroAc: N(), estanco: P('damper estanco (helicoidal)'), rect: P('solo diafragma 20B'), rectEst: N(), oval: N() }, dn: { espiro: DAMPER_DN, espiroAis: DAMPER_DN, estanco: DAMPER_DN } },
  { id: 'valvulas', nombre: 'Válvula de mariposa (24)', sub: 'valvulas', celdas: { espiro: S('ND 80–800'), espiroAis: N(), espiroAc: N(), estanco: N(), rect: N(), rectEst: N(), oval: N() }, dn: { espiro: VALVULA_ND } },
  { id: 'tapas', nombre: 'Tapas de acceso / inspección', sub: 'tapas', celdas: { espiro: S('14K, 14D/E, 27C'), espiroAis: S('IRRD 27C, IRD 27B'), espiroAc: N(), estanco: S('14A'), rect: S('14J, 27A/B, 14D/E'), rectEst: S('14A / 14B'), oval: S('14J') } },
  { id: 'penetraciones', nombre: 'Penetraciones (tipos 1–5)', sub: 'penetraciones', celdas: { espiro: S('espirotubo'), espiroAis: S('espiro aislado'), espiroAc: N(), estanco: P('circular genérico'), rect: S('rectangular'), rectEst: S('rectangular'), oval: S('oval') } },
  { id: 'penCF', nombre: 'Penetración cortafuegos (29)', sub: 'penCF', celdas: { espiro: S('circular'), espiroAis: P('sin ficha propia'), espiroAc: N(), estanco: S('circular'), rect: S('rectangular'), rectEst: S('rectangular'), oval: N() } },
  { id: 'aisClaseA', nombre: 'Aislamiento clase A (23)', sub: 'aisClaseA', celdas: { espiro: P('solo A×B'), espiroAis: P('solo A×B'), espiroAc: N(), estanco: P('solo A×B'), rect: S('23A'), rectEst: S('23A'), oval: S('nota 23A-2') } },
  { id: 'soportes', nombre: 'Soportes (17)', sub: 'soportes', celdas: { espiro: S('17U–17Z'), espiroAis: S('17U–17Z'), espiroAc: S('17U–17Z'), estanco: S('17U–17Z'), rect: S('17U–17Z'), rectEst: S('17U–17Z'), oval: N() } },
  { id: 'emcFiltro', nombre: 'Filtro EMC (28)', sub: 'emcFiltro', celdas: { espiro: S('circular'), espiroAis: P('sin ficha propia'), espiroAc: N(), estanco: P('sin ficha propia'), rect: S('rectangular'), rectEst: P('sin ficha propia'), oval: N() } },
  { id: 'terminales', nombre: 'Terminales y mallas', sub: 'terminales', celdas: { espiro: S('JA, bellmouth, ILKNF/ILRNU/ESNU, mallas'), espiroAis: P('sin ficha propia'), espiroAc: N(), estanco: N(), rect: S('JA rect., bellmouth rect., mallas'), rectEst: N(), oval: N() } },
];
export type EstadoDN = Estado | 'sinDN';
export interface Disp { comp: Comp; estado: EstadoDN; texto: string; serie?: number[] }
/** Componentes disponibles para un tipo de ducto (y un ØDN, si es circular). */
export function disponibles(tipo: TipoId, dn?: number | null): Disp[] {
  return COMPONENTES.map(comp => {
    const [e, t] = comp.celdas[tipo], serie = comp.dn?.[tipo];
    if (e !== 'no' && dn != null && serie && !serie.includes(dn)) return { comp, estado: 'sinDN' as const, texto: `${t} · no existe para Ø${dn} (más próximo: Ø${serie.reduce((a, b) => (Math.abs(b - dn) < Math.abs(a - dn) ? b : a))})`, serie };
    return { comp, estado: e, texto: t, serie };
  });
}

/** Uniones entre tipos de ducto: [estado, elemento]. */
const U: Record<string, Cel> = {
  '0-0': S('acoplamiento 6.1.3, junta 2D, junta flexible 13A, brida circ. 1/4'), '0-1': N(), '0-2': N(), '0-3': N('la brida circ. tipo 1 es solo no estanca y la tipo 2 solo estanco–estanco'),
  '0-4': S('transición circ.-rect.'), '0-5': P('transición sin versión estanca'), '0-6': N(),
  '1-1': S('acoplamiento macho + hembra aislados'), '1-2': N(), '1-3': N(), '1-4': P('transición, sin detalle aislado'), '1-5': N(), '1-6': N(),
  '2-2': N('sin acoplamiento ni tapón acústico'), '2-3': N(), '2-4': N(), '2-5': N(), '2-6': N(),
  '3-3': S('brida circ. tipo 2, soldadura a tope'), '3-4': N(), '3-5': P('transición sin versión estanca'), '3-6': N(),
  '4-4': S('bridada 2F-1, acoplamiento 2F-2, soldada, manguito, METU 2G'), '4-5': S('brida rect. tipo 1 (no estanco–estanco)'), '4-6': N(),
  '5-5': S('brida rect. tipo 2'), '5-6': N(), '6-6': N('sin brida ni junta para oval'),
};
export function unionEntre(a: TipoId, b: TipoId): Cel {
  const i = TIPOS.findIndex(t => t.id === a), j = TIPOS.findIndex(t => t.id === b);
  return U[`${Math.min(i, j)}-${Math.max(i, j)}`] ?? N();
}

// ───────────────── Montaje de línea ─────────────────
export type KindEl = 'ducto' | 'codo' | 'derivacion' | 'reduccion' | 'transicion' | 'acoplamiento' | 'tapon' | 'junta' | 'juntaFlex' | 'brida' | 'damper' | 'valvula' | 'terminal';
export const KINDS: { id: KindEl; nombre: string; comp: CompId; largo: number }[] = [
  { id: 'ducto', nombre: 'Tramo de ducto', comp: 'conducto', largo: 1000 }, { id: 'codo', nombre: 'Codo', comp: 'codos', largo: 300 },
  { id: 'derivacion', nombre: 'Derivación', comp: 'derivaciones', largo: 400 }, { id: 'reduccion', nombre: 'Reducción', comp: 'reducciones', largo: 300 },
  { id: 'transicion', nombre: 'Transición circular ↔ rectangular', comp: 'reducciones', largo: 400 }, { id: 'acoplamiento', nombre: 'Acoplamiento', comp: 'acoplamientos', largo: 100 },
  { id: 'tapon', nombre: 'Tapón', comp: 'tapones', largo: 80 }, { id: 'junta', nombre: 'Junta (2D / 2F)', comp: 'juntas', largo: 100 },
  { id: 'juntaFlex', nombre: 'Junta flexible (13)', comp: 'juntasFlex', largo: 150 }, { id: 'brida', nombre: 'Brida', comp: 'bridas', largo: 6 },
  { id: 'damper', nombre: 'Damper', comp: 'dampers', largo: 300 }, { id: 'valvula', nombre: 'Válvula de mariposa', comp: 'valvulas', largo: 150 },
  { id: 'terminal', nombre: 'Terminal', comp: 'terminales', largo: 200 },
];
export type Dim = { t: 'circ'; d: number } | { t: 'rect'; a: number; b: number };
export function parseDim(s: string): Dim | null {
  const t = (s ?? '').trim().replace(',', '.'); if (!t) return null;
  const m = /^(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)$/i.exec(t);
  if (m) return { t: 'rect', a: Number(m[1]), b: Number(m[2]) };
  const n = Number(t.replace(/^[Øø]/, '')); return Number.isFinite(n) && n > 0 ? { t: 'circ', d: n } : null;
}
const igual = (a: Dim, b: Dim) => (a.t === 'circ' && b.t === 'circ' ? a.d === b.d : a.t === 'rect' && b.t === 'rect' ? (a.a === b.a && a.b === b.b) : false);
export const dimTxt = (d: Dim | null) => (d == null ? '' : d.t === 'circ' ? `Ø${d.d}` : `${d.a}×${d.b}`);
export interface ElLinea { kind: KindEl; dim: string; dim2: string; largo?: number }
export interface ResEl { n: number; kind: KindEl; nombre: string; entrada: Dim | null; salida: Dim | null; tipo: TipoId; avisos: string[]; copic: string; masa: number | null; ficha: string; largo: number }
export interface ResLinea { filas: ResEl[]; masaTotal: number; conMasa: number; avisos: number }
/** Tipo de ducto efectivo según la forma de la sección actual. */
export function tipoEfectivo(base: TipoId, d: Dim | null): TipoId {
  if (!d) return base;
  if (d.t === 'rect') return base === 'oval' ? 'oval' : base === 'estanco' || base === 'rectEst' ? 'rectEst' : 'rect';
  return base === 'rect' || base === 'rectEst' || base === 'oval' ? 'espiro' : base;
}
const DAMPER_POR_TIPO: Partial<Record<TipoId, DamperTipo>> = { espiro: 'reg', espiroAis: 'regAis', estanco: 'est', espiroAc: 'reg' };
export function validarLinea(base: TipoId, els: ElLinea[]): ResLinea {
  const filas: ResEl[] = []; let prevSal: Dim | null = null; let masaTotal = 0, conMasa = 0, avisos = 0;
  els.forEach((e, i) => {
    const k = KINDS.find(x => x.id === e.kind)!, entrada = parseDim(e.dim) ?? prevSal, esCambio = e.kind === 'reduccion' || e.kind === 'transicion';
    const salida = esCambio ? parseDim(e.dim2) : entrada;
    const tipo = tipoEfectivo(base, entrada), av: string[] = [];
    const comp = COMPONENTES.find(c => c.id === k.comp)!; const [est, txt] = comp.celdas[tipo];
    if (!entrada) av.push('Indica la dimensión de entrada (Ø o A×B).');
    if (est === 'no') av.push(`No hay ficha de ${k.nombre.toLowerCase()} para ${TIPOS.find(t => t.id === tipo)!.nombre.toLowerCase()} (${txt}).`);
    if (est === 'parcial') av.push(`Cobertura parcial: ${txt}.`);
    const serie = comp.dn?.[tipo];
    if (est !== 'no' && entrada?.t === 'circ' && serie && !serie.includes(entrada.d)) av.push(`Ø${entrada.d} no está en la serie de ${comp.nombre.toLowerCase()}: ${serie.join(', ')}.`);
    if (esCambio && !salida) av.push('Indica la dimensión de salida.');
    if (e.kind === 'transicion' && entrada && salida && entrada.t === salida.t) av.push('Una transición debe cambiar de forma (circular ↔ rectangular).');
    if (e.kind === 'reduccion' && entrada && salida && entrada.t !== salida.t) av.push('Una reducción mantiene la forma; usa «Transición» para cambiar de circular a rectangular.');
    if (prevSal && parseDim(e.dim) && !igual(prevSal, parseDim(e.dim)!)) av.push(`La entrada (${dimTxt(parseDim(e.dim))}) no coincide con la salida del elemento anterior (${dimTxt(prevSal)}).`);
    if (prevSal && entrada && i > 0) { const tp = tipoEfectivo(base, prevSal); if (tp !== tipo) { const [u, ut] = unionEntre(tp, tipo); if (u === 'no') av.push(`No hay unión definida entre ${TIPOS.find(t => t.id === tp)!.nombre.toLowerCase()} y ${TIPOS.find(t => t.id === tipo)!.nombre.toLowerCase()} (${ut}).`); } }
    if ((e.kind === 'tapon' || e.kind === 'terminal') && i < els.length - 1) av.push(`${e.kind === 'tapon' ? 'Un tapón' : 'Un terminal'} cierra la línea: no debería haber elementos después.`);
    // COPIC y masa donde las tablas los dan
    let copic = '', masa: number | null = null; const d = entrada?.t === 'circ' ? entrada.d : null;
    if (d != null) {
      if (e.kind === 'ducto' && tipo === 'espiro') copic = ESPIRO_COPIC[d] ?? '';
      if (e.kind === 'ducto' && tipo === 'espiroAis') copic = String(ESPIRO_AIS.find(r => r[0] === d)?.[3] ?? '');
      if (e.kind === 'junta' && tipo === 'espiro') copic = JUNTA_ESPIRO[d] ?? '';
      if (e.kind === 'damper') { const dt = DAMPER_POR_TIPO[tipo]; const r = dt ? damper(dt, d) : null; if (r) { copic = String(r.copic); masa = r.m; } }
    }
    if (e.kind === 'brida' && entrada?.t === 'rect' && (tipo === 'rect' || tipo === 'rectEst')) { const r = (tipo === 'rectEst' ? bridaRectangularTipo2 : bridaRectangularTipo1)({ alto: entrada.b, ancho: entrada.a, f1: 35, f2: 35 }); copic = r.copic; }
    if (masa != null) { masaTotal += masa; conMasa++; }
    avisos += av.length;
    filas.push({ n: i + 1, kind: e.kind, nombre: k.nombre, entrada, salida, tipo, avisos: av, copic, masa, ficha: comp.sub, largo: e.largo ?? k.largo });
    prevSal = salida;
  });
  return { filas, masaTotal, conMasa, avisos };
}

/** Apartado de primer nivel del módulo 6 → componente de la matriz de compatibilidad (los que no figuran no se comprueban). */
const SUB_A_COMP: Record<string, string> = { reduccionesP: 'reducciones', transiciones: 'reducciones' };
export function compDeSub(subPrimerNivel: string): Comp | null {
  const id = SUB_A_COMP[subPrimerNivel] ?? subPrimerNivel;
  return COMPONENTES.find(c => c.sub === id) ?? null;
}
export interface ResCompat { estado: Estado | 'sinDN'; texto: string; serie?: number[]; comp: Comp; tipo: TipoId }
/** ¿Existe este componente para el tipo de ducto de trabajo (y su ØDN, si es circular)? */
export function compatFicha(subPrimerNivel: string, tipo: TipoId, dn?: number | null): ResCompat | null {
  const comp = compDeSub(subPrimerNivel); if (!comp) return null;
  const d = disponibles(tipo, dn).find(x => x.comp.id === comp.id)!;
  return { estado: d.estado, texto: d.texto, serie: d.serie, comp, tipo };
}

/** Lista de materiales de una línea validada: agrupa por elemento y dimensión (sin códigos COPIC). */
export interface LineaBom { nombre: string; dim: string; cantidad: number; longitud: number | null; masa: number | null }
export function bomLinea(filas: ResEl[]): LineaBom[] {
  const m = new Map<string, LineaBom>();
  for (const f of filas) {
    const dim = f.salida && f.entrada && JSON.stringify(f.entrada) !== JSON.stringify(f.salida) ? `${dimTxt(f.entrada)} → ${dimTxt(f.salida)}` : dimTxt(f.entrada);
    const k = `${f.nombre}|${dim}`; const x = m.get(k) ?? { nombre: f.nombre, dim, cantidad: 0, longitud: null, masa: null };
    x.cantidad++; if (f.kind === 'ducto') x.longitud = (x.longitud ?? 0) + f.largo; if (f.masa != null) x.masa = (x.masa ?? 0) + f.masa; m.set(k, x);
  }
  return [...m.values()];
}
