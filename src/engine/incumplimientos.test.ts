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
