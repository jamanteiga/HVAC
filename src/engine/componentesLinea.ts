import { DuctRow } from './types';
import { CODO_MAX_ASPECTO, reduccionHH, reduccionNWT } from './components';

/** Ficha de componente (módulo 6) que puede abrirse desde una línea de Ductos, con los valores que se cargan en ella. */
export interface OpcionComponente { sub: string; etiqueta: string; detalle: string; valores: Record<string, string> }

const num = (v: number | null | undefined): number | null => (v != null && v > 0 ? v : null);
const f = (n: number) => String(Math.round(n * 100) / 100);

/**
 * Componentes que tienen sentido para la sección FINAL (Foran) de una línea, con las medidas ya cargadas:
 * codos rectangulares, junta rectangular no acústica y, si hay tramo anterior de distinto diámetro, la reducción.
 * Interpretación: en el codo, A = lado menor y B = lado mayor (la ficha exige B ≥ A); en la junta, A × B = ancho × alto.
 */
export function opcionesComponentes(r: DuctRow, anterior: DuctRow | null): OpcionComponente[] {
  const out: OpcionComponente[] = [];
  const circ = r.forma === 'Circular' || r.forma === 'Circular-espiro';
  const dn = num(r.fDiam), al = num(r.fAlto), an = num(r.fAncho);
  if (circ && dn != null) {
    const dp = anterior && (anterior.forma === 'Circular' || anterior.forma === 'Circular-espiro') ? num(anterior.fDiam) : null;
    if (dp != null && dp > dn) {
      if (reduccionHH(dp, dn)) out.push({ sub: 'redHH', etiqueta: 'Reducción hembra-hembra aislada', detalle: `Ø${f(dp)} → Ø${f(dn)}`, valores: { 'rhh.d1': f(dp), 'rhh.d2': f(dn) } });
      if (reduccionNWT(dp, dn).ok) out.push({ sub: 'reducciones', etiqueta: 'Reducción para ducto circular no estanco', detalle: `Ø${f(dp)} → Ø${f(dn)}`, valores: { 'nwr.d1': f(dp), 'nwr.d2': f(dn) } });
    }
  }
  if (r.forma === 'Rectangular' && al != null && an != null) {
    const A = Math.min(al, an), B = Math.max(al, an);
    out.push({ sub: 'cRect', etiqueta: 'Codo rectangular', detalle: `A = ${f(A)} · B = ${f(B)}${B / A >= CODO_MAX_ASPECTO ? ' (B/A fuera de límite)' : ''}`, valores: { 'cod.a': f(A), 'cod.b': f(B) } });
    out.push({ sub: 'jnRect', etiqueta: 'Junta rectangular no acústica', detalle: `${f(an)} × ${f(al)}`, valores: { 'jnr.a': f(an), 'jnr.b': f(al) } });
  }
  return out;
}

/** Tramo anterior de una línea: su padre en el árbol o, si es continuación, el tramo del que continúa. */
export function tramoAnterior(ducts: DuctRow[], r: DuctRow): DuctRow | null {
  const u = r.continuaDe || r.padre; return u ? ducts.find(x => x.uid === u) ?? null : null;
}

import type { TipoId, ElLinea } from './compat';
import { TIPOS, disponibles, validarLinea } from './compat';

/** Tipo de ducto del apartado 6 que corresponde a una línea de Ductos (por su forma final). */
export function tipoBaseDeFila(r: DuctRow): TipoId {
  return r.forma === 'Rectangular' ? 'rect' : r.forma === 'Oval' ? 'oval' : r.forma === 'Circular-espiro' && r.aislado ? 'espiroAis' : 'espiro';
}
/** Sección final (Foran) de la línea como texto del montaje: «Ø200» o «400×300»; si no hay Foran, la del esquema. */
export function dimDeFila(r: DuctRow): string {
  const circ = r.forma !== 'Rectangular' && r.forma !== 'Oval';
  if (circ) { const d = num(r.fDiam) ?? num(r.eDiam); return d != null ? String(d) : ''; }
  const a = num(r.fAncho) ?? num(r.eAncho), b = num(r.fAlto) ?? num(r.eAlto); return a != null && b != null ? `${a}×${b}` : '';
}
/** Cadena de tramos desde el principal hasta la línea indicada (la propia línea al final). */
export function cadenaHasta(ducts: DuctRow[], uid: string): DuctRow[] {
  const out: DuctRow[] = []; const vistos = new Set<string>(); let r = ducts.find(x => x.uid === uid) ?? null;
  while (r && !vistos.has(r.uid)) { vistos.add(r.uid); out.unshift(r); r = tramoAnterior(ducts, r); }
  return out;
}
/**
 * Secuencia de montaje de línea (apartado 6) a partir de una línea de Ductos: un tramo por cada línea de la cadena
 * (con su longitud y sección final), con una reducción cuando cambia el Ø y, al final, el terminal si lo hay.
 * Interpretación: la brida/junta entre tramos no se añade sola; se completa luego a mano o con el asistente.
 */
export function lineaDesdeDuctos(ducts: DuctRow[], uid: string): { base: TipoId; els: ElLinea[] } | null {
  const cad = cadenaHasta(ducts, uid); if (!cad.length) return null;
  const base = tipoBaseDeFila(cad[cad.length - 1]); const els: ElLinea[] = []; let prevDim = '';
  for (const r of cad) {
    const d = dimDeFila(r);
    if (prevDim && d && prevDim !== d && /^\d+$/.test(prevDim) === /^\d+$/.test(d)) els.push({ kind: 'reduccion', dim: prevDim, dim2: d });
    els.push({ kind: 'ducto', dim: els.length === 0 || !prevDim || prevDim === d ? (els.length === 0 ? d : '') : '', dim2: '', ...(num(r.longitud) != null ? { largo: r.longitud as number } : {}) });
    if (d) prevDim = d;
  }
  const fin = cad[cad.length - 1]; if (fin.terminal) els.push({ kind: 'terminal', dim: '', dim2: '' });
  return { base, els };
}
/** Avisos de coherencia entre una línea de Ductos y la disponibilidad de componentes del apartado 6 (para su sección final). */
export function avisosComponentes(r: DuctRow): string[] {
  const out: string[] = []; const tipo = tipoBaseDeFila(r), d = dimDeFila(r); if (!d) return out;
  const t = TIPOS.find(x => x.id === tipo)!;
  if (t.circ && /^\d+$/.test(d)) {
    const dn = Number(d); const lista = disponibles(tipo, dn);
    const sin = lista.filter(x => x.estado === 'sinDN' && ['bridas', 'dampers', 'juntas', 'juntasFlex', 'acoplamientos'].includes(x.comp.id));
    sin.forEach(x => out.push(`Ø${dn}: ${x.comp.nombre.toLowerCase()} no existe en esa medida`));
  }
  const v = validarLinea(tipo, [{ kind: 'ducto', dim: d, dim2: '' }]); v.filas[0].avisos.filter(a => a.startsWith('Ø')).forEach(a => out.push(a));
  return [...new Set(out)];
}
