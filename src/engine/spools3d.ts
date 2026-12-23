import type { DuctRow } from './types';
import type { Tramo3d } from './ductos3d';
import { piezas3d } from './ductos3dPiezas';
import { layout3d } from './ductos3d';

/** Componentes en línea que cortan el spool (llevan brida/junta en sus dos extremos). Reducciones y tapones se quedan dentro del spool. */
const CORTAN = new Set(['damper', 'valvula', 'junta', 'juntaFlex', 'acoplamiento', 'generico', 'brida', 'terminal']);
export const cortaSpool = (kind?: string) => !!kind && CORTAN.has(kind);

export interface Spool3d {
  id: string; uids: string[]; linea: string; /** medidas representativas del primer tramo */ medidas: string;
  largo: number; /** peso de chapa (kg), sin aislante ni accesorios */ peso: number; nBridas: number; nRamales: number; nPuntos: number; /** spool propio de una penetración */ penetracion?: boolean;
  /** extremos libres del spool (posición mm) */ extremos: [number, number, number][];
}
export interface Accesorio3d { uid: string; codigo: string; nombre: string; kind: string; largo: number; spoolAntes: string | null; spoolDespues: string | null }
export interface ResultadoSpools { spools: Spool3d[]; accesorios: Accesorio3d[]; spoolDe: Map<string, string>; /** uniones embridadas (una junta de JUNTA_MM entre cada par de bridas) */ nJuntas: number }

/** Espesor de la junta que va entre cada par de bridas (mm). Cada cara de brida «pierde» la mitad en la longitud del spool entre caras. */
export const JUNTA_MM = 3;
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
  /** La penetración (7.14.3) es siempre un spool propio: con sus bridas, anillo y juntas va aparte y nunca se une ni se corta con los tramos vecinos. */
  const esPen = (u: string) => !!porUid.get(u)?.comp?.pen;
  const esComp = (u: string) => cortaSpool(lay.get(u)?.comp) && !esPen(u);
  const nuevos = D.filter(r => lay.has(r.uid) && !esComp(r.uid));
  for (const r of nuevos) padre.set(r.uid, r.uid);
  const origenDe = (r: DuctRow) => r.continuaDe || r.padre || null;
  for (const r of nuevos) {
    const o = origenDe(r); if (!o || !padre.has(o)) continue;
    const to = lay.get(o)!, tr = lay.get(r.uid)!;
    if (to.brFin || tr.brIni || esPen(o) || esPen(r.uid)) continue; // brida entre ambos, o una penetración (spool propio)
    padre.set(raiz(r.uid), raiz(o));
  }
  // numeración estable: por orden de aparición en la tabla
  const num = new Map<string, number>(), grupos = new Map<string, string[]>();
  for (const r of nuevos) { const g = raiz(r.uid); if (!num.has(g)) num.set(g, num.size + 1); (grupos.get(g) ?? grupos.set(g, []).get(g)!).push(r.uid); }
  const idDe = (g: string) => `S${String(num.get(g)).padStart(2, '0')}`;
  const spoolDe = new Map<string, string>(); for (const [g, us] of grupos) for (const u of us) spoolDe.set(u, idDe(g));
  let nJuntas = 0; for (const r of nuevos) { if (esPen(r.uid)) { nJuntas += 2; continue; } const o = origenDe(r); if (!o || !padre.has(o)) continue; if (esPen(o)) continue; if (lay.get(o)!.brFin || lay.get(r.uid)!.brIni) nJuntas++; }
  const spools: Spool3d[] = [];
  for (const [g, us] of grupos) {
    const ts = us.map(u => lay.get(u)!), t0 = ts[0], set = new Set(us);
    const medidas = t0.forma === 'circ' ? `Ø${t0.d}` : `${t0.a}x${t0.h}`;
    let nBridas = 0, nRamales = 0, nPuntos = 0; const ext: [number, number, number][] = [];
    for (const t of ts) {
      if (t.brIni) nBridas++; if (t.brFin) nBridas++; if (esPen(t.uid)) nBridas = 2; nPuntos += t.pts?.length ?? 0;
      const r = porUid.get(t.uid)!, o = origenDe(r);
      if (r.padre && !r.continuaDe) nRamales++;
      if (!o || !set.has(o)) ext.push(t.p0);
      if (!D.some(x => origenDe(x) === t.uid && set.has(x.uid))) ext.push(t.p1);
    }
    spools.push({ id: idDe(g), uids: us, linea: t0.linea, medidas, largo: Math.round(ts.reduce((s, t) => s + t.long, 0) - nBridas * JUNTA_MM / 2), peso: Math.round(ts.reduce((s, t) => s + pesoChapa(t), 0) * 10) / 10, nBridas, nRamales, nPuntos, extremos: ext, ...(ts.some(t => esPen(t.uid)) ? { penetracion: true } : {}) });
  }
  const accesorios: Accesorio3d[] = D.filter(r => lay.has(r.uid) && esComp(r.uid)).map(r => {
    const t = lay.get(r.uid)!, o = origenDe(r), hijo = D.find(x => origenDe(x) === r.uid && !esComp(x.uid));
    return { uid: r.uid, codigo: r.codigo ?? '', nombre: r.comp?.nombre ?? t.comp ?? '', kind: t.comp ?? '', largo: Math.round(t.long), spoolAntes: o ? spoolDe.get(o) ?? null : null, spoolDespues: hijo ? spoolDe.get(hijo.uid) ?? null : null };
  });
  return { spools, accesorios, spoolDe, nJuntas };
}

export interface LimitesSpool { /** longitud máxima desarrollada entre caras de brida (mm); 0 = sin límite */ maxL: number; /** peso máximo de chapa (kg); 0 = sin límite */ maxP: number }
export interface ResultadoLim extends ResultadoSpools { /** red con los tramos partidos en los cortes automáticos (uid `x#2`, `x#3`…), para dibujar y exportar */ D2: DuctRow[]; lay2: Map<string, Tramo3d>; cortes: number }
const MINP = 150;
/** Ducto espiro: entre una brida de spooleado y el codo debe quedar, como mínimo, este tramo de ducto recto (mm). */
export const RECTO_MIN_ESPIRO = 500;

/** Calcula los spools y, si un spool supera la longitud o el peso máximos, lo parte con bridas de corte (solo en el cálculo, sin tocar el modelo). */
export function calcularSpoolsLim(D: DuctRow[], lay: Map<string, Tramo3d>, lim: LimitesSpool | null): ResultadoLim {
  const base = calcularSpools(D, lay), maxL = lim && lim.maxL > 0 ? lim.maxL : Infinity, maxP = lim && lim.maxP > 0 ? lim.maxP : Infinity;
  if (!isFinite(maxL) && !isFinite(maxP)) return { ...base, D2: D, lay2: lay, cortes: 0 };
  const porUid = new Map(D.map(r => [r.uid, r])), origenDe = (r: DuctRow) => r.continuaDe || r.padre || null;
  const cortes = new Map<string, number[]>(), cortaIni = new Set<string>();
  // Espiro: la brida nunca va al final de un codo; entre ella y el codo (antes o después) queda un tramo recto de, al menos, RECTO_MIN_ESPIRO mm → intervalo [lo, hi] donde se puede cortar cada tramo
  const pz = piezas3d([...lay.values()]), conCodoIni = new Set(pz.codos.map(c => c.B.uid)), conCodoFin = new Set(pz.codos.map(c => c.A.uid));
  const rango = (u: string): [number, number] | null => { const t = lay.get(u); if (!t?.espiro) return null; const tr = pz.trim.get(u) ?? [0, 0]; return [conCodoIni.has(u) ? tr[0] + RECTO_MIN_ESPIRO : 0, t.long - (conCodoFin.has(u) ? tr[1] + RECTO_MIN_ESPIRO : 0)]; };
  for (const sp of base.spools) {
    const set = new Set(sp.uids), hijos = (u: string) => D.filter(x => set.has(x.uid) && origenDe(x) === u).map(x => x.uid), raiz = sp.uids.find(u => { const o = origenDe(porUid.get(u)!); return !o || !set.has(o); }) ?? sp.uids[0];
    type Pz = { len: number; kg: number };
    const visita = (u: string, cur: Pz) => {
      if (porUid.get(u)?.comp?.pen) { for (const h of hijos(u)) visita(h, { len: -JUNTA_MM / 2, kg: 0 }); return; } // la penetración nunca se corta
      const t = lay.get(u)!, w = t.long > 0 ? pesoChapa(t) / t.long : 0; let pos = 0, c = cur;
      for (let guard = 0; pos < t.long - 0.5 && guard < 200; guard++) {
        const resto = t.long - pos, room = Math.min(maxL - c.len, w > 0 ? (maxP - c.kg) / w : Infinity);
        const rgU = rango(u), hc = rgU && conCodoFin.has(u) ? hijos(u).find(h => conCodoIni.has(h) && rango(h)) : undefined, loH = hc ? rango(hc)![0] : 0;
        if (hc && rgU && rgU[1] - pos >= MINP && resto + loH > room + 0.5 && room >= resto - 0.5) { // no cabe hasta 500 mm pasado el codo: se corta antes del codo, a 500 mm de él
          const corte = rgU[1]; c.len += corte - pos; c.kg += (corte - pos) * w; (cortes.get(u) ?? cortes.set(u, []).get(u)!).push(Math.round(corte)); pos = corte; c = { len: -JUNTA_MM / 2, kg: 0 }; continue;
        }
        if (room >= resto - 0.5) { c.len += resto; c.kg += resto * w; pos = t.long; break; }
        const rg = rango(u);
        if (rg && (conCodoIni.has(u) || conCodoFin.has(u))) { // espiro junto a un codo: la brida solo puede ir dentro de [lo, hi]
          let corte = pos + Math.max(room - JUNTA_MM / 2, MINP); corte = Math.min(corte, rg[1]); corte = Math.max(corte, rg[0]);
          if (rg[1] < rg[0] || corte <= pos + 0.5 || corte >= t.long - 0.5) { c.len += resto; c.kg += resto * w; pos = t.long; break; }
          c.len += corte - pos; c.kg += (corte - pos) * w; (cortes.get(u) ?? cortes.set(u, []).get(u)!).push(Math.round(corte)); pos = corte; c = { len: -JUNTA_MM / 2, kg: 0 }; continue;
        }
        if (room >= MINP || c.len === 0) { const r = Math.max(room - JUNTA_MM / 2, MINP), corte = Math.min(t.long - 1, pos + r); if (corte >= t.long - MINP / 2 && room < resto) { const alt = t.long - MINP; if (alt - pos >= MINP) { c.len += alt - pos; c.kg += (alt - pos) * w; (cortes.get(u) ?? cortes.set(u, []).get(u)!).push(Math.round(alt)); pos = alt; c = { len: -JUNTA_MM / 2, kg: 0 }; continue; } c.len += resto; c.kg += resto * w; pos = t.long; break; } c.len += corte - pos; c.kg += (corte - pos) * w; (cortes.get(u) ?? cortes.set(u, []).get(u)!).push(Math.round(corte)); pos = corte; c = { len: -JUNTA_MM / 2, kg: 0 }; }
        else { if (pos === 0) cortaIni.add(u); else (cortes.get(u) ?? cortes.set(u, []).get(u)!).push(Math.round(pos)); c = { len: -JUNTA_MM / 2, kg: 0 }; }
      }
      const fin = c; for (const h of hijos(u)) visita(h, fin);
    };
    visita(raiz, { len: 0, kg: 0 });
  }
  if (!cortes.size && !cortaIni.size) return { ...base, D2: D, lay2: lay, cortes: 0 };
  // Red virtual: cada tramo cortado se convierte en una cadena de partes unidas por brida
  const ultima = new Map<string, string>(), D2: DuctRow[] = [], lay2 = new Map<string, Tramo3d>(); let n = 0;
  for (const r of D) {
    const t = lay.get(r.uid); if (!t) { D2.push(r); continue; }
    const cs = [...new Set(cortes.get(r.uid) ?? [])].sort((a, b) => a - b).filter(x => x > 0 && x < t.long), ini = cortaIni.has(r.uid);
    if (!cs.length && !ini) { D2.push(r); lay2.set(r.uid, t); continue; }
    const lim2 = [0, ...cs, t.long], dir: [number, number, number] = [(t.p1[0] - t.p0[0]) / (t.long || 1), (t.p1[1] - t.p0[1]) / (t.long || 1), (t.p1[2] - t.p0[2]) / (t.long || 1)];
    let prev = ''; n += cs.length + (ini ? 1 : 0);
    for (let k = 0; k < lim2.length - 1; k++) {
      const a = lim2[k], b = lim2[k + 1], uid = k === 0 ? r.uid : `${r.uid}#${k + 1}`, p = (d: number): [number, number, number] => [t.p0[0] + dir[0] * d, t.p0[1] + dir[1] * d, t.p0[2] + dir[2] * d];
      const row = k === 0 ? r : ({ ...r, uid, continuaDe: prev, padre: r.padre ?? null, codigo: `${r.codigo}.${k + 1}` } as DuctRow);
      D2.push(row); lay2.set(uid, { ...t, uid, p0: p(a), p1: p(b), long: b - a, brIni: k === 0 ? (t.brIni ?? (ini ? 'corte' : undefined)) : 'corte', brFin: k === lim2.length - 2 ? t.brFin : 'corte', pts: (t.pts ?? []).filter(q => q.d >= a && q.d <= b).map(q => ({ ...q, d: q.d - a })) });
      prev = uid;
    }
    ultima.set(r.uid, prev);
  }
  for (let i = 0; i < D2.length; i++) { const r = D2[i], o = r.continuaDe && !r.uid.includes('#') ? ultima.get(r.continuaDe) : undefined, o2 = r.padre && !r.uid.includes('#') ? ultima.get(r.padre) : undefined; if (o || o2) D2[i] = { ...r, ...(o ? { continuaDe: o } : {}), ...(o2 ? { padre: o2 } : {}) }; }
  return { ...calcularSpools(D2, lay2), D2, lay2, cortes: n };
}

/** ¿El spool lleva un codo de ducto espiro? Ahí se exige RECTO_MIN_ESPIRO a cada lado de la brida, así que puede superar el límite si los tramos son cortos. */
export function spoolConCodoEspiro(res: ResultadoLim, s: Spool3d): boolean {
  const l3 = layout3d(res.D2), pz = piezas3d([...l3.values()]), set = new Set(s.uids);
  return pz.codos.some(c => (set.has(c.A.uid) || set.has(c.B.uid)) && c.A.espiro);
}
