import { describe, it, expect, beforeEach } from 'vitest';
import { catalogoComp, filtraComp, motivoNoInsertar } from '../engine/ductos3dComp';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import type { DuctRow } from '../engine/types';

const fila = (o: Partial<DuctRow>) => ({ forma: 'Circular-espiro', fDiam: 200, ...o }) as DuctRow;
describe('Ductos 3D · componentes en el final del tramo', () => {
  it('el catálogo depende del tipo de ducto y del Ø', () => {
    const c = catalogoComp(fila({ uid: 'a' })), ids = c.map(i => i.clave);
    expect(ids).toContain('damper:reg'); expect(ids).toContain('valvula'); expect(ids).toContain('juntaFlex'); expect(ids.some(i => i.startsWith('red:nwt:'))).toBe(true);
    expect(c.find(i => i.clave === 'damper:reg')!.largo).toBe(100);
    expect(catalogoComp(fila({ uid: 'a', fDiam: 333 }))).toHaveLength(0);                       // Ø fuera de serie
    expect(catalogoComp(fila({ uid: 'a', forma: 'Rectangular', fAncho: 400, fAlto: 300, fDiam: null }))).toHaveLength(0);
  });
  it('filtra por texto sin tildes y por familia', () => {
    const c = catalogoComp(fila({ uid: 'a' }));
    expect(filtraComp(c, 'valvula mariposa', null).map(i => i.clave)).toEqual(['valvula']);
    expect(filtraComp(c, '', 'Dampers').every(i => i.familia === 'Dampers')).toBe(true);
    expect(filtraComp(c, 'reduccion 160', null).every(i => i.kind === 'reduccion' && i.dSal === 160)).toBe(true);
  });
  it('inserta el componente al final y lo que colgaba del final pasa a colgar de él', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', id: 2, codigo: '1A', padre: 'a', dir: '-Y', longitud: 500 }), fila({ uid: 'c', id: 3, codigo: '1B', continuaDe: 'a', longitud: 700 })] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}), it = catalogoComp(fila({ uid: 'a' })).find(i => i.clave === 'damper:reg')!;
    expect(ops.insertarComp('a', it)).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[], n = D.find(x => x.comp)!;
    expect(n.continuaDe).toBe('a'); expect(n.longitud).toBe(100); expect(n.fDiam).toBe(200); expect(n.dir).toBe('+X'); expect(n.comp!.kind).toBe('damper');
    expect(D.find(x => x.uid === 'b')!.padre).toBe(n.uid); expect(D.find(x => x.uid === 'c')!.continuaDe).toBe(n.uid);
    const lay = layout3d(D); expect(lay.get(n.uid)!.p0[0]).toBe(1000); expect(lay.get(n.uid)!.p1[0]).toBe(1100); expect(lay.get('c')!.p0[0]).toBe(1100); expect(lay.get(n.uid)!.comp).toBe('damper');
  });
  it('la reducción cambia el Ø y el tapón cierra la línea', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', id: 2, codigo: '1A', padre: 'a', dir: '-Y', longitud: 500 })] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}), cat = catalogoComp(fila({ uid: 'a' })), red = cat.find(i => i.clave.startsWith('red:nwt:'))!;
    expect(ops.insertarComp('a', red)).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[]; expect(D.find(x => x.comp)!.fDiam).toBe(red.dSal);
    const tap = { ...cat[0], cierra: true, kind: 'tapon' as const, clave: 'tapon:x' }; expect(motivoNoInsertar(D, 'a', tap)).toBeTruthy();   // 'a' ya tiene tramos después
  });
});
describe('Ductos 3D · avisos con componentes', () => {
  it('un componente corto no da «longitud menor que su sección» y la reducción no pide reducción', async () => {
    const { validar } = await import('../engine/ductos3d');
    const D = [fila({ uid: 'a', id: 1, dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, fDiam: 400 }), fila({ uid: 'b', id: 2, continuaDe: 'a', longitud: 100, fDiam: 400, comp: { kind: 'damper', nombre: 'Damper', ficha: 'dampers' } }), fila({ uid: 'c', id: 3, continuaDe: 'b', longitud: 300, fDiam: 315, comp: { kind: 'reduccion', nombre: 'Reducción', ficha: 'reducciones' } })] as DuctRow[];
    expect(validar(D, layout3d(D)).filter(x => x.tipo === 'longitud' || x.tipo === 'seccion')).toHaveLength(0);
  });
});
describe('Ductos 3D · menú inteligente del nodo', () => {
  it('giro hacia proa/popa/babor/estribor/arriba/abajo, solo los ejes que valen', async () => {
    const { giraHacia, ejesGiro, textoGiro } = await import('../engine/ductos3dNodo');
    expect(ejesGiro([1, 0, 0]).map(e => e.d).sort()).toEqual(['+Y', '+Z', '-Y', '-Z']);     // un tramo a proa no puede girar hacia proa/popa
    expect(ejesGiro([0, 0, 1]).map(e => e.d).sort()).toEqual(['+X', '+Y', '-X', '-Y']);     // uno vertical, solo horizontales
    const a = giraHacia([1, 0, 0], 90, '+Y')!, b = giraHacia([1, 0, 0], 90, '-Y')!, c = giraHacia([1, 0, 0], 45, '+Z')!;
    expect(a[1]).toBeCloseTo(1); expect(b[1]).toBeCloseTo(-1); expect(c[0]).toBeCloseTo(Math.SQRT1_2); expect(c[2]).toBeCloseTo(Math.SQRT1_2);
    expect(giraHacia([1, 0, 0], 45, '+X')).toBeNull(); expect(textoGiro([1, 0, 0], 45, '+Y')).toBe('45° desde Proa hacia Babor');
  });
  it('las opciones dependen del elemento', async () => {
    const { opcionesNodo } = await import('../engine/ductos3dNodo');
    const base = [fila({ uid: 'a', id: 1, dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[], on = (D: DuctRow[], id: string) => opcionesNodo(D, layout3d(D), 'a').find(o => o.id === id)!;
    expect(on(base, 'te').motivo).toBeNull(); expect(on(base, 'd45').motivo).toBeNull(); expect(on(base, 'comp').motivo).toBeNull();
    const conCont = [...base, fila({ uid: 'b', id: 2, continuaDe: 'a', longitud: 500 })] as DuctRow[];
    expect(on(conCont, 'codo').motivo).toMatch(/continuación/); expect(on(conCont, 'te').motivo).toMatch(/continuación/); expect(on(conCont, 'ramal').motivo).toBeNull();
    const rect = [fila({ uid: 'a', id: 1, forma: 'Rectangular', fAncho: 400, fAlto: 300, fDiam: null, dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[];
    expect(on(rect, 'd45').motivo).toMatch(/circular/); expect(on(rect, 'comp').motivo).toBeTruthy(); expect(on(rect, 'trans').nombre).toMatch(/rectangular → circular/);
    const tapon = [fila({ uid: 'a', id: 1, dir: '+X', longitud: 100, x0: 0, y0: 0, z0: 0, comp: { kind: 'tapon', nombre: 'Tapón', ficha: 'tapones' } })] as DuctRow[];
    expect(on(tapon, 'ramal').motivo).toMatch(/tapón/);
  });
  it('codo y derivación crean la geometría', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {});
    expect(ops.codo('a', 45, '+Y')).toBeNull(); expect(ops.derivar('a', '45', '-Y')).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[], lay = layout3d(D), c = D.find(x => x.continuaDe === 'a')!, d = D.find(x => x.deriv)!;
    expect(lay.get(c.uid)!.v[1]).toBeCloseTo(Math.SQRT1_2); expect(lay.get(c.uid)!.libre).toBe(true);
    expect(lay.get(d.uid)!.v[1]).toBeCloseTo(-Math.SQRT1_2); expect(d.padre).toBe('a'); expect(d.deriv).toBe('45');
    expect(ops.codo('a', 90, '+Y')).toMatch(/continuación/);
  });
});
describe('Ductos 3D · codo y derivación conservan las medidas', () => {
  it('copian el Ø del tramo de partida', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, fDiam: 250 })] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}); ops.codo('a', 90, '+Z'); ops.derivar('a', '90', '+Y');
    const D = useStore.getState().project.ducts3d as DuctRow[]; expect(D.filter(x => x.uid !== 'a').map(x => x.fDiam)).toEqual([250, 250]);
  });
});
describe('Ductos 3D · rueda de inserción', () => {
  it('árbol: grupos, opciones y orientaciones en posiciones fijas', async () => {
    const { opcionesNodo, arbolRueda } = await import('../engine/ductos3dNodo');
    const D = [fila({ uid: 'a', id: 1, dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[], lay = layout3d(D);
    const raiz = arbolRueda(opcionesNodo(D, lay, 'a'), [{ clave: 'valvula', nombre: 'Válvula de mariposa', motivo: null }], lay.get('a')!.v);
    expect(raiz.sec.map(s => s.label)).toEqual(['Seguir', 'Derivar', 'Equipar']); expect(raiz.sec.every(s => !s.motivo)).toBe(true);
    const seguir = raiz.sec[0].hijos!, codo = seguir.sec.find(s => s.id === 'codo')!, ori = codo.hijos!.sec.find(s => s.label === '45°')!.hijos!;
    expect(ori.sec.find(s => s.label === 'Estribor')!.ang).toBe(0); expect(ori.sec.find(s => s.label === 'Proa')!.ang).toBe(90); expect(ori.sec.find(s => s.label === 'Babor')!.ang).toBe(180);
    expect(ori.sec.find(s => s.label === 'Proa')!.motivo).toMatch(/misma línea/); expect(ori.sec.find(s => s.label === 'Babor')!.motivo).toBeNull();
    expect(ori.sec.find(s => s.label === 'Arriba')!.accion).toEqual({ id: 'codo', ang: 45, hacia: '+Z' });
    expect(raiz.sec[2].hijos!.sec.map(s => s.id)).toEqual(['comp', 'rec-valvula']);
    const rect = [fila({ uid: 'a', id: 1, forma: 'Rectangular', fAncho: 400, fAlto: 300, fDiam: null, dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[], l2 = layout3d(rect);
    const r2 = arbolRueda(opcionesNodo(rect, l2, 'a'), [], l2.get('a')!.v); expect(r2.sec[1].hijos!.sec.filter(s => s.motivo).map(s => s.id)).toEqual(['d45', 'd90', 'dcono']);
  });
});
