import { DesignData, DuctRow } from './types';
import { area, equivalentDiameter } from './geometry';
import { pos } from './units';

export type VelState = 'low' | 'equal' | 'high' | 'none';
export interface DuctCalc {
  velTeor: number;               // m/s (col. E)
  qTeor: number | null;          // m³/h (col. J)
  velEsq: number | null;         // m/s (col. L)
  velForan: number | null;       // m/s (col. P)
  qForan: number | null;         // m³/h (col. Q)
  dEq: number | null;            // Ø hidráulico calculado (mm): 1,3·(A·B)^0,625/(A+B)^0,25; circular = su diámetro
  dhOk: boolean | null;          // Ø calculado ≥ Ø hidráulico del diagrama
  state: VelState;
}

function eDims(r: DuctRow) {
  if (pos(r.eAlto) && pos(r.eAncho)) return { shape: 'Rectangular' as const, a: r.eAlto, b: r.eAncho };
  if (pos(r.eDiam)) return { shape: 'Circular' as const, d: r.eDiam };
  return null;
}
const esCirc = (r: DuctRow) => r.forma === 'Circular' || r.forma === 'Circular-espiro';
function fDims(r: DuctRow) {
  if (r.forma) return esCirc(r) ? (pos(r.fDiam) ? { shape: 'Circular' as const, d: r.fDiam } : null) : (pos(r.fAlto) && pos(r.fAncho) ? { shape: 'Rectangular' as const, a: r.fAlto, b: r.fAncho } : null);
  if (pos(r.fDiam)) return { shape: 'Circular' as const, d: r.fDiam };
  if (pos(r.fAlto) && pos(r.fAncho)) return { shape: 'Rectangular' as const, a: r.fAlto, b: r.fAncho };
  return null;
}

export function calcDuct(r: DuctRow, d: DesignData): DuctCalc {
  const velTeor = pos(r.velTeorica) ? r.velTeorica : d.velTipos[r.tipo];
  const ge = eDims(r); const Ae = ge ? area(ge) : null;
  const qTeor = Ae ? Ae * velTeor * 3600 : null;
  let velEsq: number | null = null;
  if (Ae) velEsq = pos(r.eCaudal) ? r.eCaudal / 3600 / Ae : velTeor;
  const gf = fDims(r); const Af = gf ? area(gf) : null;
  const velForan = Af && pos(r.eCaudal) ? r.eCaudal / 3600 / Af : (Af ? 0 : null);
  const qForan = Af && velForan != null ? Math.round(Af * velForan * 3600 * 10) / 10 : null;
  let state: VelState = 'none';
  if (velForan && velForan > 0) {
    const tol = d.tolVel / 100;
    if (Math.abs(velForan - velTeor) <= tol * velTeor) state = 'equal';
    else state = velForan < velTeor ? 'low' : 'high';
  }
  const eq = gf ? equivalentDiameter(gf) : null; const dEq = eq != null ? eq * 1000 : null;
  const dhOk = dEq != null && pos(r.dhDiagrama) ? dEq >= r.dhDiagrama - 1e-9 : null;
  return { velTeor, qTeor, velEsq, velForan, qForan, dEq, dhOk, state };
}

/** Renumera la columna A (ID) tras insertar/eliminar. */
export const renumber = (rows: DuctRow[]): DuctRow[] => rows.map((r, i) => ({ ...r, id: i + 1 }));

/* ---------- Árbol de conductos (principal → ramales → subramales) ---------- */
/** Nivel de cada tramo: 1 = principal (sin padre o padre inexistente), 2 = sale del 1, 3 = sale del 2… Protegido contra ciclos. */
export function nivelesDuctos(rows: DuctRow[]): Map<string, number> {
  const por = new Map(rows.map(r => [r.uid, r])); const out = new Map<string, number>();
  for (const r of rows) {
    let n = 1, cur = r; const vistos = new Set([r.uid]);
    while (cur.padre && por.has(cur.padre) && !vistos.has(cur.padre)) { cur = por.get(cur.padre)!; vistos.add(cur.uid); n++; }
    out.set(r.uid, n);
  }
  return out;
}
/** Siguiente Nº de línea libre para un nivel: 1, 1B… / 2A, 2B… */
export function nuevaLinea(rows: DuctRow[], nivel: number): string {
  const usadas = new Set(rows.map(r => (r.codigo ?? '').trim().toUpperCase()));
  if (nivel === 1) { for (let n = 1; n < 1000; n++) if (!usadas.has(String(n))) return String(n); }
  for (let i = 0; i < 26; i++) { const c = `${nivel}${String.fromCharCode(65 + i)}`; if (!usadas.has(c)) return c; }
  for (let k = 1; k < 100000; k++) { const c = `${nivel}-${k}`; if (!usadas.has(c)) return c; }  // agotadas las letras (2A…2Z): 2-1, 2-2…
  return String(nivel);
}
/** Código de una continuación: 4A → 4AB, 4AB → 4ABC (siguiente letra libre). */
export function codigoContinuacion(rows: DuctRow[], base: string): string {
  const usadas = new Set(rows.map(r => (r.codigo ?? '').trim().toUpperCase()));
  const ult = base.trim().toUpperCase().slice(-1); let i = /[A-Z]/.test(ult) ? ult.charCodeAt(0) - 64 : 0;
  for (; i < 26; i++) { const c = `${base.trim()}${String.fromCharCode(65 + i)}`; if (!usadas.has(c.toUpperCase())) return c; }
  for (let k = 2; k < 100000; k++) { const c = `${base.trim()}${k}`; if (!usadas.has(c.toUpperCase())) return c; }
  return `${base.trim()}2`;
}
const enlace = (r: DuctRow) => r.continuaDe || r.padre || null;
/** Uids de todos los descendientes de un tramo. */
export function descendientes(rows: DuctRow[], uid: string): string[] {
  const out: string[] = []; const pend = [uid];
  while (pend.length) { const u = pend.pop()!; for (const r of rows) if (enlace(r) === u && !out.includes(r.uid) && r.uid !== uid) { out.push(r.uid); pend.push(r.uid); } }
  return out;
}
/** Orden de presentación del árbol: cada padre seguido de sus ramales y, después, de su continuación con lo que cuelga de ella (igual que la Vista árbol). */
export function ordenArbol(rows: DuctRow[]): DuctRow[] {
  const ids = new Set(rows.map(r => r.uid)); const out: DuctRow[] = []; const visto = new Set<string>();
  const visita = (r: DuctRow) => { if (visto.has(r.uid)) return; visto.add(r.uid); out.push(r); const hs = rows.filter(h => enlace(h) === r.uid); hs.filter(h => h.continuaDe !== r.uid).forEach(visita); hs.filter(h => h.continuaDe === r.uid).forEach(visita); };
  rows.filter(r => { const e = enlace(r); return !e || !ids.has(e); }).forEach(visita); rows.forEach(visita);
  return out;
}

export type ModoMover = 'antes' | 'despues' | 'dentro' | 'continuacion' | 'principal';
export interface ResultadoMover { rows: DuctRow[]; renombres: { uid: string; de: string; a: string }[]; }
/**
 * Mueve un tramo con todo lo que cuelga de él (ramales y continuaciones) a cualquier otro punto del árbol.
 *  · dentro: pasa a ser ramal de «destino» · continuacion: pasa a ser su continuación · antes/despues: hermano de «destino» · principal: línea principal (al final).
 * Los Nº de posición solo se renombran cuando hace falta (nivel distinto o código ya usado); el resto se conserva.
 * Devuelve null si el movimiento no es posible (destino dentro de la propia rama, tramo inexistente…).
 */
export function moverRama(rows: DuctRow[], uid: string, destino: string | null, modo: ModoMover): ResultadoMover | null {
  const raiz = rows.find(r => r.uid === uid); const dest = destino ? rows.find(r => r.uid === destino) : undefined;
  if (!raiz || (modo !== 'principal' && !dest)) return null;
  const bloque = new Set([uid, ...descendientes(rows, uid)]); if (dest && bloque.has(dest.uid)) return null;
  const antes = new Map(rows.map(r => [r.uid, r.codigo ?? '']));
  const enlaces: Partial<DuctRow> = modo === 'principal' ? { padre: null, continuaDe: undefined }
    : modo === 'dentro' ? { padre: dest!.uid, continuaDe: undefined }
    : modo === 'continuacion' ? { padre: dest!.padre ?? null, continuaDe: dest!.uid }
    : { padre: dest!.padre ?? null, continuaDe: undefined };
  const mov = rows.filter(r => bloque.has(r.uid)).map(r => r.uid === uid ? { ...r, ...enlaces } : { ...r });
  const resto = rows.filter(r => !bloque.has(r.uid)); const ix = (u: string) => resto.findIndex(r => r.uid === u);
  const finDe = (u: string) => Math.max(ix(u), ...descendientes(resto, u).map(ix));
  const pos = modo === 'principal' ? resto.length : modo === 'antes' ? ix(dest!.uid) : finDe(dest!.uid) + 1;
  const nuevo = [...resto.slice(0, pos), ...mov, ...resto.slice(pos)];
  const niv = nivelesDuctos(nuevo); const por = new Map(nuevo.map(r => [r.uid, r]));
  const usadas = new Set(resto.map(r => (r.codigo ?? '').trim().toUpperCase()));
  const renombres: ResultadoMover['renombres'] = [];
  for (const r of nuevo) {
    if (!bloque.has(r.uid)) continue;
    const n = niv.get(r.uid) ?? 1, cod = (r.codigo ?? '').trim().toUpperCase();
    const base = r.continuaDe ? (por.get(r.continuaDe)?.codigo ?? '').trim().toUpperCase() : '';
    const valido = !!cod && !usadas.has(cod) && (r.continuaDe ? !!base && cod.startsWith(base) && cod.length > base.length : n === 1 ? /^\d+$/.test(cod) : new RegExp(`^${n}[A-Z]$`).test(cod));
    if (valido) { usadas.add(cod); continue; }
    const nc = r.continuaDe ? codigoContinuacion([...nuevo.filter(x => !bloque.has(x.uid) || usadas.has((x.codigo ?? '').trim().toUpperCase())), ...[...usadas].map(c => ({ codigo: c }) as DuctRow)], base || String(n)) : nuevaLinea([...usadas].map(c => ({ codigo: c }) as DuctRow), n);
    r.codigo = nc; usadas.add(nc.toUpperCase());
  }
  for (const r of nuevo) if (bloque.has(r.uid) && (antes.get(r.uid) ?? '') !== (r.codigo ?? '')) renombres.push({ uid: r.uid, de: antes.get(r.uid) ?? '', a: r.codigo ?? '' });
  return { rows: nuevo, renombres };
}

/** Ø hidráulico del diagrama = cifras iniciales del Nº de línea (p. ej. 400ACON5564 → 400); null si no empieza por cifras. */
export function dhDeLinea(linea?: string | null): number | null {
  const m = /^\s*(\d+)/.exec(linea ?? ''); const n = m ? Number(m[1]) : NaN; return n > 0 ? n : null;
}
/** Un tramo es contenedor si de él cuelgan ramales o continuaciones: su caudal es la suma de los suyos. */
export const esContenedor = (rows: DuctRow[], uid: string) => rows.some(h => h.uid !== uid && enlace(h) === uid);
/**
 * Reglas automáticas de la tabla de conductos:
 *  · Nº de línea siempre en mayúsculas.
 *  · ØDh del diagrama = cifras iniciales del Nº de línea (si las tiene).
 *  · Caudal de un tramo con ramales/continuaciones = suma de los suyos (de abajo arriba, a cualquier profundidad).
 * Devuelve las mismas filas (misma referencia) si no hay nada que cambiar.
 */
const DIMS = ['fDiam', 'fAncho', 'fAlto', 'eDiam', 'eAncho', 'eAlto'] as const;
const mismas = (a: DuctRow, b: DuctRow, ks: readonly (typeof DIMS[number])[]) => ks.every(k => (a[k] ?? null) === (b[k] ?? null));
/**
 * Cuando cambian las medidas de un tramo, lo que sigue en su línea (continuaciones, penetraciones, bridas y demás componentes en línea)
 * adopta las nuevas medidas si tenía las mismas que él tenía antes: así toda la línea queda coherente. Una transición o reducción
 * (medidas distintas) corta la propagación, y los ramales no se tocan.
 */
export function propagaMedidas(nuevas: DuctRow[], viejas: DuctRow[]): DuctRow[] {
  const old = new Map(viejas.map(r => [r.uid, r])), cur = new Map(nuevas.map(r => [r.uid, r]));
  const hijos = new Map<string, string[]>(); for (const r of nuevas) if (r.continuaDe) { const a = hijos.get(r.continuaDe); if (a) a.push(r.uid); else hijos.set(r.continuaDe, [r.uid]); }
  const cola = nuevas.filter(r => { const o = old.get(r.uid); return o && !mismas(o, r, DIMS); }).map(r => r.uid), vistos = new Set(cola);
  while (cola.length) {
    const u = cola.shift()!, p = cur.get(u)!, po = old.get(u)!;
    for (const h of hijos.get(u) ?? []) {
      if (vistos.has(h)) continue; const c = cur.get(h)!;
      if (!mismas(c, po, ['fDiam', 'fAncho', 'fAlto'])) continue;
      const patch: Partial<DuctRow> = { fDiam: p.fDiam, fAncho: p.fAncho, fAlto: p.fAlto };
      for (const k of ['eDiam', 'eAncho', 'eAlto'] as const) if ((c[k] ?? null) === (po[k] ?? null)) patch[k] = p[k];
      cur.set(h, { ...c, ...patch }); old.set(h, c); vistos.add(h); cola.push(h);
    }
  }
  return nuevas.map(r => cur.get(r.uid) ?? r);
}

/** Sistemas de ventilación: 5141 = impulsión, 5121 = exhaustación. Cambiar uno de los dos campos de una línea actualiza el otro (el resto de tipos de aire no toca el sistema). */
export const SISTEMA_AIRE: Record<number, 'impulsion' | 'exhaustacion'> = { 5141: 'impulsion', 5121: 'exhaustacion' };
export function parcheAireSistema<T extends Record<string, unknown>>(patch: T): T {
  const out: Record<string, unknown> = { ...patch };
  if ('aire' in out && !('sistema' in out)) { if (out.aire === 'impulsion') out.sistema = 5141; else if (out.aire === 'exhaustacion') out.sistema = 5121; }
  else if ('sistema' in out && !('aire' in out)) { const a = SISTEMA_AIRE[Number(out.sistema)]; if (a) out.aire = a; }
  return out as T;
}
export function normalizarDuctos(rows0: DuctRow[]): DuctRow[] {
  // Una continuación copia el padre de su tramo; si ese padre desaparece (o el tramo se desligó de él) y la continuación sigue enlazada a su tramo, el padre es solo herencia obsoleta y se limpia (la geometría usa continuaDe).
  const uids = new Set(rows0.map(r => r.uid)), rows = rows0.some(r => r.padre && r.continuaDe && uids.has(r.continuaDe) && !uids.has(r.padre)) ? rows0.map(r => (r.padre && r.continuaDe && uids.has(r.continuaDe) && !uids.has(r.padre) ? { ...r, padre: null } : r)) : rows0;
  const hijos = new Map<string, DuctRow[]>();
  for (const r of rows) { const e = enlace(r); if (e && e !== r.uid) { const a = hijos.get(e); if (a) a.push(r); else hijos.set(e, [r]); } }
  const memo = new Map<string, number | null>(); const en = new Set<string>();
  const red = (x: number) => Math.round(x * 100) / 100;
  const Q = (r: DuctRow): number | null => {
    if (memo.has(r.uid)) return memo.get(r.uid)!;
    if (en.has(r.uid)) return r.eCaudal ?? null;           // ciclo: se corta
    en.add(r.uid);
    const hs = hijos.get(r.uid) ?? []; let q = r.eCaudal ?? null;
    if (hs.length) { const v = hs.map(Q).filter((x): x is number => x != null); if (v.length) q = red(v.reduce((a, b) => a + b, 0)); }
    en.delete(r.uid); memo.set(r.uid, q); return q;
  };
  let cambio = false;
  const porUid = new Map(rows.map(r => [r.uid, r]));
  /** Línea principal de la que cuelga el tramo (por continuación o ramal). */
  const raizAire = (r: DuctRow) => { let x = r, n = 0; while (n++ < 1000) { const e = enlace(x), p = e ? porUid.get(e) : undefined; if (!p || p === x) break; x = p; } return x; };
  const out = rows.map(r => {
    const linea = r.linea != null ? r.linea.toUpperCase() : r.linea, dh = dhDeLinea(linea), q = Q(r);
    const patch: Partial<DuctRow> = {};
    // Todo lo que está unido a la línea principal lleva el mismo tipo de aire que ella (impulsión, exhaustación…)
    const rz = raizAire(r); if (rz !== r && (rz.aire ?? 'impulsion') !== (r.aire ?? 'impulsion')) { patch.aire = rz.aire ?? 'impulsion'; if (rz.sistema != null && r.sistema !== rz.sistema) patch.sistema = rz.sistema; }
    if (linea !== r.linea) patch.linea = linea;
    if (dh != null && r.dhDiagrama !== dh) patch.dhDiagrama = dh;
    if (q !== (r.eCaudal ?? null) && !(q == null && r.eCaudal == null)) patch.eCaudal = q;
    if (!Object.keys(patch).length) return r; cambio = true; return { ...r, ...patch };
  });
  return cambio ? out : rows;
}

export { esCirc };
