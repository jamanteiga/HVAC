import type { DuctRow, GrilleRow } from './types';
import { REJ_GS23, DIF_PKA, PLENUM_DN1, DAMPER_DN, VALVULA_ND, rejillaGS23, ESPIRO_DIAMETROS, ACOP_MACHO_DN, ACOP_HEMBRA_DN, JUNTA_DN, DIF_PKA_DN } from './components';
import { esCirc } from './ducts';

/** Cuello (boca de conexión) de un terminal: rectangular (a × b) o circular (d), en mm. */
export interface Cuello { a?: number | null; b?: number | null; d?: number | null }
export interface TerminalOpc { id: string; nombre: string; cuello: Cuello; /** ficha del módulo 6 con su detalle */ sub?: string; /** elemento comercial de cuello circular: su Ø manda sobre el del tramo circular */ comercial?: boolean }

const pos = (x: unknown): x is number => typeof x === 'number' && x > 0;
/** Terminales entre los que se puede elegir al final de un tramo: rejillas exteriores del proyecto y terminales comerciales del módulo 6. */
export function catalogoTerminales(grilles: GrilleRow[]): TerminalOpc[] {
  const o: TerminalOpc[] = [];
  for (const g of grilles) if (pos(g.alto) && pos(g.ancho)) o.push({ id: 'G:' + g.uid, nombre: `Rejilla exterior ${g.idRejilla || '#' + g.nr} (${g.alto}×${g.ancho})`, cuello: { a: g.alto, b: g.ancho } });
  for (const r of REJ_GS23) o.push({ id: 'GS23:' + r[0], nombre: `Rejilla GS23-V tam. ${r[0]} (Ø${r[1]})`, cuello: { d: rejillaGS23(r[0])!.dn1 }, sub: 'rejGS23', comercial: true });
  for (const r of DIF_PKA) o.push({ id: 'PKA:' + r[0], nombre: `Difusor PKA Ø${r[0]}`, cuello: { d: r[0] }, sub: 'difPKA', comercial: true });
  for (const d of PLENUM_DN1) o.push({ id: 'MBB:' + d, nombre: `Plenum MBB ØDN1 ${d}`, cuello: { d }, sub: 'plenumMBB', comercial: true });
  for (const d of DAMPER_DN) o.push({ id: 'DMP:' + d, nombre: `Damper Ø${d}`, cuello: { d }, sub: 'dampers', comercial: true });
  for (const d of VALVULA_ND) o.push({ id: 'VM:' + d, nombre: `Válvula de mariposa ND ${d}`, cuello: { d }, sub: 'valvulas', comercial: true });
  o.push({ id: 'manual', nombre: 'Otro terminal (medidas a mano)', cuello: {} });
  return o;
}

export interface Concordancia {
  estado: 'ok' | 'transicion' | 'prioridad' | 'falta';
  texto: string;
  /** apartado del módulo 6 que resuelve la diferencia (transición o reducción) */
  sub?: 'transiciones' | 'reducciones';
  /** Ø que debe tener el tramo circular por prioridad del elemento comercial */
  aplicarD?: number;
  /** relación de áreas cuello / final del tramo (para valorar la transición) */
  areaRel?: number;
}
const areaMm2 = (c: Cuello) => (pos(c.d) ? Math.PI * c.d ** 2 / 4 : pos(c.a) && pos(c.b) ? c.a * c.b : null);
/** Comprueba si el final del tramo (medidas Foran) encaja en el cuello del terminal y, si no, qué hace falta. */
export function concordancia(r: DuctRow, cuello: Cuello, comercial = false): Concordancia {
  const circ = esCirc(r);
  const fin: Cuello = circ ? { d: r.fDiam } : { a: r.fAlto, b: r.fAncho };
  const finOk = circ ? pos(fin.d) : pos(fin.a) && pos(fin.b);
  const cuOk = pos(cuello.d) || (pos(cuello.a) && pos(cuello.b));
  if (!finOk) return { estado: 'falta', texto: 'Faltan las medidas del conducto.' };
  if (!cuOk) return { estado: 'falta', texto: 'Faltan las medidas del cuello del terminal.' };
  const af = areaMm2(fin)!, ac = areaMm2(cuello)!, areaRel = ac / af;
  const dim = (c: Cuello) => (pos(c.d) ? `Ø${c.d}` : `${c.a}×${c.b}`);
  if (circ && pos(cuello.d)) {
    if (fin.d !== cuello.d && comercial) return { estado: 'prioridad', texto: `Prioridad del elemento comercial: el tramo debe terminar en Ø${cuello.d} (ahora Ø${fin.d}).`, aplicarD: cuello.d!, areaRel };
    return fin.d === cuello.d ? { estado: 'ok', texto: `Coincide: Ø${cuello.d}.`, areaRel } : { estado: 'transicion', texto: `Ø${fin.d} ≠ Ø${cuello.d}: hace falta una reducción o ampliación circular.`, sub: 'reducciones', areaRel };
  }
  if (!circ && !pos(cuello.d)) {
    const igual = (fin.a === cuello.a && fin.b === cuello.b) || (fin.a === cuello.b && fin.b === cuello.a);
    return igual ? { estado: 'ok', texto: `Coincide: ${dim(cuello)}.`, areaRel } : { estado: 'transicion', texto: `${dim(fin)} ≠ ${dim(cuello)}: hace falta una transición rectangular.`, sub: 'transiciones', areaRel };
  }
  const tipo = circ ? 'circular → rectangular' : 'rectangular → circular';
  return { estado: 'transicion', texto: `${dim(fin)} → ${dim(cuello)}: transición ${tipo}.`, sub: 'transiciones', areaRel };
}
/** Cuello del terminal elegido en un tramo (o null si no hay). */
export function cuelloDe(r: DuctRow, cat: TerminalOpc[]): { op: TerminalOpc; cuello: Cuello } | null {
  if (!r.terminal) return null;
  const op = cat.find(x => x.id === r.terminal); if (!op) return null;
  return { op, cuello: op.id === 'manual' ? r.termCuello ?? {} : op.cuello };
}

/** Fichas del módulo 6 aplicables a una línea (según forma y Ø en las series de cada tabla). Devuelve los `sub` de seccionesM6. */
export function fichasDeLinea(r: DuctRow): string[] {
  const circ = r.forma ? esCirc(r) : r.fDiam != null && r.fDiam > 0, d = r.fDiam != null && r.fDiam > 0 ? r.fDiam : null;
  const subs = ['bridas'];
  if (circ && d != null) {
    if (ESPIRO_DIAMETROS.includes(d)) subs.push('espirotubo', 'codos');
    if (DAMPER_DN.includes(d)) subs.push('dampers');
    if (ACOP_MACHO_DN.includes(d) || ACOP_HEMBRA_DN.includes(d)) subs.push('acoplamientos');
    if (JUNTA_DN.includes(d)) subs.push('juntas');
    if (VALVULA_ND.includes(d)) subs.push('valvulas');
    if (DIF_PKA_DN.includes(d) || PLENUM_DN1.includes(d)) subs.push('difusores');
  } else if (!circ && r.fAlto != null && r.fAncho != null) subs.push('codos', 'derivaciones', 'transiciones');
  return subs;
}
