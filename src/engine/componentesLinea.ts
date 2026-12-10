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
