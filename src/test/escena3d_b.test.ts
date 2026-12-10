import { describe, it, expect } from 'vitest';
import * as E from '../engine/escena3d_b';

const ok = (e: { piezas: unknown[] } | null) => {
  expect(e).toBeTruthy();
  expect(e!.piezas.length).toBeGreaterThan(0);
  expect(JSON.stringify(e).includes('null,null')).toBe(false);
  expect(/NaN|Infinity/.test(JSON.stringify(e))).toBe(false);
};

describe('escena3d_b', () => {
  it('todas las escenas generan piezas finitas', () => {
    ok(E.escenaJuntaFlex({ forma: 'circ', A: 300, B: 300 } as never));
    ok(E.escenaTapaEstanca({ forma: 'rect', A: 400, B: 300, D: 200, esp: 3 } as never));
    ok(E.escenaTapaRapida({ A: 400, B: 300, C: 200, N: 4 } as never));
    ok(E.escenaTapaInspeccion({ cutW: 300, cutH: 200, extW: 400, extH: 300, aislada: true, nombre: 'x' } as never));
    ok(E.escenaSoporte({ tipo: 1, forma: 'circ', A: 300, ang: 15, dist: 400, sep: 1500, n: 2 }));
    ok(E.escenaSondaTemp(50));
    ok(E.escenaTermostato());
    ok(E.escenaSondaPT100());
    ok(E.escenaWeatherAir({ C: 600, H: 300 }));
    ok(E.escenaAislamiento({ A: 500, B: 400, esp: 40 } as never));
    ok(E.escenaFiltroEMC({ kind: 'circ', D1: 200 } as never));
    ok(E.escenaFiltroEMC({ kind: 'rect', C: 300, E: 200 } as never));
    ok(E.escenaGPD({ dn: 125, D1: 200, D2: 250 } as never));
    ok(E.escenaDrenaje());
    ok(E.escenaPenCF({ forma: 'rect', A: 300, B: 200, area: 0.06, longitud: 200 } as never));
    ok(E.escenaSeparador({ A: 1000, B: 800, R: 100 }));
  });
});

describe('soportes (hojas 17U–17W)', () => {
  const base = { forma: 'circ' as const, A: 300, ang: 15, dist: 400 };
  it('todos los tipos generan pletinas inclinadas y patilla con espárrago M12', () => {
    for (const tipo of [1, 2, 3, 4, 5] as const) for (const forma of ['circ', 'rect'] as const) {
      const e = E.escenaSoporte({ ...base, tipo, forma, B: 200, estanco: tipo === 4 })!;
      expect(e.piezas.filter(p => p.k === 'barra' && p.nombre.startsWith('Pletina inclinada')).length).toBe(2);
      expect(e.piezas.some(p => p.nombre.startsWith('Espárrago soldado M12×25'))).toBe(true);
    }
  });
  it('la pletina inclinada llega a la estructura con el ángulo indicado', () => {
    const e = E.escenaSoporte({ ...base, tipo: 1, forma: 'rect', B: 200 })!;
    const b = e.piezas.find(p => p.k === 'barra' && p.nombre === 'Pletina inclinada der.') as { a: number[]; b: number[] };
    expect(Math.atan2(b.b[0] - b.a[0], b.b[1] - b.a[1]) * 180 / Math.PI).toBeCloseTo(15, 3);
    expect(E.escenaSoporte({ ...base, tipo: 1, ang: 45 })).toBeNull();
  });
  it('tipo 1 remacha 3 filas, tipo 3 va soldado (sin remaches)', () => {
    const n = (t: 1 | 3) => E.escenaSoporte({ ...base, tipo: t, forma: 'rect', B: 200 })!.piezas.filter(p => p.nombre.startsWith('Remache')).length;
    expect(n(1)).toBe(12); expect(n(3)).toBe(0);
  });
});
