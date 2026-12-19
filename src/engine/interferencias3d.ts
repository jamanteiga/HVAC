import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';
import { holguras, invasionZonas, type Obstaculo3d } from './obstaculos3d';
import { colisiones3d } from '../ui/informes3d';

export interface Interf { clave: string; tipo: 'ducto' | 'obstaculo' | 'zona'; uids: string[]; obst?: string; texto: string; /** mm; negativo o 0 = se atraviesan */ libre: number; grave: boolean }

/** Todas las interferencias de la red: ducto contra ducto (con aislamiento) y ducto contra obstáculo, con la holgura mínima pedida (mm). Ordenadas de más grave a menos. */
export function interferencias3d(D: DuctRow[], lay: Map<string, Tramo3d>, obst: Obstaculo3d[], holgura = 0): Interf[] {
  const cod = (u: string) => D.find(r => r.uid === u)?.codigo ?? u.slice(0, 4), out: Interf[] = [];
  for (const c of colisiones3d(D, lay, Math.max(0, holgura))) out.push({ clave: `d|${[c.a, c.b].sort().join('|')}`, tipo: 'ducto', uids: [c.a, c.b], texto: c.texto, libre: c.libre, grave: c.libre < 0 });
  for (const h of holguras(D, lay, obst, Math.max(0.5, holgura))) out.push({ clave: `o|${h.uid}|${h.obst}`, tipo: 'obstaculo', uids: [h.uid], obst: h.obst, libre: h.dist, grave: h.dist <= 0.5, texto: `${cod(h.uid)} ↔ ${h.nombre}: ${h.dist <= 0.5 ? 'se tocan o atraviesan' : `${h.dist} mm libres`}` });
  for (const z of invasionZonas(D, lay, obst)) out.push({ clave: `z|${z.uid}|${z.obst}`, tipo: 'zona', uids: [z.uid], obst: z.obst, libre: -z.prof, grave: true, texto: `${cod(z.uid)} invade «${z.nombre}» (${z.tipo === 'montaje' ? 'montaje' : 'mantenimiento'}) ${z.prof} mm` });
  return out.sort((x, y) => x.libre - y.libre);
}
