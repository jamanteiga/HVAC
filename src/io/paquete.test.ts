import { it, expect } from 'vitest';
import { newProject } from '../store';
import { sistemasDelProyecto } from './exportLazy';
it('agrupa los sistemas del proyecto', () => {
  const p: any = newProject(); const mk = (s: any) => ({ ...p.ducts[0], uid: String(Math.random()), sistema: s });
  p.ducts = [mk(5141), mk(5141), mk(5142), mk(null)];
  expect(sistemasDelProyecto(p)).toEqual(['5141', '5142', 'sin sistema']);
});
