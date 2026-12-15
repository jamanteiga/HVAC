import { describe, it, expect } from 'vitest';
import { analizarImportacion, huella, marcaGuardado, registrarApertura, type Edicion } from './edicion';
import { defaultDesign } from '../engine/defaults';
import type { Project } from '../engine/types';

/** Simulación: 25 sesiones (cada una con su propio almacenamiento) editan el mismo proyecto y se pasan archivos por una carpeta común.
 *  Comprueba que nunca se pierde trabajo sin aviso: si hay cambios sin guardar y el archivo es distinto, siempre se pregunta. */
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 } as unknown as Storage; };
const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
interface Ses { n: number; ls: Storage; p: Project; sucio: boolean }
const archivo = (p: Project, e: Edicion) => ({ project: JSON.parse(JSON.stringify(p)) as Project, edicion: e });

describe('simulación de 25 sesiones sobre el mismo proyecto', () => {
  it('no hay pérdida silenciosa de cambios (3000 operaciones al azar)', async () => {
    const r = rng(7), N = 25; const inicial = { id: 'P', design: { ...defaultDesign(), nombre: 'Común', codigo: '0' }, ducts: [], grilles: [], losses: [], accessories: [], materials: [], updatedAt: 0 } as unknown as Project;
    const ses: Ses[] = Array.from({ length: N }, (_, n) => ({ n, ls: mem(), p: JSON.parse(JSON.stringify(inicial)), sucio: false }));
    const carpeta: { project: Project; edicion: Edicion }[] = []; // archivos compartidos (el último es el más reciente)
    const usar = (s: Ses) => { (globalThis as any).localStorage = s.ls; };
    const st = { guardados: 0, aperturas: 0, silenciosas: 0, preguntas: 0, conflictos: 0, perdidasSinAviso: 0 };
    for (let i = 0; i < 3000; i++) {
      const s = ses[Math.floor(r() * N)]; usar(s); const op = r();
      if (op < 0.5) { s.p.design.codigo = `${s.n}-${i}`; s.sucio = true; }
      else if (op < 0.75) { const e = await marcaGuardado(s.p, `U${s.n}`); carpeta.push(archivo(s.p, e)); s.sucio = false; st.guardados++; }
      else if (carpeta.length) {
        const f = carpeta[Math.floor(r() * carpeta.length)]; const a = await analizarImportacion(f, s.p); st.aperturas++;
        const distinto = (await huella(f.project)) !== (await huella(s.p));
        if (a.preguntar) st.preguntas++; if (a.estado === 'conflicto') st.conflictos++;
        if (distinto && s.sucio && a.estado !== 'otro' && !a.preguntar) st.perdidasSinAviso++; // se descartarían cambios sin avisar
        if (!a.preguntar) { if (distinto) st.silenciosas++; s.p = JSON.parse(JSON.stringify(f.project)); s.sucio = false; await registrarApertura(s.p, f.edicion); }
        else if (r() < 0.5) { s.p = JSON.parse(JSON.stringify(f.project)); s.sucio = false; await registrarApertura(s.p, f.edicion); } // el usuario acepta la mitad de las veces
      }
    }
    console.log('sim25', JSON.stringify(st));
    expect(st.perdidasSinAviso).toBe(0); expect(st.guardados).toBeGreaterThan(300); expect(st.conflictos).toBeGreaterThan(0);
  });
});
