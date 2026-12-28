// Propiedad: tras cualquier secuencia de operaciones, todo tramo de espirotubo tiene un Ø de su serie (sin aislar: 4A-2; aislado: 4S-1, 80…315).
import { describe, it, expect } from 'vitest';
import { crearOps } from '../ui/opsDuctos';
import { useStore } from '../store';
import { espiroSerie } from '../engine/components';
import type { DuctRow } from '../engine/types';

const C = 'ducts3d' as const, rows = () => useStore.getState().project[C] as DuctRow[], DIRS = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'] as const;
const D0 = process.env.MASIVO ? Number(process.env.DESDE ?? 0) : 0, N = process.env.MASIVO ? Number(process.env.HASTA ?? 3000) - D0 : 300;

function red(semilla: number): string | null {
  let sem = semilla * 2654435761 % 2147483647 || 1; const rnd = () => { sem = (Math.imul(sem, 1103515245) + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  useStore.getState().replaceRows(C, []); const ops = crearOps(C, () => {}), ais = rnd() < 0.5, serie = espiroSerie(ais);
  ops.crear(null, { linea: 'L', codigo: '1', dir: pick(DIRS), longitud: 2000 + rnd() * 2000, eCaudal: 1500, forma: 'Circular-espiro', aislado: ais, fDiam: pick(serie.filter(d => d >= 100)), eDiam: 200 } as never);
  const hist: string[] = [];
  for (let n = 0; n < 10; n++) {
    const r = pick(rows()), op = pick(['cont', 'cont', 'codo90', 'codo45', 'ramal', 'pantalon', 'te', 'medidas', 'medidas', 'convertir', 'convertir']);
    hist.push(`${op}@${r.codigo}(${r.forma},${r.fDiam},${r.aislado ? 'ais' : ''})`);
    if (op === 'cont') ops.continuacion(r); else if (op === 'codo90') ops.codo(r.uid, 90, pick(DIRS)); else if (op === 'codo45') ops.codo(r.uid, 45, pick(DIRS)); else if (op === 'ramal') ops.ramalAuto(r);
    else if (op === 'pantalon') ops.pantalon(r.uid, 30); else if (op === 'te') ops.te(r);
    else if (op === 'medidas') ops.medidasRama(r.uid, { d: 80 + Math.round(rnd() * 235) });
    else ops.convertirRama(r.uid, pick(['Circular-espiro', 'espiroAis', 'Circular'] as const));
    for (const x of rows()) {
      if (x.forma !== 'Circular-espiro' || x.comp || x.fDiam == null) continue;
      if (x.fDiam > 315 && x.aislado) continue;   // más de 315 no existe aislado: se conserva y la validación lo avisa
      if (!espiroSerie(x.aislado).includes(x.fDiam)) return `semilla ${semilla}, op ${op}: tramo ${x.codigo} Ø${x.fDiam} fuera de la serie${x.aislado ? ' aislada' : ''} · ${hist.join(' > ')}`;
    }
  }
  return null;
}
describe('espirotubo: Ø siempre de su serie', () => {
  for (let g = 0; g < N / 100; g++) it(`redes ${D0 + g * 100 + 1}–${D0 + g * 100 + 100}`, () => { for (let k = 0; k < 100; k++) expect(red(D0 + g * 100 + k + 1)).toBeNull(); });
});
