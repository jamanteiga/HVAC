import { describe, it, expect } from 'vitest';
import { incumplimientos } from './incumplimientos';
import { newProject } from '../store';

describe('incumplimientos', () => {
  it('proyecto vacío: sin incumplimientos', () => { expect(incumplimientos(newProject())).toEqual([]); });
});

describe('bifurcaciones', () => {
  const mk = (uid: string, o: any) => ({ uid, id: 1, sistema: null, tipo: 1, plenum: false, eAlto: null, eAncho: null, eDiam: null, eCaudal: null, fAlto: null, fAncho: null, fDiam: null, longitud: null, elemento: '', equipo: '', bloque: '', funcional: false, detalle: false, soportado: false, ...o });
  it('avisa si los ramales no suman el caudal del tramo', () => {
    const p: any = newProject(); p.ducts = [mk('a', { codigo: '3BC', bifurca: true, eCaudal: 1000 }), mk('b', { codigo: '4A', padre: 'a', eCaudal: 400 }), mk('c', { codigo: '4B', padre: 'a', eCaudal: 500 })];
    expect(incumplimientos(p).some(i => i.tipo === 'caudal' && i.uid === 'a')).toBe(true);
    p.ducts[2].eCaudal = 600; expect(incumplimientos(p).some(i => i.tipo === 'caudal')).toBe(false);
  });
});

describe('cumplimiento y coherencia', () => {
  const mk = (uid: string, o: any) => ({ uid, id: 1, sistema: null, tipo: 1, plenum: false, eAlto: null, eAncho: null, eDiam: null, eCaudal: null, fAlto: null, fAncho: null, fDiam: null, longitud: null, elemento: 'Conducto', equipo: '', bloque: '', funcional: false, detalle: false, soportado: false, ...o });
  it('espirotubo fuera de tabla, aspecto y velocidad 5.4.0.1 por terminal', async () => {
    const { cumplimiento, coherencia } = await import('./cumplimiento');
    const p: any = newProject();
    p.ducts = [mk('a', { codigo: '1', linea: 'L1', forma: 'Circular-espiro', fDiam: 110, eCaudal: 3000, dhDiagrama: 100, terminal: 'PKA:200' }), mk('b', { codigo: '2', linea: 'L1', forma: 'Rectangular', fAlto: 100, fAncho: 400, padre: 'a', eCaudal: 100 })];
    const c = cumplimiento(p);
    expect(c[0].celdas.esp.e).toBe('no'); expect(c[0].celdas.v5401.e).toBe('no'); expect(c[0].global).toBe('no');
    expect(c[1].celdas.asp.e).toBe('no');
    const h = coherencia(p).map(x => x.mensaje).join('|');
    expect(h).toMatch(/repetido/); expect(h).toMatch(/Sin bloque/);
    p.ducts[0].fDiam = 200; expect(cumplimiento(p)[0].celdas.esp.e).toBe('ok');
  });
  it('elementos comerciales con Ø fuera de su serie (tramos y pérdidas)', async () => {
    const { coherencia } = await import('./cumplimiento');
    const { DAMPER_DN, JUNTA_DN } = await import('./components');
    const fuera = (dn: number[]) => { let d = 123; while (dn.includes(d)) d++; return d; };
    const p: any = newProject();
    p.ducts = [mk('a', { codigo: '1', linea: 'L1', bloque: 'B', forma: 'Circular', fDiam: fuera(DAMPER_DN), elemento: 'Damper regulación' }), mk('b', { codigo: '2', linea: 'L2', bloque: 'B', forma: 'Circular', fDiam: DAMPER_DN[0], elemento: 'Damper regulación' })];
    p.losses = [{ uid: 'l1', n1: 1, n2: 2, n3: null, sistema: '', nLinea: 'L9', tipo: 'Circular', accesorio: 'Conector flexible', caudal: null, alto: null, ancho: null, ovAlto: null, ovAncho: null, diam: fuera(JUNTA_DN), longitud: null, material: '' }];
    const av = coherencia(p).filter(x => x.tipo === 'componentes');
    expect(av.map(x => x.uid).sort()).toEqual(['a', 'l1']);
    expect(av.find(x => x.uid === 'l1')!.modulo).toBe('perdidas');
  });
  it('matriz de compatibilidad: forma de ducto y serie de ØDN', async () => {
    const { coherencia, reglaForma } = await import('./cumplimiento');
    const l = (uid: string, tipo: string, accesorio: string, diam: number | null) => ({ uid, n1: 1, n2: null, n3: null, sistema: '', nLinea: uid, tipo, accesorio, caudal: null, alto: null, ancho: null, ovAlto: null, ovAncho: null, diam, longitud: null, material: '' });
    const p: any = newProject();
    p.losses = [l('a', 'Rectangular', 'Damper regulación', null), l('b', 'Oval', 'Válvula de mariposa', null), l('c', 'Circular', 'Terminal ILKNF 100', 280), l('d', 'Circular', 'Codo 90', 315), l('e', 'Circular', 'Codo 90', 200), l('f', 'Rectangular', 'Codo 90', null)];
    const av = coherencia(p).filter(x => x.tipo === 'componentes');
    expect(av.map(x => x.uid).sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(reglaForma('Junta flexible', 'Oval')).toMatch(/oval/);
    expect(reglaForma('Damper', 'Circular-espiro')).toBeNull();
  });
  it('proyecto vacío: sin filas ni avisos', async () => { const { cumplimiento, coherencia } = await import('./cumplimiento'); expect(cumplimiento(newProject())).toEqual([]); expect(coherencia(newProject())).toEqual([]); });
});
