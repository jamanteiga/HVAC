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
    ok(E.escenaSoporte({ dim: 300, forma: 'circ', ancho: 35, sep: 1500 } as never));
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
