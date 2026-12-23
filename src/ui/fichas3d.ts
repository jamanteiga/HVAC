import { SECCIONES } from './seccionesM6';
import { compatFicha, TIPOS } from '../engine/compat';
import type { TipoId } from '../engine/compat';
import type { CompItem } from '../engine/ductos3dComp';
import type { NivelRueda, SecRueda } from '../engine/ductos3dNodo';
import { numVista } from './numVista';

/** Apartados de «Componentes» que son documentación (notas, series, búsquedas, montajes, materiales) y no una pieza que se coloque. */
const EXCLUIDAS = new Set(['notasGen', 'seriesDN', 'busquedaDN', 'montajeLinea', 'corteTramos', 'conjunto', 'conjMontaje', 'montaje3d', 'soportes', 'sopTipos', 'sopReglas', 'dmpMontaje', 'vmMat', 'jfMat', 'jnMat', 'matNoCom', 'portada']);
export type AccionNodo = 'cont' | 'codo' | 'd45' | 'd90' | 'dcono' | 'trans';
/** Cómo se coloca una ficha en el nodo. */
export type Colocacion =
  | { t: 'linea'; patrones: string[] }                // pieza en línea con la longitud de su ficha (catálogo por tipo de ducto y Ø)
  | { t: 'generica'; largo: number }                  // pieza en línea cuya ficha no da longitud: orientativa y editable
  | { t: 'brida' }                                    // marca en el nodo
  | { t: 'punto'; cat: 'pen' | 'tapa' | 'sonda' }      // a una distancia del inicio del tramo
  | { t: 'accion'; id: AccionNodo; ang?: number };    // se coloca con la operación del nodo (codo, derivación, transición, continuación)

const LINEA: Record<string, string[]> = {
  dmpReg: ['damper:reg'], dmpEst: ['damper:est'], dmpAnti: ['damper:anti'], dmpRegAis: ['damper:regAis'], dmpEstAis: ['damper:estAis'], dmpAntiAis: ['damper:antiAis'],
  vmValvula: ['valvula'], jnFlex: ['junta'], jnMacho: ['junta:macho'], jnHembra: ['junta:hembra'], acopMacho: ['acop:macho'], jfCirc: ['juntaFlex'], jfRect: ['juntaFlex'], jfEstCirc: ['juntaFlex'], jfEstRect: ['juntaFlex'],
  acoplamiento: ['acop', 'acop:hembra'], acopHembra: ['acop:hembra'], taponM: ['tapon:macho'], taponH: ['tapon:hembra'], redHH: ['red:hh:*'], reducciones: ['red:nwt:*'],
};
const CODOS: Record<string, number> = { ce0: 15, ce1: 30, ce2: 45, ce5: 90, cAis15: 15, cAis30: 30, cAis45: 45, cAis60: 60, cAis90: 90, ce3: 60, ce4: 90, cSold45: 45, cSold90: 90 };
export const BRIDAS: Record<string, { tipos: TipoId[]; corto: string }> = {
  brCirc1: { tipos: ['espiro', 'espiroAis'], corto: 'circular tipo 1' }, brCirc2: { tipos: ['estanco'], corto: 'circular tipo 2' }, brCirc4: { tipos: ['espiro', 'espiroAis'], corto: 'circular tipo 4' },
  brRect1: { tipos: ['rect'], corto: 'rectangular tipo 1' }, brRect2: { tipos: ['rectEst'], corto: 'rectangular tipo 2' }, brRect3: { tipos: ['rect', 'rectEst'], corto: 'rectangular tipo 3' },
  brRect4: { tipos: ['rect'], corto: 'rectangular tipo 4' }, brRect6: { tipos: ['rect', 'rectEst'], corto: 'rectangular tipo 6' },
};
const PUNTO_TOP: Record<string, 'pen' | 'tapa' | 'sonda'> = { penetraciones: 'pen', penCF: 'pen', pasamuros: 'pen', tapas: 'tapa', sondas: 'sonda' };
const LARGO_ORIENT = 300;

export interface NodoFicha { sub: string; titulo: string; num: string; top: string; hijos: NodoFicha[]; col: Colocacion | null }
export function colocacionDe(sub: string, top: string): Colocacion | null {
  if (EXCLUIDAS.has(sub)) return null;
  if (BRIDAS[sub]) return { t: 'brida' };
  if (LINEA[sub]) return { t: 'linea', patrones: LINEA[sub] };
  if (PUNTO_TOP[top]) return { t: 'punto', cat: PUNTO_TOP[top] };
  if (top === 'codos') return { t: 'accion', id: 'codo', ang: CODOS[sub] };
  if (top === 'derivaciones') return { t: 'accion', id: sub === 'deriv45' ? 'd45' : sub === 'derivCon' ? 'dcono' : 'd90' };
  if (top === 'transiciones') return { t: 'accion', id: 'trans' };
  if (top === 'conductos') return { t: 'accion', id: 'cont' };
  return { t: 'generica', largo: LARGO_ORIENT };
}
/** Árbol del apartado «Componentes» (el del menú), sin las páginas de documentación. */
export function arbolFichas(): NodoFicha[] {
  const tops: NodoFicha[] = [];
  for (const x of SECCIONES) {
    if (x.nivel === 0) { if (!EXCLUIDAS.has(x.sub) || x.conHijos) tops.push({ sub: x.sub, titulo: x.titulo, num: x.num, top: x.sub, hijos: [], col: x.conHijos ? null : colocacionDe(x.sub, x.sub) }); }
    else { const t = tops[tops.length - 1]; if (t && !EXCLUIDAS.has(x.sub)) t.hijos.push({ sub: x.sub, titulo: x.titulo, num: x.num, top: t.sub, hijos: [], col: colocacionDe(x.sub, t.sub) }); }
  }
  return tops.filter(t => t.hijos.length || t.col);
}
const casa = (c: string, p: string) => (p.endsWith(':*') ? c.startsWith(p.slice(0, -1)) : c === p);
/** Piezas del catálogo (por tipo de ducto y Ø) que corresponden a una ficha en línea. */
export const itemsDeFicha = (col: Extract<Colocacion, { t: 'linea' }>, cat: CompItem[]) => cat.filter(i => col.patrones.some(p => casa(i.clave, p)));
export interface EstadoFicha { ok: boolean; motivo: string | null; aviso: string | null }
/** ¿Se puede colocar esta ficha en el tramo (tipo de ducto y Ø)? Usa la matriz de compatibilidad del apartado «Componentes». */
/** Forma de ducto a la que sirve una ficha (por su título): circular, rectangular, oval o cualquiera. Las piezas que cambian de sección (transiciones) se validan aparte. */
export type FormaFicha = 'circ' | 'rect' | 'oval' | 'cualquiera';
export function formaFicha(n: NodoFicha): FormaFicha {
  const t = n.titulo.toLowerCase();
  if (/\(conducto circular\)/.test(t)) return 'circ';
  if (/derivaciones sobre conducto|rectangular y circular|circular y rectangular|transici|montaje de|penetraci|pasamuros|spool|compensaci|difusor|plenum|rejilla|diafragma|doble radio|tapas? de inspecci[oó]n|tapa de inspecci[oó]n/.test(t) && !/irrd-3pl circular/.test(t)) return 'cualquiera';
  if (/oval/.test(t)) return 'oval';
  if (/rectangular|\(2f|metu|codos rectangulares/.test(t)) return 'rect';
  if (/circular|espiro|gajos|c[oó]nica|soldable|codo aislado|conducto estanco al agua|comerciales de 90|macho|hembra|manguito|abrazadera|unión bridada con conducto fabricado|acoplamiento/.test(t)) return 'circ';
  return 'cualquiera';
}
export function estadoFicha(n: NodoFicha, tipo: TipoId, dn: number | null, cat: CompItem[]): EstadoFicha {
  const col = n.col; if (!col) return { ok: false, motivo: null, aviso: null };
  const nombreTipo = TIPOS.find(t => t.id === tipo)?.nombre.toLowerCase() ?? '';
  const ff = formaFicha(n), tCirc = TIPOS.find(t => t.id === tipo)?.circ ?? true;
  if (ff === 'circ' && !tCirc) return { ok: false, motivo: `Es para ducto circular; este tramo es ${tipo === 'oval' ? 'oval' : 'rectangular'}`, aviso: null };
  if (ff === 'rect' && (tCirc || tipo === 'oval')) return { ok: false, motivo: `Es para ducto rectangular; este tramo es ${tCirc ? 'circular' : 'oval'}`, aviso: null };
  if (ff === 'oval' && tipo !== 'oval') return { ok: false, motivo: `Es para ducto oval; este tramo es ${tCirc ? 'circular' : 'rectangular'}`, aviso: null };
  if (col.t === 'brida') return BRIDAS[n.sub].tipos.includes(tipo) ? { ok: true, motivo: null, aviso: null } : { ok: false, motivo: `Esta brida no es para ${nombreTipo}`, aviso: null };
  if (col.t === 'linea') return itemsDeFicha(col, cat).length ? { ok: true, motivo: null, aviso: null } : { ok: false, motivo: `No existe para ${nombreTipo}${dn ? ` o Ø${dn}` : ''}`, aviso: null };
  const c = compatFicha(n.top, tipo, dn); if (!c) return { ok: true, motivo: null, aviso: null };
  if (c.estado === 'no' || c.estado === 'sinDN') return { ok: false, motivo: c.texto, aviso: null };
  return { ok: true, motivo: null, aviso: c.estado === 'parcial' ? `Cobertura parcial: ${c.texto}` : null };
}
/** Pieza genérica en línea para una ficha cuya longitud no sale de la ficha. */
export const itemGenerico = (n: NodoFicha, largo: number): CompItem => ({ clave: `gen:${n.sub}`, kind: 'generico', familia: n.top, nombre: n.titulo, detalle: 'longitud orientativa', largo, dSal: null, ficha: n.top, copic: '', masa: null, avisos: [], cierra: false });

/** Rueda «Componentes»: todas las fichas del apartado (por categorías), con las que no valen para este tramo apagadas y su motivo. */
export function nivelComponentes(tipo: TipoId, dn: number | null, cat: CompItem[], extra: NodoFicha[] = []): NivelRueda {
  const MAX = 8, corto = (t: string, n = 19) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const reparte = (n: number) => Array.from({ length: n }, (_, i) => ({ ang: ((90 - (i * 360) / n) % 360 + 360) % 360, w: Math.min(120, 360 / n - 4) }));
  const anillo = (titulo: string, items: Omit<SecRueda, 'ang' | 'w'>[]): NivelRueda => {
    if (items.length <= MAX) return { titulo, sec: items.map((it, i) => ({ ...it, ...reparte(items.length)[i] })) };
    const resto = items.slice(MAX - 1), prim = items.slice(0, MAX - 1);
    return anillo(titulo, [...prim, { id: `mas-${titulo}-${MAX}-${items.length}`, label: 'Más…', sub: `${resto.length} más`, motivo: null, hijos: anillo(titulo, resto) }]);
  };
  const hoja = (n: NodoFicha): Omit<SecRueda, 'ang' | 'w'> => { const e = estadoFicha(n, tipo, dn, cat); return { id: `f-${n.sub}`, label: corto(n.titulo), sub: numVista(n.num), motivo: e.ok ? null : (e.motivo ?? 'No se puede colocar aquí'), accion: { id: 'ficha', clave: n.sub } }; };
  const cats = [...arbolFichas(), ...(extra.length ? [{ sub: 'propios', titulo: 'Biblioteca propia', num: '', top: 'propios', hijos: extra, col: null } as NodoFicha] : [])].map(t => {
    if (!t.hijos.length) return hoja(t);
    const hs = t.hijos.map(hoja), todas = hs.every(h => h.motivo);
    return { id: `c-${t.sub}`, label: corto(t.titulo), sub: numVista(t.num), motivo: todas ? 'Ninguna vale para este tramo' : null, hijos: anillo(t.titulo, hs) } as Omit<SecRueda, 'ang' | 'w'>;
  });
  return anillo('Componentes', cats);
}
