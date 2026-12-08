import { describe, it, expect, beforeEach } from 'vitest';
const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); }, clear: () => mem.clear() };
import { guardarPlantilla, leerPlantillas, aplicarPlantilla, borrarPlantilla } from './plantillas';
import { newProject } from '../store';

describe('plantillas', () => {
  beforeEach(() => localStorage.clear());
  it('guarda criterios sin datos del proyecto y los aplica', () => {
    const d = { ...newProject().design, nombre: 'Proyecto X', ingeniero: 'Ingeniero X', fricObjetivo: 0.77, tipoBuque: 'Fragata' };
    guardarPlantilla('Fragata F110', d);
    const t = leerPlantillas()[0]; expect(t.criterios).not.toHaveProperty('nombre'); expect(t.criterios).not.toHaveProperty('ingeniero');
    expect(aplicarPlantilla(t).fricObjetivo).toBe(0.77);
    guardarPlantilla('fragata f110', { ...d, fricObjetivo: 1 }); expect(leerPlantillas().length).toBe(1);
    expect(borrarPlantilla('fragata f110').length).toBe(0);
  });
});
