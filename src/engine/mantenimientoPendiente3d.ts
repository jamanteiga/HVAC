/**
 * Comprobaciones informativas del trazado 3D (solo lectura, no modifican nada):
 *  · espacio libre de mantenimiento alrededor de dampers, válvulas, registros, cortafuegos y filtros;
 *  · pendiente de cada tramo, puntos bajos del trazado (donde se acumularía agua o condensado) y tramos casi horizontales.
 * El eje vertical es Z (hacia arriba).
 */
import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';
import { cajaTramo, cajaDe, distCajas, distTramoGirada, esZona, type Obstaculo3d, type Caja } from './obstaculos3d';

/** Componentes que necesitan acceso para manejarlos o inspeccionarlos */
export const REQUIERE_ACCESO = /damper|valvula|compuerta|registro|cortafuego|filtro/i;
const origenDe = (r: DuctRow, por: Map<string, DuctRow>) => { const o = r.continuaDe || r.padre || null; return o && por.has(o) ? o : null; };

export interface FaltaAcceso { uid: string; /** lo que invade el espacio: código de tramo o nombre del obstáculo */ con: string; tipo: 'tramo' | 'obstaculo'; /** distancia libre (mm) */ dist: number }

/** Caja del componente ampliada `libre` mm solo en los dos ejes perpendiculares al suyo (a lo largo del eje la red sigue, y es normal). */
function cajaAcceso(t: Tramo3d, libre: number): Caja {
  const c = cajaTramo(t), ax = [0, 1, 2].reduce((b, i) => (Math.abs(t.v[i]) > Math.abs(t.v[b]) ? i : b), 0);
  return { lo: c.lo.map((x, i) => (i === ax ? x : x - libre)) as Caja['lo'], hi: c.hi.map((x, i) => (i === ax ? x : x + libre)) as Caja['hi'] };
}

/** Tramos y obstáculos que invaden el espacio libre (mm) alrededor de cada componente que requiere acceso. Ordenado de menor a mayor distancia. */
export function faltaAcceso(D: DuctRow[], lay: Map<string, Tramo3d>, obst: Obstaculo3d[], libre: number): FaltaAcceso[] {
  const out: FaltaAcceso[] = []; if (!(libre > 0)) return out;
  const por = new Map(D.map(r => [r.uid, r])), cod = (u: string) => por.get(u)?.codigo ?? u;
  const conectado = (a: string, b: string) => origenDe(por.get(a)!, por) === b || origenDe(por.get(b)!, por) === a;
  for (const r of D) {
    const t = lay.get(r.uid); if (!t?.comp || !REQUIERE_ACCESO.test(t.comp)) continue;
    const zona = cajaAcceso(t, libre), cuerpo = cajaTramo(t);
    for (const o of D) {
      if (o.uid === r.uid || conectado(r.uid, o.uid)) continue; const u = lay.get(o.uid); if (!u || u.long < 1) continue;
      if (distCajas(zona, cajaTramo(u)) > 0) continue; const d = distCajas(cuerpo, cajaTramo(u));
      if (d < libre) out.push({ uid: r.uid, con: cod(o.uid), tipo: 'tramo', dist: Math.round(d) });
    }
    for (const ob of obst) {
      if (esZona(ob) || ob.atravesable) continue;
      const d = ob.or ? distTramoGirada(t, ob.or) : distCajas(cuerpo, cajaDe(ob)); if (d >= libre) continue;
      if (!ob.or && distCajas(zona, cajaDe(ob)) > 0) continue;
      out.push({ uid: r.uid, con: ob.nombre, tipo: 'obstaculo', dist: Math.round(d) });
    }
  }
  return out.sort((a, b) => a.dist - b.dist || a.uid.localeCompare(b.uid));
}

export interface PendienteTramo { uid: string; /** % de subida de p0 a p1 (negativo = baja) */ pct: number; clase: 'horizontal' | 'inclinado' | 'vertical' }
export interface PuntoBajo { /** tramo que arranca en el punto bajo (o en el primer extremo del valle) */ uid: string; z: number; /** mm que baja el trazado hasta él desde el punto más alto de los dos tramos */ caida: number }
export interface ResultadoPendiente { tramos: PendienteTramo[]; bajos: PuntoBajo[]; /** horizontales con menos de `minimaPct` de pendiente (solo si se pide) */ planos: string[] }

/**
 * Pendiente por tramo y puntos bajos. Punto bajo: unión de un tramo y el siguiente en la que la cota Z es menor que en los otros dos extremos
 * (al menos `caidaMin` mm). `minimaPct` > 0 marca los tramos horizontales con menos pendiente que esa.
 */
export function pendientes(D: DuctRow[], lay: Map<string, Tramo3d>, minimaPct = 0, caidaMin = 50): ResultadoPendiente {
  const por = new Map(D.map(r => [r.uid, r])), tramos: PendienteTramo[] = [], bajos: PuntoBajo[] = [], planos: string[] = [];
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.comp || t.long < 1) continue;
    const dz = t.p1[2] - t.p0[2], lh = Math.hypot(t.p1[0] - t.p0[0], t.p1[1] - t.p0[1]);
    if (lh < 0.01 * t.long) { tramos.push({ uid: r.uid, pct: dz >= 0 ? Infinity : -Infinity, clase: 'vertical' }); continue; }
    const pct = (dz / lh) * 100, clase = Math.abs(pct) < 0.05 ? 'horizontal' : 'inclinado';
    tramos.push({ uid: r.uid, pct, clase });
    if (minimaPct > 0 && Math.abs(pct) < minimaPct) planos.push(r.uid);
  }
  // puntos bajos: se recorre cada camino de la raíz a una hoja y se buscan los valles de la cota Z (un valle puede ser un punto o un tramo horizontal)
  const hijos = new Set<string>(); for (const r of D) { const o = origenDe(r, por); if (o) hijos.add(o); }
  const visto = new Set<string>();
  for (const hoja of D) {
    if (hijos.has(hoja.uid) || !lay.has(hoja.uid)) continue;
    const camino: Tramo3d[] = []; let u: string | null = hoja.uid, n = 0;
    while (u && n++ < 5000) { const t = lay.get(u); if (t && !t.comp && t.long >= 1) camino.unshift(t); u = por.get(u) ? origenDe(por.get(u)!, por) : null; }
    if (camino.length < 2) continue;
    const z = [camino[0].p0[2], ...camino.map(t => t.p1[2])];
    for (let s0 = 1; s0 < z.length - 1;) {
      let e = s0; while (e + 1 < z.length && Math.abs(z[e + 1] - z[s0]) <= 1) e++;
      if (e >= z.length - 1) break;
      let l = s0 - 1, altoI = z[l]; if (z[l] - z[s0] > 1) { while (l > 0 && z[l - 1] >= z[l] - 1) altoI = Math.max(altoI, z[--l]); } else altoI = -Infinity;
      let rr = e + 1, altoD = z[rr]; if (z[rr] - z[s0] > 1) { while (rr < z.length - 1 && z[rr + 1] >= z[rr] - 1) altoD = Math.max(altoD, z[++rr]); } else altoD = -Infinity;
      const caida = Math.min(altoI, altoD) - z[s0], t = camino[s0];
      if (caida >= caidaMin && !visto.has(t.uid)) { visto.add(t.uid); bajos.push({ uid: t.uid, z: Math.round(z[s0]), caida: Math.round(caida) }); }
      s0 = e + 1;
    }
  }
  return { tramos, bajos: bajos.sort((a, b) => b.caida - a.caida || a.uid.localeCompare(b.uid)), planos };
}
