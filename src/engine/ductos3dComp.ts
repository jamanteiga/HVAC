import { DuctRow } from './types';
import { ESPIRO_DIAMETROS, ESPIRO_AIS_DN, ESPIRO_AC_DN, DUCTO_ESTANCO_DN, DAMPER, damper, DamperTipo, VALVULA_MAR, REDUC_HH, reduccionHH, reduccionNWT, NWT_DN, TAPON_MACHO, ACOP_HEMBRA, ACOP_MACHO, ACOPLAMIENTO_A, JUNTA_DN } from './components';
import { KINDS, KindEl, TipoId, validarLinea, COMPONENTES } from './compat';
import { tipoBaseDeFila } from './componentesLinea';

/**
 * Componentes del módulo «Componentes» (apartado 7 del menú) que se pueden poner al final de un tramo de Ductos 3D.
 * Cada uno entra como una pieza más de la línea (continuación del tramo) con la longitud de su ficha y las medidas del ducto.
 * Reutiliza la matriz de compatibilidad y la validación de «Montaje de una línea completa».
 */
export interface CompItem {
  clave: string; kind: KindEl | 'generico'; familia: string; nombre: string; detalle: string;
  /** longitud de la pieza en la línea (mm) */ largo: number;
  /** Ø de salida si la pieza cambia de diámetro (reducciones) */ dSal: number | null;
  ficha: string; copic: string; masa: number | null; avisos: string[]; cierra: boolean;
}
/** Dato que se guarda en la fila: lo justo para dibujarla, listarla y volver a su ficha. */
export interface CompFila { kind: KindEl | 'generico'; nombre: string; ficha: string; copic?: string; masa?: number | null }

export const FAMILIAS_COMP: { id: string; nombre: string; kinds: KindEl[] }[] = [
  { id: 'dampers', nombre: 'Dampers', kinds: ['damper'] }, { id: 'valvulas', nombre: 'Válvulas de mariposa', kinds: ['valvula'] },
  { id: 'juntas', nombre: 'Juntas y acoplamientos', kinds: ['junta', 'juntaFlex', 'acoplamiento'] }, { id: 'reducciones', nombre: 'Reducciones', kinds: ['reduccion'] },
  { id: 'tapones', nombre: 'Tapones', kinds: ['tapon'] },
];
const familiaDe = (k: KindEl) => FAMILIAS_COMP.find(f => f.kinds.includes(k))?.nombre ?? '';
const largoBase = (k: KindEl) => KINDS.find(x => x.id === k)!.largo;
const DAMPERS_TIPO: Partial<Record<TipoId, DamperTipo[]>> = { espiro: ['reg', 'est', 'anti'], espiroAis: ['regAis', 'estAis', 'antiAis'], espiroAc: ['reg'], estanco: ['est'] };

/** Diámetro nominal del tramo (circular) o null. */
export const diamDeFila = (r: DuctRow): number | null => {
  if (r.forma === 'Rectangular' || r.forma === 'Oval') return null; const d = r.fDiam ?? r.eDiam; return d != null && d > 0 ? d : null;
};

/** Piezas para tramos rectangulares / ovales o circulares con un Ø fuera de las series de las fichas: la matriz de compatibilidad dice si existe la pieza para ese tipo de ducto,
 *  pero no hay dimensiones por Ø, así que entra con la longitud base del tipo de pieza (orientativa, editable) y un aviso. */
function catalogoGenerico(r: DuctRow, tipo: TipoId, d: number | null): CompItem[] {
  const out: CompItem[] = [], motivo = d == null ? 'sin tabla de longitudes para ducto rectangular/oval: longitud orientativa' : `Ø${d} fuera de las series de la ficha: longitud orientativa`;
  const add = (clave: string, kind: KindEl, nombre: string, familia: string) => {
    const k = KINDS.find(x => x.id === kind)!, celda = COMPONENTES.find(c => c.id === k.comp)?.celdas[tipo]; if (!celda || celda[0] === 'no') return;
    out.push({ clave, kind, familia, nombre, detalle: `L ${k.largo} (orientativa)`, largo: k.largo, dSal: null, ficha: celda[1], copic: '', masa: null, avisos: [motivo, ...(celda[0] === 'parcial' ? [`Cobertura parcial: ${celda[1]}`] : [])], cierra: kind === 'tapon' });
  };
  for (const dt of DAMPERS_TIPO[tipo] ?? []) add(`damper:${dt}`, 'damper', DAMPER[dt].nombre, 'Dampers');
  // la válvula de mariposa solo existe en su serie de ND: no se ofrece con otro Ø
  add('junta', 'junta', d == null ? 'Junta rectangular no acústica' : 'Junta circular no acústica', 'Juntas y acoplamientos');
  if (d != null) { add('junta:macho', 'junta', 'Junta circular macho (male socket)', 'Juntas y acoplamientos'); add('junta:hembra', 'junta', 'Junta circular hembra (female socket)', 'Juntas y acoplamientos'); }
  if (d != null && tipo === 'espiroAis') add('acop:macho', 'acoplamiento', 'Acoplamiento macho aislado', 'Juntas y acoplamientos');
  add('juntaFlex', 'juntaFlex', 'Junta flexible', 'Juntas y acoplamientos'); add('acop', 'acoplamiento', 'Acoplamiento', 'Juntas y acoplamientos');
  if (tipo === 'espiroAis') { add('tapon:macho', 'tapon', 'Tapón macho aislado', 'Tapones'); add('tapon:hembra', 'tapon', 'Tapón hembra aislado', 'Tapones'); }
  return out;
}

/** Componentes que existen para el tipo de ducto y el Ø del tramo (los que no hay ficha para él no se ofrecen). */
export function catalogoComp(r: DuctRow): CompItem[] {
  const tipo = tipoBaseDeFila(r), d = diamDeFila(r), out: CompItem[] = [];
  if (d == null || ![...ESPIRO_DIAMETROS, ...ESPIRO_AIS_DN, ...ESPIRO_AC_DN, ...DUCTO_ESTANCO_DN].includes(d)) return catalogoGenerico(r, tipo, d);   // sin Ø de la serie: piezas con longitud orientativa
  const dim = String(d);
  const add = (clave: string, kind: KindEl, nombre: string, detalle: string, largo: number, dSal: number | null = null) => {
    const v = validarLinea(tipo, [{ kind, dim, dim2: dSal != null ? String(dSal) : '', largo }]).filas[0];
    // sin ficha para este tipo de ducto o Ø fuera de serie: no se ofrece
    if (v.avisos.some(a => a.startsWith('No hay ficha') || a.includes('no está en la serie'))) return;
    out.push({ clave, kind, familia: familiaDe(kind), nombre, detalle, largo, dSal, ficha: v.ficha, copic: v.copic, masa: v.masa, avisos: v.avisos.filter(a => !a.startsWith('Indica')), cierra: kind === 'tapon' });
  };
  for (const dt of DAMPERS_TIPO[tipo] ?? []) { const x = damper(dt, d); if (x) add(`damper:${dt}`, 'damper', DAMPER[dt].nombre, `hoja ${DAMPER[dt].hoja} · L ${x.L}`, x.L); }
  const vm = VALVULA_MAR.find(x => x[0] === d); if (vm) add('valvula', 'valvula', 'Válvula de mariposa', `ND ${d} · C ${vm[7]}`, vm[7]);
  // juntas circulares: con espirotubo flexible y abrazadera (2A-2), macho (2A-1) y hembra (2A-4)
  if (JUNTA_DN.includes(d) || tipo === 'espiro') { add('junta', 'junta', 'Junta circular con espirotubo flexible y abrazadera', 'junta 2A-2', largoBase('junta')); add('junta:macho', 'junta', 'Junta circular macho (male socket)', 'junta 2A-1', largoBase('junta')); add('junta:hembra', 'junta', 'Junta circular hembra (female socket)', 'junta 2A-4', largoBase('junta')); }
  add('juntaFlex', 'juntaFlex', 'Junta flexible', 'hoja 13', largoBase('juntaFlex'));
  const am = ACOP_MACHO.find(x => x[0] === d); if (tipo === 'espiroAis' && am) add('acop:macho', 'acoplamiento', 'Acoplamiento macho aislado', 'macho aislado', largoBase('acoplamiento'));
  const ah = ACOP_HEMBRA.find(x => x[0] === d); if (tipo === 'espiroAis' && ah) add('acop:hembra', 'acoplamiento', 'Acoplamiento hembra aislado', `L ${ah[1]}`, ah[1]);
  else if (tipo === 'espiro') add('acop', 'acoplamiento', 'Acoplamiento', `L ${2 * ACOPLAMIENTO_A + 10}`, 2 * ACOPLAMIENTO_A + 10);
  const tm = TAPON_MACHO.find(x => x[0] === d); if (tm) add('tapon:macho', 'tapon', 'Tapón macho aislado', `L ${tm[1]}`, tm[1]);
  if (tipo === 'espiroAis') add('tapon:hembra', 'tapon', 'Tapón hembra aislado', 'parte recta 30', 30);
  // reducciones: una por cada Ø de salida que existe en tabla
  if (tipo === 'espiroAis') for (const [d1, d2, L] of REDUC_HH) { if (d1 === d && reduccionHH(d1, d2)) add(`red:hh:${d2}`, 'reduccion', 'Reducción hembra-hembra aislada', `Ø${d1} → Ø${d2} · L ${L}`, L, d2); }
  else if (tipo === 'espiro') for (const d2 of NWT_DN) { const rn = reduccionNWT(d, d2); if (rn.ok && rn.total != null) add(`red:nwt:${d2}`, 'reduccion', 'Reducción no estanca', `Ø${d} → Ø${d2} · L ${rn.total}`, rn.total, d2); }
  return out;
}

/** ¿Se puede insertar al final del tramo? Un tapón cierra la línea, así que no admite nada a continuación. */
export function motivoNoInsertar(D: DuctRow[], uid: string, it: CompItem): string | null {
  if (it.cierra && D.some(x => x.uid !== uid && (x.padre === uid || x.continuaDe === uid))) return 'Un tapón cierra la línea: ese final ya tiene tramos a continuación.';
  const r = D.find(x => x.uid === uid); if (r?.comp?.kind === 'tapon') return 'El tramo es un tapón: la línea ya está cerrada.';
  return null;
}

/** Texto corto para el árbol / info: «Damper regulador (L 100)». */
export const etiquetaComp = (c: CompFila, largo?: number | null) => `${c.nombre}${largo ? ` · L ${Math.round(largo)}` : ''}`;

/** Búsqueda por palabras (sin tildes ni mayúsculas) en nombre, familia y detalle. */
export function filtraComp(items: CompItem[], q: string, fam: string | null): CompItem[] {
  const n = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), w = n(q).split(/\s+/).filter(Boolean);
  return items.filter(i => (!fam || i.familia === fam) && w.every(x => n(`${i.nombre} ${i.familia} ${i.detalle}`).includes(x)));
}
