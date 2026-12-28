// Cada botón de la barra del visor 3D tiene su icono propio (no el tubo genérico de reserva).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ICONOS } from '../ui/iconos3d';
describe('iconos de la barra 3D', () => {
  const src = readFileSync(new URL('../ui/Editor3d.tsx', import.meta.url), 'utf8');
  const ids = [...new Set([...src.matchAll(/\btb\('([A-Za-z0-9_-]+)'/g)].map(m => m[1]))].filter(i => i !== 'angulo');
  it('se encuentran los botones de la barra', () => expect(ids.length).toBeGreaterThan(50));
  it('todos los botones tienen icono propio', () => { const sin = ids.filter(i => !(i in ICONOS) && i !== 'crear'); expect(sin).toEqual([]); });
  it('no hay dos iconos idénticos', () => { const vistos = new Map<string, string>(); const rep: string[] = []; for (const [k, v] of Object.entries(ICONOS)) { const f = JSON.stringify(v); if (vistos.has(f)) rep.push(`${k}=${vistos.get(f)}`); else vistos.set(f, k); } expect(rep).toEqual([]); });
});
