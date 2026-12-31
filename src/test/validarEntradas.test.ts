// Datos que entran desde fuera: se rechaza lo que no tiene la forma esperada y los proyectos válidos siguen abriéndose igual.
import { describe, it, expect } from 'vitest';
import { filasValidas, obstaculosValidos } from '../io/validar';
import { parseProject, textoSesion } from '../io/file';
import { useStore, newProject } from '../store';

describe('validación de entradas', () => {
  it('filas: acepta listas de objetos con uid de texto', () => { expect(filasValidas([])).toBe(true); expect(filasValidas([{ uid: 'a' }, { uid: 'b', x: 1 }])).toBe(true); });
  it('filas: rechaza lo que no es lista, elementos sin uid, uid vacío o enorme, nulos y listas excesivas', () => {
    for (const x of [null, undefined, 5, 'a', {}, [null], [1], [{}], [{ uid: 1 }], [{ uid: '' }], [{ uid: 'x'.repeat(201) }], [[{ uid: 'a' }]], [{ uid: 'a' }, null]]) expect(filasValidas(x)).toBe(false);
    expect(filasValidas(new Array(200_001).fill({ uid: 'a' }))).toBe(false);
  });
  it('obstáculos: objetos con id de texto', () => { expect(obstaculosValidos([{ id: 'o1', tipo: 'caja' }])).toBe(true); expect(obstaculosValidos([{ id: 3 }])).toBe(false); expect(obstaculosValidos([1])).toBe(false); expect(obstaculosValidos('x')).toBe(false); });
  it('un proyecto válido con red 3D sigue abriéndose y conserva sus filas', () => {
    const p = newProject(); p.ducts3d = [{ uid: 'a', codigo: '1' } as never]; const q = parseProject(textoSesion(p)); expect(q.ducts3d).toHaveLength(1); expect(q.ducts3d![0].uid).toBe('a');
  });
  it('un proyecto con la red 3D mal formada se rechaza con un mensaje claro', () => {
    const base = JSON.parse(textoSesion(newProject()));
    for (const malo of [[null], [{ codigo: '1' }], 'texto', { uid: 'a' }, [{ uid: 7 }]]) { base.project.ducts3d = malo; expect(() => parseProject(JSON.stringify(base))).toThrow(/red 3D/); }
  });
  it('sin red 3D (proyectos antiguos) se abre igual', () => { const base = JSON.parse(textoSesion(newProject())); delete base.project.ducts3d; expect(() => parseProject(JSON.stringify(base))).not.toThrow(); });
  it('claves peligrosas del JSON no contaminan prototipos', () => {
    const base = JSON.parse(textoSesion(newProject())); const txt = JSON.stringify(base).replace('"project":{', '"project":{"__proto__":{"polluted":1},'); parseProject(txt); expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('el almacén no cambia al rechazar un fichero', () => { const antes = JSON.stringify(useStore.getState().project); const b = JSON.parse(textoSesion(newProject())); b.project.ducts3d = [null]; try { parseProject(JSON.stringify(b)); } catch { /* esperado */ } expect(JSON.stringify(useStore.getState().project)).toBe(antes); });
});
