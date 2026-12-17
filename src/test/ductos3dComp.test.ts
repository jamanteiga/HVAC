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
