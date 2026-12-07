import type { DesignData } from './types';

/** Biblioteca de plantillas: criterios de diseño reutilizables entre proyectos (tipo de buque, velocidades, parámetros de dimensionado, locales, condiciones). */
export const CAMPOS_PLANTILLA = ['tipoBuque', 'tIntVerano', 'tExtVerano', 'tIntInvierno', 'tExtInvierno', 'presion', 'fricObjetivo', 'regainFactor', 'regainV1', 'paso', 'relacionAspecto', 'tolVel', 'velTipos', 'locales', 'datosImportantes', 'notasHerencia'] as const;
export type CriteriosPlantilla = Pick<DesignData, (typeof CAMPOS_PLANTILLA)[number]>;
export interface Plantilla { nombre: string; creada: number; criterios: Partial<CriteriosPlantilla> }

const KEY = 'hvac.plantillas';
export const leerPlantillas = (): Plantilla[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const guardar = (l: Plantilla[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };

/** Extrae de los datos de diseño solo los criterios reutilizables (no nombre, código, cliente, ingeniero ni fecha). */
export function criteriosDe(d: DesignData): Partial<CriteriosPlantilla> {
  const o: Record<string, unknown> = {};
  for (const k of CAMPOS_PLANTILLA) if (d[k] !== undefined) o[k] = JSON.parse(JSON.stringify(d[k]));
  return o as Partial<CriteriosPlantilla>;
}
export function guardarPlantilla(nombre: string, d: DesignData): Plantilla[] {
  const n = nombre.trim(); if (!n) return leerPlantillas();
  const l = leerPlantillas().filter(x => x.nombre.toLowerCase() !== n.toLowerCase());
  l.push({ nombre: n, creada: Date.now(), criterios: criteriosDe(d) }); l.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); guardar(l); return l;
}
export function borrarPlantilla(nombre: string): Plantilla[] { const l = leerPlantillas().filter(x => x.nombre !== nombre); guardar(l); return l; }
/** Parche de DesignData al aplicar una plantilla: solo los criterios; los datos del proyecto no se tocan. */
export const aplicarPlantilla = (t: Plantilla): Partial<DesignData> => JSON.parse(JSON.stringify(t.criterios));
