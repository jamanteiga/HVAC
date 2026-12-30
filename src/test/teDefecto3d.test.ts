// La bifurcación pedida en 3D es, por defecto, una Te a 90° (en ducto circular o rectangular), y una línea principal puede empezar por un componente.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore, newDuct } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { catalogoComp } from '../engine/ductos3dComp';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const FORMAS: Partial<DuctRow>[] = [{ forma: 'Circular', fDiam: 300, eDiam: 300 }, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315 }, { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }, { forma: 'Oval', fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 }];

describe('bifurcación por defecto: Te a 90°', () => {
  for (const f of FORMAS) it(`${f.forma}: un ramal perpendicular que sale de la cara, sin pantalón ni tubo intermedio`, () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 4000, eCaudal: 3000, ...f } as never); ops.bifurcar(rows()[0]);
    const R = rows(), lay = layout3d(R), ram = R.filter(r => r.padre && !r.continuaDe);
    expect(R.length).toBe(2); expect(ram.length).toBe(1); expect(ram[0].toma).toMatchObject({ ang: 90 }); expect(R.some(r => r.derivTipo === 'pantalon')).toBe(false);
    const a = lay.get(R[0].uid)!, t = lay.get(ram[0].uid)!; expect(Math.abs(t.v[0] * a.v[0] + t.v[1] * a.v[1] + t.v[2] * a.v[2])).toBeLessThan(1e-6);
    expect(piezas3d([...lay.values()]).pantalones.length).toBe(0); expect(ram[0].eCaudal).toBe(1500);
  });
  it('el pantalón sigue existiendo, pero hay que pedirlo', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 4000, eCaudal: 3000, ...FORMAS[0] } as never); ops.pantalon(rows()[0].uid, 30);
    expect(rows().filter(r => r.derivTipo === 'pantalon').length).toBe(2);
  });
});

describe('línea principal que empieza por un componente', () => {
  it('sin ningún ducto en el proyecto, el componente crea la línea con un ducto de referencia que no se guarda', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    const ref = { ...newDuct(), forma: 'Circular', fDiam: 200, eDiam: 200 } as DuctRow, it = catalogoComp(ref).find(x => x.largo > 0)!;
    expect(it).toBeTruthy(); expect(ops.insertarCompLibre(ref.uid, it, [1000, 0, 0], '+X', {}, ref)).toBeNull();
    const R = rows(); expect(R.length).toBe(1); expect(R[0].padre ?? null).toBeNull(); expect(R[0].continuaDe ?? null).toBeNull(); expect(R[0].comp?.nombre).toBe(it.nombre); expect(R.some(r => r.uid === ref.uid)).toBe(false);
    const t = layout3d(R).get(R[0].uid)!; expect(t.comp).toBeTruthy(); expect(t.long).toBeCloseTo(it.largo, 6);
  });
  it('sin referencia ni tramo se sigue avisando (comportamiento anterior)', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}), ref = { ...newDuct(), forma: 'Circular', fDiam: 200 } as DuctRow;
    expect(ops.insertarCompLibre('no-existe', catalogoComp(ref).find(x => x.largo > 0)!, [0, 0, 0], '+X')).toMatch(/tramo de referencia/);
  });
});
