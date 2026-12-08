import { SECCIONES } from '../ui/seccionesM6';
import { DuctRow, Project } from './types';
import { calcDuct, esCirc } from './ducts';
import { catalogoTerminales, concordancia, cuelloDe } from './terminales';
import { CRITERIOS_VEL } from './quick';
import { ESPIRO_DIAMETROS, DAMPER_DN, VALVULA_ND, JUNTA_DN, NWT_DN, CODO_AIS_DN, CODO_SOLD_DN, CODOS_ACERO_DN, DERIV90_D1, ACOP_MACHO_DN, TAPON_MACHO_DN, TERM_ILKNF, TERM_ILRNU, TERM_ESNU, DIF_PKA_DN } from './components';
import { MAX_ASPECTO, Incumplimiento } from './incumplimientos';

/** Informe de cumplimiento: cada requisito del cliente / pliego, con su estado por línea. */
export type EstadoReq = 'ok' | 'no' | 'aviso' | 'na';
export interface Requisito { id: string; nombre: string; norma: string }
export const REQUISITOS: Requisito[] = [
  { id: 'vel', nombre: 'Velocidad calculada ≤ teórica', norma: 'Datos de diseño / diagrama' },
  { id: 'dh', nombre: 'ØDh calculado ≥ ØDh del diagrama', norma: 'Diagrama' },
  { id: 'asp', nombre: `Relación de aspecto ≤ ${MAX_ASPECTO}:1`, norma: 'Conductos rectangulares' },
  { id: 'esp', nombre: 'Ø espirotubo en tabla 4A-2', norma: 'Tabla 4A-2' },
  { id: 'term', nombre: 'Terminal: el cuello concuerda con el tramo', norma: 'Módulo 6' },
  { id: 'v5401', nombre: 'Velocidad en el terminal ≤ máximo 5.4.0.1', norma: '5.4.0.1' },
  { id: 'bif', nombre: 'Bifurcación: ramales suman el caudal', norma: 'Diagrama' },
  { id: 'datos', nombre: 'Datos completos para comprobar', norma: '—' },
];
export interface Celda { e: EstadoReq; t: string }
export interface FilaCumpl { uid: string; ref: string; linea: string; bloque: string; celdas: Record<string, Celda>; global: Exclude<EstadoReq, 'na'> }
const n1 = (v: number, d = 1) => v.toLocaleString('es-ES', { maximumFractionDigits: d });
const crit = (nombre: string) => CRITERIOS_VEL.find(c => c.name === nombre)!;

/** Criterio 5.4.0.1 según el terminal asignado: difusores (PKA, plenum MBB) 5–7 m/s; rejilla GS23-V (retorno) ≤ 5 m/s. */
export function criterioDeTerminal(id: string | undefined) {
  if (!id) return null;
  if (id.startsWith('PKA:') || id.startsWith('MBB:')) return crit('Cerca de un difusor de aire');
  if (id.startsWith('GS23:')) return crit('Cerca de la boquilla de extracción');
  return null;
}

export function cumplimiento(p: Project): FilaCumpl[] {
  const cat = catalogoTerminales(p.grilles);
  return p.ducts.map(r => {
    const c = calcDuct(r, p.design), celdas: Record<string, Celda> = {};
    celdas.vel = c.state === 'high' ? { e: 'no', t: `${n1(c.velForan ?? 0)} m/s > ${n1(c.velTeor)} m/s` } : c.state === 'none' ? { e: 'na', t: '' } : { e: 'ok', t: `${n1(c.velForan ?? 0)} m/s` };
    celdas.dh = c.dhOk == null || !r.dhDiagrama ? { e: 'na', t: '' } : c.dhOk ? { e: 'ok', t: `${n1(c.dEq ?? 0, 0)} mm` } : { e: 'no', t: `${n1(c.dEq ?? 0, 0)} < ${n1(r.dhDiagrama, 0)} mm` };
    if (r.forma === 'Rectangular' && (r.fAlto ?? 0) > 0 && (r.fAncho ?? 0) > 0) {
      const k = Math.max(r.fAlto!, r.fAncho!) / Math.min(r.fAlto!, r.fAncho!);
      celdas.asp = k > MAX_ASPECTO + 1e-9 ? { e: 'no', t: `${n1(k, 2)}:1` } : { e: 'ok', t: `${n1(k, 2)}:1` };
    } else celdas.asp = { e: 'na', t: '' };
    celdas.esp = r.forma !== 'Circular-espiro' ? { e: 'na', t: '' } : r.fDiam == null ? { e: 'aviso', t: 'falta Ø' } : ESPIRO_DIAMETROS.includes(r.fDiam) ? { e: 'ok', t: `Ø${r.fDiam}` } : { e: 'no', t: `Ø${r.fDiam} no está en la tabla` };
    const ct = cuelloDe(r, cat);
    if (!ct) celdas.term = { e: 'na', t: '' };
    else { const k = concordancia(r, ct.cuello, !!ct.op.comercial); celdas.term = k.estado === 'ok' ? { e: 'ok', t: ct.op.nombre } : { e: 'aviso', t: k.texto }; }
    const cr = criterioDeTerminal(r.terminal);
    celdas.v5401 = !cr ? { e: 'na', t: '' } : c.velForan == null ? { e: 'aviso', t: 'sin velocidad' } : c.velForan > cr.vMax + 1e-9 ? { e: 'no', t: `${n1(c.velForan)} > ${cr.vMax} m/s` } : { e: 'ok', t: `${n1(c.velForan)} ≤ ${cr.vMax} m/s` };
    if (r.bifurca && r.eCaudal) {
      const suma = p.ducts.filter(h => h.padre === r.uid && !h.continuaDe).reduce((a, h) => a + (h.eCaudal ?? 0), 0);
      celdas.bif = Math.abs(suma - r.eCaudal) > Math.max(0.5, 0.01 * r.eCaudal) ? { e: 'no', t: `${n1(suma, 0)} ≠ ${n1(r.eCaudal, 0)} m³/h` } : { e: 'ok', t: `${n1(suma, 0)} m³/h` };
    } else celdas.bif = { e: 'na', t: '' };
    const faltan: string[] = [];
    if (!r.dhDiagrama) faltan.push('ØDh'); if (!r.eCaudal) faltan.push('Q'); if (c.dEq == null) faltan.push(esCirc(r) ? 'Ø' : 'alto/ancho');
    celdas.datos = faltan.length && (r.linea || r.eCaudal || r.fAlto || r.fAncho || r.fDiam) ? { e: 'aviso', t: `falta ${faltan.join(', ')}` } : faltan.length ? { e: 'na', t: '' } : { e: 'ok', t: '' };
    const vals = Object.values(celdas).map(x => x.e);
    return { uid: r.uid, ref: r.codigo || String(r.id), linea: r.linea ?? '', bloque: r.bloque || '', celdas, global: vals.includes('no') ? 'no' : vals.includes('aviso') ? 'aviso' : 'ok' };
  });
}

/** Series de ØDN que admite cada tipo de elemento comercial (las mismas tablas que usan las fichas del módulo 6). */
const uni = (...a: number[][]) => [...new Set(a.flat())].sort((x, y) => x - y);
type SerieEl = { re: RegExp; nombre: string; dn: number[]; ficha: string /* clave SubM6 */ };
const numFicha = (sub: string) => SECCIONES.find(x => x.sub === sub)?.num ?? '6';
/** Componentes comerciales con serie propia de ØDN: se comprueban en tramos y en pérdidas. */
const SERIES_COMERCIAL: SerieEl[] = [
  { re: /^(?!.*(fire|smoke|iris|cortafuego|humo|antiexplos)).*(damper|^compuerta)/i, nombre: 'damper', dn: DAMPER_DN, ficha: 'dampers' },
  { re: /mariposa/i, nombre: 'válvula de mariposa', dn: VALVULA_ND, ficha: 'valvulas' },
  { re: /ilknf/i, nombre: 'terminal ILKNF', dn: TERM_ILKNF.map(r => r.DN), ficha: 'terminales' },
  { re: /ilrnu/i, nombre: 'terminal ILRNU', dn: TERM_ILRNU.map(r => r.DN), ficha: 'terminales' },
  { re: /esnu/i, nombre: 'terminal ESNU', dn: TERM_ESNU.map(r => r.DN), ficha: 'terminales' },
  { re: /pka/i, nombre: 'difusor PKA', dn: DIF_PKA_DN, ficha: 'difPKA' },
];
/** Accesorios de espirotubo: solo se comprueban en tramos «Circular-espiro» (un ducto circular de chapa puede tener cualquier Ø). */
const SERIES_ESPIRO: SerieEl[] = [
  { re: /^codo/i, nombre: 'codo (espirotubo, aislado, soldable o de acero)', dn: uni(NWT_DN, CODO_AIS_DN, CODO_SOLD_DN, CODOS_ACERO_DN), ficha: 'codos' },
  { re: /^(te |deriv)/i, nombre: 'derivación comercial', dn: uni(DERIV90_D1, NWT_DN), ficha: 'derivaciones' },
  { re: /acoplamiento/i, nombre: 'acoplamiento', dn: uni(ACOP_MACHO_DN, JUNTA_DN), ficha: 'acoplamientos' },
  { re: /tap[oó]n/i, nombre: 'tapón aislado', dn: TAPON_MACHO_DN, ficha: 'tapones' },
  { re: /junta circular/i, nombre: 'junta circular de espirotubo', dn: JUNTA_DN, ficha: 'juntas' },
];
export const serieDeElemento = (texto: string, espiro = false) => SERIES_COMERCIAL.find(x => x.re.test(texto)) ?? (espiro ? SERIES_ESPIRO.find(x => x.re.test(texto)) : undefined);
/** Elementos que no existen en ciertas formas de ducto (según las fichas del módulo 6). Se excluyen los dampers cortafuegos, de humo e iris, y las válvulas que no son de mariposa. */
const FORMA_ELEMENTO: { re: RegExp; no: ('Rectangular' | 'Oval')[]; msg: Record<string, string> }[] = [
  { re: /^(?!.*(fire|smoke|iris|cortafuego|humo|antiexplos)).*(damper|^compuerta)/i, no: ['Rectangular', 'Oval'], msg: { Rectangular: 'No hay ficha de damper rectangular: para regular el caudal solo existe el diafragma 20B', Oval: 'No hay ficha de damper para ductos ovales' } },
  { re: /mariposa/i, no: ['Rectangular', 'Oval'], msg: { Rectangular: 'La válvula de mariposa solo existe circular (24A/24B): hace falta una transición', Oval: 'La válvula de mariposa solo existe circular (24A/24B)' } },
  { re: /(junta|conector) flexible/i, no: ['Oval'], msg: { Oval: 'No hay junta flexible para ductos ovales (13A–13D)' } },
  { re: /\bbrida\b/i, no: ['Oval'], msg: { Oval: 'No hay hoja de brida para ductos ovales (6A/7A)' } },
];
const formaDe = (f: string | undefined): 'Circular' | 'Rectangular' | 'Oval' | null => (f === 'Rectangular' ? 'Rectangular' : f === 'Oval' ? 'Oval' : f ? 'Circular' : null);
export function reglaForma(texto: string, forma: string | undefined): string | null {
  const fm = formaDe(forma); if (fm !== 'Rectangular' && fm !== 'Oval') return null;
  const x = FORMA_ELEMENTO.find(r => r.re.test(texto) && r.no.includes(fm)); return x ? x.msg[fm] : null;
}

/** Comprobaciones cruzadas entre los datos del proyecto (tramos y pérdidas) y las series normalizadas de las fichas del módulo 6. */
/** Avisos de compatibilidad de un accesorio/elemento con la forma y el ØDN de su línea, con la ficha del módulo 6 a la que saltar. */
export function avisosElemento(texto: string, forma: string | undefined, diam: number | null | undefined, espiro = false): { mensaje: string; ficha: string }[] {
  const out: { mensaje: string; ficha: string }[] = []; if (!texto) return out;
  const x = serieDeElemento(texto, espiro);
  const fo = reglaForma(texto, forma);
  const subForma = /mariposa/i.test(texto) ? 'valvulas' : /(junta|conector) flexible/i.test(texto) ? 'juntas' : /\bbrida\b/i.test(texto) ? 'bridas' : 'dampers';
  if (fo) out.push({ mensaje: `${texto}: ${fo}`, ficha: numFicha(x?.ficha ?? subForma) });
  if (x && diam != null && !x.dn.includes(diam)) out.push({ mensaje: `${texto}: Ø${diam} no está en la serie de ${x.nombre} (ficha ${numFicha(x.ficha)}): ${x.dn.join(', ')}`, ficha: numFicha(x.ficha) });
  return out;
}
export function coherenciaComponentes(p: Project): Incumplimiento[] {
  const out: Incumplimiento[] = [];
  p.ducts.forEach(r => {
    avisosElemento(r.elemento ?? '', r.forma, esCirc(r) ? r.fDiam : null, r.forma === 'Circular-espiro').forEach(a => out.push({ modulo: 'ductos', uid: r.uid, ref: r.codigo || String(r.id), linea: r.linea ?? '', gravedad: 'aviso', tipo: 'componentes', mensaje: a.mensaje }));
  });
  p.losses.forEach(r => {
    avisosElemento(r.accesorio ?? '', r.tipo, r.tipo === 'Circular' ? r.diam : null).forEach(a => out.push({ modulo: 'perdidas', uid: r.uid, ref: [r.n1, r.n2, r.n3].filter(v => v != null).join('.'), linea: r.nLinea, gravedad: 'aviso', tipo: 'componentes', mensaje: a.mensaje }));
  });
  return out;
}

/** Comprobaciones de coherencia del proyecto (sin cálculos nuevos): siempre «aviso». */
export function coherencia(p: Project): Incumplimiento[] {
  const out: Incumplimiento[] = [];
  const mk = (r: DuctRow, tipo: string, mensaje: string): Incumplimiento => ({ modulo: 'ductos', uid: r.uid, ref: r.codigo || String(r.id), linea: r.linea ?? '', gravedad: 'aviso', tipo, mensaje });
  const cat = catalogoTerminales(p.grilles), porUid = new Map(p.ducts.map(r => [r.uid, r])), calc = new Map(p.ducts.map(r => [r.uid, calcDuct(r, p.design)]));
  // 1) Nº de línea duplicado
  const veces = new Map<string, DuctRow[]>();
  p.ducts.forEach(r => { const k = (r.linea ?? '').trim().toUpperCase(); if (k) veces.set(k, [...(veces.get(k) ?? []), r]); });
  veces.forEach((rs, k) => { if (rs.length > 1) rs.forEach(r => out.push(mk(r, 'coherencia', `Nº de línea «${k}» repetido en ${rs.length} tramos (${rs.map(x => x.codigo || x.id).join(', ')})`))); });
  // 2) Terminales: asignado que ya no existe; rejillas exteriores sin tramo
  p.ducts.forEach(r => { if (r.terminal && !cat.some(o => o.id === r.terminal)) out.push(mk(r, 'coherencia', 'El terminal asignado ya no existe en el catálogo (¿rejilla exterior borrada?)')); });
  p.grilles.forEach(g => { if (!p.ducts.some(r => r.terminal === 'G:' + g.uid) && (g.idRejilla || g.caudal)) out.push({ modulo: 'rejillas', uid: g.uid, ref: String(g.nr), linea: g.idRejilla, gravedad: 'aviso', tipo: 'coherencia', mensaje: 'Rejilla exterior sin ningún tramo de conducto asignado' }); });
  // 3) Caudales: los ramales no pueden sumar más que el tramo del que salen
  p.ducts.forEach(r => {
    if (r.bifurca || !r.eCaudal) return;
    const hijos = p.ducts.filter(h => h.padre === r.uid && !h.continuaDe); if (!hijos.length) return;
    const suma = hijos.reduce((a, h) => a + (h.eCaudal ?? 0), 0);
    if (suma > r.eCaudal * 1.01 + 0.5) out.push(mk(r, 'coherencia', `Los ramales suman ${n1(suma, 0)} m³/h, más que el tramo (${n1(r.eCaudal, 0)} m³/h)`));
  });
  // 4) Cambios bruscos de diámetro hidráulico entre un tramo y el siguiente
  p.ducts.forEach(r => {
    const ref = r.padre ?? r.continuaDe; if (!ref) return;
    const a = porUid.get(ref), da = a && calc.get(a.uid)?.dEq, dr = calc.get(r.uid)?.dEq; if (!a || !da || !dr) return;
    if (r.padre && dr > da * 1.05) out.push(mk(r, 'coherencia', `El ramal (ØDh ${n1(dr, 0)} mm) es mayor que el tramo del que sale ${a.codigo || a.id} (${n1(da, 0)} mm)`));
    else if (dr < da * 0.6) out.push(mk(r, 'coherencia', `Reducción brusca respecto a ${a.codigo || a.id}: ØDh ${n1(da, 0)} → ${n1(dr, 0)} mm (${Math.round((1 - dr / da) * 100)} %); revisar si hace falta transición`));
  });
  // 6) Elementos comerciales con Ø fuera de su serie
  out.push(...coherenciaComponentes(p));
  // 5) Sin bloque
  p.ducts.forEach(r => { if (!(r.bloque ?? '').trim() && (r.linea || r.eCaudal)) out.push(mk(r, 'coherencia', 'Sin bloque asignado (no saldrá en «Conductos por bloque»)')); });
  return out;
}
