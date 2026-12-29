/** Resumen de la red 3D (tarjeta de la ventana «Revisión») y ranking de distancias a obstáculos. */
import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';
import { piezas3d } from './ductos3dPiezas';
import { holguras, type Obstaculo3d, type Incumple } from './obstaculos3d';

export interface ResumenRed {
  tramos: number; longitudM: number;
  /** velocidad (m/s) mayor y menor entre los tramos con caudal; null si ninguno lo tiene */
  vMax: { uid: string; v: number } | null; vMin: { uid: string; v: number } | null;
  qMax: { uid: string; q: number } | null; sinCaudal: number;
  /** piezas de forma del trazado (codos curvos, reductores, derivaciones y pantalones) */ codos: number; reductores: number; derivaciones: number; pantalones: number;
}

const areaM2 = (t: Tramo3d) => (t.forma === 'circ' ? Math.PI * t.d * t.d / 4 : t.a * t.h) / 1e6;

export function resumenRed(D: DuctRow[], lay: Map<string, Tramo3d>): ResumenRed {
  let tramos = 0, long = 0, sinCaudal = 0, vMax: ResumenRed['vMax'] = null, vMin: ResumenRed['vMin'] = null, qMax: ResumenRed['qMax'] = null;
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.comp) continue;
    tramos++; long += t.long;
    const A = areaM2(t);
    if (!r.eCaudal || !(A > 0)) { sinCaudal++; continue; }
    const v = r.eCaudal / 3600 / A;
    if (!vMax || v > vMax.v) vMax = { uid: r.uid, v };
    if (!vMin || v < vMin.v) vMin = { uid: r.uid, v };
    if (!qMax || r.eCaudal > qMax.q) qMax = { uid: r.uid, q: r.eCaudal };
  }
  const pz = piezas3d([...lay.values()]);
  return { tramos, longitudM: Math.round(long / 10) / 100, vMax, vMin, qMax, sinCaudal, codos: pz.codos.length, reductores: pz.reductores.length, derivaciones: pz.derivs.length, pantalones: pz.pantalones.length };
}

/** Distancias libres a obstáculos por debajo de `umbral` mm, de menor a mayor (negativas no existen: 0 = tocan o se atraviesan). */
export function distanciasMinimas(D: DuctRow[], lay: Map<string, Tramo3d>, obst: Obstaculo3d[], umbral: number): Incumple[] {
  if (!(umbral > 0) || !obst.length) return [];
  return holguras(D, lay, obst, umbral).sort((a, b) => a.dist - b.dist || a.uid.localeCompare(b.uid));
}
