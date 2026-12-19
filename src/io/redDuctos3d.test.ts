import { describe, it, expect } from 'vitest';
import { nombreRed, bloqueDe, textoRed } from './redDuctos3d';
import { parseProject } from './file';
const mem: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
describe('red de ductos 3D: nombre y contenido del archivo', () => {
  it('HVAC_DUCTOS3D-BLOQUE-DDMMAAAAHHMM.json, sin guiones en la fecha y la hora', () => {
    expect(nombreRed('B-12', new Date(2026, 11, 9, 7, 5))).toBe('HVAC_DUCTOS3D-B-12-091220260705.json'.replace('B-12', 'B_12'));
    expect(nombreRed('', new Date(2027, 0, 31, 23, 59))).toBe('HVAC_DUCTOS3D-SINBLOQUE-310120272359.json'); expect(nombreRed('Bloque Ñ 3', new Date(2026, 5, 1, 0, 0))).toBe('HVAC_DUCTOS3D-Bloque_N_3-010620260000.json');
  });
  it('el bloque es el más repetido de la red; si no hay, el indicado en «Nuevo»', () => {
    expect(bloqueDe([{ bloque: 'A' }, { bloque: 'B' }, { bloque: 'B' }, { bloque: '' }] as any)).toBe('B'); mem['hvac.d3.bloque'] = 'C7'; expect(bloqueDe([{ bloque: '' }] as any)).toBe('C7');
  });
  it('lo guardado se puede volver a cargar (Restaurar backup / Configuración)', () => {
    const rows = [{ uid: 'a', codigo: '1', bloque: 'B', linea: 'L', dir: '+X', longitud: 1000 }] as any, obst = [{ id: 'o', tipo: 'estructura' }], t = textoRed(rows, obst, 'B', new Date(2026, 0, 1)), raw = JSON.parse(t);
    expect(raw.cpv).toBe(1); expect(raw.ductos3d).toEqual(rows); expect(raw.obstaculos).toEqual(obst); const p = parseProject(t); expect(p.ducts3d!.map(r => r.uid)).toEqual(['a']);
  });
});
