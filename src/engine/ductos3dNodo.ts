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
  add('Seguir', 'trans', circ ? 'Transición circular → rectangular…' : 'Transición rectangular → circular…', sinLibre);
  add('Derivar', 'ramal', 'Ramal', null);
  add('Derivar', 'te', 'Te (bifurcación)', sinLibre ?? (ramales ? 'Ya tiene ramales en este final' : null), 'continuación + 2 ramales');
  add('Derivar', 'cruz', 'Cruz (trifurcación)', sinLibre ?? (ramales ? 'Ya tiene ramales en este final' : null), 'continuación + 3 salidas');
  add('Derivar', 'd45', 'Derivación a 45°', soloCirc ?? espiro, 'espirotubo, ramal a 45°');
  add('Derivar', 'd90', 'Derivación a 90°', soloCirc ?? espiro, 'ramal a 90°');
  add('Derivar', 'dcono', 'Derivación cónica', soloCirc ?? espiro, 'ramal a 90° con cono');
  add('Equipar', 'comp', 'Componentes…', cat.length ? null : 'No hay componentes de ficha para este tipo de ducto o Ø', `${disp.length} disponibles`);
  return out;
}
