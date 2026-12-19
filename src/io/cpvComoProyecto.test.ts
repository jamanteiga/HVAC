import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { parseProject } from './file';
const mem: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
describe('el archivo de prueba 3D también se restaura como backup', () => {
  it('prueba3d_100.cpv / .json → proyecto con la red 3D y obstáculos al almacenamiento local', () => {
    const txt = fs.readFileSync('src/test/fixtures/prueba3d_100.cpv', 'utf8'), p = parseProject(txt), raw = JSON.parse(txt);
    expect(p.ducts3d!.length).toBe(raw.ductos3d.length); expect(p.ducts3d!.length).toBeGreaterThan(200); expect(Array.isArray(p.ducts)).toBe(true);
    expect(JSON.parse(localStorage.getItem('hvac.d3.obstaculos') || '[]').length).toBe(raw.obstaculos.length);
  });
  it('un backup normal sigue funcionando y un JSON cualquiera se rechaza', () => {
    expect(() => parseProject('{"a":1}')).toThrow(/no es un proyecto/);
    const b = parseProject(JSON.stringify({ app: 'HVAC', project: { design: {}, ducts: [], grilles: [], losses: [], ducts3d: [] } })); expect(b.ducts3d).toEqual([]);
  });
});
