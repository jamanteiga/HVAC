import type { DuctRow, Dir3 } from './types';
import type { Tramo3d } from './ductos3d';
import { unitario, ejeCercano, comoEje, DIRS } from './ductos3d';
import { catalogoComp, diamDeFila, motivoNoInsertar } from './ductos3dComp';

type V3 = [number, number, number];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Ejes de proa/popa/babor/estribor/arriba/abajo hacia los que puede girar un tramo con sentido v: los que no van en su misma línea. Cada uno con el vector ya ortogonal a v. */
export function ejesGiro(v: readonly number[]): { d: Dir3; nombre: string; w: V3 }[] {
  const u = unitario(v) ?? [1, 0, 0], out: { d: Dir3; nombre: string; w: V3 }[] = [];
  for (const x of DIRS) { const k = dot(x.v, u), wp: V3 = [x.v[0] - k * u[0], x.v[1] - k * u[1], x.v[2] - k * u[2]]; if (Math.hypot(...wp) >= 0.3) out.push({ d: x.d, nombre: x.nombre, w: norm(wp) }); }
  return out;
}
/** Sentido del tramo tras girar `ang` grados desde su sentido v hacia el eje `hacia` (proa, popa, babor, estribor, arriba o abajo). null si ese eje va en su misma línea. */
export function giraHacia(v: readonly number[], ang: number, hacia: Dir3): V3 | null {
  const u = unitario(v) ?? [1, 0, 0], e = ejesGiro(u).find(x => x.d === hacia); if (!e) return null; const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return norm([u[0] * c + e.w[0] * s, u[1] * c + e.w[1] * s, u[2] * c + e.w[2] * s]);
}
const nombreCorto = (d: Dir3) => (DIRS.find(x => x.d === d)?.nombre ?? d).replace(/ \(.*\)/, '');
/** «Sale hacia Proa» / «Libre · mayormente Proa»: el sentido de un vector en lenguaje de barco. */
export const textoSentido = (v: readonly number[]): string => { const u = unitario(v) ?? [1, 0, 0], d = ejeCercano(u); return comoEje(u) ? nombreCorto(d) : `${nombreCorto(d)} con desvío (libre)`; };
/** Texto del resultado de un giro: «45° desde Proa hacia Babor». */
export const textoGiro = (v: readonly number[], ang: number, hacia: Dir3) => `${ang}° desde ${textoSentido(v)} hacia ${nombreCorto(hacia)}`;

/** Parche de sentido para una fila: eje cercano en `dir` y vector libre solo si no es ortogonal. */
export const parcheSentido = (v: V3): Pick<DuctRow, 'dir' | 'dirV'> => ({ dir: ejeCercano(v), dirV: comoEje(v) ? null : v });

export type GrupoNodo = 'Seguir' | 'Derivar' | 'Equipar';
export interface OpNodo { id: string; grupo: GrupoNodo; nombre: string; detalle?: string; /** null = disponible; si no, por qué no */ motivo: string | null }

/**
 * Opciones que tienen sentido al insertar algo en el FINAL del tramo, según el propio elemento:
 * tipo de ducto y Ø, si la línea ya está cerrada (tapón), si ya tiene continuación o ramales.
 * Una te es una bifurcación y una cruz una trifurcación.
 */
export function opcionesNodo(D: DuctRow[], lay: Map<string, Tramo3d>, uid: string): OpNodo[] {
  const r = D.find(x => x.uid === uid), t = lay.get(uid); if (!r || !t) return [];
  const cont = D.some(x => x.continuaDe === uid), ramales = D.filter(x => x.padre === uid).length, cerrada = r.comp?.kind === 'tapon';
  const circ = t.forma === 'circ', d = diamDeFila(r), motCerr = cerrada ? 'La línea termina en un tapón' : null;
  const sinLibre = cont ? 'El final ya tiene continuación: insértala o pártela desde su propio nodo' : null;
  const soloCirc = circ ? null : 'Solo para ducto circular', espiro = circ && d != null ? null : 'Solo para ducto circular con Ø';
  const cat = catalogoComp(r), disp = cat.filter(i => !motivoNoInsertar(D, uid, i)), out: OpNodo[] = [];
  const add = (grupo: GrupoNodo, id: string, nombre: string, motivo: string | null, detalle?: string) => out.push({ id, grupo, nombre, motivo: motCerr ?? motivo, detalle });
  add('Seguir', 'cont', 'Continuación recta', sinLibre);
  add('Seguir', 'codo', 'Codo…', sinLibre, '15° – 90° y sentido');
  add('Seguir', 'ruta', 'Ruta automática a un punto…', sinLibre, 'recorrido ortogonal con codos de 90°');
  add('Seguir', 'trans', circ ? 'Transición circular → rectangular…' : 'Transición rectangular → circular…', sinLibre);
  add('Derivar', 'ramal', 'Ramal', null);
  add('Derivar', 'te', 'Te', sinLibre ?? (ramales ? 'Ya tiene ramales en este final' : null), 'continuación recta + 1 ramal lateral');
  add('Derivar', 'bif', 'Bifurcación en Y (pantalón)', sinLibre ?? (ramales ? 'Ya tiene ramales en este final' : null), 'continuación + 2 ramales a ±30°');
  add('Derivar', 'cruz', 'Cruz (trifurcación)', sinLibre ?? (ramales ? 'Ya tiene ramales en este final' : null), 'continuación + 3 salidas');
  add('Derivar', 'd45', 'Derivación a 45°', soloCirc ?? espiro, 'espirotubo, ramal a 45°');
  add('Derivar', 'd90', 'Derivación a 90°', soloCirc ?? espiro, 'ramal a 90°');
  add('Derivar', 'dcono', 'Derivación cónica', soloCirc ?? espiro, 'ramal a 90° con cono');
  add('Equipar', 'brida', 'Brida…', null, 'marca en el nodo');
  add('Equipar', 'pen', 'Penetración / tapa / sonda…', null, 'a una distancia del inicio');
  add('Equipar', 'comp', 'Componentes…', cat.length ? null : 'No hay componentes de ficha para este tipo de ducto o Ø', `${disp.length} disponibles`);
  return out;
}

// ───────── Rueda de inserción (menú radial) ─────────
export type AccionRueda = { id: string; ang?: number; hacia?: Dir3; clave?: string };
export interface SecRueda { id: string; label: string; sub?: string; motivo: string | null; /** ángulo central en grados (0 = derecha, 90 = arriba, sentido antihorario) */ ang: number; /** anchura angular */ w: number; hijos?: NivelRueda; accion?: AccionRueda }
export interface NivelRueda { titulo: string; sec: SecRueda[] }
/** Sectores repartidos por igual desde arriba y en sentido horario. */
const reparte = (n: number) => Array.from({ length: n }, (_, i) => ({ ang: ((90 - (i * 360) / n) % 360 + 360) % 360, w: Math.min(120, 360 / n - 4) }));
/** Posiciones fijas de las orientaciones, como en la vista en planta con la proa hacia arriba: babor a la izquierda, estribor a la derecha; arriba y abajo en las diagonales. */
const POS_ORI: Record<Dir3, number> = { '+X': 90, '-X': 270, '+Y': 180, '-Y': 0, '+Z': 45, '-Z': 225 };
const CORTO: Record<Dir3, string> = { '+X': 'Proa', '-X': 'Popa', '+Y': 'Babor', '-Y': 'Estribor', '+Z': 'Arriba', '-Z': 'Abajo' };
const orientaciones = (v: readonly number[], titulo: string, accion: (h: Dir3) => AccionRueda, motivoBase: string | null): NivelRueda => {
  const ok = new Set(ejesGiro(v).map(e => e.d));
  return { titulo, sec: (Object.keys(POS_ORI) as Dir3[]).map(d => ({ id: `ori${d}`, label: CORTO[d], motivo: motivoBase ?? (ok.has(d) ? null : 'Va en la misma línea del tramo'), ang: POS_ORI[d], w: 40, accion: accion(d) })) };
};
/**
 * Árbol de la rueda: primer nivel Seguir / Derivar / Equipar, segundo nivel sus opciones y, para codo y derivaciones,
 * una rueda final con las seis orientaciones en posiciones fijas (las que no valen desde ese tramo quedan apagadas).
 */
export function arbolRueda(ops: OpNodo[], recientes: { clave: string; nombre: string; motivo: string | null }[], v: readonly number[], comps?: NivelRueda): NivelRueda {
  const op = (id: string) => ops.find(o => o.id === id)!, corto = (t: string) => t.replace(/…$/, '').replace(' (bifurcación)', '').replace(' (trifurcación)', '');
  const hoja = (id: string, label: string, sub?: string): Omit<SecRueda, 'ang' | 'w'> => ({ id, label, sub, motivo: op(id)?.motivo ?? null, accion: { id } });
  const ring = (titulo: string, items: Omit<SecRueda, 'ang' | 'w'>[]): NivelRueda => ({ titulo, sec: items.map((it, i) => ({ ...it, ...reparte(items.length)[i] })) });
  const angulos = ring('Ángulo del codo', [15, 30, 45, 60, 90].map(a => ({ id: `codo${a}`, label: `${a}°`, motivo: op('codo').motivo, hijos: orientaciones(v, `Codo de ${a}° hacia…`, h => ({ id: 'codo', ang: a, hacia: h }), op('codo').motivo) })));
  const der = (id: 'd45' | 'd90' | 'dcono', label: string): Omit<SecRueda, 'ang' | 'w'> => ({ id, label, sub: op(id).detalle, motivo: op(id).motivo, hijos: orientaciones(v, `${label} hacia…`, h => ({ id, hacia: h }), op(id).motivo) });
  const seguir = ring('Seguir', [hoja('cont', 'Continuación'), hoja('ruta', 'Ruta auto', 'a un punto'), { id: 'codo', label: 'Codo', sub: '15°–90°', motivo: op('codo').motivo, hijos: angulos }, hoja('trans', 'Transición', corto(op('trans').nombre).replace('Transición ', ''))]);
  const derivar = ring('Derivar', [hoja('ramal', 'Ramal'), hoja('te', 'Te', 'continuación + ramal'), hoja('bif', 'Bifurcación Y', 'pantalón'), hoja('cruz', 'Cruz', 'trifurcación'), der('d45', 'Deriv. 45°'), der('d90', 'Deriv. 90°'), der('dcono', 'Deriv. cónica')]);
  const equipar = ring('Equipar', [hoja('comp', 'Componentes', op('comp').detalle), hoja('brida', 'Brida', 'marca en el nodo'), hoja('pen', 'Penetración', 'tapa · sonda'), ...recientes.slice(0, 2).map(r => ({ id: `rec-${r.clave}`, label: r.nombre.length > 20 ? r.nombre.slice(0, 19) + '…' : r.nombre, sub: 'reciente', motivo: r.motivo, accion: { id: 'rec', clave: r.clave } }))]);
  const grupo = (id: string, nivel: NivelRueda): Omit<SecRueda, 'ang' | 'w'> => ({ id, label: nivel.titulo, motivo: nivel.sec.every(s => s.motivo) ? (nivel.sec.find(s => s.motivo)?.motivo ?? 'Sin opciones aquí') : null, hijos: nivel });
  return ring('Insertar aquí', [grupo('g-seguir', seguir), grupo('g-derivar', derivar), grupo('g-equipar', equipar), ...(comps ? [{ id: 'g-comp', label: 'Componentes', sub: 'todas las fichas', motivo: null, hijos: comps } as Omit<SecRueda, 'ang' | 'w'>] : [])]);
}
