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
    expect(av.map(x => x.uid)).toEqual(['a']); // la junta flexible (13A…) no tiene serie de ØDN: no avisa
    expect(coherencia(p).filter(x => x.uid === 'l1')).toEqual([]);
  });
  it('matriz de compatibilidad: forma de ducto y serie de ØDN', async () => {
    const { coherencia, reglaForma } = await import('./cumplimiento');
    const l = (uid: string, tipo: string, accesorio: string, diam: number | null) => ({ uid, n1: 1, n2: null, n3: null, sistema: '', nLinea: uid, tipo, accesorio, caudal: null, alto: null, ancho: null, ovAlto: null, ovAncho: null, diam, longitud: null, material: '' });
    const p: any = newProject();
    p.losses = [l('a', 'Rectangular', 'Damper regulación', null), l('b', 'Oval', 'Válvula de mariposa', null), l('c', 'Circular', 'Terminal ILKNF 100', 280), l('d', 'Circular', 'Codo 90', 315), l('e', 'Circular', 'Codo 90', 200), l('f', 'Rectangular', 'Codo 90', null), l('g', 'Rectangular', 'Válvula de globo', null), l('h', 'Rectangular', 'Fire damper abierto', null), l('i', 'Oval', 'Transición O-C', null), l('j', 'Oval', 'Sonda temp. con portabridas', null), l('k', 'Oval', 'Brida de unión', null)];
    const av = coherencia(p).filter(x => x.tipo === 'componentes');
    expect(av.map(x => x.uid).sort()).toEqual(['a', 'b', 'c', 'k']); // sin falsos positivos: codo Ø315 de chapa, válvula de globo, fire damper, transición oval, portabridas
    expect(reglaForma('Junta flexible', 'Oval')).toMatch(/oval/);
    expect(reglaForma('Damper', 'Circular-espiro')).toBeNull();
    const { serieDeElemento } = await import('./cumplimiento');
    expect(serieDeElemento('Smoke damper')).toBeUndefined(); expect(serieDeElemento('Damper regulación')?.nombre).toBe('damper');
    const q: any = newProject();
    q.ducts = [mk('x', { codigo: '1', linea: 'A', bloque: 'B', forma: 'Circular-espiro', fDiam: 315, elemento: 'Codo 90' }), mk('y', { codigo: '2', linea: 'B', bloque: 'B', forma: 'Circular', fDiam: 315, elemento: 'Codo 90' })];
    expect(coherencia(q).filter(v => v.tipo === 'componentes').map(v => v.uid)).toEqual(['x']);
  });
  it('proyecto vacío: sin filas ni avisos', async () => { const { cumplimiento, coherencia } = await import('./cumplimiento'); expect(cumplimiento(newProject())).toEqual([]); expect(coherencia(newProject())).toEqual([]); });
});

describe('avisos de Nº de línea y sobredimensionado', () => {
  it('duplicados, formato y sección sobredimensionada', async () => {
    const { newDuct } = await import('../store');
    const p: any = newProject();
    p.ducts = [{ ...newDuct(), uid: 'a', codigo: '1', linea: '400A1' }, { ...newDuct(), uid: 'b', codigo: '2', linea: '400a1' }, { ...newDuct(), uid: 'c', codigo: '2A', linea: '400A1', continuaDe: 'a' },
      { ...newDuct(), uid: 'd', codigo: '3', linea: '200#X' }, { ...newDuct(), uid: 'e', codigo: '4', linea: '', forma: 'Circular', fDiam: 1000, eCaudal: 3600 }];
    const l = incumplimientos(p);
    expect(l.filter(i => i.tipo === 'duplicado').map(i => i.uid).sort()).toEqual(['a', 'b']);   // la continuación no cuenta
    expect(l.filter(i => i.tipo === 'formato').map(i => i.uid)).toEqual(['d']);
    expect(l.filter(i => i.tipo === 'sobredimensionado').map(i => i.uid)).toEqual(['e']);
  });
});
