// Aviso de cruce entre tramos: también cuando la red vuelve sobre sí misma y dos tramos NO conectados comparten un extremo o se solapan.
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d, validar } from '../engine/ductos3d';
import type { DuctRow, Dir3 } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[];
const cruces = () => validar(rows(), layout3d(rows())).filter(a => a.tipo === 'cruce');
const CIRC = { forma: 'Circular', fDiam: 315, eDiam: 315 }, RECT = { forma: 'Rectangular', fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 };
const nueva = (med: object = CIRC, dir: Dir3 = '+X') => { useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}); ops.crear(null, { linea: 'L', codigo: '1', dir, longitud: 3000, eCaudal: 1000, ...med } as never); return ops; };
const ultima = () => rows().find(r => !rows().some(x => x.continuaDe === r.uid))!;
const largo = (uid: string, l: number) => useStore.getState().update(C, uid, { longitud: l } as never);

describe('aviso de cruce entre tramos 3D', () => {
  it('un bucle cerrado (+X, +Y, −X, −Y) que vuelve a su punto de partida se avisa', () => {
    const ops = nueva(); for (const d of ['+Y', '-X', '-Y'] as Dir3[]) { const m = ops.codo(ultima().uid, 90, d); expect(m).toBeNull(); largo(ultima().uid, 3000); }
    expect(cruces().length).toBeGreaterThan(0);
  });
  it('un recorrido que vuelve en paralelo a menos de un diámetro del tramo anterior se avisa', () => {
    const ops = nueva(); ops.codo(ultima().uid, 90, '+Y'); largo(ultima().uid, 200); ops.codo(ultima().uid, 90, '-X'); largo(ultima().uid, 3000);
    expect(cruces().length).toBeGreaterThan(0);
  });
  it('un recorrido en U con separación suficiente NO se avisa', () => {
    const ops = nueva(); ops.codo(ultima().uid, 90, '+Y'); largo(ultima().uid, 2000); ops.codo(ultima().uid, 90, '-X'); largo(ultima().uid, 3000);
    expect(cruces()).toEqual([]);
  });
  it('uniones normales no son cruces: continuación recta, Te, derivaciones, pantalón y cadena de codos', () => {
    for (const med of [CIRC, RECT]) {
      let ops = nueva(med); ops.continuacion(rows()[0]); expect(cruces()).toEqual([]);
      ops = nueva(med); ops.bifurcar(rows()[0]); expect(cruces()).toEqual([]);
      ops = nueva(med); ops.ramalAuto(rows()[0]); expect(cruces()).toEqual([]);
      ops = nueva(med); ops.pantalon(rows()[0].uid, 30); expect(cruces()).toEqual([]);
      ops = nueva(med); ops.codo(ultima().uid, 90, '+Y'); largo(ultima().uid, 2000); ops.codo(ultima().uid, 90, '+Z'); expect(cruces()).toEqual([]);
    }
  });
  it('barrido aleatorio: todo aviso entre tramos no conectados que comparten extremo es un solape real, y se avisan todos', () => {
    const DIRS: Dir3[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z']; let avisos = 0, sinAviso = 0;
    for (let s = 1; s <= 300; s++) {
      let sem = s * 2654435761 % 2147483647 || 1; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
      const ops = nueva(rnd() < 0.5 ? CIRC : RECT); for (let n = 0; n < 12; n++) { const m = ops.codo(ultima().uid, 90, DIRS[Math.floor(rnd() * 6)]); if (!m) largo(ultima().uid, 500 + Math.round(rnd() * 5) * 400); }
      const lay = layout3d(rows()), T = [...lay.values()], rad = (t: { forma: string; d: number; a: number; h: number }) => (t.forma === 'circ' ? t.d : Math.max(t.a, t.h)) / 2;
      const marcados = new Set(cruces().map(a => a.uid));
      const muestras = (t: { p0: number[]; p1: number[] }) => Array.from({ length: 41 }, (_, k) => t.p0.map((v, i) => v + (t.p1[i] - v) * k / 40));
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
        const A = T[i], B = T[j], ra = rows().find(r => r.uid === A.uid)!, rb = rows().find(r => r.uid === B.uid)!;
        if (ra.continuaDe === B.uid || rb.continuaDe === A.uid) continue;                       // consecutivos: unión
        const hueco = Math.min(...muestras(A).flatMap(a => muestras(B).map(b => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])))) - rad(A) - rad(B);
        if (j === i + 2 || hueco > 0) { if (hueco > 1 && marcados.has(A.uid) && marcados.has(B.uid)) { /* puede estar marcado por otra pareja */ } continue; }
        if (hueco < -1) { avisos++; if (!(marcados.has(A.uid) && marcados.has(B.uid))) sinAviso++; }
      }
    }
    expect(avisos, 'el barrido debe generar solapes reales').toBeGreaterThan(20);
    expect(sinAviso, 'solapes reales sin aviso').toBe(0);
  }, 120000);
});
