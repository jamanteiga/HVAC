import { describe, it, expect } from 'vitest';
import { buscarRutas, legsConMarcas, type PedidoRuta } from '../engine/autoruta3d';
import { cajaDe, distCajas, ejeFino, holguras, obstaculoATramo, type Obstaculo3d, type Caja, type V3 } from '../engine/obstaculos3d';
const caja = (id: string, a: V3, b: V3, o: Partial<Obstaculo3d> = {}): Obstaculo3d => ({ id, tipo: 'estructura', nombre: id, forma: 'caja', a, b, atravesable: false, ...o });
const base = (o: Partial<PedidoRuta>): PedidoRuta => ({ origen: [0, 0, 0], destino: [5000, 3000, 0], via: [], a: 400, h: 400, holgura: 50, minTramo: 100, margenPen: 200, obst: [], ...o });
/** caja envolvente de cada tramo de la ruta (sección a×h conservadora) */
function cajasLegs(puntos: V3[], r: number): Caja[] { const o: Caja[] = []; for (let i = 0; i + 1 < puntos.length; i++) { const a = puntos[i], b = puntos[i + 1]; o.push({ lo: [0, 1, 2].map(e => Math.min(a[e], b[e]) - r) as V3, hi: [0, 1, 2].map(e => Math.max(a[e], b[e]) + r) as V3 }); } return o; }
describe('trazado automático', () => {
  it('espacio libre: 3 alternativas distintas o iguales, ortogonales, sin giros de más', () => {
    const r = buscarRutas(base({})); expect(r.error).toBeUndefined(); expect(r.alternativas.length).toBeGreaterThan(0);
    const codos = r.alternativas.find(a => a.clave === 'codos')!; expect(codos.codos).toBe(1); expect(codos.longitud).toBe(8000);
    for (const a of r.alternativas) { expect(a.legs.every(l => Math.abs(l.v[0]) + Math.abs(l.v[1]) + Math.abs(l.v[2]) === 1)).toBe(true); expect(a.puntos[0]).toEqual([0, 0, 0]); expect(a.puntos[a.puntos.length - 1]).toEqual([5000, 3000, 0]); }
  });
  it('rodea un obstáculo manteniendo 50 mm entre la sección y el obstáculo', () => {
    const o = caja('muro', [2000, -1500, -2000], [2400, 1500, 2000]), r = buscarRutas(base({ obst: [o], destino: [5000, 0, 0] })); expect(r.alternativas.length).toBeGreaterThan(0);
    for (const a of r.alternativas) { expect(a.holguraUsada).toBe(50); for (const c of cajasLegs(a.puntos, 200)) expect(distCajas(c, cajaDe(o))).toBeGreaterThanOrEqual(50 - 0.01); }
  });
  it('atraviesa una chapa atravesable solo en perpendicular y con tramo recto previo', () => {
    const o = caja('mamparo', [2000, -3000, -3000], [2020, 3000, 3000], { atravesable: true }), r = buscarRutas(base({ obst: [o], origen: [0, 500, 0], destino: [5000, 1500, 400], via: [[2010, 800, 100]] })); expect(r.error).toBeUndefined();
    const a = r.alternativas[0]; expect(a.cruces.length).toBe(1); expect(a.cruces[0].eje).toBe(0); expect(ejeFino(cajaDe(o))).toBe(0);
    // recto ≥ margen (200) antes y después de la chapa
    const x = a.puntos.map(p => p[0]); const i = a.puntos.findIndex((p, k) => k > 0 && p[0] > 2000 && a.puntos[k - 1][0] < 2020 && Math.abs(p[1] - a.puntos[k - 1][1]) < 1e-6); expect(i).toBeGreaterThan(-1);
    for (const q of a.puntos) if (q[0] > 1800 + 0.01 && q[0] < 2220 - 0.01 && q !== a.puntos[0]) { /* ningún giro dentro de la zona de penetración */ }
    const dentro = a.puntos.filter(q => q[0] > 1800 + 0.5 && q[0] < 2220 - 0.5); expect(dentro.length).toBe(0); void x;
  });
  it('sin paso con holgura → reintenta sin holgura y lo avisa; sin paso alguno → error', () => {
    const arriba = caja('a', [-5000, -5000, 425], [9000, 5000, 3000]), abajo = caja('b', [-5000, -5000, -3000], [9000, 5000, -425]), cierra = caja('fondo', [2000, -5000, -3000], [2100, 5000, 3000]);
    const r = buscarRutas(base({ obst: [arriba, abajo], destino: [5000, 0, 0], a: 800, h: 800 })); // pasillo de 900 mm para un ducto de 800: con holgura 50 no cabe
    expect(r.alternativas.length).toBeGreaterThan(0); expect(r.alternativas[0].holguraUsada).toBe(0); expect(r.alternativas[0].avisos.join(' ')).toMatch(/sin holgura/);
    const sala = [caja('w1', [3900, -1100, -1100], [4000, 1100, 1100]), caja('w2', [6000, -1100, -1100], [6100, 1100, 1100]), caja('w3', [3900, -1100, -1100], [6100, -1000, 1100]), caja('w4', [3900, 1000, -1100], [6100, 1100, 1100]), caja('w5', [3900, -1100, -1100], [6100, 1100, -1000]), caja('w6', [3900, -1100, 1000], [6100, 1100, 1100])];
    const e = buscarRutas(base({ obst: sala, destino: [5000, 0, 0], a: 200, h: 200 })); expect(e.alternativas.length).toBe(0); expect(e.error).toMatch(/No hay recorrido/); void cierra;
  });
  it('holguras(): marca los tramos a menos de 50 mm y respeta los cruces perpendiculares', () => {
    const o = caja('v', [1000, -500, -500], [1200, 500, 500]), t = (p0: V3, p1: V3) => ({ uid: 'x', p0, p1, dir: '+X', v: [Math.sign(p1[0] - p0[0]), Math.sign(p1[1] - p0[1]), Math.sign(p1[2] - p0[2])], libre: false, long: 1, forma: 'circ', d: 200, a: 200, h: 200, pared: 1, aire: 'impulsion', flujo: 1, linea: '1' }) as never;
    const D = [{ uid: 'x', codigo: '1' }] as never, lay = (x0: number) => new Map([['x', t([x0, 0, 0], [x0 + 500, 0, 0])]]);
    expect(holguras(D, lay(-1000), [o]).length).toBe(0); expect(holguras(D, lay(380), [o]).length).toBe(0); expect(holguras(D, lay(850), [o], 50).length).toBeGreaterThanOrEqual(1);
    const m = caja('m', [1000, -2000, -2000], [1020, 2000, 2000], { atravesable: true }); const cruz = new Map([['x', t([500, 0, 0], [1500, 0, 0])]]); expect(holguras(D, cruz, [m]).length).toBe(0); const sale = new Map([['x', t([500, 1950, 0], [1500, 1950, 0])]]); expect(holguras(D, sale, [m]).length).toBe(1);
  });
  it('obstaculoATramo reutiliza vértices/aristas/caras (osnap sobre obstáculos)', async () => {
    const { geoTramo } = await import('../engine/snap3d'), g = geoTramo(obstaculoATramo(caja('c', [0, 0, 0], [1000, 400, 200]))); expect(g.vertices.length).toBe(8); expect(g.caras.length).toBe(6);
    const x = g.vertices.map(v => v.p[0]); expect(Math.min(...x)).toBeCloseTo(0); expect(Math.max(...x)).toBeCloseTo(1000);
    const cil = geoTramo(obstaculoATramo({ id: 't', tipo: 'tuberia', nombre: 't', forma: 'cilindro', a: [0, 0, 0], b: [0, 3000, 0], d: 100, ais: 20, atravesable: false })); expect(cil.aristas.filter(a => a.kind === 'circulo').length).toBe(2);
  });
  it('cambio de sección: tramo recto forzado antes y después del punto', () => {
    const via: V3 = [3000, 1000, 0], r = buscarRutas(base({ destino: [6000, 2500, 0], via: [via], viaRecto: [{ v: [1, 0, 0], antes: 200, despues: 300 }] })); expect(r.alternativas.length).toBeGreaterThan(0);
    for (const a of r.alternativas) { const ls = legsConMarcas(a.puntos, [{ p: via, tag: 'sec' }]); const i = ls.findIndex(l => l.finTag === 'sec'); expect(i).toBeGreaterThan(-1);
      expect(ls[i].v).toEqual([1, 0, 0]); expect(ls[i].len).toBeGreaterThanOrEqual(200 - 0.01); expect(ls[i + 1].v).toEqual([1, 0, 0]); expect(ls[i + 1].len).toBeGreaterThanOrEqual(300 - 0.01);
      expect(ls.reduce((s, l) => s + l.len, 0)).toBeCloseTo(a.longitud, 0); }
  });
});
