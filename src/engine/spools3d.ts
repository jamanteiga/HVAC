import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';

/** Componentes en línea que cortan el spool (llevan brida/junta en sus dos extremos). Reducciones y tapones se quedan dentro del spool. */
const CORTAN = new Set(['damper', 'valvula', 'junta', 'juntaFlex', 'acoplamiento', 'generico', 'brida', 'terminal']);
export const cortaSpool = (kind?: string) => !!kind && CORTAN.has(kind);

export interface Spool3d {
  id: string; uids: string[]; linea: string; /** medidas representativas del primer tramo */ medidas: string;
  largo: number; /** peso de chapa (kg), sin aislante ni accesorios */ peso: number; nBridas: number; nRamales: number; nPuntos: number;
  /** extremos libres del spool (posición mm) */ extremos: [number, number, number][];
}
export interface Accesorio3d { uid: string; codigo: string; nombre: string; kind: string; largo: number; spoolAntes: string | null; spoolDespues: string | null }
export interface ResultadoSpools { spools: Spool3d[]; accesorios: Accesorio3d[]; spoolDe: Map<string, string> }

const RHO = 7850;
/** Peso de chapa de un tramo (kg): perímetro × espesor × longitud × ρ. */
export function pesoChapa(t: Tramo3d): number {
  const per = t.forma === 'circ' ? Math.PI * t.d : 2 * (t.a + t.h);
  return per * t.pared * t.long * RHO * 1e-9;
}

/** Parte la red en spools: una pieza se une a su origen (padre o tramo del que continúa) salvo que entre ambos haya una brida o un componente que corte. */
export function calcularSpools(D: DuctRow[], lay: Map<string, Tramo3d>): ResultadoSpools {
  const porUid = new Map(D.map(r => [r.uid, r])), padre = new Map<string, string>();
  const raiz = (u: string): string => { let x = u; while (padre.get(x) !== x) { const p = padre.get(x)!; padre.set(x, padre.get(p)!); x = padre.get(x)!; } return x; };
  const esComp = (u: string) => cortaSpool(lay.get(u)?.comp);
  const nuevos = D.filter(r => lay.has(r.uid) && !esComp(r.uid));
  for (const r of nuevos) padre.set(r.uid, r.uid);
  const origenDe = (r: DuctRow) => r.continuaDe || r.padre || null;
  for (const r of nuevos) {
    const o = origenDe(r); if (!o || !padre.has(o)) continue;
    const to = lay.get(o)!, tr = lay.get(r.uid)!;
    if (to.brFin || tr.brIni) continue; // brida entre ambos
    padre.set(raiz(r.uid), raiz(o));
  }
  // numeración estable: por orden de aparición en la tabla
  const num = new Map<string, number>(), grupos = new Map<string, string[]>();
  for (const r of nuevos) { const g = raiz(r.uid); if (!num.has(g)) num.set(g, num.size + 1); (grupos.get(g) ?? grupos.set(g, []).get(g)!).push(r.uid); }
  const idDe = (g: string) => `S${String(num.get(g)).padStart(2, '0')}`;
  const spoolDe = new Map<string, string>(); for (const [g, us] of grupos) for (const u of us) spoolDe.set(u, idDe(g));
  const spools: Spool3d[] = [];
  for (const [g, us] of grupos) {
    const ts = us.map(u => lay.get(u)!), t0 = ts[0], set = new Set(us);
    const medidas = t0.forma === 'circ' ? `Ø${t0.d}` : `${t0.a}x${t0.h}`;
    let nBridas = 0, nRamales = 0, nPuntos = 0; const ext: [number, number, number][] = [];
    for (const t of ts) {
      if (t.brIni) nBridas++; if (t.brFin) nBridas++; nPuntos += t.pts?.length ?? 0;
      const r = porUid.get(t.uid)!, o = origenDe(r);
      if (r.padre && !r.continuaDe) nRamales++;
      if (!o || !set.has(o)) ext.push(t.p0);
      if (!D.some(x => origenDe(x) === t.uid && set.has(x.uid))) ext.push(t.p1);
    }
    spools.push({ id: idDe(g), uids: us, linea: t0.linea, medidas, largo: Math.round(ts.reduce((s, t) => s + t.long, 0)), peso: Math.round(ts.reduce((s, t) => s + pesoChapa(t), 0) * 10) / 10, nBridas, nRamales, nPuntos, extremos: ext });
  }
  const accesorios: Accesorio3d[] = D.filter(r => lay.has(r.uid) && esComp(r.uid)).map(r => {
    const t = lay.get(r.uid)!, o = origenDe(r), hijo = D.find(x => origenDe(x) === r.uid && !esComp(x.uid));
    return { uid: r.uid, codigo: r.codigo ?? '', nombre: r.comp?.nombre ?? t.comp ?? '', kind: t.comp ?? '', largo: Math.round(t.long), spoolAntes: o ? spoolDe.get(o) ?? null : null, spoolDespues: hijo ? spoolDe.get(hijo.uid) ?? null : null };
  });
  return { spools, accesorios, spoolDe };
}
