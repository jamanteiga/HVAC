import { describe, it, expect } from 'vitest';
import { textoSTEP, type Componente } from './step';

const cubo: Componente = { nombre: 'Cubo', cuerpos: [{ pts: [0,0,0, 10,0,0, 10,10,0, 0,10,0, 0,0,10, 10,0,10, 10,10,10, 0,10,10],
  tris: [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]] }] };
describe('STEP', () => {
  it('pieza: cabecera, un producto y un sólido cerrado', () => {
    const t = textoSTEP('Prueba ñ', [cubo, { ...cubo, nombre: 'Otro' }], 'pieza');
    expect(t.startsWith('ISO-10303-21;')).toBe(true); expect(t).toContain('END-ISO-10303-21;');
    expect((t.match(/=PRODUCT\(/g) ?? []).length).toBe(1);
    expect((t.match(/MANIFOLD_SOLID_BREP\(/g) ?? []).length).toBe(2); expect(t).toContain('CLOSED_SHELL');
    expect(/[^\x00-\x7f]/.test(t)).toBe(false);
  });
  it('montaje: un producto por pieza más el ensamblaje', () => {
    const t = textoSTEP('Mont', [cubo, { ...cubo, nombre: 'B' }], 'montaje');
    expect((t.match(/=PRODUCT\(/g) ?? []).length).toBe(3); expect((t.match(/NEXT_ASSEMBLY_USAGE_OCCURRENCE/g) ?? []).length).toBe(2);
  });
  it('malla abierta → superficie, no sólido', () => {
    const abierto: Componente = { nombre: 'P', cuerpos: [{ pts: [0,0,0, 1,0,0, 0,1,0], tris: [[0,1,2]] }] };
    expect(textoSTEP('A', [abierto], 'pieza')).toContain('OPEN_SHELL');
  });
});
