import { describe, it, expect } from 'vitest';
import { GUIAS_AL, GUIAS_AC, dimsWS, posTornillos, posLamas, posVarillas, tornPorLado, guiaPorId } from './weatherScreens';
import { escenaWeatherScreen, escenaAnilloWS } from './escena3d_b';

describe('weather screens (11A–11I)', () => {
  it('21 guías en las dos hojas y áreas libres crecientes con el tamaño', () => { expect(GUIAS_AL.length).toBe(21); expect(GUIAS_AC.length).toBe(21); expect(guiaPorId('ac', '003')!.A).toBe(750); expect(guiaPorId('al', '003')!.A).toBe(1200); });
  it('lamas = A/50 − 1 en las guías de medida múltiplo de 50 (salvo 011)', () => { GUIAS_AL.filter(g => g.A % 50 === 0).forEach(g => expect(g.lamas).toBe(g.A / 50 - 1)); });
  it('el nº de tornillos verticales depende de A y los horizontales de B', () => {
    const v = new Map<number, number>(), h = new Map<number, number>();
    GUIAS_AL.forEach(g => { if (g.id !== '011') { expect(v.get(g.A) ?? g.tV).toBe(g.tV); v.set(g.A, g.tV); expect(h.get(g.B) ?? g.tH).toBe(g.tH); h.set(g.B, g.tH); } });
  });
  it('dimensiones: hueco A+30, marco A+26', () => { const d = dimsWS(800, 1200); expect(d.hueco).toEqual([830, 1230]); expect(d.marco).toEqual([826, 1226]); });
  it('posiciones de tornillos: extremos a 263 mm y simétricas', () => { const p = posTornillos(826, 2); expect(p).toEqual([263, 563]); const q = posTornillos(1226, 3); expect(q[0]).toBe(263); expect(q[2]).toBe(963); expect(q[1]).toBe(613); expect(tornPorLado(GUIAS_AL[0])).toEqual({ v: 2, h: 2 }); });
  it('lamas y varillas', () => { expect(posLamas(3)).toEqual([55, 105, 155]); expect(posVarillas(1600, 2)).toEqual([533.3, 1066.7]); });
  it('escena 3D de la guía 001: marco, celosía, 15 lamas y 8 tornillos', () => {
    const e = escenaWeatherScreen(guiaPorId('al', '001'), 'al')!; expect(e.piezas.filter(p => p.nombre.startsWith('Lama')).length).toBe(15); expect(e.piezas.filter(p => p.nombre.startsWith('Tornillo')).length).toBe(8);
    expect(JSON.stringify(e)).not.toMatch(/copic|navantia|ghenova/i);
  });
  it('anillo 11I', () => { expect(escenaAnilloWS({ A: 600, B: 400, ancho: 40, paso: 150 })!.piezas.length).toBe(2); expect(escenaAnilloWS({ A: 0, B: 400, ancho: 40, paso: 150 })).toBeNull(); });
});
