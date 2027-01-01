// Transición rectangular → rectangular pedida en 3D: debe dibujar un tronco (reductor) y cambiar la sección de lo que sigue.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import type { CompItem } from '../engine/ductos3dComp';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const trans = (largo: number): CompItem => ({ clave: 'trans', kind: 'reduccion', familia: 'Transiciones', nombre: 'Transición rectangular', detalle: '', largo, dSal: null, ficha: 'transiciones', copic: '', masa: null, avisos: [], cierra: false });
describe('transición rectangular-rectangular', () => {
  it('con la misma sección de salida no inserta nada y avisa', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    expect(ops.insertarComp(rows()[0].uid, trans(200), { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300, fDiam: null, eDiam: null })).toMatch(/igual/); expect(rows().length).toBe(1);
  });
  for (const largo of [200, 400, 800]) it(`largo ${largo}: aparece un reductor y la salida tiene la sección nueva`, () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    const m = ops.insertarComp(rows()[0].uid, trans(largo), { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300, fDiam: null, eDiam: null }); expect(m).toBeNull();
    const lay = layout3d(rows()), tr = [...lay.values()], p = piezas3d(tr);
    console.log(largo, tr.map(t => `${t.uid.slice(0, 4)} ${t.forma} ${t.a}x${t.h} L${t.long} cont=${!!t.cont} comp=${t.comp}`).join(' | '), 'reductores', p.reductores.length, 'trim', JSON.stringify([...p.trim.values()]));
    expect(p.reductores.length).toBe(1);
    const B = tr.find(t => t.comp === 'reduccion')!; expect(p.trim.get(B.uid)![0]).toBeCloseTo(largo, 6); // la pieza entera es el cono
  });
});

describe('transición rectangular → circular', () => {
  for (const largo of [200, 400]) it(`largo ${largo}`, () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    const it2: CompItem = { ...trans(largo), kind: 'transicion', nombre: 'Transición rectangular-circular' };
    expect(ops.insertarComp(rows()[0].uid, it2, { forma: 'Circular', fDiam: 400, eDiam: 400, fAncho: null, fAlto: null, eAncho: null, eAlto: null })).toBeNull();
    const tr = [...layout3d(rows()).values()], p = piezas3d(tr);
    console.log('RC', largo, tr.map(t => `${t.forma} ${t.a}x${t.h}/${t.d} L${t.long} x0=${t.p0[0]}`).join(' | '), 'red', p.reductores.length, JSON.stringify(rows().map(r => [r.forma, r.fAncho, r.fDiam, r.longitud, r.comp?.kind])));
    expect(p.reductores.length).toBe(1);
  });
});

describe('transición tras un codo', () => {
  for (const [nom, f, dim] of [['rect→rect', { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300, fDiam: null, eDiam: null }], ['rect→circ', { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 }, { forma: 'Circular', fDiam: 400, eDiam: 400, fAncho: null, fAlto: null, eAncho: null, eAlto: null }], ['circ→rect', { forma: 'Circular', fDiam: 400, eDiam: 400 }, { forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300, fDiam: null, eDiam: null }]] as const)
    it(`${nom}: codo + transición en el tramo siguiente`, () => {
      useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
      ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, ...f } as never);
      expect(ops.codo(rows()[0].uid, 90, '+Y')).toBeNull();
      const b = rows().find(r => r.continuaDe)!; const it2: CompItem = { ...trans(200), kind: nom === 'rect→rect' ? 'reduccion' : 'transicion' };
      expect(ops.insertarComp(b.uid, it2, dim as never)).toBeNull();
      const tr = [...layout3d(rows()).values()], p = piezas3d(tr), B = tr.find(t => t.comp === it2.kind)!;
      console.log('CODO', nom, tr.map(t => `${t.forma} L${t.long}`).join(' | '), 'red', p.reductores.length, 'codos', p.codos.length, 'trim', JSON.stringify([...p.trim.entries()].map(([k, v]) => [k.slice(0, 3), v])), 'omit', JSON.stringify([...p.omitidos]));
      expect(p.reductores.length).toBe(1); expect(B).toBeTruthy();
    });
});

describe('transición excéntrica', () => {
  for (const lado of ['arriba', 'abajo', 'babor', 'estribor'] as const) it(`rectangular 500×300 → 800×300 alineada ${lado}: el eje se desplaza y se dibuja con desfase`, () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    expect(ops.insertarComp(rows()[0].uid, trans(400), { forma: 'Rectangular', fAncho: 800, fAlto: 600, eAncho: 800, eAlto: 600, fDiam: null, eDiam: null, reducExc: lado })).toBeNull();
    const tr = [...layout3d(rows()).values()], p = piezas3d(tr), A = tr[0], B = tr.find(t => t.comp === 'reduccion')!;
    const off = Math.hypot(B.p0[1] - A.p1[1], B.p0[2] - A.p1[2]); expect(off).toBeGreaterThan(50);
    expect(p.reductores.length).toBe(1); expect(p.reductores[0].offL).toBeTruthy();
  });
});

describe('transición con desplazamiento libre del eje', () => {
  const mk = (dir: string, desp: [number, number]) => { useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir, longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 500, fAlto: 300, eAncho: 500, eAlto: 300 } as never);
    expect(ops.insertarComp(rows()[0].uid, trans(400), { forma: 'Rectangular', fAncho: 800, fAlto: 600, eAncho: 800, eAlto: 600, fDiam: null, eDiam: null, reducDesp: desp })).toBeNull();
    const tr = [...layout3d(rows()).values()]; return { A: tr[0], B: tr.find(t => t.comp === 'reduccion')!, C: tr[tr.length - 1], p: piezas3d(tr) }; };
  it('+X: 40 mm a babor y 100 mm abajo', () => { const { A, B, C: Z, p } = mk('+X', [40, -100]); expect(B.p0[1] - A.p1[1]).toBeCloseTo(40, 6); expect(B.p0[2] - A.p1[2]).toBeCloseTo(-100, 6); expect(Z.p0[1] - A.p1[1]).toBeCloseTo(40, 6); expect(p.reductores[0].offL).toBeTruthy(); });
  it('+Y: horizontal = hacia babor del sentido (-X)', () => { const { A, B } = mk('+Y', [30, 0]); expect(B.p0[0] - A.p1[0]).toBeCloseTo(-30, 6); });
  it('+Z (vertical): no falla y desplaza', () => { const { A, B } = mk('+Z', [0, 50]); expect(Math.hypot(B.p0[0] - A.p1[0], B.p0[1] - A.p1[1])).toBeCloseTo(50, 6); });
  it('sin desplazamiento no mueve nada', () => { const { A, B } = mk('+X', [0, 0]); expect(B.p0[1] - A.p1[1]).toBeCloseTo(0, 9); expect(B.p0[2] - A.p1[2]).toBeCloseTo(0, 9); });
});

describe('codo omitido: el umbral usa la dimensión del plano de giro', () => {
  const ops0 = (hacia: '+Y' | '+Z', long: number) => { useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 3000, eCaudal: 3000, forma: 'Rectangular', fAncho: 600, fAlto: 200, eAncho: 600, eAlto: 200 } as never);
    ops.codo(rows()[0].uid, 90, hacia); const b = rows().find(r => r.continuaDe)!; useStore.getState().update(C, b.uid, { longitud: long } as never);
    return piezas3d([...layout3d(rows()).values()]); };
  it('giro en vertical (plano = alto 200): con radio reducido a ~149 (> 0,3·200; antes se omitía por 0,3·600) y el codo se dibuja', () => { const p = ops0('+Z', 150); expect(p.codos.length).toBe(1); });
  it('giro en horizontal (plano = ancho 600): con poco sitio queda por debajo de 0,3·600 y se omite', () => { const p = ops0('+Y', 150); expect(p.omitidos.length).toBe(1); });
});
