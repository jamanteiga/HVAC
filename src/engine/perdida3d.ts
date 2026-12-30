/**
 * Pérdida de carga de la red 3D — SOLO INFORMATIVA.
 * Función pura: no escribe en las filas ni en el proyecto, y nada más la usa para calcular. Se ve en «Revisión» (y en su PDF) y en el color por pérdida acumulada.
 * Método (el mismo del módulo de pérdidas 2D): fricción de Darcy-Weisbach con Colebrook en cada tramo, y pérdidas singulares K·ρv²/2 con la K de la tabla de accesorios del proyecto.
 * El aire va de la raíz (línea principal) hacia las hojas: la pérdida hasta una hoja es la suma de su camino.
 */
import type { Accessory, DuctRow, Material } from './types';
import type { Tramo3d } from './ductos3d';
import { piezas3d } from './ductos3dPiezas';
import { colebrook } from './friction';
import { airProps } from './air';

export interface DatosAire { tC: number; presionPa: number }
export interface PerdidaTramo {
  uid: string; v: number | null; /** fricción (Pa) */ fric: number; /** singulares (Pa) */ sing: number; dp: number; /** suma desde la raíz hasta el final de este tramo (Pa) */ acum: number;
  piezas: { nombre: string; k: number; dp: number }[]; sinCaudal: boolean;
}
export interface HojaPerdida { uid: string; acum: number; /** Pa que sobran respecto al camino crítico: lo que habría que regular */ exceso: number; /** primer tramo del ramal que se separa del camino crítico (donde se regularía) */ ramal: string | null }
export interface ResultadoPerdida {
  tramos: Map<string, PerdidaTramo>; hojas: HojaPerdida[]; critica: HojaPerdida | null; caminoCritico: string[];
  sinCaudal: number; /** componentes sin K en la tabla de accesorios (no suman) */ sinK: string[]; rho: number; supuestos: string[];
}

export const SUPUESTOS = [
  'Solo informativa: no modifica ningún dato ni se usa en otro cálculo.',
  'Fricción: Darcy-Weisbach con Colebrook (acero galvanizado) y el caudal de cada tramo.',
  'Singulares: K de la tabla de accesorios del proyecto. Codos: por ángulo (90°: radio largo si R ≥ lado mayor); reductores: reducción o expansión gradual (con la velocidad de la sección menor); derivaciones: Te balanceada o abrupta (las tomas laterales cuentan como abrupta), aplicada al ramal; el paso recto no pierde.',
  'Componentes (dampers, válvulas…): solo cuentan si su nombre está en la tabla de accesorios. No incluye terminales ni equipos.',
  'Se suma el tramo completo del que cuelga cada ramal (la derivación se supone al final del tramo origen).',
];

const area = (t: Tramo3d) => (t.forma === 'circ' ? Math.PI * t.d * t.d / 4 : t.a * t.h) / 1e6;
const dh = (t: Tramo3d) => (t.forma === 'circ' ? t.d : (2 * t.a * t.h) / (t.a + t.h)) / 1000;
const kDe = (acc: Map<string, number>, n: string) => acc.get(n.trim());
const ANG = [15, 30, 45, 60, 90] as const;

export function perdidaRed(D: DuctRow[], lay: Map<string, Tramo3d>, aire: DatosAire, accessories: Accessory[], materials: Material[]): ResultadoPerdida {
  const air = airProps(aire.tC, aire.presionPa), rho = air.rho;
  const acc = new Map(accessories.map(a => [a.name.trim(), a.k] as [string, number]));
  const eps = (materials.find(m => /galvaniz/i.test(m.name))?.roughness ?? 0.15) / 1000;
  const porUid = new Map(D.map(r => [r.uid, r])), res = new Map<string, PerdidaTramo>(), sinK = new Set<string>();
  const vel = new Map<string, number>();
  for (const r of D) { const t = lay.get(r.uid); if (t && r.eCaudal && area(t) > 0) vel.set(r.uid, r.eCaudal / 3600 / area(t)); }
  const q = (v: number) => (rho * v * v) / 2;

  // fricción
  for (const r of D) {
    const t = lay.get(r.uid); if (!t) continue; const v = vel.get(r.uid) ?? null;
    const p: PerdidaTramo = { uid: r.uid, v, fric: 0, sing: 0, dp: 0, acum: 0, piezas: [], sinCaudal: v == null };
    if (v != null && !t.comp && t.long > 0) { const d = dh(t), re = (v * d) / air.nu, f = colebrook(re, eps, d); if (Number.isFinite(f)) p.fric = f * (t.long / 1000 / d) * q(v); }
    res.set(r.uid, p);
  }
  const suma = (uid: string, nombre: string, k: number | undefined, v: number | undefined) => {
    const p = res.get(uid); if (!p) return; if (k == null) { sinK.add(nombre); return; } if (v == null) return;
    const dp = k * q(v); p.piezas.push({ nombre, k, dp }); p.sing += dp;
  };

  // singulares de las piezas de forma
  const pz = piezas3d([...lay.values()]);
  for (const c of pz.codos) {
    const deg = (c.theta * 180) / Math.PI, v = Math.max(vel.get(c.A.uid) ?? 0, vel.get(c.B.uid) ?? 0) || undefined;
    const lado = c.A.forma === 'circ' ? c.A.d : Math.max(c.A.a, c.A.h);
    if (deg > 75) { const n = c.R >= lado ? 'Codo 90 radio largo' : 'Codo 90 radio corto', k = kDe(acc, n); suma(c.uid, n, k == null ? undefined : k * (deg > 100 ? deg / 90 : 1), v); }
    else { const a = ANG.reduce((b, x) => (Math.abs(x - deg) < Math.abs(b - deg) ? x : b), ANG[0]), n = `Codo ${a}`; suma(c.uid, n, kDe(acc, n), v); }
  }
  for (const rd of pz.reductores) {
    const aA = area(rd.A), aB = area(rd.B), n = aB < aA ? 'Reducción gradual 10-20%' : 'Expansión gradual', v = Math.max(vel.get(rd.A.uid) ?? 0, vel.get(rd.B.uid) ?? 0) || undefined;
    if (Math.abs(aA - aB) / Math.max(aA, aB) > 0.02) suma(rd.B.uid, n, kDe(acc, n), v);
  }
  for (const d of pz.derivs) { const n = d.B.derivTipo === 'tRadio' || d.B.derivTipo === 'pantalon' ? 'Te derivación balanceada' : 'Te derivación abrupta'; suma(d.uid, n, kDe(acc, n), vel.get(d.uid)); }
  for (const p of pz.pantalones) suma(p.uid, 'Te derivación balanceada', kDe(acc, 'Te derivación balanceada'), vel.get(p.uid));
  // Tomas laterales (el ramal sale directo de la cara del principal): derivación abrupta, con la velocidad del ramal. Las que ya tienen pieza de derivación no se cuentan dos veces.
  const conPieza = new Set([...pz.derivs.map(d => d.uid), ...pz.pantalones.map(p => p.uid)]);
  for (const r of D) if (r.toma && r.padre && !r.continuaDe && lay.has(r.uid) && !conPieza.has(r.uid)) suma(r.uid, 'Te derivación abrupta', kDe(acc, 'Te derivación abrupta'), vel.get(r.uid));
  for (const r of D) { const t = lay.get(r.uid); if (t?.comp && r.comp) suma(r.uid, r.comp.nombre, kDe(acc, r.comp.nombre), vel.get(r.uid)); }

  for (const p of res.values()) p.dp = p.fric + p.sing;

  // acumulado desde la raíz
  const origen = (u: string) => { const r = porUid.get(u); const o = r?.continuaDe || r?.padre || null; return o && porUid.has(o) ? o : null; };
  const hecho = new Map<string, number>(), enCurso = new Set<string>();
  const acum = (u: string): number => {
    if (hecho.has(u)) return hecho.get(u)!; if (enCurso.has(u)) return 0; enCurso.add(u);
    const o = origen(u), v = (o ? acum(o) : 0) + (res.get(u)?.dp ?? 0); enCurso.delete(u); hecho.set(u, v); return v;
  };
  for (const u of res.keys()) res.get(u)!.acum = acum(u);

  // hojas, camino crítico y exceso por hoja
  const conHijos = new Set<string>(); for (const r of D) { const o = origen(r.uid); if (o) conHijos.add(o); }
  const hojasU = D.filter(r => !conHijos.has(r.uid) && lay.has(r.uid)).map(r => r.uid);
  const camino = (u: string) => { const c: string[] = []; let x: string | null = u, n = 0; while (x && n++ < 5000) { c.push(x); x = origen(x); } return c.reverse(); };
  let crit: string | null = null; for (const u of hojasU) if (!crit || res.get(u)!.acum > res.get(crit)!.acum + 1e-9) crit = u;
  const caminoCritico = crit ? camino(crit) : [], enCrit = new Set(caminoCritico), max = crit ? res.get(crit)!.acum : 0;
  const hojas: HojaPerdida[] = hojasU.map(u => {
    const c = camino(u); let ramal: string | null = null; for (let i = 0; i < c.length; i++) if (!enCrit.has(c[i])) { ramal = c[i]; break; }
    return { uid: u, acum: res.get(u)!.acum, exceso: Math.max(0, max - res.get(u)!.acum), ramal };
  }).sort((a, b) => b.acum - a.acum || a.uid.localeCompare(b.uid));
  return { tramos: res, hojas, critica: hojas.find(h => h.uid === crit) ?? null, caminoCritico, sinCaudal: [...res.values()].filter(p => p.sinCaudal && !lay.get(p.uid)?.comp).length, sinK: [...sinK].sort(), rho, supuestos: SUPUESTOS };
}

/* ───────── Tabla por tramo y desglose del camino crítico (también solo informativos: lectura pura) ───────── */
export interface FilaPerdida {
  uid: string; codigo: string; linea: string; medidas: string; longMm: number; caudal: number | null; v: number | null;
  fric: number; sing: number; dp: number; acum: number; /** % de la pérdida del camino crítico que aporta este tramo (0 si no está en él) */ pctCritico: number; enCritico: boolean; piezas: string;
}
const medTxt = (t: Tramo3d) => (t.forma === 'circ' ? `Ø${t.d}` : `${t.a}x${t.h}`);
export function tablaPerdida(D: DuctRow[], lay: Map<string, Tramo3d>, r: ResultadoPerdida): FilaPerdida[] {
  const crit = new Set(r.caminoCritico), tot = r.critica?.acum ?? 0, filas: FilaPerdida[] = [];
  for (const row of D) {
    const t = lay.get(row.uid), p = r.tramos.get(row.uid); if (!t || !p) continue;
    filas.push({ uid: row.uid, codigo: String(row.codigo ?? ''), linea: String(row.linea ?? ''), medidas: medTxt(t), longMm: Math.round(t.long), caudal: row.eCaudal ?? null, v: p.v, fric: p.fric, sing: p.sing, dp: p.dp, acum: p.acum,
      enCritico: crit.has(row.uid), pctCritico: crit.has(row.uid) && tot > 0 ? (p.dp / tot) * 100 : 0, piezas: p.piezas.map(x => `${x.nombre} (K ${x.k}) ${x.dp.toFixed(1)} Pa`).join('; ') });
  }
  return filas;
}
export const CAB_PERDIDA = ['Código', 'Línea', 'Medidas', 'Longitud (mm)', 'Caudal (m³/h)', 'Velocidad (m/s)', 'Fricción (Pa)', 'Singulares (Pa)', 'Pérdida del tramo (Pa)', 'Acumulada desde el origen (Pa)', '% del camino crítico', 'Piezas con K'];
export const filaPerdidaXls = (f: FilaPerdida): (string | number)[] => [f.codigo, f.linea, f.medidas, f.longMm, f.caudal ?? '', f.v == null ? '' : +f.v.toFixed(2), +f.fric.toFixed(2), +f.sing.toFixed(2), +f.dp.toFixed(2), +f.acum.toFixed(2), f.enCritico ? +f.pctCritico.toFixed(1) : '', f.piezas];

export interface DesglosePerdida {
  total: number; fric: number; sing: number; pctSing: number;
  /** piezas del camino crítico, de más a menos pérdida */ piezas: { uid: string; nombre: string; k: number; dp: number; pct: number }[];
  /** tramos del camino crítico, de más a menos pérdida */ tramos: { uid: string; dp: number; fric: number; sing: number; pct: number }[];
}
export function desglosePerdida(r: ResultadoPerdida): DesglosePerdida {
  let fric = 0, sing = 0; const piezas: DesglosePerdida['piezas'] = [], tramos: DesglosePerdida['tramos'] = [];
  for (const u of r.caminoCritico) { const p = r.tramos.get(u); if (!p) continue; fric += p.fric; sing += p.sing; for (const x of p.piezas) piezas.push({ uid: u, nombre: x.nombre, k: x.k, dp: x.dp, pct: 0 }); tramos.push({ uid: u, dp: p.dp, fric: p.fric, sing: p.sing, pct: 0 }); }
  const total = fric + sing; for (const x of piezas) x.pct = total > 0 ? (x.dp / total) * 100 : 0; for (const x of tramos) x.pct = total > 0 ? (x.dp / total) * 100 : 0;
  piezas.sort((a, b) => b.dp - a.dp); tramos.sort((a, b) => b.dp - a.dp);
  return { total, fric, sing, pctSing: total > 0 ? (sing / total) * 100 : 0, piezas, tramos };
}
