import { describe, it, expect, beforeEach } from 'vitest';
import { analizarImportacion, huella, leerEdicion, marcaGuardado, registrarApertura } from './edicion';
import { defaultDesign } from '../engine/defaults';
import type { Project } from '../engine/types';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 } as unknown as Storage; };
const usar = (s: Storage) => { (globalThis as any).localStorage = s; };
const proy = (id = 'P1', n = 0): Project => ({ id, design: { ...defaultDesign(), nombre: 'Prueba', codigo: String(n) }, ducts: [], grilles: [], losses: [], accessories: [], materials: [], updatedAt: Date.now() } as unknown as Project);
const copia = (p: Project, cambio?: (p: Project) => void): Project => { const c = JSON.parse(JSON.stringify(p)) as Project; cambio?.(c); return c; };

describe('marca de edición', () => {
  beforeEach(() => usar(mem()));
  it('la huella ignora updatedAt y el orden de claves', async () => {
    const a = proy(), b = copia(a); b.updatedAt = 1; expect(await huella(a)).toBe(await huella(b));
    expect(await huella(copia(a, p => { p.design.codigo = 'otro'; }))).not.toBe(await huella(a));
  });
  it('cada guardado sube la revisión y enlaza con el anterior', async () => {
    const p = proy(); const e1 = await marcaGuardado(p, 'Ana'), e2 = await marcaGuardado(p, 'Ana');
    expect([e1.rev, e1.base]).toEqual([1, null]); expect([e2.rev, e2.base]).toEqual([2, e1.huella]);
  });
  it('lee la marca de un .json y devuelve null si no la hay', async () => {
    const e = await marcaGuardado(proy(), 'Ana'); expect(leerEdicion(JSON.stringify({ edicion: e, project: {} }))).toEqual(e);
    expect(leerEdicion(JSON.stringify({ project: {} }))).toBeNull(); expect(leerEdicion('no json')).toBeNull();
  });
  it('detecta: igual, nuevo, conflicto, antiguo, sin marca y otro proyecto', async () => {
    const base = proy(); const eA = await marcaGuardado(base, 'Ana'); // Ana guarda rev 1 y se la pasa a Beto
    // Beto abre el archivo de Ana
    const beto = mem(); usar(beto); await registrarApertura(base, eA);
    expect((await analizarImportacion({ project: base, edicion: eA }, base)).estado).toBe('igual');
    // Ana modifica y guarda rev 2
    usar(mem()); await registrarApertura(base, eA); const pa = copia(base, p => { p.design.codigo = 'A2'; }); const eA2 = await marcaGuardado(pa, 'Ana');
    // Beto no ha tocado nada: el archivo nuevo se carga sin preguntar
    usar(beto); let r = await analizarImportacion({ project: pa, edicion: eA2 }, base); expect(r.estado).toBe('nuevo'); expect(r.preguntar).toBe(false);
    // Beto sí tiene cambios sin guardar: conflicto
    const pb = copia(base, p => { p.design.codigo = 'B1'; }); r = await analizarImportacion({ project: pa, edicion: eA2 }, pb); expect(r.estado).toBe('conflicto'); expect(r.preguntar).toBe(true);
    // Beto guarda lo suyo (rev 2 de su línea) y abre el viejo de Ana (rev 1): antiguo
    await marcaGuardado(pb, 'Beto'); r = await analizarImportacion({ project: base, edicion: eA }, pb); expect(r.estado).toBe('antiguo'); expect(r.preguntar).toBe(true);
    // archivo sin marca y archivo de otro proyecto
    r = await analizarImportacion({ project: copia(pb, p => { p.design.codigo = 'x'; }), edicion: null }, pb); expect(r.estado).toBe('sinMarca');
    r = await analizarImportacion({ project: proy('OTRO'), edicion: null }, pb); expect(r.estado).toBe('otro');
  });
});
