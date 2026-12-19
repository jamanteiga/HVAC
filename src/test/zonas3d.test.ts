import { describe, it, expect } from 'vitest';
import { layout3d } from '../engine/ductos3d';
import { cajaDe, distCajas, esZona, holguras, invasionZonas, type Obstaculo3d, type V3, type Caja } from '../engine/obstaculos3d';
import { interferencias3d } from '../engine/interferencias3d';
import { buscarRutas, type PedidoRuta } from '../engine/autoruta3d';
import { generaObstaculos, PARAMS_DEF, zonaAlrededor, sigueAncla } from '../engine/dibujoObst3d';
const zona = (a: V3, b: V3, tipo: Obstaculo3d['tipo'] = 'mantenimiento'): Obstaculo3d => ({ id: 'z', tipo, nombre: 'Zona', forma: 'caja', a, b, atravesable: false });
const duc = (o: any = {}) => [{ id: 1, bloque: '', sistema: '', forma: 'Circular', eCaudal: 1, fDiam: 200, eDiam: 200, padre: null, continuaDe: null, uid: 'A', codigo: '1', dir: '+X', longitud: 3000, x0: 0, y0: 0, z0: 0, ...o }] as any;
describe('zonas de mantenimiento y montaje', () => {
  it('tocar la cara es válido; entrar no (y no cuenta como holgura de 50 mm)', () => {
    const D = duc(), lay = layout3d(D);
    const toca = zona([1000, 100, -500], [1600, 800, 500]); // la cara y=100 toca la superficie del ducto (radio 100)
    expect(invasionZonas(D, lay, [toca])).toEqual([]); expect(holguras(D, lay, [toca], 50)).toEqual([]); expect(interferencias3d(D, lay, [toca], 0)).toEqual([]);
    const entra = zona([1000, 40, -500], [1600, 800, 500], 'montaje'), inv = invasionZonas(D, lay, [entra]); expect(inv).toHaveLength(1); expect(inv[0].prof).toBeCloseTo(60, 0); expect(inv[0].tipo).toBe('montaje');
    const it = interferencias3d(D, lay, [entra], 0); expect(it).toHaveLength(1); expect(it[0].tipo).toBe('zona'); expect(it[0].grave).toBe(true); expect(it[0].texto).toMatch(/montaje/);
  });
  it('una zona atravesada de lado a lado por el ducto es invasión; una estructura vecina conserva su holgura de 50 mm', () => {
    const D = duc(), lay = layout3d(D); expect(invasionZonas(D, lay, [zona([1000, -500, -500], [1500, 500, 500])])).toHaveLength(1);
    expect(holguras(D, lay, [{ ...zona([1000, 130, -500], [1500, 800, 500]), tipo: 'estructura' }], 50)).toHaveLength(1);
  });
  it('el trazado automático rodea la zona pudiendo rozarla, sin entrar', () => {
    const o = zona([2000, -1500, -2000], [2400, 1500, 2000]), p: PedidoRuta = { origen: [0, 0, 0], destino: [5000, 0, 0], via: [], a: 400, h: 400, holgura: 50, minTramo: 100, margenPen: 200, obst: [o] };
    const r = buscarRutas(p); expect(r.alternativas.length).toBeGreaterThan(0);
    for (const a of r.alternativas) for (let i = 0; i + 1 < a.puntos.length; i++) { const q = a.puntos[i], w = a.puntos[i + 1], c: Caja = { lo: [0, 1, 2].map(e => Math.min(q[e], w[e]) - 200) as V3, hi: [0, 1, 2].map(e => Math.max(q[e], w[e]) + 200) as V3 }; const d = distCajas(c, cajaDe(o)); expect(d).toBeGreaterThanOrEqual(-0.01); const inv = [0, 1, 2].every(e => Math.min(c.hi[e], cajaDe(o).hi[e]) - Math.max(c.lo[e], cajaDe(o).lo[e]) > 0.5); expect(inv).toBe(false); }
    expect(r.alternativas[0].holguraUsada).toBe(50); // las demás reglas no cambian
  });
  it('herramienta de dibujo: dos esquinas, tipo y nombre; sin volumen no genera nada', () => {
    const [m] = generaObstaculos('zonaMant', [[0, 0, 0], [600, 800, 500]], PARAMS_DEF); expect(m.tipo).toBe('mantenimiento'); expect(esZona(m)).toBe(true); expect(m.a).toEqual([0, 0, 0]); expect(m.b).toEqual([600, 800, 500]);
    expect(generaObstaculos('zonaMont', [[0, 0, 0], [600, 800, 0]], PARAMS_DEF)).toEqual([]); expect(generaObstaculos('zonaMont', [[0, 0, 0], [600, 800, 500]], PARAMS_DEF)[0].tipo).toBe('montaje');
  });
  it('alrededor de un elemento (detrás, delante y lados) y acompañándolo al moverse', () => {
    const D = duc({ longitud: 1000 }), t = layout3d(D).get('A')!, z = zonaAlrededor(t as never, 'mantenimiento', { detras: 200, delante: 600, lat: 300, sigue: true })!;
    expect(z.a).toEqual([-200, -400, -400]); expect(z.b).toEqual([1600, 400, 400]); expect(z.ancla?.uid).toBe('A'); expect(invasionZonas(D, layout3d(D), [z])).toHaveLength(0); // el propio elemento (y sus vecinos pegados) no invaden su zona
    const D3 = [...D, ...duc({ uid: 'X', codigo: '9', dir: '+Y', longitud: 800, x0: 700, y0: -400, z0: 0 })]; expect(invasionZonas(D3, layout3d(D3), [z]).map(i => i.uid)).toEqual(['X']);
    const D2 = duc({ longitud: 1000, x0: 500, z0: 100 }), z2 = sigueAncla([z], layout3d(D2))[0]; expect(z2.a).toEqual([300, -400, -300]); expect(z2.ancla!.p0).toEqual([500, 0, 100]); expect(sigueAncla([z2], layout3d(D2))[0]).toBe(z2);
    const fija = zonaAlrededor(t as never, 'montaje', { detras: 0, delante: 0, lat: 100, sigue: false })!; expect(fija.ancla).toBeUndefined();
  });
});
