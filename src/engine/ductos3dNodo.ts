import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';
import { unitario, ejeCercano, comoEje } from './ductos3d';
import { catalogoComp, diamDeFila, motivoNoInsertar } from './ductos3dComp';

type V3 = [number, number, number];
export type Sentido = 'izq' | 'der' | 'arriba' | 'abajo';
export const SENTIDOS: { id: Sentido; nombre: string }[] = [{ id: 'izq', nombre: 'Izquierda' }, { id: 'der', nombre: 'Derecha' }, { id: 'arriba', nombre: 'Arriba' }, { id: 'abajo', nombre: 'Abajo' }];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Sentido del tramo tras girar `ang` grados hacia `sentido`, visto mirando en el sentido de v con «arriba» = +Z (en tramos verticales, la referencia es +X). Izquierda de un tramo +X = babor (+Y). */
export function giraV(v: readonly number[], ang: number, sentido: Sentido): V3 {
  const u = unitario(v) ?? [1, 0, 0], up: V3 = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], izq = norm(cruz(up, u)), arr = cruz(u, izq);
  const w: V3 = sentido === 'izq' ? izq : sentido === 'der' ? [-izq[0], -izq[1], -izq[2]] : sentido === 'arriba' ? arr : [-arr[0], -arr[1], -arr[2]], a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return norm([u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]);
}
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
