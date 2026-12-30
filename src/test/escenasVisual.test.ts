// Escenas de la prueba visual del visor 3D (npm run test:visual). Se construyen con las operaciones reales del editor y se guardan en scripts/visual3d/escenas.json.
// Este test comprueba que el JSON versionado sigue siendo el que producen las operaciones actuales (GEN=1 lo regenera).
import { describe, it, expect } from 'vitest';
import { writeFileSync, readFileSync } from 'node:fs';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const CIRC = { forma: 'Circular', fDiam: 315, eDiam: 315 }, RECT = { forma: 'Rectangular', fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 };
type Esc = { nombre: string; filas: DuctRow[]; vistas?: string[] };
function escena(nombre: string, med: object, q: number, paso: (ops: ReturnType<typeof crearOps>) => void, vistas?: string[]): Esc {
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 1500, eCaudal: q, ...med } as never); paso(ops);
  return { nombre, filas: JSON.parse(JSON.stringify(rows())), ...(vistas ? { vistas } : {}) };
}
const upd = (uid: string, p: Partial<DuctRow>) => useStore.getState().update(C, uid, p as never);
const cont = (ops: ReturnType<typeof crearOps>, i = 0) => ops.continuacion(rows()[i]);
const ESC = (): Esc[] => [
  escena('codo-circ-90', CIRC, 2000, o => { o.codo(rows()[0].uid, 90, '+Y'); }),
  escena('codo-rect-90', RECT, 3000, o => { o.codo(rows()[0].uid, 90, '+Y'); }),
  escena('codo-rect-45', RECT, 3000, o => { o.codo(rows()[0].uid, 45, '+Y'); }),
  escena('codo-circ-sube', CIRC, 2000, o => { o.codo(rows()[0].uid, 90, '+Z'); }),
  escena('reductor-circ', CIRC, 600, o => { cont(o); upd(rows()[1].uid, { fDiam: 200, eDiam: 200 }); }),
  escena('reductor-rect', RECT, 1200, o => { cont(o); upd(rows()[1].uid, { fAncho: 400, fAlto: 200 }); }),
  escena('te-rect-cruce', RECT, 3000, o => { o.bifurcar(rows()[0]); }),
  escena('te-circ', CIRC, 2000, o => { o.bifurcar(rows()[0]); }),
  escena('derivacion-zapato', RECT, 3000, o => { o.ramalAuto(rows()[0]); upd(rows().find(r => r.padre)!.uid, { toma: undefined, derivTipo: 'zapato' }); }),
  escena('derivacion-tradio', RECT, 3000, o => { o.ramalAuto(rows()[0]); upd(rows().find(r => r.padre)!.uid, { toma: undefined, derivTipo: 'tRadio' }); }),
  escena('pantalon-rect', RECT, 3000, o => { o.pantalon(rows()[0].uid, 30); }),
  escena('pantalon-circ', CIRC, 2000, o => { o.pantalon(rows()[0].uid, 30); }),
  escena('oblicuo-reductor', RECT, 1200, o => { o.codo(rows()[0].uid, 45, '+Y'); o.continuacion(rows().find(r => r.continuaDe)!); upd(rows().find(r => r.continuaDe && r.continuaDe === rows()[1]?.uid)!.uid, { fAncho: 400, fAlto: 200 }); }),
  // huecos: el ramal se atenúa (inactivo) para ver la boca recortada en la pared del principal
  escena('te-hueco', RECT, 3000, o => { upd(rows()[0].uid, { dir: '+Y' }); o.bifurcar(rows()[0]); for (const r of rows()) if (r.padre) upd(r.uid, { inactivo: true }); }, ['iso', 'alzado', 'perfil']),
  escena('te-hueco-circ', CIRC, 3000, o => { upd(rows()[0].uid, { dir: '+Y' }); (o as unknown as { te: (r: unknown) => void }).te(rows()[0]); for (const r of rows()) if (r.padre) upd(r.uid, { inactivo: true }); }, ['iso', 'alzado', 'perfil']),
  // dos ramales opuestos: mirando a lo largo de ellos se ve el fondo a través de las dos bocas
  escena('te-hueco-cruz', RECT, 3000, o => { upd(rows()[0].uid, { dir: '+Y' }); o.trifurcar(rows()[0]); for (const r of rows()) if (r.padre) upd(r.uid, { inactivo: true }); }, ['iso', 'perfil']),
  escena('te-doble', RECT, 4000, o => { o.bifurcar(rows()[0]); o.bifurcar(rows()[0]); }),
  escena('codo-rect-reduce', RECT, 2000, o => { o.codo(rows()[0].uid, 90, '+Y'); upd(rows().find(r => r.continuaDe)!.uid, { fAncho: 300, fAlto: 200 }); }),
  escena('codo-rect-a-circ', RECT, 2000, o => { o.codo(rows()[0].uid, 90, '+Y'); upd(rows().find(r => r.continuaDe)!.uid, { forma: 'Circular', fDiam: 315, eDiam: 315 }); }),
  escena('cadena-codos', CIRC, 2000, o => { o.codo(rows()[0].uid, 90, '+Y'); o.codo(rows().find(r => r.continuaDe)!.uid, 90, '+Z'); for (const r of rows()) if (r.continuaDe) upd(r.uid, { longitud: 1200 }); }),
];
/** Firma estable de una escena: sin uid ni marcas de tiempo (aleatorios), con las relaciones padre/continuación por posición. */
const firma = (e: Esc) => ({ nombre: e.nombre, filas: e.filas.map(r => ({ forma: r.forma, dir: r.dir, longitud: Math.round(r.longitud ?? 0), d: r.fDiam, a: r.fAncho, h: r.fAlto, q: r.eCaudal, derivTipo: r.derivTipo, bifurca: r.bifurca, padre: e.filas.findIndex(x => x.uid === r.padre), cont: e.filas.findIndex(x => x.uid === r.continuaDe) })) });
describe('escenas de la prueba visual', () => {
  it('el JSON versionado coincide con las operaciones actuales', () => {
    const esc = ESC(), f = new URL('../../scripts/visual3d/escenas.json', import.meta.url);
    expect(esc.length).toBe(20); for (const e of esc) expect(e.filas.length, e.nombre).toBeGreaterThan(1);
    if (process.env.GEN) { writeFileSync(f, JSON.stringify(esc, null, 1) + '\n'); return; }
    expect((JSON.parse(readFileSync(f, 'utf8')) as Esc[]).map(firma)).toEqual(esc.map(firma));
  });
});
