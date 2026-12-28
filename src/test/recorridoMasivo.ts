// Generador de pruebas masivas de recorrido de líneas 3D: cada semilla es una secuencia aleatoria de operaciones del editor (crear, continuar, Te, bifurcar,
// trifurcar, ramales, codos, partir, bridas, derivar, cambios de forma, borrados reales del editor) con invariantes en cada paso.
// Por defecto 600 semillas; con MASIVO=1 (npm run test:masivo) 15000 repartidas en 4 ficheros que corren en paralelo.
import { it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { cambiosTrasBorrarSalida, comprobacionesExtra } from '../engine/edicion3d';
import { descendientes } from '../engine/ducts';
import { catalogoComp } from '../engine/ductos3dComp';
import type { DuctRow, Dir3 } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const DIRS: Dir3[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'];
const FORMAS: Partial<DuctRow>[] = [
  { forma: 'Circular', fDiam: 250, eDiam: 250 }, { forma: 'Circular-espiro', fDiam: 200, eDiam: 200 }, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315, aislado: true },
  { forma: 'Rectangular', fAncho: 400, fAlto: 250, eAncho: 400, eAlto: 250 }, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300 }, { forma: 'Oval', fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 },
];
const OPS = ['continuacion', 'continuacion', 'bifurcar', 'bifurcar', 'te', 'trifurcar', 'ramal', 'ramalAuto', 'codo90', 'codo45', 'partir', 'brida', 'derivar90', 'pantalon', 'forma', 'reduccion', 'seccion', 'medidasRama', 'convertirRama', 'componente', 'borrarElemento', 'borrarTramo', 'borrarSalida'] as const;
export const TOTAL = process.env.MASIVO ? 15000 : 600, PASOS = process.env.MASIVO ? 25 : 40;

function invariantes(traza: string) {
  const R = rows(), lay = layout3d(R), uids = new Set(R.map(r => r.uid));
  expect(uids.size, `${traza}: uid repetido`).toBe(R.length);
  for (const r of R) {
    expect(lay.has(r.uid), `${traza}: sin geometría ${r.codigo}`).toBe(true);
    expect(R.filter(x => x.continuaDe === r.uid).length, `${traza}: dos continuaciones de ${r.codigo}`).toBeLessThanOrEqual(1);
    if (r.continuaDe) expect(uids.has(r.continuaDe), `${traza}: continuación huérfana ${r.codigo}`).toBe(true);
    if (r.padre && !r.continuaDe) expect(uids.has(r.padre), `${traza}: ramal huérfano ${r.codigo}`).toBe(true);
    if (r.padre && r.continuaDe) expect(uids.has(r.padre), `${traza}: padre obsoleto en ${r.codigo}`).toBe(true);
    const t = lay.get(r.uid)!; for (const v of [...t.p0, ...t.p1, ...t.v, t.long]) expect(Number.isFinite(v), `${traza}: coordenada no finita en ${r.codigo}`).toBe(true);
    if (r.eCaudal != null) expect(Number.isFinite(r.eCaudal) && r.eCaudal >= 0, `${traza}: caudal inválido en ${r.codigo}`).toBe(true);
  }
  const pz = piezas3d([...lay.values()]); expect(Array.isArray(pz.codos)).toBe(true);
  for (const [, tr] of pz.trim) for (const v of tr) expect(Number.isFinite(v) && v >= -1e-6, `${traza}: recorte inválido`).toBe(true);
  comprobacionesExtra(R, lay);   // no debe lanzar
}

function corre(semilla: number) {
  let sem = semilla * 2654435761 % 2147483647 || 1; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}), S = () => useStore.getState();
  ops.crear(null, { linea: 'L', codigo: '1', dir: pick(DIRS), longitud: 1500 + Math.floor(rnd() * 3000), eCaudal: 800 + Math.floor(rnd() * 3000), ...pick(FORMAS) } as never);
  const hist: DuctRow[][] = [rows()]; // instantáneas como las del editor (una por paso)
  const quitarSalida = (padre: string | null | undefined) => { for (const x of cambiosTrasBorrarSalida(rows(), padre)) S().update(C, x.uid, x.patch); };
  for (let n = 0; n < PASOS; n++) {
    const R = rows(); if (!R.length) break; const r = pick(R), op = pick(OPS), traza = `semilla ${semilla} paso ${n} ${op} sobre ${r.codigo}`;
    try {
      switch (op) {
        case 'continuacion': case 'bifurcar': case 'te': case 'trifurcar': case 'ramal': case 'ramalAuto': (ops as never as Record<string, (b: DuctRow) => void>)[op](r); break;
        case 'codo90': ops.codo(r.uid, 90, pick(DIRS)); break;
        case 'codo45': ops.codo(r.uid, 45, pick(DIRS)); break;
        case 'partir': ops.partir(r.uid, 300 + Math.floor(rnd() * 1500)); break;
        case 'brida': ops.brida(r.uid, null, true); break;
        case 'derivar90': ops.derivar(r.uid, '90', pick(DIRS)); break;
        case 'pantalon': ops.pantalon(r.uid, 30); break;
        case 'forma': { const f = pick(FORMAS); S().update(C, r.uid, { ...f, ...(f.forma === 'Rectangular' || f.forma === 'Oval' ? { fDiam: null, eDiam: null } : { fAncho: null, fAlto: null, eAncho: null, eAlto: null }) } as never); break; }
        case 'reduccion': case 'componente': {
          const it = catalogoComp(r).filter(i => (op === 'componente' ? ['damper', 'junta'].includes(i.kind) : i.kind === op) && !i.cierra); if (it.length) ops.insertarComp(r.uid, pick(it)); break; }
        case 'seccion': { // cambio de sección de UN tramo: el visor genera la transición/reductor con el vecino
          const circ = r.forma === 'Circular' || r.forma === 'Circular-espiro' || (r.forma == null && r.fDiam != null);
          S().update(C, r.uid, circ ? { fDiam: pick([150, 200, 250, 315, 400, 500]) } : { fAncho: pick([200, 300, 400, 600, 800]), fAlto: pick([150, 200, 250, 300]) }); break; }
        case 'medidasRama': ops.medidasRama(r.uid, { d: pick([160, 200, 250, 315]), a: pick([300, 400, 500]), h: pick([200, 250, 300]) }); break;
        case 'convertirRama': ops.convertirRama(r.uid, pick(['Circular', 'Circular-espiro', 'Rectangular', 'Oval'] as const)); break;
        case 'borrarElemento': { // igual que elimElemento del editor: los hijos pasan a líneas independientes
          const L = layout3d(R); R.filter(h => h.padre === r.uid || h.continuaDe === r.uid).forEach(h => { const t = L.get(h.uid); if (t) S().update(C, h.uid, { padre: null, continuaDe: null, x0: Math.round(t.p0[0]), y0: Math.round(t.p0[1]), z0: Math.round(t.p0[2]), dir: t.dir, dirV: t.libre ? t.v : null }); });
          S().remove(C, r.uid); quitarSalida(r.padre); break; }
        case 'borrarTramo': if (R.length >= 3) { [...descendientes(R, r.uid), r.uid].forEach(u => S().remove(C, u)); quitarSalida(r.padre); } break;
        case 'borrarSalida': { const h = R.find(x => x.padre === r.uid && !x.continuaDe); if (h) { [...descendientes(R, h.uid), h.uid].forEach(u => S().remove(C, u)); quitarSalida(r.uid); } break; }
      }
      invariantes(traza);
      // deshacer del editor = replaceRows(instantánea): debe reproducir la tabla tal cual (la normalización es idempotente)
      const snap = rows(); S().replaceRows(C, snap); expect(rows(), `${traza}: replaceRows no es idempotente`).toEqual(snap); if (snap !== hist[hist.length - 1]) hist.push(snap);
    } catch (e) { throw new Error(`${traza}: ${(e as Error).message}`); }
  }
  // recorrer todo el historial hacia atrás (deshacer) y hacia delante (rehacer): cada instantánea es coherente y se restaura exacta
  try {
    for (let k = hist.length - 2; k >= 0; k--) { S().replaceRows(C, hist[k]); expect(rows(), `deshacer a ${k}`).toEqual(hist[k]); invariantes(`semilla ${semilla} deshacer ${k}`); }
    for (let k = 1; k < hist.length; k++) { S().replaceRows(C, hist[k]); expect(rows(), `rehacer a ${k}`).toEqual(hist[k]); invariantes(`semilla ${semilla} rehacer ${k}`); }
  } catch (e) { throw new Error(`semilla ${semilla} historial: ${(e as Error).message}`); }
}

/** Registra las pruebas del fragmento `parte` de `partes` (semillas repartidas por módulo). */
export function registra(parte: number, partes: number) {
  for (let s = 1 + parte; s <= TOTAL; s += partes) it(`semilla ${s}`, () => corre(s));
}
