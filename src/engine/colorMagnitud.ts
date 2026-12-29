/** Color por magnitud (velocidad, caudal): reparte los tramos en bandas de igual anchura entre el mínimo y el máximo. */
export interface Bandas { etiquetas: string[]; banda: Map<string, number>; colores: number[] }

/** Rampa azul → verde → amarillo → rojo (hex) para n bandas. */
export function rampa(n: number): number[] {
  const p = [[0x1e, 0x88, 0xe5], [0x43, 0xa0, 0x47], [0xfd, 0xd8, 0x35], [0xe5, 0x39, 0x35]];
  return Array.from({ length: n }, (_, i) => {
    const x = n === 1 ? 0 : (i / (n - 1)) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(x)), f = x - k;
    const c = p[k].map((v, j) => Math.round(v + (p[k + 1][j] - v) * f));
    return (c[0] << 16) | (c[1] << 8) | c[2];
  });
}

const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)).replace(/\.0$/, '');

/** Bandas de `valores` (uid → valor). Valores no finitos se ignoran. Con un solo valor distinto sale una única banda. */
export function bandasDe(valores: Map<string, number>, unidad: string, n = 5): Bandas {
  const v = [...valores.values()].filter(Number.isFinite);
  if (!v.length) return { etiquetas: [], banda: new Map(), colores: [] };
  const mn = Math.min(...v), mx = Math.max(...v), nb = mx - mn < 1e-9 ? 1 : n, w = (mx - mn) / nb;
  const etiquetas = Array.from({ length: nb }, (_, i) => nb === 1 ? `${fmt(mn)} ${unidad}` : `${fmt(mn + i * w)} – ${fmt(mn + (i + 1) * w)} ${unidad}`);
  const banda = new Map<string, number>();
  for (const [uid, x] of valores) if (Number.isFinite(x)) banda.set(uid, nb === 1 ? 0 : Math.min(nb - 1, Math.floor((x - mn) / w)));
  return { etiquetas, banda, colores: rampa(nb) };
}
