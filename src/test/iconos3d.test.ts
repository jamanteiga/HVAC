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

describe('icono propio en cada comando', () => {
  const src = readFileSync(new URL('../ui/Editor3d.tsx', import.meta.url), 'utf8');
  it('todas las órdenes del buscador (Ctrl+K) y de la lista de atajos resuelven a un icono propio y distinto', async () => {
    const { ORDENES, EXTRA } = await import('../ui/Editor3d'); const { ICONOS, ALIAS } = await import('../ui/iconos3d');
    const ids = [...new Set([...ORDENES, ...EXTRA].map(o => o[0]))];
    const sin = ids.filter(i => !(ICONOS[ALIAS[i] ?? i])); expect(sin).toEqual([]);
    const por = new Map<string, string[]>(); for (const i of ORDENES.map(o => o[0])) { const k = ALIAS[i] ?? i; por.set(k, [...(por.get(k) ?? []), i]); }
    expect([...por.entries()].filter(([, v]) => v.length > 1)).toEqual([]);
  });
  it('todo botón de un panel con texto lleva icono', () => {
    const sin: string[] = []; let i = 0;
    for (;;) {
      const j = src.indexOf('<Button', i); if (j < 0) break;
      let k = j + 7, d = 0, q = ''; for (;; k++) { const c = src[k]; if (q) { if (c === q && src[k - 1] !== '\\') q = ''; } else if ('"\'`'.includes(c)) q = c; else if (c === '{') d++; else if (c === '}') d--; else if (c === '>' && d === 0 && src[k - 1] !== '=') break; }
      const tag = src.slice(j, k + 1), cuerpo = src.slice(k + 1, src.indexOf('</Button>', k)); i = k + 1;
      if (tag.endsWith('/>') || tag.includes('icon=') || cuerpo.includes('Ico3d')) continue;
      const txt = cuerpo.replace(/<[^>]+>/g, '').replace(/\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '').trim();
      if (/[A-Za-zÁ-ú]{2,}/.test(txt)) sin.push(txt.slice(0, 30));
    }
    expect(sin).toEqual([]);
  });
});
