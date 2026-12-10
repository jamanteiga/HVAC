import { describe, it, expect, vi } from 'vitest';
import { crearAutoCopia, nombreAutoCopia } from './autoCopia';

describe('copia automática', () => {
  it('escribe al arrancar y cada periodo solo si el proyecto cambió', async () => {
    vi.useFakeTimers(); let p: object = { a: 1 }; const escrito: object[] = []; const est: any[] = [];
    const m = crearAutoCopia({ periodoMs: 120000, proyecto: () => p, escribir: async x => { escrito.push(x); }, alEstado: e => est.push(e) });
    m.arrancar(); await vi.advanceTimersByTimeAsync(10); expect(escrito.length).toBe(1);
    await vi.advanceTimersByTimeAsync(120000); expect(escrito.length).toBe(1); // sin cambios
    p = { a: 2 }; await vi.advanceTimersByTimeAsync(120000); expect(escrito.length).toBe(2);
    m.parar(); p = { a: 3 }; await vi.advanceTimersByTimeAsync(240000); expect(escrito.length).toBe(2);
    expect(est.at(-1).error).toBe(''); vi.useRealTimers();
  });
  it('si falla la escritura, informa del error y reintenta en el siguiente ciclo', async () => {
    vi.useFakeTimers(); const est: any[] = []; let falla = true; let n = 0;
    const m = crearAutoCopia({ periodoMs: 1000, proyecto: () => ({}), escribir: async () => { n++; if (falla) throw new Error('sin permiso'); }, alEstado: e => est.push(e) });
    m.arrancar(); await vi.advanceTimersByTimeAsync(10); expect(est.at(-1).error).toBe('sin permiso');
    falla = false; await vi.advanceTimersByTimeAsync(1000); expect(est.at(-1).error).toBe(''); expect(n).toBe(2); m.parar(); vi.useRealTimers();
  });
});

describe('intervalo', () => {
  it('cambiarPeriodo aplica el nuevo intervalo sin escribir al momento', async () => {
    vi.useFakeTimers(); let p: object = {}; let n = 0;
    const m = crearAutoCopia({ periodoMs: 120000, proyecto: () => p, escribir: async () => { n++; }, alEstado: () => {} });
    m.arrancar(); await vi.advanceTimersByTimeAsync(10); expect(n).toBe(1);
    m.cambiarPeriodo(300000); p = {}; await vi.advanceTimersByTimeAsync(299000); expect(n).toBe(1);
    await vi.advanceTimersByTimeAsync(2000); expect(n).toBe(2); m.parar(); vi.useRealTimers();
  });
});
describe('nombre del archivo', () => {
  it('NOMBRE_PROYECTO_CALCULOS_CONDUCTOS_EXCEL_AAAA-MM-DD-HH-MM', () => {
    expect(nombreAutoCopia({ design: { nombre: 'Proyecto A/1' } } as any, new Date(2026, 11, 10, 15, 8))).toBe('Proyecto_A_1_CALCULOS_CONDUCTOS_EXCEL_2026-12-10-15-08.json');
    expect(nombreAutoCopia({ design: {} } as any, new Date(2026, 0, 2, 3, 4))).toBe('PROYECTO_CALCULOS_CONDUCTOS_EXCEL_2026-01-02-03-04.json');
  });
});
