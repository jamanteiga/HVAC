import type { Escena, Pieza, Forma } from '../engine/escena3d';

/** Cotas de detalle del plano 2D: cadenas de cotas a partir de las aristas proyectadas, diámetros/taladros y tabla de piezas. */
export interface SegP { a: [number, number]; b: [number, number]; vis: boolean }

/** Coordenadas significativas (aristas perpendiculares al eje pedido) para una cadena de cotas.
 *  `k` = mm de papel por mm de modelo; se descartan las cotas cuya separación no deja sitio al texto. */
/** Separación mínima (mm de papel) para acotar un tramo estrecho con las flechas por fuera. */
export const ESTRECHA_MM = 1.4;
export function coordsCadena(segs: SegP[], eje: 'x' | 'y', min: number, max: number, k: number, textoMm = 5, maxN = 14): number[] {
  const i = eje === 'x' ? 0 : 1, j = 1 - i, rango = max - min, eps = Math.max(rango * 1e-4, 1e-6);
  const cand: number[] = [];
  segs.forEach(s => { if (Math.abs(s.a[i] - s.b[i]) <= eps && Math.abs(s.a[j] - s.b[j]) >= rango * 0.015) cand.push((s.a[i] + s.b[i]) / 2); });
  cand.push(min, max); cand.sort((a, b) => a - b);
  const grupos: number[] = [];
  cand.forEach(c => { const g = grupos[grupos.length - 1]; if (g == null || c - g > Math.max(eps, rango * 2e-3)) grupos.push(c); });
  // los extremos son siempre cotas; entre ellos se conservan las que dejan sitio al texto
  const out = [grupos[0]];
  for (let n = 1; n < grupos.length; n++) {
    const g = grupos[n], esUlt = n === grupos.length - 1;
    const gap = (g - out[out.length - 1]) * k, antes = out.length > 1 ? (out[out.length - 1] - out[out.length - 2]) * k : Infinity, despues = esUlt ? Infinity : (grupos[n + 1] - g) * k;
    if (gap >= textoMm && (esUlt || (grupos[grupos.length - 1] - g) * k >= textoMm)) out.push(g);
    // pieza estrecha entre dos tramos largos (cordón, brida…): se acota igualmente, con el texto fuera
    else if (!esUlt && gap >= ESTRECHA_MM && gap < textoMm && antes >= textoMm && despues >= textoMm) out.push(g);
    else if (esUlt) { if (out.length > 1) out.pop(); out.push(g); }
  }
  if (out.length > maxN) { const paso = Math.ceil(out.length / maxN); return out.filter((_, n) => n % paso === 0 || n === out.length - 1); }
  return out;
}

export interface Circulo { c: [number, number, number]; eje: 'x' | 'y' | 'z'; d: number; tipo: 'ext' | 'int' | 'taladro'; pieza: string }
const circ = (f: Forma | undefined) => (f && f.t === 'circ' ? f.d : null);
/** Circunferencias de la escena (con su eje) para acotar Ø y taladros en la vista que las ve de frente. */
export function circulosDe(e: Escena): Circulo[] {
  const out: Circulo[] = [];
  e.piezas.forEach((p: Pieza) => {
    if (p.k === 'placa') {
      const d = circ(p.forma), h = circ(p.hueco); const z = p.z;
      if (p.ejeX) { if (d) out.push({ c: [z, 0, 0], eje: 'x', d, tipo: 'ext', pieza: p.nombre }); if (h) out.push({ c: [z, 0, 0], eje: 'x', d: h, tipo: 'int', pieza: p.nombre }); return; }
      if (d) out.push({ c: [0, 0, z], eje: 'z', d, tipo: 'ext', pieza: p.nombre });
      if (h) out.push({ c: [0, 0, z], eje: 'z', d: h, tipo: 'int', pieza: p.nombre });
      (p.agujeros ?? []).forEach(a => out.push({ c: [a.x, a.y, z], eje: 'z', d: a.d, tipo: 'taladro', pieza: p.nombre }));
    } else if (p.k === 'tubo') {
      const d = circ(p.forma); if (d) { out.push({ c: [0, 0, p.z], eje: 'z', d, tipo: 'ext', pieza: p.nombre }); if (p.pared > 0 && d - 2 * p.pared > 0) out.push({ c: [0, 0, p.z], eje: 'z', d: d - 2 * p.pared, tipo: 'int', pieza: p.nombre }); }
    } else if (p.k === 'cil') {
      out.push({ c: p.c, eje: p.eje, d: p.d, tipo: 'ext', pieza: p.nombre }); if (p.di && p.di > 0) out.push({ c: p.c, eje: p.eje, d: p.di, tipo: 'int', pieza: p.nombre });
    } else if (p.k === 'espiral' || p.k === 'cordon') out.push({ c: [0, 0, p.z], eje: 'z', d: p.d, tipo: 'ext', pieza: p.nombre });
  });
  // sin duplicados
  const vistos = new Set<string>();
  return out.filter(c => { const k = [c.eje, ...c.c.map(v => Math.round(v * 10)), Math.round(c.d * 10)].join('|'); if (vistos.has(k)) return false; vistos.add(k); return true; });
}

/** Agrupa los taladros iguales (mismo Ø y eje): «n × Ø d». */
export function resumenTaladros(cs: Circulo[]): { n: number; d: number; ejemplo: Circulo }[] {
  const m = new Map<string, { n: number; d: number; ejemplo: Circulo }>();
  cs.filter(c => c.tipo === 'taladro').forEach(c => { const k = c.eje + '|' + Math.round(c.d * 10) + '|' + Math.round(c.c[2] * 10); const g = m.get(k); if (g) g.n++; else m.set(k, { n: 1, d: c.d, ejemplo: c }); });
  return [...m.values()];
}

// ---------------- tabla de piezas ----------------
const n1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const forma = (f: Forma | undefined) => (!f ? '' : f.t === 'circ' ? `Ø${n1(f.d)}` : f.t === 'rect' ? `${n1(f.w)}×${n1(f.h)}${f.r ? ` (R${n1(f.r)})` : ''}` : `oval ${n1(f.w)}×${n1(f.h)}`);
const ETQ: Record<string, string> = { t: 'espesor', pared: 'pared', largo: 'largo', z: 'z', d: 'Ø', di: 'Øint', R: 'R', X: 'X', A: 'A', B: 'B', H: 'H', W: 'W', L: 'L', D: 'ØD', D1: 'ØD1', D2: 'ØD2', D3: 'ØD3', A1: 'A1', B1: 'B1', R1: 'R1', c: 'ancho', r: 'r', e: 'e', n: 'n', paso: 'paso', ancho: 'ancho', stub: 'tramo recto', stub2: 'tramo recto 2', a: 'ángulo', cierre: 'cierre', D0: 'ØD0' };
const ETQ_K: Record<string, Record<string, string>> = {
  gajos: { D: 'ØD', R: 'R (radio al eje)', Z: 'tramo recto Z', n: 'nº de gajos', a: 'ángulo de gajo', cierre: 'longitud de cierre', D0: 'Ø interior' },
  codoLiso: { De: 'ØDe', e: 'espesor e', R: 'R (radio a la línea media)', Z: 'ángulo' },
  codoRect: { W: 'ancho W', H: 'alto H', R: 'R (radio al eje)', X: 'tramo recto X' },
  codo2r: { A: 'A', B: 'B', A1: 'A1', R1: 'R1' },
  alabe: { r: 'radio r', c: 'cuerda', X: 'X', H: 'alto H', e: 'espesor e' },
};
const SKIP = new Set(['k', 'nombre', 'color', 'color2', 'cordones', 'tapas', 'tope', 'eje', 'tipo']);
const sec = (s: { t: string; d?: number; h?: number; w?: number; cy: number }) => (s.t === 'circ' ? `Ø${n1(s.d!)}` : `${n1(s.h!)}×${n1(s.w!)}`) + (s.cy ? ` (desplaz. ${n1(s.cy)})` : '');
/** Una línea por pieza con todas sus dimensiones (las que no caben como cota en las vistas). */
export function tablaPiezas(e: Escena): { nombre: string; tipo: string; dims: string }[] {
  const KIND: Record<string, string> = { placa: 'placa', tubo: 'tubo', cil: 'cilindro', codoRect: 'codo rectangular', alabe: 'álabe', deriv: 'derivación', loft: 'transición', espiral: 'espirotubo', cordon: 'cordón', secciones: 'secciones', revol: 'revolución', tronco: 'tronco', codo2r: 'codo doble radio', codoLiso: 'codo liso', gajos: 'codo de gajos' };
  return e.piezas.map(p => {
    const o = p as unknown as Record<string, unknown>; const partes: string[] = [];
    if ('forma' in o) partes.push(forma(o.forma as Forma));
    if ('hueco' in o && o.hueco) partes.push('hueco ' + forma(o.hueco as Forma));
    if ('s1' in o) partes.push('entrada ' + sec(o.s1 as never) + ' → salida ' + sec(o.s2 as never));
    Object.keys(o).forEach(k => { const v = o[k]; if (SKIP.has(k) || ['forma', 'hueco', 's1', 's2', 'agujeros', 'perfil', 'secs'].includes(k)) return; if (typeof v === 'number') partes.push(`${ETQ_K[p.k]?.[k] ?? ETQ[k] ?? k} ${n1(v)}`); });
    if (p.k === 'placa' && p.agujeros?.length) { const g = new Map<number, number>(); p.agujeros.forEach(a => g.set(a.d, (g.get(a.d) ?? 0) + 1)); g.forEach((n, d) => partes.push(`${n} taladro${n > 1 ? 's' : ''} Ø${n1(d)}`)); }
    if (p.k === 'secciones') partes.push(`${p.secs.length} secciones`);
    if (p.k === 'cil') partes.push(`eje ${p.eje.toUpperCase()}`);
    return { nombre: p.nombre, tipo: KIND[p.k] ?? p.k, dims: partes.filter(Boolean).join(' · ') };
  });
}
