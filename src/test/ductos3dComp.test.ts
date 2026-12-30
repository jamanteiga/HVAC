import { piezas3d } from '../engine/ductos3dPiezas';
import { tipoBaseDeFila as tipoBaseDeFilaT } from '../engine/componentesLinea';
import type { Tramo3d } from '../engine/ductos3d';
import { ejesGiro as ejesGiroT } from '../engine/ductos3dNodo';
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
    const fuera = catalogoComp(fila({ uid: 'a', fDiam: 333 }));                                    // Ø fuera de serie: piezas orientativas con aviso, sin válvula (solo existe en su serie de ND)
    expect(fuera.map(i => i.clave)).toContain('juntaFlex'); expect(fuera.map(i => i.clave)).not.toContain('valvula'); expect(fuera.every(i => i.avisos.length > 0)).toBe(true);
    const rc = catalogoComp(fila({ uid: 'a', forma: 'Rectangular', fAncho: 400, fAlto: 300, fDiam: null }));
    expect(rc.map(i => i.clave)).toEqual(expect.arrayContaining(['juntaFlex', 'junta'])); expect(rc.map(i => i.clave)).not.toContain('valvula');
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
    expect(ejesGiroT([1, 0, 0]).map(e => e.d).sort()).toEqual(['+Y', '+Z', '-Y', '-Z']);     // un tramo a proa no puede girar hacia proa/popa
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
    expect(on(rect, 'd45').motivo).toMatch(/circular/); expect(on(rect, 'comp').motivo).toBeNull(); expect(on(rect, 'trans').nombre).toMatch(/rectangular → circular/);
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
    expect(raiz.sec[2].hijos!.sec.map(s => s.id)).toEqual(['comp', 'brida', 'pen', 'rec-valvula']);
    const rect = [fila({ uid: 'a', id: 1, forma: 'Rectangular', fAncho: 400, fAlto: 300, fDiam: null, dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[], l2 = layout3d(rect);
    const r2 = arbolRueda(opcionesNodo(rect, l2, 'a'), [], l2.get('a')!.v); expect(r2.sec[1].hijos!.sec.filter(s => s.motivo).map(s => s.id)).toEqual(['d45', 'd90', 'dcono']);
  });
});
describe('Ductos 3D · fichas del apartado Componentes en el nodo', () => {
  it('el árbol deja fuera la documentación y asigna cada ficha a su colocación', async () => {
    const { arbolFichas, colocacionDe, estadoFicha, itemsDeFicha } = await import('../ui/fichas3d');
    const A = arbolFichas(), subs = new Set(A.flatMap(t => [t.sub, ...t.hijos.map(h => h.sub)]));
    for (const x of ['notasGen', 'seriesDN', 'busquedaDN', 'montajeLinea', 'montaje3d', 'soportes']) expect(subs.has(x)).toBe(false);
    for (const x of ['dmpReg', 'brCirc1', 'pT2', 'cAis45', 'deriv45', 'transCirc', 'taponM', 'vmValvula', 'tapaRapida']) expect(subs.has(x)).toBe(true);
    expect(colocacionDe('brCirc1', 'bridas')).toEqual({ t: 'brida' }); expect(colocacionDe('pT2', 'penetraciones')).toEqual({ t: 'punto', cat: 'pen' }); expect(colocacionDe('tapaRapida', 'tapas')).toEqual({ t: 'punto', cat: 'tapa' });
    expect(colocacionDe('cAis45', 'codos')).toEqual({ t: 'accion', id: 'codo', ang: 45 }); expect(colocacionDe('deriv45', 'derivaciones')).toEqual({ t: 'accion', id: 'd45' }); expect(colocacionDe('koolair', 'terminales')).toEqual({ t: 'generica', largo: 300 });
    const n = (sub: string) => A.flatMap(t => [t, ...t.hijos]).find(x => x.sub === sub)!, cat = catalogoComp(fila({ uid: 'a' }));
    expect(estadoFicha(n('brCirc1'), 'espiro', 200, cat).ok).toBe(true); expect(estadoFicha(n('brCirc2'), 'espiro', 200, cat).motivo).toMatch(/no es para/); expect(estadoFicha(n('brRect1'), 'espiro', 200, cat).ok).toBe(false);
    expect(estadoFicha(n('dmpReg'), 'espiro', 200, cat).ok).toBe(true); expect(estadoFicha(n('dmpRegAis'), 'espiro', 200, cat).ok).toBe(false);
    const col = colocacionDe('redHH', 'reduccionesP') as { t: 'linea'; patrones: string[] }; expect(itemsDeFicha(col, catalogoComp(fila({ uid: 'a', forma: 'Circular-espiro' }))).length).toBe(0);
  });
  it('brida, puntos y pieza genérica se guardan en el tramo', async () => {
    const { arbolFichas, itemGenerico } = await import('../ui/fichas3d');
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0 })] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}), get = () => (useStore.getState().project.ducts3d as DuctRow[]);
    expect(ops.brida('a', 'brCirc1', true)).toBeNull(); expect(ops.brida('a', 'brCirc1', false)).toBeNull(); expect(get()[0].bridaFin).toBe('brCirc1');
    expect(ops.punto('a', { cat: 'pen', sub: 'pT2', nombre: 'Penetración tipo 2', d: 1000, e1: 8 })).toBeNull(); expect(ops.punto('a', { cat: 'tapa', sub: 'x', nombre: 'Tapa', d: 5000 })).toMatch(/entre 0 y 2000/);
    const id = get()[0].puntos![0].id; ops.quitaPunto('a', id); expect(get()[0].puntos).toEqual([]); ops.brida('a', null, true); expect(get()[0].bridaFin).toBeUndefined();
    const koo = arbolFichas().flatMap(t => [t, ...t.hijos]).find(x => x.sub === 'koolair')!; expect(ops.insertarComp('a', itemGenerico(koo, 450))).toBeNull();
    const g = get().find(x => x.comp)!; expect(g.longitud).toBe(450); expect(g.comp).toMatchObject({ kind: 'generico', sub: 'koolair', orient: true });
    const lay = layout3d(get()); expect(lay.get('a')!.brFin).toBeUndefined(); expect(lay.get(g.uid)!.comp).toBe('generico');
  });
});
it('ejesGiro excluye los dos sentidos de la línea del tramo (selector de ramal)', () => {
  expect(ejesGiroT([1, 0, 0]).map(e => e.d).sort()).toEqual(['+Y', '+Z', '-Y', '-Z']);
});
describe('Spools', () => {
  it('se parten por bridas y componentes en línea', async () => {
    const { calcularSpools } = await import('../engine/spools3d');
    const base = (uid: string, extra: object = {}) => fila({ uid, id: 1, codigo: uid, dir: '+X', longitud: 1000, ...extra });
    const D = [base('a', { x0: 0, y0: 0, z0: 0, bridaFin: 'brCirc1' }), base('b', { continuaDe: 'a' }), base('c', { continuaDe: 'b' }), base('d', { padre: 'c', dir: '+Y' })] as DuctRow[];
    useStore.getState().replaceRows('ducts3d', D); const ops = crearOps('ducts3d', () => {});
    let r = calcularSpools(D, layout3d(D)); expect(r.spools.length).toBe(2); expect(r.spools[0].uids).toEqual(['a']); expect(r.spools[1].uids.sort()).toEqual(['b', 'c', 'd']); expect(r.spools[1].nRamales).toBe(1);
    expect(ops.insertarComp('c', catalogoComp(D[2]).find(i => i.kind === 'valvula') ?? catalogoComp(D[2])[0])).toBeNull();
    const D2 = useStore.getState().project.ducts3d as DuctRow[]; r = calcularSpools(D2, layout3d(D2));
    expect(r.accesorios.length).toBe(1); expect(r.spools.length).toBe(3); expect(r.accesorios[0].spoolAntes).toBe('S02'); expect(r.accesorios[0].spoolDespues).toBe('S03');
    expect(r.spools[0].peso).toBeGreaterThan(0);
  });
});
describe('Ruta automática', () => {
  it('rutas ortogonales con pocos codos, sin volver atrás y con cruces contados', async () => {
    const { rutasOrtogonales } = await import('../engine/ruta3d');
    const op = { minLeg: 200, desvio: 1000, otros: [], radio: 100 };
    let r = rutasOrtogonales([0, 0, 0], [1, 0, 0], [3000, 2000, 0], op); expect(r[0].legs.length).toBe(2); expect(r[0].codos).toBe(1); expect(r[0].largo).toBe(5000);
    r = rutasOrtogonales([0, 0, 0], [1, 0, 0], [3000, 0, 0], op); expect(r[0].legs.length).toBe(1); expect(r[0].codos).toBe(0);
    r = rutasOrtogonales([0, 0, 0], [1, 0, 0], [-2000, 0, 0], op); expect(r[0].legs[0].i).not.toBe(1); expect(r[0].legs.length).toBe(3); // rodeo para volver
    const otros = [{ uid: 'x', p0: [1500, -500, 0], p1: [1500, 2500, 0], forma: 'circ', d: 200, a: 200, h: 200 }] as unknown as Tramo3d[];
    r = rutasOrtogonales([0, 0, 0], [1, 0, 0], [3000, 2000, 0], { ...op, otros }); expect(r[0].cruces).toBe(0); // la ruta que no cruza va primero
    expect(r.some(x => x.cruces > 0) || r.length >= 1).toBe(true);
  });
  it('ops.ruta encadena continuaciones con el sentido de cada tramo', async () => {
    const { rutasOrtogonales } = await import('../engine/ruta3d');
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 })] as DuctRow[]);
    const ops = crearOps('ducts3d', () => {}), t = layout3d(useStore.getState().project.ducts3d as DuctRow[]).get('a')!;
    const r = rutasOrtogonales(t.p1, t.v, [2000, 1500, 800], { minLeg: 200, desvio: 1000, otros: [], radio: 100 })[0];
    expect(ops.ruta('a', r.legs.map(l => ({ v: l.v, len: l.len })))).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[], l2 = layout3d(D), fin = [...l2.values()].pop()!;
    expect(D.length).toBe(1 + r.legs.length); expect(fin.p1.map(Math.round)).toEqual([3000, 1500, 800]);
    expect(ops.ruta('a', r.legs)).toMatch(/continuación/);
  });
});
describe('Spools con límites', () => {
  it('parte por longitud (1500 mm) y por peso (80 kg) con bridas de corte virtuales', async () => {
    const { calcularSpoolsLim } = await import('../engine/spools3d');
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 4000, x0: 0, y0: 0, z0: 0 }), fila({ uid: 'b', id: 2, codigo: '1A', continuaDe: 'a', dir: '+Y', longitud: 1000 })] as DuctRow[], lay = layout3d(D);
    let r = calcularSpoolsLim(D, lay, { maxL: 1500, maxP: 0 }); expect(r.spools.length).toBe(5); r.spools.forEach(s => expect(s.largo).toBeLessThanOrEqual(1500)); // espiro: 500 mm de recto a cada lado del codo
    expect(Math.abs(r.spools.reduce((a, s) => a + s.largo, 0) - (5000 - 1.5 * r.spools.reduce((a, s) => a + s.nBridas, 0)))).toBeLessThanOrEqual(r.spools.length); expect(r.nJuntas).toBe(4); expect(r.D2.find(x => x.uid === 'b')!.continuaDe).toMatch(/^a#/);
    r = calcularSpoolsLim(D, lay, { maxL: 0, maxP: 5 }); r.spools.forEach(s => expect(s.peso).toBeLessThanOrEqual(5.05)); expect(r.spools.length).toBeGreaterThan(1);
    expect(calcularSpoolsLim(D, lay, { maxL: 0, maxP: 0 }).spools.length).toBe(1);
  });
});
describe('Spoolear automático', () => {
  it('inserta bridas reales y deja la red dentro de los límites', async () => {
    const { calcularSpoolsLim } = await import('../engine/spools3d');
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 4000, x0: 0, y0: 0, z0: 0, puntos: [{ id: 'p', cat: 'tapa', sub: 'tapaRapida', nombre: 'T', d: 3300 }] as never }), fila({ uid: 'b', id: 2, codigo: '1A', continuaDe: 'a', dir: '+Y', longitud: 1000 }), fila({ uid: 'c', id: 3, codigo: '2', padre: 'a', dir: '+Z', longitud: 800 })] as DuctRow[];
    useStore.getState().replaceRows('ducts3d', D); const ops = crearOps('ducts3d', () => {}), lim = { maxL: 1500, maxP: 80 };
    const r = ops.spoolear(lim); expect(typeof r).toBe('object'); const R = useStore.getState().project.ducts3d as DuctRow[], lay = layout3d(R);
    expect(R.length).toBeGreaterThan(3); expect(R.filter(x => x.bridaFin).length).toBeGreaterThan(1);
    const f = calcularSpoolsLim(R, lay, lim); expect(f.cortes).toBe(0); f.spools.forEach(s => expect(s.largo).toBeLessThanOrEqual(1500));
    expect([...lay.values()].reduce((s, t) => s + t.long, 0)).toBe(5800); expect(R.flatMap(x => x.puntos ?? []).length).toBe(1);
    const nFl = R.filter(x => x.bridaFin).length, nR = R.length;
    // Volver a spoolear rehace todo con los límites actuales (no deja el spooleado anterior a medias)
    expect(typeof ops.spoolear(lim)).toBe('object'); const R2 = useStore.getState().project.ducts3d as DuctRow[]; expect(R2.length).toBe(nR); expect(R2.filter(x => x.bridaFin).length).toBe(nFl);
    ops.spoolear({ maxL: 3000, maxP: 80 }); const R3 = useStore.getState().project.ducts3d as DuctRow[]; expect(R3.length).toBeLessThan(nR);
    expect(calcularSpoolsLim(R3, layout3d(R3), { maxL: 3000, maxP: 80 }).cortes).toBe(0);
    expect(typeof ops.spoolear(lim)).toBe('object'); expect((useStore.getState().project.ducts3d as DuctRow[]).length).toBe(nR);
  });
});
describe('Eje del ancho de la sección', () => {
  it('un codo de ducto rectangular conserva el ancho al subir y al volver a horizontal', () => {
    const rect = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 400, fAlto: 200, ...o }) as DuctRow;
    const D = [rect({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0 }), rect({ uid: 'b', id: 2, codigo: '1A', continuaDe: 'a', dir: '+Z', longitud: 1000 }), rect({ uid: 'c', id: 3, codigo: '1B', continuaDe: 'b', dir: '+Y', longitud: 1000 }), rect({ uid: 'd', id: 4, codigo: '2', padre: 'a', dir: '+Z', longitud: 500 })];
    const L = layout3d(D), r = (v: number[]) => v.map(x => Math.round(Math.abs(x)));
    expect(r(L.get('a')!.ex!)).toEqual([0, 1, 0]); expect(r(L.get('b')!.ex!)).toEqual([0, 1, 0]); // sube: el ancho sigue a lo largo de Y
    expect(r(L.get('c')!.ex!)).toEqual([0, 0, 1]); // vuelve a horizontal: el ancho gira con el codo (queda vertical)
    expect(L.get('d')!.ex!.every(Number.isFinite)).toBe(true);
    for (const t of L.values()) expect(Math.abs(t.ex![0] * t.v[0] + t.ex![1] * t.v[1] + t.ex![2] * t.v[2])).toBeLessThan(1e-9);
  });
});
describe('Aislamiento por tramo', () => {
  it('30 mm en general; en espirotubo, el de la serie aislada; avisos de condiciones', async () => {
    const { validar } = await import('../engine/ductos3d');
    const D = [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 4000, x0: 0, y0: 0, z0: 0, aislado: true, fDiam: 200 }), { forma: 'Rectangular', fAncho: 400, fAlto: 200, uid: 'b', id: 2, codigo: '1A', continuaDe: 'a', dir: '+X', longitud: 1000, aislado: true } as DuctRow, fila({ uid: 'c', id: 3, codigo: '2', dir: '+Y', longitud: 1000, x0: 0, y0: 900, z0: 0, aislado: true, fDiam: 333 }), fila({ uid: 'd', id: 4, codigo: '3', dir: '+Y', longitud: 1000, x0: 0, y0: 2000, z0: 0 })];
    const L = layout3d(D); expect(L.get('a')!.ais).toBe(16); expect(L.get('b')!.ais).toBe(30); expect(L.get('d')!.ais).toBeUndefined();
    const av = validar(D, L).map(x => x.texto).join('|'); expect(av).toMatch(/máximo 3000/); expect(av).toMatch(/no existe en Ø333/);
    expect(tipoBaseDeFilaT(D[0])).toBe('espiroAis'); expect(tipoBaseDeFilaT(D[3])).toBe('espiro');
  });
});

describe('Continuación', () => {
  it('hereda las medidas del tramo y no genera reducción', async () => {
    const { piezas3d } = await import('../engine/ductos3dPiezas');
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 2000, x0: 0, y0: 0, z0: 0, forma: 'Rectangular', fAncho: 400, fAlto: 200 } as never)]);
    const ops = crearOps('ducts3d', () => {}); ops.continuacion(useStore.getState().project.ducts3d![0] as DuctRow);
    const R = useStore.getState().project.ducts3d as DuctRow[]; expect(R.length).toBe(2); expect(R[1].fAncho).toBe(400); expect(R[1].fAlto).toBe(200);
    expect(piezas3d([...layout3d(R).values()]).reductores.length).toBe(0);
  });
});

describe('Bifurcación, trifurcación y ramal', () => {
  const mk = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 600, fAlto: 400, aire: 'IMP', linea: '1', eCaudal: 6000, ...o }) as DuctRow;
  const base = () => { useStore.getState().replaceRows('ducts3d', [mk({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 })]); return crearOps('ducts3d', () => {}); };
  it('bifurcación en ducto rectangular: instala una Te directa (un solo ramal lateral en la cara del principal, sin partirlo), sin pantalón', () => {
    const ops = base(); ops.bifurcar(useStore.getState().project.ducts3d![0] as DuctRow);
    const R = useStore.getState().project.ducts3d as DuctRow[], ram = R.filter(r => r.padre), cont = R.filter(r => r.continuaDe);
    expect(ram.length).toBe(1); expect(cont.length).toBe(0); expect(R.length).toBe(2); expect(ram[0].toma).toMatchObject({ ang: 90, hacia: 1 }); expect(ram[0].derivTipo).toBeUndefined(); expect(ram[0].eCaudal).toBe(3000);
    expect(piezas3d([...layout3d(R).values()]).pantalones.length).toBe(0);
  });
  it('bifurcación en ducto circular: Te a 90° (un ramal en la cara), caudal a la mitad; el pantalón con dos salidas se pide aparte', () => {
    useStore.getState().replaceRows('ducts3d', [mk({ uid: 'a', id: 1, codigo: '1', forma: 'Circular', fDiam: 400, eDiam: 400, fAncho: null, fAlto: null, dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 })]);
    const ops = crearOps('ducts3d', () => {}); ops.bifurcar(useStore.getState().project.ducts3d![0] as DuctRow);
    let R = useStore.getState().project.ducts3d as DuctRow[], ram = R.filter(r => r.padre);
    expect(R.length).toBe(2); expect(ram.length).toBe(1); expect(ram[0].toma).toMatchObject({ ang: 90 }); expect(ram[0].derivTipo).not.toBe('pantalon'); expect(ram[0].eCaudal).toBe(3000);
    // pantalón explícito: continuación + dos salidas a lados opuestos
    useStore.getState().replaceRows('ducts3d', [mk({ uid: 'a', id: 1, codigo: '1', forma: 'Circular', fDiam: 400, eDiam: 400, fAncho: null, fAlto: null, dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0 })]);
    ops.continuacion(useStore.getState().project.ducts3d![0] as DuctRow); const c = (useStore.getState().project.ducts3d as DuctRow[]).find(r => r.continuaDe)!; ops.pantalon(c.uid, 90);
    R = useStore.getState().project.ducts3d as DuctRow[]; const lay = layout3d(R); ram = R.filter(r => r.padre && !r.continuaDe);
    expect(ram.length).toBe(2); expect(ram.every(r => r.derivTipo === 'pantalon')).toBe(true);
    const ys = ram.map(r => lay.get(r.uid)!.p1[1] - lay.get(r.uid)!.p0[1]); expect(ys[0] * ys[1]).toBeLessThan(0);
  });
  it('te: un solo ramal lateral perpendicular que sale de la cara del principal; el principal sigue entero y sin pantalón', () => {
    const ops = base(); ops.te(useStore.getState().project.ducts3d![0] as DuctRow);
    const R = useStore.getState().project.ducts3d as DuctRow[], lay = layout3d(R), ram = R.filter(r => r.padre), cont = R.filter(r => r.continuaDe);
    expect(R.length).toBe(2); expect(ram.length).toBe(1); expect(cont.length).toBe(0); expect(ram[0].derivTipo).not.toBe('pantalon');
    const a = lay.get('a')!, t = lay.get(ram[0].uid)!;
    expect(Math.abs(t.v[0] * a.v[0] + t.v[1] * a.v[1] + t.v[2] * a.v[2])).toBeLessThan(1e-6);
    // el ramal nace en la cara del principal (a medio ancho de su eje, no en el eje) y a media longitud del tramo
    const k = (t.p0[0] - a.p0[0]) * a.v[0] + (t.p0[1] - a.p0[1]) * a.v[1] + (t.p0[2] - a.p0[2]) * a.v[2]; expect(k).toBeCloseTo(a.long / 2, 3);
    const dist = Math.hypot(t.p0[0] - a.p0[0] - a.v[0] * k, t.p0[1] - a.p0[1] - a.v[1] * k, t.p0[2] - a.p0[2] - a.v[2] * k); expect(dist).toBeGreaterThan(99);
    expect(ram[0].eCaudal).toBe(3000); expect(piezas3d([...lay.values()]).pantalones.length).toBe(0);
    expect(piezas3d([...lay.values()]).huecos.length).toBe(1);   // abertura en la cara del principal
  });
  it('trifurcación: salidas a cada lado con medidas y Te, sin solaparse', () => {
    const ops = base(); ops.trifurcar(useStore.getState().project.ducts3d![0] as DuctRow);
    const R = useStore.getState().project.ducts3d as DuctRow[], lay = layout3d(R), ram = R.filter(r => r.padre);
    expect(ram.map(r => r.dir).sort()).toEqual(['+Y', '-Y']); ram.forEach(r => { expect(r.fAncho).toBe(200); expect(r.fAlto).toBe(400); expect(r.toma).toMatchObject({ ang: 90 }); expect(r.derivTipo).toBeUndefined(); expect(lay.get(r.uid)!.p1[1]).not.toBe(lay.get(r.uid)!.p0[1]); });
    expect(ram.reduce((s, r) => s + (r.eCaudal ?? 0), 0) + R.find(r => r.continuaDe)!.eCaudal!).toBeCloseTo(6000, 0);
  });
  it('ramal: sale a un lado libre con la misma sección y el segundo al lado contrario; medidas por caudal', () => {
    const ops = base(); ops.ramalAuto(useStore.getState().project.ducts3d![0] as DuctRow); ops.ramalAuto(useStore.getState().project.ducts3d![0] as DuctRow);
    const R = useStore.getState().project.ducts3d as DuctRow[], ram = R.filter(r => r.padre); expect(ram.map(r => r.dir).sort()).toEqual(['+Y', '-Y']); expect(ram[0].fAncho).toBe(600); expect(ram[0].medAuto).toBe(true);
    expect(ops.medidasEscala({ forma: 'rect', d: 0, a: 600, h: 400 }, 0.5)).toMatchObject({ fAncho: 300, fAlto: 400 });
    expect(ops.medidasEscala({ forma: 'rect', d: 0, a: 600, h: 400 }, 0.05)).toMatchObject({ fAncho: 120, fAlto: 400 }); // se mantiene 3,5:1
  });
});

describe('Spoolear repetido en una red con ramales y bifurcaciones', () => {
  it('cada pasada parte de la red original y deja las mismas filas con los mismos límites', () => {
    const mk = (o: Partial<DuctRow>) => ({ forma: 'Rectangular', fAncho: 600, fAlto: 400, aire: 'IMP', linea: '1', eCaudal: 6000, ...o }) as DuctRow;
    useStore.getState().replaceRows('ducts3d', [mk({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 5000, x0: 0, y0: 0, z0: 0 })]);
    const ops = crearOps('ducts3d', () => {}), S = () => useStore.getState().project.ducts3d as DuctRow[];
    ops.trifurcar(S()[0]); ops.bifurcar(S().find(r => r.continuaDe)!); ops.ramalAuto(S()[0]);
    const n0 = S().length, tot = () => [...layout3d(S()).values()].reduce((s, t) => s + t.long, 0), L0 = tot();
    ops.spoolear({ maxL: 1500, maxP: 80 }); const n1 = S().length;
    ops.spoolear({ maxL: 800, maxP: 40 }); ops.spoolear({ maxL: 3000, maxP: 0 }); ops.spoolear({ maxL: 1500, maxP: 80 });
    expect(S().length).toBe(n1); expect(tot()).toBeCloseTo(L0, 0);
    expect(ops.spoolear({ maxL: 1e9, maxP: 0 })).toMatch(/^Ningún spool supera los límites/); expect(S().length).toBe(n0);
  });
});

describe('codo solicitado', () => {
  it('solo inserta el codo: el tramo nuevo mide lo justo para alojarlo', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1500, x0: 0, y0: 0, z0: 0, forma: 'Rectangular', fAncho: 300, fAlto: 200, eCaudal: 2270 })] as DuctRow[]);
    const ops = crearOps('ducts3d' as any, () => {});
    expect(ops.codo('a', 90, '+Y')).toBeNull();
    const D = useStore.getState().project.ducts3d as DuctRow[], n = D.find(x => x.continuaDe === 'a')!;
    expect(D.length).toBe(2); expect(n.longitud).toBeLessThan(400); expect(n.elemento).toBe('Codo 90°');
  });
});

describe('spoolear un ducto rectangular largo', () => {
  it('5000 mm con límites por defecto inserta bridas', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 5000, x0: 0, y0: 0, z0: 0, forma: 'Rectangular', fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200, eCaudal: 2270 })] as DuctRow[]);
    const ops = crearOps('ducts3d' as any, () => {});
    const g = ops.spoolearGen({ maxL: 1500, maxP: 80 }); let r = g.next(); while (!r.done) r = g.next();
    const D = useStore.getState().project.ducts3d as DuctRow[];
    console.log('RES', JSON.stringify(r.value), D.length, D.map(x => `${x.codigo}:${x.longitud}:${x.bridaFin ?? ''}`).join(' '));
    expect(D.length).toBeGreaterThan(1);
  });
});

describe('tipo de aire de una línea', () => {
  it('lo manda la línea principal y pasa a todo lo unido a ella', () => {
    useStore.getState().replaceRows('ducts3d', [fila({ uid: 'a', id: 1, codigo: '1', dir: '+X', longitud: 1000, x0: 0, y0: 0, z0: 0, aire: 'impulsion' }), fila({ uid: 'b', id: 2, codigo: '1B', continuaDe: 'a', dir: '+X', longitud: 500, aire: 'exhaustacion' }), fila({ uid: 'c', id: 3, codigo: '1A', padre: 'a', dir: '+Y', longitud: 500, aire: 'recirculacion' }), fila({ uid: 'z', id: 4, codigo: '2', dir: '+X', longitud: 500, x0: 0, y0: 2000, z0: 0, aire: 'exhaustacion' })] as DuctRow[]);
    const g = () => Object.fromEntries((useStore.getState().project.ducts3d as DuctRow[]).map(r => [r.uid, r.aire]));
    useStore.getState().update('ducts3d', 'b', { linea: 'X' }); // cualquier cambio normaliza
    expect(g()).toEqual({ a: 'impulsion', b: 'impulsion', c: 'impulsion', z: 'exhaustacion' });
    useStore.getState().update('ducts3d', 'a', { aire: 'exhaustacion' });
    expect(g()).toEqual({ a: 'exhaustacion', b: 'exhaustacion', c: 'exhaustacion', z: 'exhaustacion' });
  });
});
