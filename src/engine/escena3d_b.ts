// Escenas 3D esquemáticas de las hojas 13, 14, 17–19, 23, 27–31 y 34 del módulo 6 (mm; eje del conducto = Z).
import type { Escena, Pieza, Agujero } from './escena3d';
import { cfEspesor } from './m6extra';

const ACERO = '#9aa7b4', DUCTO = '#8fb4d9', JUNTA = '#2b2b2b', AISL = '#d9d2b8', INOX = '#c9d1d9', ESTR = '#b9b2a4', ALU = '#c9d1d9';
const ok = (...v: (number | null | undefined)[]) => v.every(x => typeof x === 'number' && isFinite(x) && x > 0);

/** Taladros repartidos por el perímetro de un rectángulo W×H, a `inset` del borde y con separación ≤ sep. */
export function agujerosPerim(W: number, H: number, inset: number, sep: number, d: number): Agujero[] {
  const w = W - 2 * inset, h = H - 2 * inset; if (w <= 0 || h <= 0) return [];
  const nx = Math.max(1, Math.ceil(w / sep)), ny = Math.max(1, Math.ceil(h / sep)), a: Agujero[] = [];
  for (let i = 0; i <= nx; i++) { const x = -w / 2 + (w * i) / nx; a.push({ x, y: -h / 2, d }, { x, y: h / 2, d }); }
  for (let j = 1; j < ny; j++) { const y = -h / 2 + (h * j) / ny; a.push({ x: -w / 2, y, d }, { x: w / 2, y, d }); }
  return a;
}
const circ = (d: number) => ({ t: 'circ' as const, d });
const rect = (w: number, h: number, r?: number) => ({ t: 'rect' as const, w, h, r });
const oval = (w: number, h: number) => ({ t: 'oval' as const, w, h });
const circAg = (D: number, n: number, d: number): Agujero[] => Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * (i + 0.5)) / n; return { x: (D / 2) * Math.cos(a), y: (D / 2) * Math.sin(a), d }; });

// ---- Juntas flexibles (13A–13E) ----
export function escenaJuntaFlex(p: { kind: 'circ'; Di: number; Db?: number; n?: number } | { kind: 'rect'; A: number; B: number; M?: number; N?: number }, estanca = false): Escena | null {
  const col = estanca ? '#555' : JUNTA;
  if (p.kind === 'circ') {
    if (!ok(p.Di)) return null; const Db = p.Db && p.Db > p.Di ? p.Db : p.Di + 60, n = p.n && p.n > 0 ? Math.round(p.n) : 8;
    return { piezas: [
      { k: 'tubo', nombre: 'Junta flexible (150 mm)', forma: circ(p.Di), pared: 3, largo: 150, z: 75, color: col },
      { k: 'placa', nombre: 'Brida del equipo', forma: circ(Db + 40), hueco: circ(p.Di), agujeros: circAg(Db, n, 11), t: 5, z: -2.5, color: ACERO },
      { k: 'placa', nombre: 'Contrabrida del conducto', forma: circ(Db + 40), hueco: circ(p.Di), agujeros: circAg(Db, n, 11), t: 5, z: 152.5, color: ACERO },
    ], nota: `Junta flexible circular ${estanca ? 'estanca' : 'no estanca'} (hojas 13A/13C): ØDi ${p.Di}, longitud de instalación 150 mm entre la brida del equipo y la contrabrida. Esquema: espesores y radios no acotados en el plano.` };
  }
  if (!ok(p.A, p.B)) return null; const M = p.M && p.M > p.A ? p.M : p.A + 60, N = p.N && p.N > p.B ? p.N : p.B + 60;
  const ag = agujerosPerim(M, N, 15, 100, 9);
  return { piezas: [
    { k: 'tubo', nombre: 'Junta flexible (150 mm)', forma: rect(p.A, p.B), pared: 3, largo: 150, z: 75, color: col },
    { k: 'placa', nombre: 'Brida del equipo', forma: rect(M, N, 15), hueco: rect(p.A, p.B, 25), agujeros: ag, t: 5, z: -2.5, color: ACERO },
    { k: 'placa', nombre: 'Contrabrida del conducto', forma: rect(M, N, 15), hueco: rect(p.A, p.B, 25), agujeros: ag, t: 5, z: 152.5, color: ACERO },
  ], nota: `Junta flexible rectangular ${estanca ? 'estanca' : 'no estanca'} (hojas 13B/13D): hueco A×B, brida M×N, longitud 150 mm. Radios del detalle 13B-2: R25 en el hueco y R15 en las esquinas de la brida.` };
}

// ---- Tapas de acceso (14A, 14B, 14D/E) ----
export function escenaTapaEstanca(p: { forma: 'rect' | 'circ'; A?: number; B?: number; D?: number; esp: number }): Escena | null {
  const e = p.esp; const sep = 50;
  if (p.forma === 'circ') {
    if (!ok(p.D)) return null; const D = p.D!, n = Math.max(6, Math.ceil((Math.PI * (D + 60)) / sep));
    return { piezas: [
      { k: 'placa', nombre: 'Pared del conducto', forma: rect(D + 300, D + 300), hueco: circ(D), t: e, z: -e / 2, color: DUCTO },
      { k: 'placa', nombre: 'Junta de goma', forma: circ(D + 80), hueco: circ(D), t: 3, z: 1.5, color: JUNTA },
      { k: 'placa', nombre: 'Tapa de acceso', forma: circ(D + 80), agujeros: circAg(D + 40, n, 12), t: e, z: 3 + e / 2, color: ACERO },
    ], nota: 'Tapa de acceso estanca circular (hoja 14B): tapa del mismo espesor y material que el plenum o conducto, junta de goma y taladros Ø12 separados ≤ 50 mm. Esquema.' };
  }
  if (!ok(p.A, p.B)) return null; const A = p.A!, B = p.B!, R = Math.max(50, Math.min(A, B) / 8);
  return { piezas: [
    { k: 'placa', nombre: 'Pared del conducto', forma: rect(A + 300, B + 300), hueco: rect(A, B, R), t: e, z: -e / 2, color: DUCTO },
    { k: 'placa', nombre: 'Junta de goma', forma: rect(A + 80, B + 80, R + 40), hueco: rect(A, B, R), t: 3, z: 1.5, color: JUNTA },
    { k: 'placa', nombre: 'Tapa de acceso', forma: rect(A + 80, B + 80, R + 40), agujeros: agujerosPerim(A + 80, B + 80, 20, 50, 12), t: e, z: 3 + e / 2, color: ACERO },
  ], nota: `Tapa de acceso estanca rectangular (hojas 14A/14B): corte A×B con esquinas de radio R = ${Math.round(R)} mm, junta de goma y taladros Ø12 separados ≤ 50 mm. Esquema.` };
}
export function escenaTapaRapida(p: { A: number; B: number; C: number; N: number }): Escena | null {
  if (!ok(p.A, p.B, p.C, p.N)) return null;
  const bolts: Pieza[] = Array.from({ length: p.N }, (_, i) => { const a = (2 * Math.PI * (i + 0.5)) / p.N; return { k: 'cil', nombre: `Perno ${i + 1}`, d: 6, largo: 35, eje: 'z', c: [(p.C / 2) * Math.cos(a), (p.C / 2) * Math.sin(a), 8], tapas: true, color: INOX } as Pieza; });
  return { piezas: [
    { k: 'placa', nombre: 'Brocal del conducto', forma: circ(p.C + 40), hueco: circ(p.A), t: 3, z: -1.5, color: DUCTO },
    { k: 'placa', nombre: 'Junta de goma', forma: circ(p.C + 30), hueco: circ(p.A), t: 3, z: 1.5, color: JUNTA },
    { k: 'placa', nombre: 'Tapa de acceso rápido', forma: circ(p.C + 30), t: 3, z: 4.5, color: INOX },
    ...bolts,
  ], nota: 'Tapa de acceso rápido no estanca (hojas 14D/14E): tapa de acero inoxidable con N pernos M6 sobre el círculo C. Esquema: la correspondencia exacta de A, B y C con el plano debe comprobarse.' };
}

// ---- Tapas de inspección (27A–27C, 14J/14K) ----
export function escenaTapaInspeccion(p: { cutW: number; cutH: number; extW: number; extH: number; aislada?: boolean; nombre: string }): Escena | null {
  if (!ok(p.cutW, p.cutH, p.extW, p.extH)) return null;
  return { piezas: [
    { k: 'placa', nombre: 'Pared del conducto', forma: rect(p.extW + 300, p.extH + 300), hueco: oval(p.cutW, p.cutH), t: 2, z: -1, color: DUCTO },
    ...(p.aislada ? [{ k: 'placa', nombre: 'Aislamiento', forma: rect(p.extW + 300, p.extH + 300), hueco: oval(p.cutW, p.cutH), t: 25, z: 14, color: AISL } as Pieza] : []),
    { k: 'placa', nombre: p.nombre, forma: oval(p.extW, p.extH), t: 3, z: p.aislada ? 28.5 : 1.5, color: ACERO },
    { k: 'cil', nombre: 'Tornillo de cierre 1', d: 8, largo: 20, eje: 'z', c: [-p.extW / 4, 0, p.aislada ? 40 : 12], tapas: true, color: INOX },
    { k: 'cil', nombre: 'Tornillo de cierre 2', d: 8, largo: 20, eje: 'z', c: [p.extW / 4, 0, p.aislada ? 40 : 12], tapas: true, color: INOX },
  ], nota: `${p.nombre}: tapa ovalada sobre el corte oval ${p.cutW}×${p.cutH} mm de la pared del conducto. Esquema; el montaje real es el del fabricante (sistema «METU»).` };
}

// ---- Soportes de conductos (17U–17Z) ----
/** Datos de la pletina de cada tipo de soporte (hoja 17V): sección y tramo vertical sobre el conducto (rectangular / circular). */
export const SOPORTE_PLETINA: Record<1 | 3 | 4, { w: number; t: number; hRect: number; hCirc: number }> = {
  1: { w: 35, t: 4, hRect: 70, hCirc: 60 }, 3: { w: 35, t: 4, hRect: 50, hCirc: 60 }, 4: { w: 25, t: 3, hRect: 80, hCirc: 60 },
};
/**
 * Soportes del conducto (hojas 17U a 17Z). Cada soporte es un par de pletinas en «V» abierta hacia la estructura:
 * tramo vertical sobre el costado del conducto (remachado o soldado, det. 17V), tramo inclinado un ángulo A respecto a la vertical
 * (5 a 30°, apdo. 11) y patilla de 40 mm fijada a la estructura con espárrago soldado M12×25, arandela y tuerca (det. 17U-9/17U-10).
 * Tipo 2: abrazadera (bracer) alrededor del conducto con las riostras atornilladas M10 (17V-13, 17W-2).
 * Tipo 5: soporte sobre la brida del conducto (17V-14/17V-15; la pletina se tuerce 90° y termina como lengüeta plana atornillada a la brida).
 * Sección en el plano XY (Y hacia la estructura), eje del conducto = Z.
 */
export function escenaSoporte(p: { tipo: 1 | 2 | 3 | 4 | 5; estanco?: boolean; forma: 'circ' | 'rect'; A: number; B?: number | null; ang: number; dist: number; sep?: number; n?: 1 | 2 }): Escena | null {
  const B = p.forma === 'circ' ? p.A : (p.B ?? p.A);
  if (!ok(p.A, B, p.dist) || !(p.ang >= 0 && p.ang <= 30)) return null;
  const circF = p.forma === 'circ', hw = p.A / 2, hh = B / 2, a = p.ang * Math.PI / 180, n = p.n ?? 1;
  const sep = p.sep && p.sep > 0 ? p.sep : 600, L = n === 2 ? sep * 2 : 700, zs = n === 2 ? [sep / 2, sep * 1.5] : [L / 2];
  const yDeck = hh + p.dist, piezas: Pieza[] = [];
  const pl = p.tipo === 1 || p.tipo === 3 || p.tipo === 4 ? SOPORTE_PLETINA[p.tipo] : { w: 35, t: 4, hRect: 70, hCirc: 60 };
  const { w, t } = pl;
  piezas.push({ k: 'tubo', nombre: 'Conducto', forma: circF ? circ(p.A) : rect(p.A, B), pared: 2, largo: L, z: L / 2, color: DUCTO });
  const lado = hw + p.dist * Math.tan(a) + 40 + 150;
  piezas.push({ k: 'grupo', nombre: 'Estructura (cubierta / mamparo)', piezas: [{ k: 'placa', nombre: 'Estructura', forma: rect(2 * lado, 20), t: L + 300, z: L / 2, color: ESTR }], dz: 0, giro: false, dy: yDeck + 10 });
  const bar = (nombre: string, A: [number, number, number], Bp: [number, number, number], ancho = w, esp = t, color = ACERO): Pieza => ({ k: 'barra', nombre, a: A, b: Bp, ancho, esp, color });
  const rem = (nombre: string, x: number, y: number, z: number): Pieza => ({ k: 'cil', nombre, d: 4.8, largo: t + 8, eje: 'x', c: [x, y, z], tapas: true, color: INOX });
  zs.forEach((z, k) => {
    const sfx = n === 2 ? ` ${k + 1}` : '';
    ([-1, 1] as const).forEach(sd => {
      const lt = sd < 0 ? 'izq.' : 'der.', nm = (s: string) => `${s} ${lt}${sfx}`;
      let x0: number, y0: number;           // arranque del tramo inclinado
      if (p.tipo === 2) {
        // abrazadera de 35 mm alrededor del conducto y pletina atornillada a su costado (70 mm, 17W-3)
        const tb = 4, ext = circF ? p.A + 2 * tb : p.A + 2 * tb;
        if (sd < 0) piezas.push({ k: 'tubo', nombre: `Abrazadera (bracer)${sfx}`, forma: circF ? circ(ext) : rect(ext, B + 2 * tb), pared: tb, largo: 35, z, color: ACERO });
        const xo = ext / 2 + t / 2;
        piezas.push(bar(nm('Riostra (tramo recto)'), [sd * xo, 0, z], [sd * xo, 70, z]));
        piezas.push({ k: 'cil', nombre: nm('Tornillo M10'), d: 10, largo: 2 * (tb + t) + 6, eje: 'x', c: [sd * (ext / 2 + t / 2), 20, z], tapas: true, color: INOX });
        piezas.push({ k: 'cil', nombre: nm('Tuerca M10'), d: 17, largo: 8, eje: 'x', c: [sd * (ext / 2 + t + 4), 20, z], tapas: true, color: INOX });
        x0 = sd * xo; y0 = 70;
      } else if (p.tipo === 5) {
        const fw = 35, hf = (circF ? p.A : p.A) / 2 + fw;
        if (sd < 0) piezas.push({ k: 'placa', nombre: `Brida del conducto${sfx}`, forma: circF ? circ(p.A + 2 * fw) : rect(p.A + 2 * fw, B + 2 * fw), hueco: circF ? circ(p.A) : rect(p.A, B), t: 6, z, color: ACERO });
        // la pletina se tuerce 90° y termina plana sobre la cara de la brida (17V-14/15): lengüeta 35 × 60 con dos taladros Ø11 y tornillos M10
        const xc = sd * (p.A / 2 + fw / 2), zt = z + 3 + t / 2;
        piezas.push({ k: 'placa', nombre: nm('Pletina torcida 90° (lengüeta sobre la brida)'), forma: rect(35, 60), agujeros: [{ x: 0, y: -15, d: 11 }, { x: 0, y: 15, d: 11 }], t, z: zt, ox: xc, oy: 30, color: ACERO });
        ([15, 45] as const).forEach((yy, i) => piezas.push({ k: 'cil', nombre: nm(`Tornillo M10 ${i + 1}`), d: 10, largo: 6 + t + 12, eje: 'z', c: [xc, yy, z + 3 + t - 2], tapas: true, color: INOX }));
        x0 = xc; y0 = 60;
      } else if (circF) {
        // el tramo de pletina se curva sobre el conducto (60 mm de arco) a partir del diámetro horizontal
        const Ro = p.A / 2 + t / 2, th = pl.hCirc / Ro, nseg = 4;
        let prev: [number, number] = [sd * Ro, 0];
        for (let i = 1; i <= nseg; i++) { const q: [number, number] = [sd * Ro * Math.cos(th * i / nseg), Ro * Math.sin(th * i / nseg)]; piezas.push(bar(nm(`Pletina sobre el conducto ${i}`), [prev[0], prev[1], z], [q[0], q[1], z])); prev = q; }
        if (p.tipo === 1 || (p.tipo === 4 && !p.estanco)) [15, 30, 45].forEach((s, i) => piezas.push(rem(nm(`Remache ${i + 1}`), sd * (Ro - t / 2) * Math.cos(s / Ro), (Ro - t / 2) * Math.sin(s / Ro), z)));
        x0 = prev[0]; y0 = prev[1];
      } else {
        const h = pl.hRect, xs = hw + t / 2, yt = hh;
        piezas.push(bar(nm('Pletina sobre el conducto'), [sd * xs, yt - h, z], [sd * xs, yt, z]));
        if (p.tipo === 1) [15, 30, 45].forEach((s, i) => [-w / 4, w / 4].forEach((dz, j) => piezas.push(rem(nm(`Remache ${i * 2 + j + 1}`), sd * hw, yt - h + s, z + dz))));
        else if (p.tipo === 4 && !p.estanco) [15, 30, 45].forEach((s, i) => piezas.push(rem(nm(`Remache ${i + 1}`), sd * hw, yt - h + s, z)));
        x0 = sd * xs; y0 = yt;
      }
      // tramo inclinado hasta la estructura y patilla de fijación (40 mm) con espárrago M12×25, arandela y tuerca
      const dy = yDeck - t / 2 - y0, xt = x0 + sd * dy * Math.tan(a);
      piezas.push(bar(nm('Pletina inclinada'), [x0, y0, z], [xt, yDeck - t / 2, z]));
      piezas.push(bar(nm('Patilla de fijación'), [xt, yDeck - t / 2, z], [xt + sd * 40, yDeck - t / 2, z]));
      const xb = xt + sd * 22;
      piezas.push({ k: 'cil', nombre: nm('Espárrago soldado M12×25'), d: 12, largo: 25, eje: 'y', c: [xb, yDeck - 12.5, z], tapas: true, color: INOX });
      piezas.push({ k: 'cil', nombre: nm('Arandela M12'), d: 24, largo: 2.5, eje: 'y', c: [xb, yDeck - t - 1.25, z], tapas: true, color: INOX });
      piezas.push({ k: 'cil', nombre: nm('Tuerca M12'), d: 19, largo: 10, eje: 'y', c: [xb, yDeck - t - 7.5, z], tapas: true, color: INOX });
    });
  });
  const tipoTxt = p.tipo === 4 ? `tipo 4 ${p.estanco ? 'estanco, pletina 25×3 soldada' : 'no estanco, pletina 25×3 remachada'}` : p.tipo === 1 ? 'tipo 1, pletina 35×4 remachada' : p.tipo === 3 ? 'tipo 3, pletina 35×4 soldada' : p.tipo === 2 ? 'tipo 2 con abrazadera (conducto acústico NWT o plenum MBB)' : 'tipo 5 sobre la brida';
  return { piezas, nota: `Soporte ${tipoTxt} (hojas 17U–17W): par de pletinas en V con ángulo A = ${p.ang}° respecto a la vertical, tramo recto sobre el conducto, patilla de 40 mm y fijación a la estructura con espárrago soldado M12×25 (det. 17U-9/17U-10).${n === 2 ? ` Dos soportes separados ${Math.round(sep)} mm (tabla 17Y-1).` : ''} Esquema: la distancia a la estructura es la indicada.` };
}

// ---- Sondas y termostatos (18H, 18J, 18R) ----
export function escenaSondaTemp(L: number): Escena | null {
  if (!ok(L)) return null;
  return { piezas: [
    { k: 'placa', nombre: 'Pared del conducto', forma: rect(200, 200), hueco: circ(14), t: 3, z: -1.5, color: DUCTO },
    { k: 'cil', nombre: 'Manguito para termopozo', d: 25, di: 14, largo: L, eje: 'z', c: [0, 0, L / 2], color: ACERO },
    { k: 'cil', nombre: 'Sonda de temperatura', d: 9.5, largo: L + 90, eje: 'z', c: [0, 0, (L + 90) / 2 - 20], tapas: true, color: INOX },
    { k: 'cil', nombre: 'Cabeza de la sonda', d: 60, largo: 40, eje: 'z', c: [0, 0, L + 70 + 20], tapas: true, color: JUNTA },
  ], nota: `Sonda de temperatura ETF-1199 tipo NTC (hoja 18H): manguito Ø25 × ${L} mm sobre taladro Ø14 y sonda con rosca 3/8″. Esquema.` };
}
export function escenaTermostato(): Escena {
  return { piezas: [
    { k: 'placa', nombre: 'Pared del conducto', forma: rect(300, 300), hueco: rect(120, 120), t: 3, z: -1.5, color: DUCTO },
    { k: 'placa', nombre: 'Junta de goma', forma: rect(180, 180), hueco: rect(120, 120), t: 3, z: 1.5, color: JUNTA },
    { k: 'placa', nombre: 'Placa de soporte', forma: rect(180, 180), agujeros: [{ x: 0, y: 0, d: 40 }, ...[[-75, -75], [0, -75], [75, -75], [-75, 0], [75, 0], [-75, 75], [0, 75], [75, 75]].map(([x, y]) => ({ x, y, d: 6 }))], t: 3, z: 4.5, color: ACERO },
    { k: 'cil', nombre: 'Termostato (bulbo capilar)', d: 20, largo: 368, eje: 'z', c: [0, 0, -184], tapas: true, color: INOX },
    { k: 'cil', nombre: 'Prensaestopas', d: 50, largo: 50, eje: 'z', c: [0, 0, 31], tapas: true, color: ACERO },
  ], nota: 'Termostato de la batería de refrigeración VLS (hoja 18J): placa 180×180 con 8 tornillos M6, junta de goma, prensaestopas y capilar de 368 mm. Esquema.' };
}
export function escenaSondaPT100(): Escena {
  return { piezas: [
    { k: 'placa', nombre: 'Pared del conducto', forma: rect(200, 200), hueco: circ(24), t: 3, z: -1.5, color: DUCTO },
    { k: 'placa', nombre: 'Brida de soporte', forma: circ(60), hueco: circ(24), agujeros: circAg(50, 3, 4), t: 4, z: 2, color: ACERO },
    { k: 'cil', nombre: 'Casquillo roscado 1/2″ BSP', d: 28, di: 22, largo: 24, eje: 'z', c: [0, 0, 16], color: ACERO },
    { k: 'cil', nombre: 'Sonda PT-100', d: 6, largo: 250, eje: 'z', c: [0, 0, 28 - 125 + 125], tapas: true, color: INOX },
  ], nota: 'Soporte de sonda de temperatura PT-100 (hoja 18R): brida Ø60 con tres remaches, casquillo Ø28 × 24 con rosca 1/2″ BSP. Esquema.' };
}

// ---- Weather air lift (19A–19C) ----
export function escenaWeatherAir(p: { C: number; H: number; prof?: number }): Escena | null {
  if (!ok(p.C, p.H)) return null; const L = p.C + 100, B = p.H + 25, D = p.prof && p.prof > 0 ? p.prof : 300;
  return { piezas: [
    { k: 'tubo', nombre: 'Plenum (L × B)', forma: rect(L, B), pared: 4, largo: D, z: D / 2, color: DUCTO },
    { k: 'placa', nombre: 'Forro exterior (con hueco de rejilla)', forma: rect(L + 200, B + 200), hueco: rect(p.C, p.H, 10), t: 6, z: D + 3, color: ESTR },
    { k: 'placa', nombre: 'Rejilla (C × H)', forma: rect(p.C, p.H, 10), agujeros: Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * (p.C / 8), y: 0, d: Math.min(p.H * 0.7, p.C / 14) })), t: 10, z: D + 5, color: ALU },
    { k: 'cil', nombre: 'Drenaje', d: 25, largo: 60, eje: 'y', c: [0, -B / 2 - 30, D - 20], tapas: true, color: ACERO },
  ], nota: `Weather air lift (hojas 19A–19C): plenum L = C + 100 = ${L} mm por B = H + 25 = ${B} mm, rejilla C × H y drenaje inferior. Esquema (la inclinación de 15° del fondo no se representa).` };
}

// ---- Aislamiento contra incendios clase A (23A–23C) ----
export function escenaAislamiento(p: { A: number; B: number; esp: number; mamparo?: boolean }): Escena | null {
  if (!ok(p.A, p.B, p.esp)) return null; const L = 600;
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto', forma: rect(p.A, p.B), pared: 2, largo: L, z: L / 2, color: DUCTO },
    { k: 'tubo', nombre: `Aislamiento A (${p.esp} mm)`, forma: rect(p.A + 2 * p.esp, p.B + 2 * p.esp), pared: p.esp, largo: L, z: L / 2, color: AISL },
    ...(p.mamparo ? [{ k: 'placa', nombre: 'Mamparo clase A aislado', forma: rect(p.A + 1200, p.B + 1200), hueco: rect(p.A + 2 * p.esp, p.B + 2 * p.esp), t: 50, z: L / 2, color: ESTR } as Pieza] : []),
  ], nota: `Aislamiento contra incendios clase A (hojas 23A–23C): manta de ${p.esp} mm alrededor del conducto ${p.A}×${p.B}${p.mamparo ? ' atravesando un mamparo aislado' : ''}. Esquema.` };
}

// ---- Filtro EMC (28A–28C) ----
export function escenaFiltroEMC(p: { kind: 'circ'; D1: number } | { kind: 'rect'; C: number; E: number }): Escena | null {
  const w = p.kind === 'circ' ? p.D1 : p.C, h = p.kind === 'circ' ? p.D1 : p.E; if (!ok(w, h)) return null;
  const L = 150, paso = 20, nx = Math.min(40, Math.floor(w / paso)), ny = Math.min(40, Math.floor(h / paso));
  const barras: Pieza[] = [];
  for (let i = 1; i < ny; i++) { const y = -h / 2 + i * (h / ny); barras.push({ k: 'cil', nombre: `Placa horizontal ${i}`, d: 1.5, largo: w - 4, eje: 'x', c: [0, y, L / 2], color: INOX }); }
  for (let i = 1; i < nx; i++) { const x = -w / 2 + i * (w / nx); barras.push({ k: 'cil', nombre: `Placa vertical ${i}`, d: 1.5, largo: h - 4, eje: 'y', c: [x, 0, L / 2], color: INOX }); }
  return { piezas: [
    { k: 'tubo', nombre: 'Manguito', forma: p.kind === 'circ' ? circ(w) : rect(w, h), pared: 2, largo: L, z: L / 2, color: DUCTO },
    ...barras,
  ], nota: 'Filtro EMC (hojas 28A–28C): manguito de 150 mm con retícula de placas de acero inoxidable de paso 20 mm (representadas como varillas). Esquema.' };
}

// ---- Válvula GPD (30A) y drenaje (31A) ----
export function escenaGPD(p: { dn: number; D1: number; D2: number }): Escena | null {
  if (!ok(p.dn, p.D1, p.D2)) return null;
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto', forma: circ(p.dn), pared: 1, largo: 120, z: -60, color: DUCTO },
    { k: 'placa', nombre: 'Falso techo o mamparo', forma: rect(p.D1 + 200, p.D1 + 200), hueco: circ(p.D2), t: 35, z: 17.5, color: ESTR },
    { k: 'cil', nombre: 'Cuerpo de la válvula', d: p.D2 - 6, di: p.D2 - 10, largo: 40, eje: 'z', c: [0, 0, 20], color: INOX },
    { k: 'placa', nombre: 'Reborde (ØD1)', forma: circ(p.D1), hueco: circ(p.D2 - 10), t: 3, z: 36.5, color: INOX },
    { k: 'cil', nombre: 'Disco de cierre', d: p.D2 - 20, largo: 4, eje: 'z', c: [0, 0, 33], tapas: true, color: INOX },
  ], nota: 'Válvula de extracción «GPD» (hoja 30A): cuerpo ØD2 en el hueco del falso techo o mamparo, reborde ØD1 y disco central. Esquema.' };
}
export function escenaDrenaje(): Escena {
  return { piezas: [
    { k: 'placa', nombre: 'Plenum o conducto estructural', forma: rect(300, 300), hueco: circ(52), t: 6, z: 0, color: ESTR },
    { k: 'cil', nombre: 'Tubo de drenaje 1 1/2″ (Ø48,26 × 3,68)', d: 48.26, di: 40.9, largo: 200, eje: 'z', c: [0, 0, -100], color: INOX },
    { k: 'cil', nombre: 'Manguito de cobre-níquel', d: 62, di: 48.5, largo: 40, eje: 'z', c: [0, 0, -220], color: ACERO },
  ], nota: 'Drenaje del plenum estructural (hoja 31A): tubo de acero inoxidable 1 1/2″ soldado en el taladro Ø52 y manguito de cobre-níquel. Esquema.' };
}

// ---- Penetraciones cortafuegos (29A–29K) ----
export function escenaPenCF(p: { forma: 'circ' | 'rect'; A: number; B?: number; area: number; longitud?: number }): Escena | null {
  if (!ok(p.A)) return null; const B = p.B && p.B > 0 ? p.B : p.A, dmax = Math.max(p.A, B), e = cfEspesor(dmax) ?? 3;
  const L = p.longitud ?? (p.area <= 0.02 ? 200 : 900), f = (x: number, y: number) => (p.forma === 'circ' ? circ(x) : rect(x, y));
  const piezas: Pieza[] = [
    { k: 'placa', nombre: 'Mamparo', forma: rect(p.A + 1400, B + 1400), hueco: f(p.A + 2 * e, B + 2 * e), t: 15, z: 0, color: ESTR },
    { k: 'tubo', nombre: `Manguito de acero tipo 2 (${e} mm)`, forma: f(p.A + 2 * e, B + 2 * e), pared: e, largo: L, z: 0, color: ACERO },
    ...[-1, 1].map(sd => ({ k: 'tubo' as const, nombre: `Aislamiento A15–A60 (lado ${sd < 0 ? '−' : '+'})`, forma: f(p.A + 2 * e + 100, B + 2 * e + 100), pared: 50, largo: (L - 15) / 2, z: sd * (7.5 + (L - 15) / 4), color: AISL })),
    { k: 'tubo', nombre: 'Conducto', forma: f(p.A, B), pared: 1, largo: L + 400, z: 0, color: DUCTO },
  ];
  return { piezas, nota: `Penetración cortafuegos (hojas 29A–29G): manguito de acero de ${e} mm (tabla 29J-1) y ${L} mm, con aislamiento, atravesando el mamparo (aquí vertical también para las cubiertas). Esquema.` };
}

// ---- Marco para separadores de agua (34A) ----
/** Constantes supuestas (no figuran en el dibujo 34A): ancho de la pletina, distancia del primer taladro al extremo, paso orientativo y holgura al radio. */
export const SEP = { ANCHO: 40, ESP: 10, BORDE: 25, PASO: 100, HOLG: 20, BRIDA_INOX: 8, M: 10 };
export interface SepIn { A: number; B: number; R: number; C?: number; D?: number; m?: number; n?: number }
export interface SepOut { C: number; D: number; m: number; n: number; X: number; Y: number; pasoX: number; pasoY: number; auto: { C: boolean; D: boolean; m: boolean; n: boolean } }
/** C y D: longitud de las pletinas horizontal y vertical (tramo recto menos holgura); X e Y: distancia entre el primer y el último taladro; m y n: nº de taladros M10 por pletina. */
export function calcSeparador(p: SepIn): SepOut | null {
  if (!(p.A > 0 && p.B > 0)) return null; const R = p.R > 0 ? p.R : 0;
  const rec = (L: number) => Math.max(60, Math.floor((L - 2 * R - 2 * SEP.HOLG) / 10) * 10);
  const C = p.C && p.C > 0 ? p.C : rec(p.A), D = p.D && p.D > 0 ? p.D : rec(p.B);
  const X = Math.max(C - 2 * SEP.BORDE, 0), Y = Math.max(D - 2 * SEP.BORDE, 0);
  const cnt = (L: number, q?: number) => q && q >= 2 ? Math.round(q) : Math.max(2, Math.round(L / SEP.PASO) + 1);
  const m = cnt(X, p.m), n = cnt(Y, p.n);
  return { C, D, m, n, X, Y, pasoX: X / (m - 1), pasoY: Y / (n - 1), auto: { C: !(p.C && p.C > 0), D: !(p.D && p.D > 0), m: !(p.m && p.m >= 2), n: !(p.n && p.n >= 2) } };
}
export function escenaSeparador(p: SepIn): Escena | null {
  const c = calcSeparador(p); if (!c || !ok(p.A, p.B)) return null; const R = p.R > 0 ? p.R : 50, w = SEP.ANCHO, t = SEP.ESP;
  const fila = (n: number, paso: number) => Array.from({ length: n }, (_, i) => -((n - 1) * paso) / 2 + i * paso);
  const hor = fila(c.m, c.pasoX).map(x => ({ x, y: 0, d: SEP.M })), ver = fila(c.n, c.pasoY).map(x => ({ x, y: 0, d: SEP.M }));
  const piezas: Pieza[] = [
    { k: 'placa', nombre: 'Chapa del casco (hueco A×B)', forma: rect(p.A + 400, p.B + 400), hueco: rect(p.A, p.B, R), t: 10, z: 0, color: ESTR },
  ];
  // cuatro pletinas de refuerzo (AH-36) soldadas al casco por dentro del hueco, con taladros M10 y la brida de acero inoxidable de 8 mm
  for (const [sg, lado] of [[1, 'superior'], [-1, 'inferior']] as const) {
    piezas.push({ k: 'placa', nombre: `Pletina de refuerzo ${lado} (C = ${c.C} mm, ${c.m} taladros M10)`, forma: rect(c.C, w), agujeros: hor, t, z: 10, color: ACERO, oy: sg * (p.B / 2 - w / 2 - 2) });
  }
  for (const [sg, lado] of [[1, 'derecha'], [-1, 'izquierda']] as const) {
    piezas.push({ k: 'placa', nombre: `Pletina de refuerzo ${lado} (D = ${c.D} mm, ${c.n} taladros M10)`, forma: rect(w, c.D), agujeros: ver.map(h => ({ x: 0, y: h.x, d: h.d })), t, z: 10, color: ACERO, ox: sg * (p.A / 2 - w / 2 - 2) });
  }
  piezas.push({ k: 'placa', nombre: 'Separador de agua', forma: rect(p.A - 60, p.B - 60, Math.max(R - 30, 5)), t: SEP.BRIDA_INOX * 2, z: 10 + t / 2 + SEP.BRIDA_INOX, color: INOX });
  return { piezas, nota: `Marco para separadores de agua (hoja 34A): cuatro pletinas de refuerzo AH-36 de ${t} mm (C×D) soldadas al casco, con taladros M10 y separador atornillado. El ancho de pletina (${w} mm), la distancia al primer taladro (${SEP.BORDE} mm) y el paso orientativo (${SEP.PASO} mm) no figuran en el dibujo: son supuestos. Esquema.` };
}

/** Ensamblaje esquemático de una línea: cada elemento es un tramo a lo largo de Z con la sección que le corresponde (ilustrativo). */
const COLOR_EL: Record<string, string> = { ducto: DUCTO, codo: '#6f9ccf', derivacion: '#6f9ccf', reduccion: '#7fb3a0', transicion: '#7fb3a0', acoplamiento: ACERO, tapon: ESTR, junta: JUNTA, juntaFlex: JUNTA, brida: ACERO, damper: '#c98b5a', valvula: '#c98b5a', terminal: '#b58fd0' };
export function escenaLinea(els: { kind: string; entrada: { t: 'circ'; d: number } | { t: 'rect'; a: number; b: number } | null; salida: { t: 'circ'; d: number } | { t: 'rect'; a: number; b: number } | null; largo: number }[]): Escena | null {
  const piezas: Pieza[] = []; let z = 0;
  const forma = (d: NonNullable<(typeof els)[number]['entrada']>) => d.t === 'circ' ? ({ t: 'circ', d: d.d } as const) : ({ t: 'rect', w: d.b, h: d.a } as const);
  const sec = (d: NonNullable<(typeof els)[number]['entrada']>) => d.t === 'circ' ? ({ t: 'circ', d: d.d, cy: 0 } as const) : ({ t: 'rect', h: d.a, w: d.b, cy: 0 } as const);
  for (const [i, e] of els.entries()) {
    if (!e.entrada || !(e.largo > 0)) return piezas.length ? { piezas, nota: 'Línea incompleta: solo se dibujan los elementos con dimensión.' } : null;
    const nombre = `${i + 1} ${e.kind}`, color = COLOR_EL[e.kind] ?? DUCTO;
    if (e.kind === 'brida') { const f = e.entrada; const g = f.t === 'circ' ? { t: 'circ', d: f.d + 80 } as const : { t: 'rect', w: f.b + 80, h: f.a + 80 } as const; piezas.push({ k: 'placa', nombre, forma: g, hueco: forma(f), t: Math.max(e.largo, 6), z: z + Math.max(e.largo, 6) / 2, color }); z += Math.max(e.largo, 6); continue; }
    if ((e.kind === 'reduccion' || e.kind === 'transicion') && e.salida) { piezas.push({ k: 'tronco', nombre, s1: sec(e.entrada), s2: sec(e.salida), z1: z, z2: z + e.largo, color }); z += e.largo; continue; }
    piezas.push({ k: 'tubo', nombre, forma: forma(e.entrada), pared: 2, largo: e.largo, z: z + e.largo / 2, color }); z += e.largo;
  }
  return piezas.length ? { piezas, nota: 'Ensamblaje esquemático: los codos y derivaciones se dibujan rectos; es ilustrativo.' } : null;
}

// ---- «Weather» screens (hojas 11A–11I) ----
import { WS, dimsWS, tornPorLado, posTornillos, posLamas, posVarillas, anilloWS, type GuiaWS, type Variante } from './weatherScreens';
/** Celosía con marco montada en un mamparo: hueco A+30 × B+30 (R40), marco A+26 × B+26 (R38, fondo 100, pared 8), celosía A × B (R35) con lamas 70×3 cada 50 mm inclinadas, varillas Ø20, malla antirratas, orejetas y tornillos M12×70. */
export function escenaWeatherScreen(g: GuiaWS | null, v: Variante): Escena | null {
  if (!g) return null; const { A, B } = g, d = dimsWS(A, B), al = v === 'al'; const MARCO = al ? '#c9d1d9' : '#6f7d8a', TORN = al ? '#b8c0c8' : '#e3e8ec';
  const [Ah, Bh] = d.hueco, [Am, Bm] = d.marco, P = WS.MARCO_PROF, tl = WS.ORELLANA_ESP[v], zc = 55, ANG = (50 * Math.PI) / 180;
  const piezas: Pieza[] = [
    { k: 'placa', nombre: 'Mamparo (hueco A+30 × B+30, R40)', forma: rect(Bh + 500, Ah + 500), hueco: rect(Bh, Ah, WS.R_HUECO), t: 8, z: -4, color: ESTR },
    { k: 'tubo', nombre: `Marco (A+26 × B+26, R38, pared ${WS.MARCO_ESP} mm, fondo ${P} mm) · ${al ? 'aluminio' : 'acero S 235 JR'}`, forma: rect(Bm, Am, WS.R_MARCO), pared: WS.MARCO_ESP, largo: P, z: P / 2, color: MARCO },
    { k: 'tubo', nombre: 'Borde de la celosía (50×5)', forma: rect(B, A, WS.R_CELOSIA), pared: WS.BORDE_ESP, largo: WS.BORDE_ANCHO, z: zc, color: ALU },
    { k: 'placa', nombre: 'Malla antirratas (12,3 × Ø1,5)', forma: rect(B, A, WS.R_CELOSIA), t: 1.5, z: zc - WS.BORDE_ANCHO / 2 + 2, color: '#e9edf0' },
  ];
  // lamas 70×3 cada 50 mm (la primera a 55 mm del borde superior), inclinadas
  posLamas(g.lamas).forEach((y, i) => piezas.push({ k: 'grupo', nombre: `Lama ${i + 1}`, dz: zc, giro: false, rotX: ANG, dy: A / 2 - y, piezas: [{ k: 'barra', nombre: 'Lama 70×3', a: [-B / 2 + 5, 0, 0], b: [B / 2 - 5, 0, 0], ancho: WS.LAMA_ANCHO, esp: WS.LAMA_ESP, color: ALU }] }));
  posVarillas(B, g.piezas).forEach((x, i) => piezas.push({ k: 'cil', nombre: `Varilla Ø20 nº ${i + 1}`, d: WS.VARILLA_D, largo: A - 10, eje: 'y', c: [x - B / 2, 0, zc], tapas: true, color: ALU }));
  // tornillos M12×70 con orejetas del marco: verticales en los lados izquierdo y derecho, horizontales arriba y abajo
  const { v: nv, h: nh } = tornPorLado(g); const lado = (L: number, n: number) => posTornillos(L, n).map(p => p - L / 2);
  const orejeta = (x: number, y: number, vx: number, vy: number, k: string) => {
    piezas.push({ k: 'barra', nombre: `Orejeta del marco ${k}`, a: [x, y, zc], b: [x + vx * 50, y + vy * 50, zc], ancho: WS.ORELLANA, esp: tl, color: MARCO });
    piezas.push({ k: 'cil', nombre: `Tornillo M12×70 ${k}`, d: 12, largo: 70, eje: 'z', c: [x + vx * 25, y + vy * 25, zc], tapas: true, color: TORN });
  };
  lado(Am, nv).forEach((y, i) => { orejeta(-Bm / 2 + WS.MARCO_ESP, y, 1, 0, `V-izq ${i + 1}`); orejeta(Bm / 2 - WS.MARCO_ESP, y, -1, 0, `V-der ${i + 1}`); });
  lado(Bm, nh).forEach((x, i) => { orejeta(x, -Am / 2 + WS.MARCO_ESP, 0, 1, `H-inf ${i + 1}`); orejeta(x, Am / 2 - WS.MARCO_ESP, 0, -1, `H-sup ${i + 1}`); });
  return { piezas, nota: `«Weather» screen ${al ? 'con marco de aluminio (hojas 11A–11D)' : 'con marco de acero S 235 JR (hojas 11E–11H)'} guía ${g.id}: celosía ${A} × ${B}; ${g.lamas} lamas 70×3 cada 50 mm (inclinación supuesta de 50°, no figura en el plano); ${g.piezas} varilla(s) Ø20; ${g.tV} + ${g.tH} tornillos M12×70 (el primero y el último de cada lado a 263 mm del borde del marco, el resto repartido por igual). Esquema: las orejetas se dibujan como pletinas de 50×${tl} mm.` };
}
/** Anillo de refuerzo de la hoja 11I: chapa de 10 mm alrededor del hueco (A+38 × B+38, R50) del casco, con taladros roscados para tornillos M12. El ancho del anillo y el paso de taladros no figuran en el plano. */
export function escenaAnilloWS(p: { A: number; B: number; ancho: number; paso: number }): Escena | null {
  if (!ok(p.A, p.B, p.ancho, p.paso)) return null; const a = anilloWS(p.A, p.B), [Ah, Bh] = a.hueco; const f = p.ancho;
  const ag = agujerosPerim(Bh + 2 * f, Ah + 2 * f, f / 2, p.paso, 10.2);
  return { piezas: [
    { k: 'placa', nombre: 'Casco (hueco A+38 × B+38, R50)', forma: rect(Bh + 2 * f + 300, Ah + 2 * f + 300), hueco: rect(Bh, Ah, a.R), t: 8, z: -4, color: ESTR },
    { k: 'placa', nombre: 'Anillo de refuerzo (PL. 10 mm, taladros para M12)', forma: rect(Bh + 2 * f, Ah + 2 * f, WS.R_ANILLO_EXT), hueco: rect(Bh, Ah, WS.R_ANILLO_INT), agujeros: ag, t: a.e, z: a.e / 2, color: ACERO },
  ], nota: `Anillo de refuerzo (hoja 11I): hueco en el casco A+38 × B+38 con R50; anillo de chapa de 10 mm con R35 interior y R5 exterior, soldado con cordón de 3 mm por ambos lados. Ancho del anillo (${f} mm) y paso de taladros (${p.paso} mm) supuestos: no figuran en el plano. Esquema.` };
}

/** Dos pasos a través de un elemento estructural de espesor e, con la distancia libre d entre sus bordes exteriores (figura de la penetración estructural). */
export interface FormaPaso { a: number; b: number; r: number }
/** Hueco de paso rectangular con esquinas redondeadas (a en el sentido de d, b perpendicular) y su anillo de refuerzo. */
const pasoRect = (f: FormaPaso, e: number, L: number, x: number, nombre: string): Pieza => ({ k: 'placa', nombre, forma: rect(f.a + 8, f.b + 8, Math.min(f.r, f.a / 2, f.b / 2) + 4), hueco: rect(f.a, f.b, Math.min(f.r, f.a / 2, f.b / 2)), t: L, z: 0, ox: x, color: ACERO });
export function escenaPenEstructural(p: { e: number; D1: number; D2: number; d: number; f1?: FormaPaso; f2?: FormaPaso }): Escena | null {
  if (!ok(p.e, p.D1, p.D2, p.d)) return null;
  const L = p.e + 160, H = Math.max(p.D1, p.D2) * 2;
  if (p.f1 && p.f2) { // dos pasos rectangulares: cada placa es simétrica respecto de su paso y ambas se encuentran en el centro de d
    const a1 = p.f1.a, a2 = p.f2.a, x1 = -(p.d / 2 + a1 / 2), x2 = p.d / 2 + a2 / 2, h = Math.max(p.f1.b, p.f2.b) * 2;
    return { piezas: [
      { k: 'placa', nombre: `Elemento estructural, paso 1 (e = ${p.e} mm)`, forma: rect(p.d + a1, h), hueco: rect(a1, p.f1.b, Math.min(p.f1.r, a1 / 2, p.f1.b / 2)), t: p.e, z: 0, ox: x1, color: ESTR },
      { k: 'placa', nombre: `Elemento estructural, paso 2 (e = ${p.e} mm)`, forma: rect(p.d + a2, h), hueco: rect(a2, p.f2.b, Math.min(p.f2.r, a2 / 2, p.f2.b / 2)), t: p.e, z: 0, ox: x2, color: ESTR },
      pasoRect(p.f1, p.e, L, x1, 'Paso 1'), pasoRect(p.f2, p.e, L, x2, 'Paso 2'),
    ], nota: `Dos pasos rectangulares con esquinas redondeadas (${p.f1.a} × ${p.f1.b} y ${p.f2.a} × ${p.f2.b} mm) en un elemento de ${p.e} mm; la distancia libre «d» entre sus bordes es ${Math.round(p.d * 10) / 10} mm. Esquema.` };
  }
  const x1 = -(p.d / 2 + p.D1 / 2), x2 = p.d / 2 + p.D2 / 2, W = p.D1 + p.D2 + p.d + 2 * Math.max(p.D1, p.D2);
  return { piezas: [
    { k: 'placa', nombre: `Elemento estructural (e = ${p.e} mm)`, forma: rect(W, H), agujeros: [{ x: x1, y: 0, d: p.D1 }, { x: x2, y: 0, d: p.D2 }], t: p.e, z: 0, color: ESTR },
    { k: 'cil', nombre: 'Paso 1', d: p.D1, di: p.D1 - 6, largo: L, eje: 'z', c: [x1, 0, 0], tapas: false, color: ACERO } as Pieza,
    { k: 'cil', nombre: 'Paso 2', d: p.D2, di: p.D2 - 6, largo: L, eje: 'z', c: [x2, 0, 0], tapas: false, color: ACERO } as Pieza,
  ], nota: `Dos pasos de ØD1 y ØD2 a través de un elemento estructural de ${p.e} mm; la distancia libre «d» entre sus bordes exteriores es ${Math.round(p.d * 10) / 10} mm. Esquema.` };
}

/** Un paso de ØD en una plancha de espesor e, con una soldadura, un refuerzo soldado o una unión a tope a la distancia libre d del borde exterior del paso. */
export function escenaPenProximidad(p: { cfg: 'soldadura' | 'refuerzo' | 'union'; e: number; D: number; d: number; f?: FormaPaso }): Escena | null {
  if (!ok(p.e, p.D, p.d)) return null;
  const xs = -(p.d + (p.f ? p.f.a : p.D) / 2), L = p.e + 160, W = 2 * (p.d + p.D + 150), H = 2 * p.D + 200, g = 2;
  const hueco = [{ x: 0, y: 0, d: p.D }];
  const paso: Pieza = p.f ? pasoRect(p.f, p.e, L, 0, 'Paso') : { k: 'cil', nombre: 'Paso', d: p.D, di: p.D - 6, largo: L, eje: 'z', c: [0, 0, 0], tapas: false, color: ACERO };
  const piezas: Pieza[] = [];
  if (p.f) {
    piezas.push({ k: 'placa', nombre: `Plancha (e = ${p.e} mm)`, forma: rect(W, H), hueco: rect(p.f.a, p.f.b, Math.min(p.f.r, p.f.a / 2, p.f.b / 2)), t: p.e, z: 0, color: ESTR });
  } else if (p.cfg === 'union') { // plancha en dos mitades unidas a tope; la costura queda a d del borde del paso
    piezas.push({ k: 'placa', nombre: `Plancha izquierda (e = ${p.e} mm)`, forma: rect(xs - g / 2 + W / 2, H), t: p.e, z: 0, ox: (-W / 2 + xs - g / 2) / 2, color: ESTR });
    piezas.push({ k: 'placa', nombre: 'Plancha con el paso', forma: rect(W / 2 - xs - g / 2, H), agujeros: [{ x: -(xs + g / 2 + W / 2) / 2, y: 0, d: p.D }], t: p.e, z: 0, ox: (xs + g / 2 + W / 2) / 2, color: ESTR });
  } else {
    piezas.push({ k: 'placa', nombre: `Plancha (e = ${p.e} mm)`, forma: rect(W, H), agujeros: hueco, t: p.e, z: 0, color: ESTR });
  }
  piezas.push(paso);
  if (p.cfg === 'soldadura' || p.cfg === 'union') piezas.push({ k: 'cil', nombre: 'Cordón de soldadura', d: Math.max(6, p.e * 0.8), largo: H, eje: 'y', c: [xs, 0, p.e / 2], tapas: true, color: INOX });
  if (p.cfg === 'refuerzo') piezas.push({ k: 'barra', nombre: 'Refuerzo soldado', a: [xs, -H / 2, p.e / 2 + 40], b: [xs, H / 2, p.e / 2 + 40], ancho: 80, esp: Math.max(6, p.e), color: ACERO });
  return { piezas, nota: `Paso de Ø${p.D} en una plancha de ${p.e} mm con ${p.cfg === 'soldadura' ? 'una soldadura' : p.cfg === 'refuerzo' ? 'un refuerzo soldado' : 'una unión soldada a tope'} a ${Math.round(p.d * 10) / 10} mm (d) del borde exterior del paso. Esquema.` };
}

// ───────────────────────── Módulo 7: norma de penetraciones ─────────────────────────
/** Alma de un refuerzo primario (x = canto desde la plancha asociada, y = a lo largo del refuerzo) con un paso rectangular A×D de esquinas r a D1 de la plancha asociada, y pletina de compensación opcional. */
const ZCOL = { roja: '#d9534f', azul: '#4f8fd9', gris: ESTR } as const;
type ZN = 'roja' | 'azul' | 'gris';
export interface PenRef { A: number; D: number; D1: number; r: number; x?: number; zona?: ZN; b1?: number; t1?: number }
/** Alma de un refuerzo primario con 1–3 penetraciones. D1 = distancia de cada penetración a la plancha asociada; x = centro desde el borde izquierdo. */
export function escenaRefPrimario(p: { H: number; t: number; pens: PenRef[]; tr?: { x0: number; x1: number; zona: ZN }[] }): Escena | null {
  const n = p.pens.length;
  if (!n || !ok(p.H, p.t) || p.pens.some(q => !ok(q.A, q.D, q.D1, q.r) || q.D1 + q.D >= p.H)) return null;
  if (n > 1 && p.pens.some(q => q.x == null)) return null;
  const Amax = Math.max(...p.pens.map(q => q.A));
  const xs = p.pens.map(q => q.x ?? Math.max(2.6 * Amax, 700) / 2), Lt = p.tr ? p.tr[p.tr.length - 1].x1 : Math.max(xs[n - 1] + p.pens[n - 1].A / 2 + 300, 2.6 * Amax, 700);
  const tramos = p.tr ?? [{ x0: 0, x1: Lt, zona: 'gris' as ZN }], xr = xs[0], oyL = Lt / 2 - xr;
  const piezas: Pieza[] = [];
  p.pens.forEach((q, i) => {
    const rr = Math.min(q.r, q.D / 2, q.A / 2), h2 = p.H - q.D1 - q.D, cz = ZCOL[q.zona ?? 'gris'], oy = xs[i] - xr, sf = n > 1 ? ` ${i + 1}` : '';
    piezas.push({ k: 'placa', nombre: `Alma sobre el paso${sf}`, forma: rect(q.D1, q.A), t: p.t, z: 0, ox: q.D1 / 2, oy, color: cz });
    piezas.push({ k: 'placa', nombre: `Alma a la altura del paso${sf}`, forma: rect(q.D, q.A), hueco: rect(q.D, q.A, rr), t: p.t, z: 0, ox: q.D1 + q.D / 2, oy, color: cz });
    piezas.push({ k: 'placa', nombre: `Alma bajo el paso${sf}`, forma: rect(h2, q.A), t: p.t, z: 0, ox: q.D1 + q.D + h2 / 2, oy, color: cz });
    // Anillo/tubo rectangular de esquinas redondeadas, de espesor t (L = 200 mm): sobresale (200 − t)/2 a cada lado del alma.
    const wT = Math.min(p.t, q.D / 4, q.A / 4); // el anillo tiene el espesor de la chapa que atraviesa
    piezas.push({ k: 'placa', nombre: `Tubo rectangular${sf} (L = 200 mm, ${(200 - p.t) / 2} mm a cada lado del alma)`, forma: rect(q.D, q.A, rr), hueco: rect(q.D - 2 * wT, q.A - 2 * wT, Math.max(rr - wT, 1)), t: 200, z: 0, ox: q.D1 + q.D / 2, oy, color: DUCTO });
    if (q.b1 && q.t1 && q.b1 > 0 && q.t1 > 0) piezas.push({ k: 'placa', nombre: `Pletina de compensación${sf}`, forma: rect(q.D + 2 * q.b1, q.A + 2 * q.b1, rr + q.b1), hueco: rect(q.D, q.A, rr), t: q.t1, z: p.t / 2 + q.t1 / 2, ox: q.D1 + q.D / 2, oy, color: INOX });
  });
  const huecos = p.pens.map((q, i) => [xs[i] - q.A / 2, xs[i] + q.A / 2] as [number, number]).sort((a, b) => a[0] - b[0]);
  for (const tr of tramos) {
    let cur = tr.x0;
    const trozos: [number, number][] = [];
    for (const [h0, h1] of huecos) { if (h1 <= cur || h0 >= tr.x1) continue; if (h0 > cur) trozos.push([cur, h0]); cur = Math.max(cur, h1); }
    if (cur < tr.x1) trozos.push([cur, tr.x1]);
    for (const [a, b] of trozos) if (b - a >= 1) piezas.push({ k: 'placa', nombre: `Alma · zona ${tr.zona}`, forma: rect(p.H, b - a), t: p.t, z: 0, ox: p.H / 2, oy: (a + b) / 2 - xr, color: ZCOL[tr.zona] });
  }
  piezas.push({ k: 'placa', nombre: 'Plancha asociada', forma: rect(260, Lt), t: 10, z: -5, ejeX: true, oy: oyL, color: ACERO });
  piezas.push({ k: 'placa', nombre: 'Ala', forma: rect(150, Lt), t: 12, z: p.H + 6, ejeX: true, oy: oyL, color: ACERO });
  const desc = p.pens.map((q, i) => `${n > 1 ? `${i + 1}: ` : ''}${q.A} × ${q.D} mm a ${q.D1} mm de la plancha asociada${q.b1 && q.t1 ? `, pletina ${Math.round(q.b1 * 10) / 10} × ${q.t1} mm` : ''}`).join('; ');
  const cy = p.pens.reduce((a, q, i) => a + (xs[i] - xr), 0) / n, cx = p.pens.reduce((a, q) => a + q.D1 + q.D / 2, 0) / n;
  const ext = Math.max(...p.pens.map((q, i) => Math.abs(xs[i] - xr - cy) + q.A / 2)), rF = Math.max(ext, ...p.pens.map(q => q.D / 2 + 60), 180) * 2.1;
  return { rotZ: -Math.PI / 2, foco: { c: [cx, cy, 0], r: rF, nombre: 'Detalle penetración' }, piezas, nota: `Alma de H = ${p.H} mm y t = ${p.t} mm (L = ${Math.round(Lt)} mm). Paso ${desc}.${p.tr ? ' Zonas sobre el alma: rojo inviolable, azul avisar a Estructuras, gris libre.' : ''}` };
}
/** Ala (plancha de espesor 12) con un alma y un taladro de Ø dia a `canto` del borde y a `alma` del alma. */
export function escenaTaladro(p: { dia: number; canto: number; alma?: number }): Escena | null {
  if (!ok(p.dia, p.canto)) return null;
  const a = p.alma && p.alma > 0 ? p.alma : 40, bf = 2 * (p.canto + a + 4 + p.dia), xc = a + 4 + p.dia / 2;
  return { piezas: [
    { k: 'placa', nombre: 'Ala', forma: rect(bf, 500), agujeros: [{ x: xc, y: 0, d: p.dia }], t: 12, z: 0, color: ESTR },
    { k: 'barra', nombre: 'Alma', a: [0, -250, 6], b: [0, 250, 6], ancho: 120, esp: 8, color: ACERO },
  ], nota: `Taladro Ø${p.dia} mm a ${p.canto} mm del canto del ala y a ${a} mm del alma.` };
}
/** Hueco de puerta o acceso B × H con esquinas redondeadas en una plancha. */
export function escenaHuecoPuerta(p: { B: number; H: number }): Escena | null {
  if (!ok(p.B, p.H)) return null;
  const m = Math.max(p.B, p.H) * 0.5 + 250;
  return { piezas: [{ k: 'placa', nombre: 'Mamparo', forma: rect(p.B + 2 * m, p.H + 2 * m), hueco: rect(p.B, p.H, Math.min(100, p.B / 4)), t: 8, z: 0, color: ESTR }], nota: `Hueco de ${p.B} × ${p.H} mm en el mamparo.` };
}

/** Conjunto estanco de una penetración (despiece a lo largo de Z): plancha con el paso, brida estanca, junta de 3 mm y contrabrida. mm. */
export function escenaConjuntoEstanco(p: { A: number; h: number; t: number; r?: number; brida: { B: number; C: number; D: number; E: number; M: number; N: number; n: number; espesor: number }; contra: { circ: boolean; B: number; C: number; D: number; E: number; espesor: number | null } | null; fuego: boolean }): Escena | null {
  const b = p.brida;
  if (!ok(p.A, p.h, p.t, b.B, b.C, b.D, b.E, b.M, b.N, b.espesor)) return null;
  const sep = 30, tb = b.espesor, tc = p.contra?.espesor ?? 6, tj = 3;
  const per = 2 * (b.M + b.N), paso = Math.max(40, per / Math.max(8, b.n)), inset = (b.D - b.M) / 2;
  const W = Math.max(b.D, b.E) + 160, ancho = Math.max(p.A, p.h), alto = Math.min(p.A, p.h);
  const piezas: Pieza[] = [
    { k: 'placa', nombre: 'Plancha estructural (paso A × h)', forma: rect(W + 120, W * 0.8 + 120), hueco: rect(ancho, alto, p.r ?? 15), t: p.t, z: 0, color: ESTR },
    { k: 'placa', nombre: 'Brida estanca', forma: rect(b.D, b.E, 20), hueco: rect(b.B, b.C, 10), agujeros: agujerosPerim(b.D, b.E, inset, paso, 9), t: tb, z: p.t / 2 + sep + tb / 2, color: ACERO },
    { k: 'placa', nombre: p.fuego ? 'Junta (fibra de vidrio)' : 'Junta (goma)', forma: rect(b.D, b.E, 20), hueco: p.contra ? (p.contra.circ ? circ(p.contra.B) : rect(p.contra.B, p.contra.C, 10)) : rect(b.B, b.C, 10), agujeros: agujerosPerim(b.D, b.E, inset, paso, 9), t: tj, z: p.t / 2 + 2 * sep + tb + tj / 2, color: p.fuego ? '#e8e2c8' : JUNTA },
  ];
  if (p.contra) piezas.push({ k: 'placa', nombre: 'Contrabrida', forma: p.contra.circ ? circ(Math.min(p.contra.D, p.contra.E)) : rect(p.contra.D, p.contra.E, 20), hueco: p.contra.circ ? circ(p.contra.B) : rect(p.contra.B, p.contra.C, 10), agujeros: p.contra.circ ? undefined : agujerosPerim(p.contra.D, p.contra.E, (p.contra.D - b.M) / 2, paso, 9), t: tc, z: p.t / 2 + 3 * sep + tb + tj + tc / 2, color: ACERO });
  return { piezas, nota: `Despiece (separado para verlo): plancha con paso ${p.A} × ${p.h} mm, brida estanca ${Math.round(b.D)} × ${Math.round(b.E)} mm, junta de 3 mm${p.contra ? ' y contrabrida' : ''}.` };
}
