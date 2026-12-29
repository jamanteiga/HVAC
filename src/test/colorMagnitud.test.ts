import { describe, it, expect } from 'vitest';
import { bandasDe, rampa } from '../engine/colorMagnitud';

describe('color por magnitud', () => {
  it('reparte en 5 bandas entre mínimo y máximo, y el máximo cae en la última', () => {
    const v = new Map([['a', 2], ['b', 6], ['c', 10], ['d', 14], ['e', 18], ['f', 22]]);
    const b = bandasDe(v, 'm/s');
    expect(b.etiquetas).toHaveLength(5); expect(b.colores).toHaveLength(5);
    expect(b.banda.get('a')).toBe(0); expect(b.banda.get('f')).toBe(4);
    for (const x of b.banda.values()) expect(x).toBeGreaterThanOrEqual(0), expect(x).toBeLessThan(5);
  });
  it('valores iguales dan una sola banda; sin datos, ninguna; NaN se ignora', () => {
    expect(bandasDe(new Map([['a', 5], ['b', 5]]), 'm/s').etiquetas).toHaveLength(1);
    expect(bandasDe(new Map(), 'm/s').etiquetas).toHaveLength(0);
    const b = bandasDe(new Map([['a', 1], ['b', NaN], ['c', 3]]), 'm³/h'); expect(b.banda.has('b')).toBe(false);
  });
  it('la rampa va de azul a rojo y son colores distintos', () => {
    const r = rampa(5); expect(r[0]).toBe(0x1e88e5); expect(r[4]).toBe(0xe53935); expect(new Set(r).size).toBe(5);
  });
  it('aleatorio: toda banda está en rango y es monótona con el valor', () => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 500; k++) {
      const m = new Map<string, number>(); for (let i = 0; i < 20; i++) m.set('u' + i, rnd() * 30);
      const b = bandasDe(m, 'm/s'), ks = [...m.entries()].sort((x, y) => x[1] - y[1]);
      for (let i = 1; i < ks.length; i++) expect(b.banda.get(ks[i][0])!).toBeGreaterThanOrEqual(b.banda.get(ks[i - 1][0])!);
    }
  });
});
