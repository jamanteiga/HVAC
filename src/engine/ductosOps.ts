import { DesignData, DuctRow, ESTADOS_LINEA } from './types';
import { calcDuct, descendientes, nivelesDuctos, nuevaLinea, codigoContinuacion, esCirc, normalizarDuctos, propagaMedidas } from './ducts';
import { sizeDuct } from './sizing';
import { ESPIRO_DIAMETROS } from './components';
import { uid } from './defaults';
import { MAX_ASPECTO } from './incumplimientos';

/* ---------------------------------------------------------------------------------------------
 * Operaciones de la tabla de conductos: duplicar ramas, redimensionado en cascada y filtros.
 * Son funciones puras (filas → filas) para poder probarlas y aplicarlas en un único cambio (un solo «deshacer»).
 * ------------------------------------------------------------------------------------------- */

/** Nombre libre para la copia de una línea: «400ACON1» → «400ACON1-2» (conserva las cifras iniciales, que dan el ØDh). */
function sufijoLibre(rows: DuctRow[], nombres: string[]): number {
  const usados = new Set(rows.map(r => (r.linea ?? '').toUpperCase()));
  for (let n = 2; n < 1000; n++) if (nombres.every(x => !x || !usados.has(`${x}-${n}`.toUpperCase()))) return n;
  return 1000;
}

/** Filas de un tramo y todo lo que depende de él (ramales y continuaciones), en el orden de la tabla. */
export function subarbol(rows: DuctRow[], raiz: string): DuctRow[] {
  const set = new Set([raiz, ...descendientes(rows, raiz)]);
  return rows.filter(r => set.has(r.uid));
}

/**
 * Duplica un tramo con todo su subárbol. La copia queda justo detrás del original, cuelga del mismo padre
 * (es un hermano más), recibe sus propias referencias (1 → 1B, 2A → 2C…) y nombres «-2», «-3»… sin repetir.
 * Devuelve las filas resultantes (ya normalizadas) y el uid de la copia de la raíz.
 */
export function duplicarRama(rows: DuctRow[], raiz: string, nuevoUid: () => string = uid): { rows: DuctRow[]; nuevaRaiz: string | null; copiadas: number } {
  const sub = subarbol(rows, raiz); const base = rows.find(r => r.uid === raiz);
  if (!base || !sub.length) return { rows, nuevaRaiz: null, copiadas: 0 };
  const mapa = new Map(sub.map(r => [r.uid, nuevoUid()]));
  const n = sufijoLibre(rows, sub.map(r => (r.linea ?? '').toUpperCase()));
  const nuevas: DuctRow[] = sub.map(r => {
    const esRaiz = r.uid === raiz;
    const copia: DuctRow = { ...r, uid: mapa.get(r.uid)!, hist: undefined, linea: r.linea ? `${r.linea.toUpperCase()}-${n}` : r.linea };
    // La raíz es un hermano más (mismo padre, sin continuación); el resto se reengancha dentro de la copia.
    copia.padre = esRaiz ? (r.padre ?? null) : (r.padre && mapa.has(r.padre) ? mapa.get(r.padre)! : r.padre ?? null);
    copia.continuaDe = esRaiz ? null : (r.continuaDe && mapa.has(r.continuaDe) ? mapa.get(r.continuaDe)! : r.continuaDe ?? null);
    return copia;
  });
  // Referencias nuevas, en el orden de la tabla: los padres siempre van antes que sus hijos.
  const out = [...rows]; let ultimo = Math.max(...sub.map(r => rows.indexOf(r)));
  const acum = [...rows];
  for (const c of nuevas) {
    acum.push({ ...c, codigo: '' });
    const niv = nivelesDuctos(acum).get(c.uid) ?? 1;
    const baseCont = c.continuaDe ? acum.find(x => x.uid === c.continuaDe) : null;
    c.codigo = baseCont ? codigoContinuacion(acum, baseCont.codigo || String(niv)) : nuevaLinea(acum, niv);
    acum[acum.length - 1] = { ...c };
  }
  out.splice(ultimo + 1, 0, ...nuevas);
  return { rows: normalizarDuctos(out.map((r, i) => ({ ...r, id: i + 1 }))), nuevaRaiz: mapa.get(raiz)!, copiadas: nuevas.length };
}

/* ------------------------------ Redimensionado en cascada ------------------------------ */

export interface OpcionesRedim {
  /** Solo las filas con estos uids (selección); vacío = todas. */
  uids?: string[];
  /** En rectangulares, conservar el alto actual y calcular solo el ancho. */
  mantenerAlto?: boolean;
  /** Incluir las filas que ya cumplen (v ≤ teórica) para ajustarlas a la sección mínima. */
  ajustarTodas?: boolean;
}
export interface PropuestaRedim {
  uid: string; ref: string; linea: string; q: number; vTeor: number; forma: NonNullable<DuctRow['forma']>;
  antes: { fAlto: number | null; fAncho: number | null; fDiam: number | null };
  despues: { fAlto: number | null; fAncho: number | null; fDiam: number | null };
  vAntes: number | null; vDespues: number | null; aspecto: number | null; cambia: boolean; nota?: string;
}

const areaDe = (f: 'Circular' | 'Rectangular', g: { fAlto: number | null; fAncho: number | null; fDiam: number | null }): number | null =>
  f === 'Circular' ? (g.fDiam ? Math.PI * (g.fDiam / 1000) ** 2 / 4 : null) : (g.fAlto && g.fAncho ? (g.fAlto / 1000) * (g.fAncho / 1000) : null);

/**
 * Propone la sección de cada tramo con caudal para que la velocidad no supere la teórica de su tipo
 * (la de la fila o, si no la tiene, la de los datos de diseño). Circular → Ø (múltiplo del paso de diseño);
 * circular-espiro → siguiente Ø de la tabla 4A-2; rectangular → alto × ancho con la relación de aspecto de diseño
 * (o solo el ancho si se mantiene el alto). Los tramos oval y los que no tienen forma o caudal se omiten.
 */
export function propuestaRedimension(rows: DuctRow[], d: DesignData, o: OpcionesRedim = {}): PropuestaRedim[] {
  const sel = o.uids?.length ? new Set(o.uids) : null; const out: PropuestaRedim[] = [];
  for (const r of rows) {
    if (sel && !sel.has(r.uid)) continue;
    if (!r.forma || r.forma === 'Oval' || !(r.eCaudal && r.eCaudal > 0)) continue;
    const vTeor = calcDuct(r, d).velTeor; if (!(vTeor > 0)) continue;
    const antes = { fAlto: r.fAlto ?? null, fAncho: r.fAncho ?? null, fDiam: r.fDiam ?? null };
    const circ = esCirc(r), forma = circ ? 'Circular' as const : 'Rectangular' as const;
    const q = r.eCaudal / 3600, A0 = areaDe(forma, antes), vAntes = A0 ? q / A0 : null;
    if (!o.ajustarTodas && vAntes != null && vAntes <= vTeor + 1e-9) continue; // ya cumple: no se toca
    let despues = { ...antes }; let nota: string | undefined;
    if (circ) {
      const s = sizeDuct({ method: 'velocidad', shape: 'Circular', q: r.eCaudal, roughness: 0.15, tC: d.tIntVerano, pPa: d.presion, ratio: d.relacionAspecto, step: d.paso, velTarget: vTeor });
      let diam = s.diam ?? 0;
      if (r.forma === 'Circular-espiro') { const e = ESPIRO_DIAMETROS.find(x => x >= diam - 1e-9); if (e) diam = e; else nota = 'Supera el mayor Ø de la tabla 4A-2'; }
      despues = { fAlto: null, fAncho: null, fDiam: diam };
    } else if (o.mantenerAlto && (r.fAlto ?? 0) > 0) {
      const ancho = Math.ceil(q / vTeor * 1e6 / r.fAlto! / d.paso - 1e-9) * d.paso;
      despues = { fAlto: r.fAlto!, fAncho: ancho, fDiam: null };
    } else {
      const s = sizeDuct({ method: 'velocidad', shape: 'Rectangular', q: r.eCaudal, roughness: 0.15, tC: d.tIntVerano, pPa: d.presion, ratio: d.relacionAspecto, step: d.paso, velTarget: vTeor });
      despues = { fAlto: s.alto, fAncho: s.ancho, fDiam: null };
    }
    const Ad = areaDe(forma, despues), vDespues = Ad ? q / Ad : null;
    const aspecto = !circ && despues.fAlto && despues.fAncho ? Math.max(despues.fAlto, despues.fAncho) / Math.min(despues.fAlto, despues.fAncho) : null;
    if (aspecto != null && aspecto > MAX_ASPECTO + 1e-9) nota = `Relación de aspecto ${aspecto.toFixed(2)}:1 > ${MAX_ASPECTO}:1`;
    const cambia = despues.fAlto !== antes.fAlto || despues.fAncho !== antes.fAncho || despues.fDiam !== antes.fDiam;
    out.push({ uid: r.uid, ref: r.codigo || String(r.id), linea: r.linea ?? '', q: r.eCaudal, vTeor, forma: r.forma, antes, despues, vAntes, vDespues, aspecto, cambia, nota });
  }
  return out;
}

/** Aplica las propuestas elegidas (solo cambian las medidas fAlto / fAncho / fDiam). */
export function aplicarRedimension(rows: DuctRow[], elegidas: PropuestaRedim[]): DuctRow[] {
  const m = new Map(elegidas.filter(p => p.cambia).map(p => [p.uid, p.despues]));
  return normalizarDuctos(propagaMedidas(rows.map(r => (m.has(r.uid) ? { ...r, ...m.get(r.uid)! } : r)), rows));
}

/* ----------------------------------- Filtros de la tabla ----------------------------------- */

export interface FiltroDuctos {
  sistema: string; bloque: string; estado: string; forma: string;
  /** Solo líneas con incumplimientos o avisos. */
  soloAvisos: boolean;
}
export const FILTRO_VACIO: FiltroDuctos = { sistema: '', bloque: '', estado: '', forma: '', soloAvisos: false };
export const hayFiltro = (f: FiltroDuctos) => !!(f.sistema || f.bloque || f.estado || f.forma || f.soloAvisos);

/**
 * Uids de las filas que pasan el filtro. Si una fila pasa, también se mantienen sus antepasados
 * (para que el árbol no quede con huérfanos); `conAviso` es el conjunto de uids con incumplimientos.
 */
export function filtrarDuctos(rows: DuctRow[], f: FiltroDuctos, conAviso: Set<string>): Set<string> {
  const pasa = (r: DuctRow) =>
    (!f.sistema || String(r.sistema ?? '') === f.sistema) && (!f.bloque || (r.bloque ?? '') === f.bloque) &&
    (!f.estado || (r.estado ?? 'pendiente') === f.estado) && (!f.forma || (r.forma ?? '') === f.forma) && (!f.soloAvisos || conAviso.has(r.uid));
  const por = new Map(rows.map(r => [r.uid, r])); const ok = new Set<string>();
  for (const r of rows) if (pasa(r)) {
    ok.add(r.uid); let cur = r; const vistos = new Set([r.uid]);
    for (;;) { const e = cur.continuaDe || cur.padre; if (!e || !por.has(e) || vistos.has(e)) break; vistos.add(e); ok.add(e); cur = por.get(e)!; }
  }
  return ok;
}


/** Estado de cumplimiento de cada línea para colorear el árbol: rojo (no cumple), azul (de acuerdo a Cliente: velocidad alta pero ØDh del diagrama cumplido), verde (OK). */
export type ColorArbol = 'rojo' | 'azul' | 'verde';
const PESO: Record<ColorArbol, number> = { verde: 1, azul: 2, rojo: 3 };
export function colorPropio(c: { state: string; dhOk: boolean | null }): ColorArbol | null {
  if (c.dhOk === false || (c.state === 'high' && c.dhOk !== true)) return 'rojo';
  if (c.state === 'high') return 'azul';
  return c.state !== 'none' || c.dhOk != null ? 'verde' : null;
}
/** Color de cada nodo: el peor entre el suyo y el de todos sus descendientes (rojo > azul > verde), de modo que una rama con un tramo rojo queda en rojo. */
export function coloresArbol(rows: DuctRow[], design: Parameters<typeof calcDuct>[1]): Map<string, ColorArbol> {
  const enl = (r: DuctRow) => r.continuaDe || r.padre || null;
  const byId = new Map(rows.map(r => [r.uid, r]));
  const out = new Map<string, ColorArbol>();
  const sube = (uid: string | null, col: ColorArbol) => { const vis = new Set<string>(); while (uid && byId.has(uid) && !vis.has(uid)) { vis.add(uid); const a = out.get(uid); if (!a || PESO[col] > PESO[a]) out.set(uid, col); uid = enl(byId.get(uid)!); } };
  for (const r of rows) { const c = colorPropio(calcDuct(r, design)); if (c) sube(r.uid, c); }
  return out;
}


/** Pegado desde Excel / relleno hacia abajo: convierte el texto de una celda al valor del campo (null = no válido, se omite). */
const CAMPOS_NUM = new Set(['sistema', 'tipo', 'dhDiagrama', 'velTeorica', 'eCaudal', 'fAlto', 'fAncho', 'fDiam']);
const FORMAS = ['Circular', 'Circular-espiro', 'Rectangular', 'Oval'];
const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s_-]+/g, '');
export function convertirCelda(campo: string, valor: unknown): { patch: Partial<DuctRow> } | null {
  const txt = valor == null ? '' : String(valor).trim();
  if (CAMPOS_NUM.has(campo)) {
    if (txt === '') return campo === 'sistema' || campo === 'tipo' ? null : { patch: { [campo]: null } };
    const n = Number(txt.replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? { patch: { [campo]: n } } : null;
  }
  if (campo === 'linea') return { patch: { linea: txt.toUpperCase() } };
  if (campo === 'bloque' || campo === 'comentario') return { patch: { [campo]: txt } };
  if (campo === 'forma') { const f = FORMAS.find(x => plano(x) === plano(txt)); return f ? { patch: { forma: f as any } } : null; }
  if (campo === 'estado') { const e = ESTADOS_LINEA.find(x => plano(x[0]) === plano(txt) || plano(x[1]) === plano(txt)); return e ? { patch: { estado: e[0] as any } } : null; }
  return null;
}
/** Agrupa los cambios por línea existente (uid) o por fila nueva, y deja coherentes las medidas con la forma. */
export function celdasAParches(rows: DuctRow[], cambios: { uid: string | null; fila: number; campo: string; valor: unknown }[]) {
  const byUid = new Map(rows.map(r => [r.uid, r]));
  const parches: Record<string, Partial<DuctRow>> = {}; const nuevas = new Map<number, Partial<DuctRow>>(); let omitidas = 0, aplicadas = 0;
  for (const c of cambios) {
    const cv = convertirCelda(c.campo, c.valor); if (!cv) { omitidas++; continue; }
    const base = c.uid ? (parches[c.uid] ??= {}) : (nuevas.get(c.fila) ?? nuevas.set(c.fila, {}).get(c.fila)!);
    Object.assign(base, cv.patch); aplicadas++;
  }
  const coherente = (patch: Partial<DuctRow>, formaPrevia?: string | null) => {
    const f = (patch.forma ?? formaPrevia) as string | null | undefined;
    if (patch.forma && patch.forma !== formaPrevia) { if (patch.forma === 'Circular' || patch.forma === 'Circular-espiro') { patch.fAlto = patch.fAlto ?? null; patch.fAncho = patch.fAncho ?? null; } else patch.fDiam = patch.fDiam ?? null; }
    if (f === 'Circular' || f === 'Circular-espiro') { if ('fAlto' in patch && patch.fAlto != null) { delete patch.fAlto; omitidas++; } if ('fAncho' in patch && patch.fAncho != null) { delete patch.fAncho; omitidas++; } }
    else if (f === 'Rectangular' || f === 'Oval') { if ('fDiam' in patch && patch.fDiam != null) { delete patch.fDiam; omitidas++; } }
  };
  for (const [u, pt] of Object.entries(parches)) coherente(pt, byUid.get(u)?.forma);
  for (const pt of nuevas.values()) coherente(pt, undefined);
  return { parches, nuevas: [...nuevas.entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]), omitidas, aplicadas };
}
