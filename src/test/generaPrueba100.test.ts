// Genera `src/test/fixtures/prueba3d_100.cpv`: configuración de prueba del visor 3D con >100 ductos de todo tipo (ramales, derivaciones, bifurcaciones,
// trifurcaciones, pantalones, tomas laterales, componentes) y obstáculos (estructura, tubos, refuerzos, cenefas, bandejas…). Se regenera con: GENERA=1 npx vitest run src/test/generaPrueba100.test.ts
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { layout3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { integridad3d } from '../engine/longComp3d';
import { interferencias3d } from '../engine/interferencias3d';
import { generaObstaculos, zonaAlrededor, PARAMS_DEF, type Herr } from '../engine/dibujoObst3d';
import { itemGenerico } from '../ui/fichas3d';
import type { DuctRow, Dir3 } from '../engine/types';
const C = 'ducts3d' as const, S = () => useStore.getState(), F = () => S().project.ducts3d as DuctRow[];
let sem = 20260101; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const FORMAS: Partial<DuctRow>[] = [
  { forma: 'Circular', fDiam: 250, eDiam: 250 }, { forma: 'Circular-espiro', fDiam: 200, eDiam: 200 }, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315, aislado: true },
  { forma: 'Rectangular', fAncho: 600, fAlto: 300, eAncho: 600, eAlto: 300 }, { forma: 'Rectangular', fAncho: 900, fAlto: 400, eAncho: 900, eAlto: 400, aislado: true }, { forma: 'Oval', fAncho: 500, fAlto: 200, eAncho: 500, eAlto: 200 },
  { forma: 'Circular-espiro', fDiam: 400, eDiam: 400 }, { forma: 'Rectangular', fAncho: 400, fAlto: 400, eAncho: 400, eAlto: 400 },
];
const HORIZ: Dir3[] = ['+X', '-X', '+Y', '-Y'], TODAS: Dir3[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'];
const cpv = (): { cpv: 1; ductos3d: DuctRow[]; obstaculos: unknown[]; nota: string } => {
  S().replaceRows(C, []); const ops = crearOps(C, () => {}); let n = 0;
  const comp = (sub: string, titulo: string, top: string, mm: number, kind: 'damper' | 'junta' | 'valvula') => ({ ...itemGenerico({ sub, titulo, num: '', top, hijos: [], col: null } as never, mm), kind });
  for (let i = 0; i < 16; i++) { // 16 líneas separadas en una parrilla 4×4
    const f = FORMAS[i % FORMAS.length], x0 = (i % 4) * 14000, y0 = Math.floor(i / 4) * 9000, z0 = 2000 + (i % 3) * 600;
    ops.crear(null, { linea: `L${i + 1}`, codigo: `${i + 1}`, dir: '+X', longitud: 3500, x0, y0, z0, ...f } as never); let cur = S().selected[C]!;
    const sig = () => { const s = S().selected[C]; if (s && F().some(r => r.uid === s)) cur = s; };
    const pasos = ['toma', 'cont', 'codo', 'cont', 'ramal', 'der', 'cont', 'damper', 'junta', 'cont', 'codo45', 'derEn', 'partir', 'punto', 'brida', 'ramal', 'cont'];
    for (const op of pasos.slice(0, 5 + (i % 4) * 2 + 5)) {
      const r = F().find(x => x.uid === cur); if (!r) break;
      try {
        switch (op) {
          case 'cont': ops.continuacion(r); break;
          case 'codo': ops.codo(cur, 90, pick(HORIZ)); break;
          case 'codo45': ops.codo(cur, 45, pick(TODAS)); break;
          case 'ramal': ops.ramal(r, `R${i + 1}-${++n}`, 1500); break;
          case 'der': ops.derivar(cur, pick(['45', '90', 'cono'] as const), pick(HORIZ)); break;
          case 'derEn': ops.derivarEn(cur, 900, pick(['45', '90'] as const), pick(HORIZ)); break;
          case 'trif': ops.trifurcar(r); break;
          case 'bif': ops.bifurcar(r); break;
          case 'pant': ops.pantalon(cur, 30); break;
          case 'damper': ops.insertarCompHueco(cur, comp('dmpReg', 'Compuerta', 'dampers', 300, 'damper') as never); break;
          case 'junta': ops.insertarCompHueco(cur, comp('jnFlex', 'Junta flexible', 'juntas', 150, 'junta') as never); break;
          case 'partir': ops.partir(cur, 1200); break;
          case 'brida': ops.brida(cur, null, true); break;
          case 'punto': ops.punto(cur, { cat: 'pen', sub: 'pT1', nombre: 'Penetración', d: 400, e1: null } as never); break;
          case 'toma': if (r.forma === 'Rectangular' && !r.comp) { ops.ramal(r, `T${i + 1}-${++n}`, 1000); const nr = S().selected[C]; if (nr) S().update(C, nr, { toma: { d: 800, cara: pick(['+Y', '-Y', '+Z', '-Z'] as const), ang: pick([30, 45, 60, 90] as const), hacia: 1 } } as never); } break;
        }
      } catch { /* una operación inaplicable se omite */ }
      sig();
    }
    // remate de la línea: cada tipo de salida múltiple en un extremo libre (pantalón, bifurcación y trifurcación se reparten entre las líneas)
    try { const hoja = F().find(x => x.uid === cur); if (hoja && !hoja.comp) { ops.continuacion(hoja); sig(); const fin = F().find(x => x.uid === cur)!; if (i % 3 === 0) ops.pantalon(cur, 30); else if (i % 3 === 1) ops.bifurcar(fin); else ops.trifurcar(fin); } } catch { /* se omite */ }
  }
  // Obstáculos: estructura (planchas, planchas inclinadas, perfiles), refuerzos, cenefas, tubos, bandejas, otros ductos y equipos; unos separados y otros que interfieren a propósito
  const O: unknown[] = [], P = { ...PARAMS_DEF }; let k = 0;
  const g = (h: Herr, pts: [number, number, number][], x: Partial<typeof P> = {}) => O.push(...generaObstaculos(h, pts, { ...P, ...x }, k++));
  for (let c = 0; c < 4; c++) { const x = c * 14000 - 1000; g('plancha', [[x, -1500, 4600], [x + 13000, 30000, 4600]], { esp: 12, nombre: `Cubierta ${c + 1}` }); g('cenefa', [[x, -300, 4200], [x + 13000, -300, 4560]], { esp: 8, material: 'DH36', nombre: `Cenefa ${c + 1}` }); }
  for (let c = 0; c < 4; c++) { const x = 5000 + c * 14000; g('perfil', [[x, -1500, 4000], [x, 30000, 4000]], { material: pick(['AH36', 'DH36'] as const), nombre: `Perfil longitudinal ${c + 1}` }); g('refuerzo', [[x + 3000, -1500, 4000], [x + 3000, 30000, 4000]], { almaH: 220, nombre: `Refuerzo ${c + 1}` }); }
  for (let c = 0; c < 4; c++) g('planchaInc', [[c * 14000 + 2000, 2500, 1500], [c * 14000 + 4500, 2500, 1500], [c * 14000 + 4500, 4500, 3200]], { esp: 10, nombre: `Plancha inclinada ${c + 1}` });
  for (let c = 0; c < 4; c++) { g('tuberia', [[c * 14000, 4200, 3100], [c * 14000 + 12000, 4200, 3100], [c * 14000 + 12000, 13000, 3100]], { d: 150, ais: 30, nombre: `Tubería agua ${c + 1}` }); g('bandeja', [[c * 14000 + 500, 8400, 2000], [c * 14000 + 12500, 8400, 2000]], { ancho: 400, alto: 80, nombre: `Bandeja eléctrica ${c + 1}` }); }
  g('bandeja', [[1000, 1000, 1500], [6000, 1000, 3500]], { ancho: 300, alto: 60, nombre: 'Bandeja inclinada' }); g('ducto', [[3000, -800, 2500], [3000, 5000, 2500]], { ancho: 500, alto: 300, nombre: 'Ducto de otro sistema' });
  g('equipo', [[20000, 11000, 0], [22500, 13000, 1800]], { nombre: 'Equipo A' }); g('equipo', [[36000, 20000, 0], [38000, 21500, 1500]], { nombre: 'Equipo B' });
  // Zonas de mantenimiento (alrededor de las compuertas, acompañándolas) y de montaje (volúmenes libres que se pueden tocar pero no atravesar)
  const layF = layout3d(F()); let nz = 0; for (const r of F().filter(x => x.comp?.kind === 'damper').slice(0, 8)) { const t = layF.get(r.uid); const z = t && zonaAlrededor(t as never, 'mantenimiento', { detras: 100, delante: 100, lat: 450, sigue: true, nombre: `Mantenimiento compuerta ${r.codigo}` }, nz++); if (z) O.push(z); }
  g('zonaMont', [[2000, 2500, 800], [4500, 3800, 2800]], { nombre: 'Montaje A' }); g('zonaMont', [[16000, 11000, 800], [18500, 12500, 3000]], { nombre: 'Montaje B' }); g('zonaMant', [[30000, 20000, 0], [32500, 22000, 2200]], { nombre: 'Mantenimiento equipo' });
  return { cpv: 1, ductos3d: F().map(r => JSON.parse(JSON.stringify(r))), obstaculos: O, nota: 'Datos de prueba generados: 16 líneas con ramales, derivaciones, bifurcaciones, trifurcaciones, pantalones, tomas laterales, componentes y obstáculos de estructura, tubería, refuerzos, cenefas y bandejas. Cargar con Configuración (.cpv) → Cargar.' };
};
describe('generador del .cpv de prueba', () => {
  it('produce una red válida de más de 100 ductos con obstáculos de todos los tipos', () => {
    const c = cpv(), D = c.ductos3d, rectos = D.filter(r => !r.comp); console.log('TOMA', D.filter(r => r.toma).length, 'DERIV', D.filter(r => r.deriv).length, 'COMP', D.filter(r => r.comp).length, 'FILAS', D.length);
    expect(rectos.length).toBeGreaterThanOrEqual(100); expect(integridad3d(D).filter(f => !/mínimo|relación/.test(f.texto))).toEqual([]);
    const tipos = new Set((c.obstaculos as { tipo: string }[]).map(o => o.tipo)); for (const t of ['estructura', 'tuberia', 'bandeja', 'ducto', 'mantenimiento', 'montaje']) expect(tipos.has(t)).toBe(true);
    expect(D.some(r => r.toma) && D.some(r => r.deriv) && D.some(r => r.comp)).toBe(true); const pz = piezas3d([...layout3d(D).values()]); expect(pz.pantalones.length).toBeGreaterThan(0); console.log('PANTALONES', pz.pantalones.length, 'BIFURCA', D.filter(r => r.bifurca).length);
    const lay = layout3d(D), inter = interferencias3d(D, lay, c.obstaculos as never, 0); console.log('FILAS', D.length, 'RECTOS', rectos.length, 'OBST', c.obstaculos.length, 'INTERF', inter.length, 'formas', [...new Set(D.map(r => r.forma))].join());
    if (process.env.GENERA) fs.writeFileSync('src/test/fixtures/prueba3d_100.cpv', JSON.stringify(c, null, 1));
  });
});
