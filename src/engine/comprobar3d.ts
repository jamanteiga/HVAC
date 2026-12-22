// «Comprobar línea»: revisión de fiabilidad de una línea (o de toda la red) del visor 3D: compatibilidad de cada componente con su ducto,
// uniones entre tipos de ducto distintos, avisos del trazado y accesos de mantenimiento de dampers y válvulas.
import type { DuctRow } from './types';
import { layout3d, validar, raizDe, type Tramo3d } from './ductos3d';
import { catalogoComp, diamDeFila } from './ductos3dComp';
import { tipoBaseDeFila } from './componentesLinea';
import { TIPOS, unionEntre } from './compat';
import { vecinosLongComp, integridad3d } from './longComp3d';
import { invasionZonas, esZona, type Obstaculo3d } from './obstaculos3d';

export interface Hallazgo3d { uid: string; nivel: 'error' | 'aviso'; tema: 'compatibilidad' | 'union' | 'trazado' | 'montaje'; texto: string }
const nombreTipo = (id: ReturnType<typeof tipoBaseDeFila>) => (TIPOS.find(t => t.id === id)?.nombre ?? id).toLowerCase();
/** Componentes que necesitan acceso para mantenimiento (se actúan o se sustituyen desde fuera del ducto). */
const NECESITA_ACCESO = new Set(['damper', 'valvula']);

export function comprobarLinea(D: DuctRow[], obst: Obstaculo3d[] = [], raizUid?: string | null, lay: Map<string, Tramo3d> = layout3d(D)): Hallazgo3d[] {
  const out: Hallazgo3d[] = [], por = new Map(D.map(r => [r.uid, r]));
  const raiz = raizUid ? raizDe(D, raizUid)?.uid ?? null : null, enLinea = (u: string) => !raiz || raizDe(D, u)?.uid === raiz, cod = (r: DuctRow) => r.codigo || r.uid;
  // 1 · avisos del trazado e integridad de datos
  for (const a of validar(D, lay)) if (enLinea(a.uid)) { const r = por.get(a.uid); if (r) out.push({ uid: a.uid, nivel: a.tipo === 'cruce' ? 'error' : 'aviso', tema: 'trazado', texto: `${cod(r)}: ${a.texto}` }); }
  for (const a of integridad3d(D)) if (enLinea(a.uid)) out.push({ uid: a.uid, nivel: 'error', tema: 'trazado', texto: a.texto });
  for (const r of D) {
    if (!enLinea(r.uid)) continue; const c = r.comp; if (!c || c.pen || c.kind === 'generico' || r.inactivo) continue;
    // 2 · ¿existe este componente para el tipo y Ø del ducto en el que está?
    const v = vecinosLongComp(D, r.uid, lay), base = v.ant ?? v.sig ?? (r.continuaDe ? por.get(r.continuaDe) : undefined);
    if (base) {
      const cat = catalogoComp(base), ok = cat.some(i => i.nombre === c.nombre || (c.sub && i.clave === 'gen:' + c.sub));
      if (!ok) out.push({ uid: r.uid, nivel: 'error', tema: 'compatibilidad', texto: `${cod(r)}: «${c.nombre}» no existe para ${nombreTipo(tipoBaseDeFila(base))}${diamDeFila(base) ? ` Ø${diamDeFila(base)}` : ''}` });
    }
    // 4 · acceso de mantenimiento
    if (NECESITA_ACCESO.has(c.kind)) {
      const zonas = obst.filter(o => esZona(o) && o.tipo === 'mantenimiento' && o.ancla?.uid === r.uid);
      if (!zonas.length) out.push({ uid: r.uid, nivel: 'aviso', tema: 'montaje', texto: `${cod(r)}: «${c.nombre}» sin zona de mantenimiento definida (crea una en Obstáculos → zona de mantenimiento)` });
    }
  }
  // 3 · uniones entre tipos de ducto distintos (se saltan los componentes: cuenta el ducto de un lado y del otro)
  const origenDucto = (r: DuctRow): DuctRow | undefined => { let u = r.continuaDe || r.padre || null, n = 0; while (u && n++ < 30) { const x = por.get(u); if (!x) return undefined; if (!x.comp) return x; u = x.continuaDe || x.padre || null; } return undefined; };
  for (const r of D) {
    if (r.comp || r.inactivo || !enLinea(r.uid)) continue; const o = origenDucto(r); if (!o) continue;
    const ta = tipoBaseDeFila(o), tb = tipoBaseDeFila(r); if (ta === tb) continue;
    const [est, txt] = unionEntre(ta, tb), esCambio = r.elemento && /reducc|transic/i.test(r.elemento);
    if (est === 'si' || esCambio) continue;
    out.push({ uid: r.uid, nivel: est === 'no' ? 'error' : 'aviso', tema: 'union', texto: `${cod(o)} → ${cod(r)}: unión ${nombreTipo(ta)} con ${nombreTipo(tb)} · ${est === 'no' ? 'no prevista' : 'cobertura parcial'} (${txt})` });
  }
  // 4b · zonas de mantenimiento o montaje invadidas
  for (const iv of invasionZonas(D.filter(r => enLinea(r.uid)), lay, obst)) { const r = por.get(iv.uid); if (r) out.push({ uid: iv.uid, nivel: iv.tipo === 'mantenimiento' ? 'error' : 'aviso', tema: 'montaje', texto: `${cod(r)} invade «${iv.nombre}» ${iv.prof} mm` }); }
  const vistos = new Set<string>(); return out.filter(h => { const k = h.uid + h.texto; if (vistos.has(k)) return false; vistos.add(k); return true; }).sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'error' ? -1 : 1));
}
