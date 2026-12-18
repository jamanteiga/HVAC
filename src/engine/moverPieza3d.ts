// Mover una pieza (componente de ficha o brida) a lo largo de su línea: se desliza el empalme entre el tramo anterior y el siguiente.
import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';

export type RefPieza = 'inicio' | 'centro' | 'fin';
export type PiezaSel = { tipo: 'comp'; uid: string } | { tipo: 'brida'; uid: string };
export interface PlanMover { patches: Record<string, Partial<DuctRow>>; /** si no hay tramo siguiente: partir este tramo a esta distancia del inicio (la brida queda en el corte) */ partir?: { uid: string; d: number }; aviso?: string; /** uids que forman la pieza (bloque de componentes contiguos) */ bloque: string[]; /** origen y sentido del eje sobre el que se mide */ eje: { o: [number, number, number]; u: [number, number, number] }; /** posición actual (mm desde el origen del eje) de la referencia pedida */ pos: number; largo: number }
const minTr = (r: DuctRow) => (r.forma === 'Circular-espiro' ? 80 : 100);
const dotv = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Bloque contiguo de componentes (por continuación) que contiene a `uid`, el tramo libre anterior y el siguiente. */
function bloqueDe(D: DuctRow[], uid: string) {
  const por = new Map(D.map(r => [r.uid, r])), blq = [por.get(uid)!]; const vistos = new Set([uid]);
  for (;;) { const p = por.get(blq[0].continuaDe ?? ''); if (!p || !p.comp || vistos.has(p.uid)) break; vistos.add(p.uid); blq.unshift(p); }
  for (;;) { const n = D.find(x => x.continuaDe === blq[blq.length - 1].uid); if (!n || !n.comp || vistos.has(n.uid)) break; vistos.add(n.uid); blq.push(n); }
  return { blq, prev: por.get(blq[0].continuaDe ?? '') ?? null, next: D.find(x => x.continuaDe === blq[blq.length - 1].uid) ?? null };
}

/** Posición actual (mm sobre el eje del tramo anterior) y largo de una pieza; texto de error si no se puede mover. */
export function infoPieza(D: DuctRow[], lay: Map<string, Tramo3d>, sel: PiezaSel, ref: RefPieza = 'inicio'): { pos: number; largo: number; eje: { o: [number, number, number]; u: [number, number, number] } } | string {
  const r = D.find(x => x.uid === sel.uid), t = lay.get(sel.uid); if (!r || !t) return 'No existe la pieza';
  if (sel.tipo === 'brida') { if (!r.bridaFin) return 'Este tramo no tiene brida en el final'; return { pos: t.long, largo: 0, eje: { o: t.p0, u: t.v } }; }
  if (!r.comp) return 'La fila no es un componente';
  const { blq, prev } = bloqueDe(D, sel.uid); if (!prev) return 'La pieza no cuelga de ningún tramo anterior'; const tp = lay.get(prev.uid); if (!tp) return 'No existe el tramo anterior';
  const largo = blq.reduce((a, b) => a + (lay.get(b.uid)?.long ?? 0), 0), off = ref === 'inicio' ? 0 : ref === 'centro' ? largo / 2 : largo;
  return { pos: tp.long + off, largo, eje: { o: tp.p0, u: tp.v } };
}

/** Plan para desplazar `delta` mm (+ hacia el final de la línea) una pieza. */
export function planMoverPieza(D: DuctRow[], lay: Map<string, Tramo3d>, sel: PiezaSel, delta: number, ref: RefPieza = 'inicio'): PlanMover | string {
  if (!Number.isFinite(delta)) return 'Desplazamiento no válido';
  const inf = infoPieza(D, lay, sel, ref); if (typeof inf === 'string') return inf;
  const por = new Map(D.map(r => [r.uid, r]));
  if (sel.tipo === 'brida') {
    const T = por.get(sel.uid)!, tt = lay.get(T.uid)!, B = D.find(x => x.continuaDe === T.uid); const hijos = D.filter(x => x.padre === T.uid && !x.continuaDe);
    if (Math.abs(delta) < 0.5) return { patches: {}, bloque: [T.uid], eje: inf.eje, pos: inf.pos, largo: 0 };
    if (!B) {
      if (delta > 0) return { patches: { [T.uid]: { longitud: Math.round((tt.long + delta) * 100) / 100 } }, bloque: [T.uid], eje: inf.eje, pos: inf.pos, largo: 0, aviso: 'La brida va al final del tramo: el tramo se alarga' };
      const d = tt.long + delta, mn = minTr(T); if (d < mn) return `El tramo quedaría de menos de ${mn} mm`; if (tt.long - d < 0.5) return { patches: {}, bloque: [T.uid], eje: inf.eje, pos: inf.pos, largo: 0 };
      return { patches: {}, partir: { uid: T.uid, d }, bloque: [T.uid], eje: inf.eje, pos: inf.pos, largo: 0, aviso: 'El tramo se parte en el nuevo sitio de la brida' };
    }
    if (B.comp) return 'La brida une una pieza: mueve la pieza en vez de la brida';
    const tb = lay.get(B.uid)!; if (dotv(tt.v, tb.v) < 0.999) return 'El tramo siguiente no sigue en línea recta: no se puede deslizar la brida';
    if (hijos.length) return 'El tramo tiene ramales en su final: no se puede deslizar la brida sin moverlos';
    const la = tt.long + delta, lb = tb.long - delta; if (la < minTr(T)) return `El tramo anterior quedaría de menos de ${minTr(T)} mm`; if (lb < minTr(B)) return `El tramo siguiente quedaría de menos de ${minTr(B)} mm`;
    return { patches: { [T.uid]: { longitud: Math.round(la * 100) / 100 }, [B.uid]: { longitud: Math.round(lb * 100) / 100 } }, bloque: [T.uid], eje: inf.eje, pos: inf.pos, largo: 0 };
  }
  const { blq, prev, next } = bloqueDe(D, sel.uid); if (!prev) return 'La pieza no cuelga de ningún tramo anterior';
  if (prev.comp) return 'Falta un tramo recto antes de la pieza';
  const tp = lay.get(prev.uid)!, tc = lay.get(blq[0].uid)!; if (dotv(tp.v, tc.v) < 0.999) return 'La pieza no está alineada con el tramo anterior';
  if (Math.abs(delta) < 0.5) return { patches: {}, bloque: blq.map(b => b.uid), eje: inf.eje, pos: inf.pos, largo: inf.largo };
  if (D.some(x => x.padre === prev.uid && !x.continuaDe)) return 'El tramo anterior tiene ramales en su final: no se puede desplazar la pieza sin moverlos';
  const la = tp.long + delta; if (la < minTr(prev)) return `El tramo anterior quedaría de menos de ${minTr(prev)} mm`;
  const patches: Record<string, Partial<DuctRow>> = { [prev.uid]: { longitud: Math.round(la * 100) / 100 } }; let aviso = blq.length > 1 ? `Se mueve con las ${blq.length} piezas contiguas` : undefined;
  if (next && !next.comp) {
    const tn = lay.get(next.uid)!, tl = lay.get(blq[blq.length - 1].uid)!;
    if (dotv(tl.v, tn.v) >= 0.999) { const lb = tn.long - delta; if (lb < minTr(next)) return `El tramo siguiente quedaría de menos de ${minTr(next)} mm`; patches[next.uid] = { longitud: Math.round(lb * 100) / 100 }; }
    else aviso = (aviso ? aviso + '. ' : '') + 'El tramo siguiente gira: el resto de la línea se desplaza con la pieza';
  } else if (next) aviso = (aviso ? aviso + '. ' : '') + 'Hay otra pieza detrás: el resto de la línea se desplaza';
  else aviso = (aviso ? aviso + '. ' : '') + 'La pieza es el final de la línea: el final se desplaza con ella';
  return { patches, bloque: blq.map(b => b.uid), eje: inf.eje, pos: inf.pos, largo: inf.largo, aviso };
}
