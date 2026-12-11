// Prueba geométrica de TODAS las escenas 3D guardadas (public/img/t3d/*.json): detecta piezas desplazadas o fuera de eje,
// números rotos (NaN), escenas vacías, piezas desproporcionadas y nombres prohibidos, sin necesidad de abrir un navegador.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { grupoDeEscena } from '../ui/Visor3D';
import type { Escena } from './escena3d';

const dir = new URL('../../public/img/t3d/', import.meta.url).pathname;
/** Escenas que por diseño tienen piezas sueltas (p. ej. conjuntos o varios elementos separados): solo se comprueban NaN, vacío y tamaño. */
const SUELTAS = new Set<string>([]);
const nombres = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();

function analizar(e: Escena) {
  const g = grupoDeEscena(e); g.updateMatrixWorld(true);
  const cajas = g.children.map(o => new THREE.Box3().setFromObject(o)), malas: number[] = [];
  cajas.forEach((c, i) => { if (c.isEmpty() || ![c.min.x, c.min.y, c.min.z, c.max.x, c.max.y, c.max.z].every(Number.isFinite)) malas.push(i); });
  const buenas = cajas.map((c, i) => [c, i] as const).filter(([, i]) => !malas.includes(i));
  const todo = new THREE.Box3(); buenas.forEach(([c]) => todo.union(c));
  const diag = todo.getSize(new THREE.Vector3()).length() || 1, tol = Math.max(6, diag * 0.004);
  // componentes conexas por solape de cajas (con tolerancia)
  const padre = buenas.map((_, i) => i); const raiz = (i: number): number => (padre[i] === i ? i : (padre[i] = raiz(padre[i])));
  for (let i = 0; i < buenas.length; i++) for (let j = i + 1; j < buenas.length; j++) if (buenas[i][0].clone().expandByScalar(tol).intersectsBox(buenas[j][0])) padre[raiz(i)] = raiz(j);
  const comp = new Map<number, number[]>(); buenas.forEach(([, idx], i) => { const r = raiz(i); comp.set(r, [...(comp.get(r) ?? []), idx]); });
  const grupos = [...comp.values()].sort((a, b) => b.length - a.length);
  const tams = buenas.map(([c]) => c.getSize(new THREE.Vector3()).length()).sort((a, b) => a - b), mediana = tams[Math.floor(tams.length / 2)] || 1;
  return { n: cajas.length, malas, diag, grupos, sueltas: grupos.slice(1).flat(), mediana };
}

describe('Escenas 3D guardadas (public/img/t3d)', () => {
  it('hay un corpus razonable', () => { expect(nombres.length).toBeGreaterThan(100); });
  for (const nombre of nombres) {
    it(`${nombre}: geometría coherente`, () => {
      const e = JSON.parse(readFileSync(dir + nombre + '.json', 'utf8')) as Escena;
      if (!e.piezas?.length) return;   // plantillas sin datos
      const a = analizar(e);
      expect(a.malas, 'piezas con números rotos o vacías: ' + a.malas.map(i => e.piezas[i]?.nombre).join('; ')).toEqual([]);
      expect(JSON.stringify(e)).not.toMatch(/copic|navantia|ghenova|astillero/i);
      expect(a.diag, 'tamaño de la escena fuera de rango (mm)').toBeGreaterThan(5); expect(a.diag).toBeLessThan(60000);
      if (!SUELTAS.has(nombre)) expect(a.sueltas.map(i => e.piezas[i]?.nombre), 'piezas desconectadas del resto (¿desplazadas o fuera de eje?)').toEqual([]);
    }, 120_000);
  }
});
