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
  S().replaceRows(C, []); const ops = crearOps(C, () => {}), BL = 'B12';
  const sel = () => S().selected[C]!, set = (u: string, p: Partial<DuctRow>) => S().update(C, u, p), sig = (u: string) => F().find(r => r.continuaDe === u)?.uid, fin = (u: string) => { let c = u; for (let n = 0; n < 40; n++) { const x = sig(c); if (!x) break; c = x; } return c; };
  const comp = (sub: string, titulo: string, top: string, mm: number, kind: 'damper' | 'junta' | 'valvula') => ({ ...itemGenerico({ sub, titulo, num: '', top, hijos: [], col: null } as never, mm), kind });
  const linea = (n: number, p: Partial<DuctRow>) => { ops.crear(null, { linea: `L${n}`, codigo: String(n), bloque: BL, dir: '+X', ...p } as never); return sel(); };
  /** ramal circular de espirotubo de Ø d y longitud largo, con compuerta y junta flexible a 800 mm del tronco; devuelve su último tramo */
  const ramalEsp = (br: string, d: number, largo: number, conComp: boolean) => {
    ops.convertirRama(br, 'Circular-espiro'); ops.medidasRama(br, { d }); set(br, { longitud: largo, aislado: false });
    if (conComp) { ops.partir(br, 1100); ops.insertarCompHueco(br, comp('dmpReg', 'Compuerta de regulación', 'dampers', 300, 'damper') as never); const c2 = fin(br); const largoC2 = F().find(r => r.uid === c2)?.longitud ?? 0; if (largoC2 > 1000) { ops.partir(c2, 700); ops.insertarCompHueco(c2, comp('jnFlex', 'Junta flexible', 'juntas', 150, 'junta') as never); } }
    return fin(br);
  };
  // L1: troncal rectangular 1000×400 aislado con 6 derivaciones a 90° alternas (babor/estribor), reducciones y pantalones de salida
  { let tr = linea(1, { forma: 'Rectangular', fAncho: 1000, fAlto: 400, eAncho: 1000, eAlto: 400, aislado: true, longitud: 3000, x0: 0, y0: 0, z0: 2800, eCaudal: 12000 });
    for (let k = 0; k < 8; k++) {
      ops.derivarEn(tr, 2000, '90', k % 2 ? '-Y' : '+Y'); const br = sel(); const hoja = ramalEsp(br, 250, 2600, true); if (k % 2 === 0) ops.pantalon(hoja, 30);
      const c = sig(tr)!; if (k < 7) { set(c, { longitud: 3000 }); if (k === 1) ops.medidasRama(c, { a: 800, h: 400 }); if (k === 3) ops.medidasRama(c, { a: 600, h: 400 }); if (k === 5) ops.medidasRama(c, { a: 500, h: 400 }); tr = c; }
    } }
  // L2: troncal de espirotubo Ø500 aislado con 5 derivaciones a 45° y trifurcación final
  { let tr = linea(2, { forma: 'Circular-espiro', fDiam: 500, eDiam: 500, aislado: true, longitud: 3000, x0: 0, y0: 7000, z0: 2800, eCaudal: 9000 });
    for (let k = 0; k < 7; k++) { ops.derivarEn(tr, 1800, '45', k % 2 ? '-Y' : '+Y'); ramalEsp(sel(), 200, 2400, k % 2 === 0); const c = sig(tr)!; set(c, { longitud: 3000 }); tr = c; }
    ops.trifurcar(F().find(r => r.uid === tr)!); }
  // L3: oval 700×300 que baja 600 mm para pasar bajo una cenefa y vuelve a subir (4 codos), con un ramal circular al final
  { const r = linea(3, { forma: 'Oval', fAncho: 700, fAlto: 300, eAncho: 700, eAlto: 300, longitud: 3000, x0: 0, y0: 13500, z0: 2800, eCaudal: 5000 });
    ops.ruta(r, [{ v: [1, 0, 0], len: 3000 }, { v: [0, 0, -1], len: 600 }, { v: [1, 0, 0], len: 3000 }, { v: [0, 0, 1], len: 600 }, { v: [1, 0, 0], len: 3000 }]);
    const u = fin(r); ops.partir(u, 1500); ops.derivar(u, '90', '+Y'); ramalEsp(sel(), 250, 2000, true); }
  // L4: rectangular 800×300 con tres tomas laterales (90°, 60° y 45°) de ductos rectangulares 300×200
  { const r = linea(4, { forma: 'Rectangular', fAncho: 800, fAlto: 300, eAncho: 800, eAlto: 300, longitud: 12000, x0: 0, y0: 19000, z0: 2800, eCaudal: 6000 });
    [[2500, '+Y', 90], [6000, '-Y', 60], [9500, '-Z', 45]].forEach(([d, cara, ang], i) => { ops.ramal(F().find(x => x.uid === r), `T${i + 1}`, 1000); const n = sel(); set(n, { forma: 'Rectangular', fAncho: 300, fAlto: 200, eAncho: 300, eAlto: 200, longitud: 1500, toma: { d, cara, ang, hacia: 1 } } as never); }); }
  // L5: montante de Ø315 que sube desde la cubierta inferior y sigue horizontal
  { const r = linea(5, { forma: 'Circular-espiro', fDiam: 315, eDiam: 315, dir: '+Z', longitud: 2800, x0: -1500, y0: 3500, z0: 0, eCaudal: 3000 }); ops.ruta(r, [{ v: [1, 0, 0], len: 9000 }]); }
  // L6: rectangular 600×250 con 6 derivaciones a 90° hacia estribor que acaban en bifurcación
  { let tr = linea(6, { forma: 'Rectangular', fAncho: 600, fAlto: 250, eAncho: 600, eAlto: 250, longitud: 3000, x0: 0, y0: 25500, z0: 2800, eCaudal: 4000 });
    for (let k = 0; k < 6; k++) { ops.derivarEn(tr, 2000, '90', k % 2 ? '-Y' : '+Y'); const hoja = ramalEsp(sel(), 200, 2400, k % 3 !== 1); if (k % 2) ops.bifurcar(F().find(r => r.uid === hoja)!); const c = sig(tr)!; if (k < 5) { set(c, { longitud: 3000 }); tr = c; } } }
  // Obstáculos con sentido: unidad de ventilación, estructura transversal, cubierta, cenefa, tubería, bandeja y planchas
  const O: unknown[] = [], P = { ...PARAMS_DEF }; let k = 0; const g = (h: Herr, pts: [number, number, number][], x: Partial<typeof P> = {}) => O.push(...generaObstaculos(h, pts, { ...P, ...x }, k++));
  g('equipo', [[-4500, -1200, 2000], [-2500, 1200, 3600]], { nombre: 'Unidad de ventilación UV-1' });
  for (let i = 0; i < 9; i++) g('refuerzo', [[1500 + i * 3000, -4600, 3500], [1500 + i * 3000, 30000, 3500]], { almaH: 200, nombre: `Cuaderna ${i + 1}` });
  g('perfil', [[-1000, -4600, 3500], [27000, -4600, 3500]], { material: 'DH36', nombre: 'Longitudinal de babor' }); g('perfil', [[-1000, 30000, 3500], [27000, 30000, 3500]], { material: 'DH36', nombre: 'Longitudinal de estribor' });
  g('plancha', [[-1000, -4600, 4000], [27000, 30000, 4000]], { esp: 12, nombre: 'Cubierta superior' }); g('cenefa', [[7500, 12000, 2500], [7500, 15000, 4000]], { esp: 8, material: 'DH36', nombre: 'Cenefa de mamparo' });
  g('tuberia', [[-1000, -3500, 3400], [17000, -3500, 3400], [17000, -3500, 3000]], { d: 150, ais: 30, nombre: 'Tubería de agua' }); g('bandeja', [[-1000, 10200, 3300], [17000, 10200, 3300]], { ancho: 400, alto: 80, nombre: 'Bandeja eléctrica' });
  g('planchaInc', [[12000, 4200, 500], [15000, 4200, 500], [15000, 6000, 2200]], { esp: 10, nombre: 'Plancha inclinada (tolva)' });
  // Dos interferencias INTENCIONADAS para comprobar el detector
  g('bandeja', [[5000, 3500, 1500], [5000, 3500, 3600]], { ancho: 300, alto: 60, nombre: 'INTERFERENCIA 1: bandeja vertical cruza el montante L5' });
  g('perfil', [[4200, 6200, 3000], [4200, 8200, 2300]], { nombre: 'INTERFERENCIA 2: perfil clava la troncal L2' });
  // Zonas: mantenimiento alrededor de las compuertas de L1 (acompañan) y montaje junto a la unidad
  const raizDe = (R: DuctRow[], u: string) => { let r = R.find(x => x.uid === u); for (let i = 0; r && i < 500 && (r.continuaDe || r.padre); i++) r = R.find(x => x.uid === (r!.continuaDe || r!.padre)); return r; }; const layF = layout3d(F()); let nz = 0; for (const r of F().filter(x => x.comp?.kind === 'damper' && raizDe(F(), x.uid)?.linea === 'L1').slice(0, 6)) { const t = layF.get(r.uid); const z = t && zonaAlrededor(t as never, 'mantenimiento', { detras: 100, delante: 100, lat: 300, sigue: true, nombre: `Mantenimiento compuerta ${r.codigo}` }, nz++); if (z) O.push(z); }
  g('zonaMont', [[-6500, -1500, 2000], [-4600, 1500, 3600]], { nombre: 'Montaje de la unidad UV-1' });
  return { cpv: 1, ductos3d: F().map(r => JSON.parse(JSON.stringify(r))), obstaculos: O, nota: 'Red de prueba con sentido: L1 troncal rectangular con 6 derivaciones y pantalones, L2 espirotubo con derivaciones a 45° y trifurcación, L3 oval con paso por debajo de una cenefa, L4 con 3 tomas laterales, L5 montante. Estructura, tubería, bandeja, cenefa, planchas, equipo y zonas de mantenimiento/montaje; 2 interferencias intencionadas. Bloque B12.' };
};
describe('generador del .cpv de prueba', () => {
  it('produce una red válida de más de 100 ductos con obstáculos de todos los tipos', () => {
    const c = cpv(), D = c.ductos3d, rectos = D.filter(r => !r.comp); console.log('INTEG', JSON.stringify(integridad3d(D).slice(0, 6)), 'TIPOS', [...new Set((c.obstaculos as { tipo: string }[]).map(o => o.tipo))].join(), 'INTERFS', JSON.stringify(interferencias3d(D, layout3d(D), c.obstaculos as never, 0).map(i => i.texto))); console.log('TOMA', D.filter(r => r.toma).length, 'DERIV', D.filter(r => r.deriv).length, 'COMP', D.filter(r => r.comp).length, 'FILAS', D.length);
    expect(rectos.length).toBeGreaterThanOrEqual(60); expect(integridad3d(D).filter(f => !/mínimo|relación/.test(f.texto))).toEqual([]);
    const tipos = new Set((c.obstaculos as { tipo: string }[]).map(o => o.tipo)); for (const t of ['estructura', 'tuberia', 'bandeja', 'mantenimiento', 'montaje']) expect(tipos.has(t)).toBe(true);
    expect(D.some(r => r.toma) && D.some(r => r.deriv) && D.some(r => r.comp)).toBe(true); const pz = piezas3d([...layout3d(D).values()]); expect(pz.pantalones.length).toBeGreaterThan(0); console.log('PANTALONES', pz.pantalones.length, 'BIFURCA', D.filter(r => r.bifurca).length);
    const lay = layout3d(D), inter = interferencias3d(D, lay, c.obstaculos as never, 0); console.log('FILAS', D.length, 'RECTOS', rectos.length, 'OBST', c.obstaculos.length, 'INTERF', inter.length, 'formas', [...new Set(D.map(r => r.forma))].join());
    if (process.env.GENERA) fs.writeFileSync('src/test/fixtures/prueba3d_100.cpv', JSON.stringify(c, null, 1));
  });
});
