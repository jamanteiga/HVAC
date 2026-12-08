import { describe, it, expect } from 'vitest';
import { dxfDe } from './dxf';
import type { Vista } from './plano2d';

const v = (nombre: string, acotar: boolean): Vista => ({ nombre, segs: [{ a: [0, 0], b: [100, 0], vis: true }, { a: [0, 0], b: [0, 50], vis: false }], minX: 0, maxX: 100, minY: 0, maxY: 50, acotar, bx: [1, 0, 0], by: [0, 1, 0], eje: 'z' });
describe('dxfDe', () => {
  it('estructura R12 con capas y líneas', () => {
    const t = dxfDe([v('ALZADO', true), v('ISOMÉTRICA', false)], 'Brida');
    expect(t.startsWith('0\nSECTION')).toBe(true); expect(t.trimEnd().endsWith('EOF')).toBe(true);
    ['VISIBLE', 'OCULTA', 'COTAS', 'TEXTO', 'DASHED'].forEach(c => expect(t).toContain(c));
    expect(t).toContain('ALZADO'); expect(t).not.toContain('ISOM'); // la isométrica no es ortogonal
    expect((t.match(/\n0\nLINE\n/g) ?? []).length).toBeGreaterThanOrEqual(2 + 6);
    expect(t).toContain('100'); expect(t).toContain('50');
  });
});
