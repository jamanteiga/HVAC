// Auditoría geométrica de las uniones del visor 3D: en cada cara donde una pieza (codo, reductor, pantalón, derivación) encuentra a su ducto contiguo, el anillo de vértices de la pieza debe
// coincidir con la sección del ducto (mismo ancho × alto, misma orientación y mismo centro). Redes aleatorias con tramos inclinados, subidas verticales y secciones giradas.
import { describe, it, expect, afterAll } from 'vitest';
import { appendFileSync } from 'node:fs';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d, ejeAnchoBase, validar } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { geoCodo, geoReductor, geoPantalon, geoDeriv, dimsT } from '../ui/geo3d';
import type { DuctRow, Dir3 } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
type V = [number, number, number];
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a: ArrayLike<number>, b: ArrayLike<number>): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = (a: ArrayLike<number>): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const DIRS: Dir3[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'];
const FORMAS: Partial<DuctRow>[] = [{ forma: 'Circular', fDiam: 250, eDiam: 250 }, { forma: 'Circular-espiro', fDiam: 200, eDiam: 200 }, { forma: 'Rectangular', fAncho: 400, fAlto: 250, eAncho: 400, eAlto: 250 }, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300 }];
type Pos = { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number };
const TOL = 2;   // mm: el espesor de chapa (≈1 mm) entra en la lectura de los vértices del contorno interior

/** Mayor desviación (mm) de los vértices del plano de la cara respecto a la sección esperada (contorno exterior o interior). */
function desviacion(pos: Pos, centro: ArrayLike<number>, u: V, ex: V, ey: V, w: number, h: number, circ: boolean, pared: number): { n: number; dev: number } {
  let n = 0, dev = 0; const radio = Math.max(w, h) * 1.2, k = Math.min(w, h) / 2;
  for (let i = 0; i < pos.count; i++) {
    const d = sub([pos.getX(i), pos.getY(i), pos.getZ(i)], centro); if (Math.abs(dot(d, u)) > 0.5 || Math.hypot(d[0], d[1], d[2]) > radio) continue; n++;
    const x = dot(d, ex), y = dot(d, ey), s = (ww: number, hh: number) => (circ ? Math.hypot(x / (ww / 2), y / (hh / 2)) : Math.max(Math.abs(x) / (ww / 2), Math.abs(y) / (hh / 2)));
    dev = Math.max(dev, Math.min(Math.abs(s(w, h) - 1), Math.abs(s(Math.max(w - 2 * pared, 1), Math.max(h - 2 * pared, 1)) - 1)) * k);
  }
  return { n, dev };
}
const marco = (t: { ex?: readonly number[]; p0: readonly number[]; p1: readonly number[] }) => { const u = nrm(sub(t.p1, t.p0)), ex = (t.ex ?? ejeAnchoBase(u)) as V; return { u, ex, ey: cross(u, ex) }; };

const cuenta: Record<string, number> = {};
const anota = (k: string, d: { n: number; dev: number }, ref: string) => { if (!d.n) return; cuenta[k] = (cuenta[k] ?? 0) + 1; expect(d.dev, `${k} (${ref}): desviación de la cara ${d.dev.toFixed(1)} mm`).toBeLessThanOrEqual(TOL); };

function red(semilla: number) {
  let sem = semilla * 2654435761 % 2147483647 || 1; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
  ops.crear(null, { linea: 'L', codigo: '1', dir: pick(DIRS), longitud: 2000 + rnd() * 2000, eCaudal: 2000, ...pick(FORMAS) } as never);
  for (let n = 0; n < 10; n++) {
    const r = pick(rows()), op = pick(['cont', 'cont', 'codo90', 'codo45', 'ramal', 'pantalon', 'seccion', 'seccion', 'seccion', 'te', 'te']);   // más 'cont' + 'seccion': reductores y codos con secciones distintas
    if (op === 'cont') ops.continuacion(r); else if (op === 'codo90') ops.codo(r.uid, 90, pick(DIRS)); else if (op === 'codo45') ops.codo(r.uid, 45, pick(DIRS)); else if (op === 'ramal') ops.ramalAuto(r); else if (op === 'pantalon') ops.pantalon(r.uid, 30);
    else if (op === 'seccion') { const circ = r.forma?.startsWith('Circ'); useStore.getState().update(C, r.uid, (circ ? { fDiam: pick([150, 200, 315]) } : { fAncho: pick([300, 500, 700]), fAlto: pick([200, 300]) }) as never); }
    else if (rnd() < 0.5) ops.bifurcar(r);   // Te directa a la cara del principal (toma lateral): su abertura se comprueba abajo
    else { const antes = new Set(rows().map(x => x.uid)); ops.continuacion(r); ops.ramalAuto(r);   // derivación con pieza (zapato / T con radio) sobre un tramo con continuación
      for (const x of rows()) if (!antes.has(x.uid) && x.padre === r.uid && !x.continuaDe && x.forma === 'Rectangular') useStore.getState().update(C, x.uid, { toma: undefined, derivTipo: pick(['zapato', 'tRadio']) } as never); }
  }
  const L = layout3d(rows()), pz = piezas3d([...L.values()]), ref = `semilla ${semilla}`;
  for (const h of pz.huecos) {   // la boca del ramal está sobre la pared del ducto principal (rectangular: en el contorno de su sección; circular: a su radio del eje)
    const A = L.get(h.uids[h.uids.length - 1])!, m = marco(A), q = sub(h.c as V, A.p0 as V);   // la pared es la del tramo que continúa (su sección fija t0)
    let dev: number; if (A.forma === 'circ') { const a = dot(q, m.u), perp = Math.hypot(q[0] - m.u[0] * a, q[1] - m.u[1] * a, q[2] - m.u[2] * a); dev = Math.abs(perp - A.d / 2); }
    else { const qx = Math.abs(dot(q, m.ex)), qy = Math.abs(dot(q, m.ey)); dev = qx > A.a / 2 + 1 || qy > A.h / 2 + 1 ? Math.max(qx - A.a / 2, qy - A.h / 2) : Math.min(Math.abs(qx - A.a / 2), Math.abs(qy - A.h / 2)); }
    anota('hueco de la Te sobre la pared del principal', { n: 1, dev }, ref);
    anota('hueco de la Te: sección del ramal', { n: 1, dev: h.w > 0 && h.h > 0 ? 0 : 999 }, ref);
  }
  for (const c of pz.codos) {
    if (c.tipo === 'dosRadios') continue; const A = c.A, B = c.B, Ls = c.recto ?? 0, pos = geoCodo(c, 24).getAttribute('position'), n = c.n as V, uA = c.uA as V, th = c.theta;
    const uOut = n.map((v, i) => v * Math.sin(th) + uA[i] * Math.cos(th)) as V, C0 = c.a.map((v, i) => v + n[i] * c.R), E = C0.map((v, i) => v - n[i] * c.R * Math.cos(th) + uA[i] * c.R * Math.sin(th) + uOut[i] * Ls), S = c.a.map((v, i) => v - uA[i] * Ls);
    const dA = dimsT(A), dB = dimsT(B), mA = marco(A), mB = marco(B), igual = A.forma === B.forma && Math.abs(dA.w - dB.w) < 1 && Math.abs(dA.h - dB.h) < 1;
    if (!Ls) {   // sin pliegues: ningún vértice queda fuera del sector [0, θ] del arco (si el radio fuese menor que la semi-sección, el borde interior pasaría al otro lado del centro)
      let exc = 0; for (let i = 0; i < pos.count; i++) { const v = [pos.getX(i), pos.getY(i), pos.getZ(i)], d = v.map((x, k) => x - C0[k]), x = d[0] * uA[0] + d[1] * uA[1] + d[2] * uA[2], y = -(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]), ang = Math.atan2(x, y), rad = Math.hypot(x, y); exc = Math.max(exc, Math.max(0, -ang, ang - th) * rad); }
      anota('codo sin pliegues (sector del arco)', { n: pos.count, dev: exc }, ref);
    }
    if (c.R < 0.6 * Math.max(dA.w, dA.h, dB.w, dB.h)) continue;   // radio casi igual a la semi-sección: el borde interior de las capas vecinas queda junto al centro del arco y se cuela en el plano medido
    anota('codo cara inicial', desviacion(pos, S, mA.u, mA.ex, mA.ey, dA.w, dA.h, A.forma === 'circ', A.pared), ref);
    anota(igual ? 'codo cara final' : 'codo cara final (sección distinta)', desviacion(pos, E, mB.u, mB.ex, mB.ey, dB.w, dB.h, B.forma === 'circ', B.pared), ref);
  }
  for (const r of pz.reductores) {
    const pl = geoReductor(r, 24).getAttribute('position'), u = nrm(sub(r.p1, r.p0)), eX = r.ex, eY = cross(u, eX), Lr = Math.hypot(...sub(r.p1, r.p0));
    const w: Pos = { count: pl.count, getX: i => r.p0[0] + eX[0] * pl.getX(i) + eY[0] * pl.getY(i) + u[0] * pl.getZ(i), getY: i => r.p0[1] + eX[1] * pl.getX(i) + eY[1] * pl.getY(i) + u[1] * pl.getZ(i), getZ: i => r.p0[2] + eX[2] * pl.getX(i) + eY[2] * pl.getY(i) + u[2] * pl.getZ(i) };
    const A = r.A, B = r.B, mA = marco(A), mB = marco(B), dA = dimsT(A), dB = dimsT(B), cB = B.p0.map((v, i) => v + mB.u[i] * Lr);
    anota('reductor cara A', desviacion(w, r.p0, u, mA.ex, cross(u, mA.ex), dA.w, dA.h, A.forma === 'circ', A.pared), ref);
    anota('reductor cara B', desviacion(w, cB, u, mB.ex, cross(u, mB.ex), dB.w, dB.h, B.forma === 'circ', B.pared), ref);
  }
  for (const pa of pz.pantalones) {
    const r = L.get(pa.uid)!, m = marco(r), d = dimsT(r), centro = pa.p0.map((v, i) => v + pa.dir[i] * pa.L);
    anota(`pantalón cara de salida ${r.forma === 'circ' ? 'circular' : 'rectangular'}`, desviacion(geoPantalon(pa).getAttribute('position'), centro, m.u, m.ex, m.ey, d.w, d.h, r.forma === 'circ', r.pared), ref);
  }
  for (const pa of pz.pantalones) {   // cara de entrada: el anillo de arranque de cada mitad debe quedar en el plano de la cara final del ducto de origen
    const fila = rows().find(x => x.uid === pa.uid), par = fila && L.get((fila.padre || fila.continuaDe) as string); if (!par) continue;
    const uA = nrm(sub(par.p1, par.p0)), pos = geoPantalon(pa).getAttribute('position'), M = pa.circ ? 24 : 4; let dev = 0;
    for (let i = 0; i < M; i++) dev = Math.max(dev, Math.abs(dot(sub([pos.getX(i), pos.getY(i), pos.getZ(i)], pa.p0), uA)));
    anota('pantalón cara de entrada', { n: M, dev }, ref);
  }
  for (const dv of pz.derivs) {
    const r = L.get(dv.uid)!, m = marco(r), d = dimsT(r), centro = dv.p0.map((v, i) => v + dv.dir[i] * dv.L);
    anota('derivación (zapato / T con radio) cara de salida', desviacion(geoDeriv(dv).getAttribute('position'), centro, m.u, m.ex, m.ey, d.w, d.h, false, r.pared), ref);
  }
}

describe('uniones del visor 3D: la cara de cada pieza coincide con la sección del ducto', () => {
  const D = Number(process.env.DESDE ?? 0), N = process.env.MASIVO ? Number(process.env.HASTA ?? 15000) : 400;   // DESDE/HASTA parten la tanda en procesos (la caché de geometrías crece)   // MASIVO=1 → 15000 redes (npm run test:masivo)
  for (let b = D; b < N; b += 100) it(`redes ${b + 1}–${b + 100}`, () => { for (let s = b + 1; s <= b + 100; s++) red(s); }, 120000);
  afterAll(() => { /* se comprueba abajo */ });
  it('la muestra cubre todos los tipos de unión', () => {
    for (const k of ['hueco de la Te sobre la pared del principal', 'codo sin pliegues (sector del arco)', 'codo cara inicial', 'codo cara final', 'codo cara final (sección distinta)', 'reductor cara A', 'reductor cara B', 'pantalón cara de salida circular', 'pantalón cara de salida rectangular', 'pantalón cara de entrada', 'derivación (zapato / T con radio) cara de salida']) expect(cuenta[k] ?? 0, k).toBeGreaterThan(process.env.MASIVO ? 0 : 20);
    if (process.env.MASIVO) appendFileSync(process.env.CARAS_LOG ?? '/tmp/caras.log', JSON.stringify(cuenta) + '\n');
  });
});

describe('aviso: cambio de sección aunque el área no cambie', () => {
  it('500×200 → 400×250 (misma área) en una continuación sin reductor', () => {
    useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {});
    ops.crear(null, { linea: 'L', codigo: '1', dir: '+X', longitud: 2000, eCaudal: 1000, forma: 'Rectangular', fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 } as never); ops.continuacion(rows()[0]);
    useStore.getState().update(C, rows()[1].uid, { fAncho: 400, fAlto: 250 } as never);
    expect(validar(rows(), layout3d(rows())).some(a => a.tipo === 'seccion' && /Cambia de sección/.test(a.texto))).toBe(true);
  });
});
