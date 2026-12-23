import { describe, it, expect } from 'vitest';
import { designacionRej, huecoRej, refuerzosAleta } from '../ui/m6_rejImp';
describe('rejillas de impulsión serie 20.1', () => {
  it('designación y hueco', () => { expect(designacionRej({ mat: '20', defl: 'D', aletas: 'H', comp: true, marco: 'Con MM', L: 500, H: 300 })).toBe('20-DHO Con MM 500x300'); expect(huecoRej(500, 300, false)).toEqual({ L: 495, H: 295 }); expect(huecoRej(500, 300, true)).toEqual({ L: 500, H: 300 }); });
  it('refuerzos de aleta (máx. 490 mm)', () => { expect(refuerzosAleta('H', 450, 300)).toBe(0); expect(refuerzosAleta('H', 500, 300)).toBe(1); expect(refuerzosAleta('H', 1000, 300)).toBe(2); expect(refuerzosAleta('V', 1000, 300)).toBe(0); });
});
import { escenaRejillaImpulsion } from '../engine/escena3d';
describe('modelo 3D de la rejilla de impulsión', () => {
  it('250×150 doble deflexión con marco y compuerta', () => {
    const e = escenaRejillaImpulsion({ L: 250, H: 150, aletas: 'H', doble: true, acero: true, comp: true, marco: true });
    const marco = e.piezas.find(x => x.k === 'placa') as any;
    expect(marco.forma).toEqual({ t: 'rect', w: 278, h: 178 }); expect(marco.hueco).toEqual({ t: 'rect', w: 230, h: 130 });
    expect(e.piezas.filter(x => x.nombre.startsWith('Aleta horizontal ')).length).toBe(6); // (150−20)/20 = 6
    expect(e.piezas.filter(x => x.nombre.includes('2ª deflexión')).length).toBe(11); // (250−20)/20 = 11
    expect(e.piezas.some(x => x.nombre.startsWith('Compuerta 29-O'))).toBe(true);
  });
});
