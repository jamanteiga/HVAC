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
export function escenaSoporte(p: { dim: number; forma: 'circ' | 'rect'; ancho: number; sep: number }): Escena | null {
  if (!ok(p.dim, p.ancho, p.sep)) return null;
  const D = p.dim, L = p.sep * 1.0, h = 400;
  return { piezas: [
    { k: 'tubo', nombre: 'Conducto', forma: p.forma === 'circ' ? circ(D) : rect(D, D), pared: 2, largo: L, z: L / 2, color: DUCTO },
    { k: 'placa', nombre: 'Cubierta (estructura)', forma: rect(D + 800, 20), t: L + 400, z: L / 2, color: ESTR },
    { k: 'cil', nombre: 'Pletina izquierda', d: p.ancho, largo: h, eje: 'y', c: [-(D / 2 + 20), D / 2 + h / 2, L * 0.25], color: ACERO },
    { k: 'cil', nombre: 'Pletina derecha', d: p.ancho, largo: h, eje: 'y', c: [D / 2 + 20, D / 2 + h / 2, L * 0.25], color: ACERO },
    { k: 'cil', nombre: 'Pletina izquierda 2', d: p.ancho, largo: h, eje: 'y', c: [-(D / 2 + 20), D / 2 + h / 2, L * 0.75], color: ACERO },
    { k: 'cil', nombre: 'Pletina derecha 2', d: p.ancho, largo: h, eje: 'y', c: [D / 2 + 20, D / 2 + h / 2, L * 0.75], color: ACERO },
  ].filter(Boolean) as Pieza[], nota: 'Soportes del conducto (hojas 17U–17Z): dos pares de pletinas en V entre la cubierta y el conducto, separados según la tabla 17Y-1. Esquema sin ángulos (las pletinas se dibujan verticales).' };
}

// ---- Sondas y termostatos (18H, 18J, 18R) ----
export function escenaSondaTemp(L: number): Escena | null {
  if (!ok(L)) return null;
  return { piezas: [
    { k: 'placa', nombre: 'Pared del conducto', forma: rect(200, 200), hueco: circ(14), t: 3, z: -1.5, color: DUCTO },
    { k: 'cil', nombre: 'Manguito para termopozo', d: 25, di: 14, largo: L, eje: 'z', c: [0, 0, L / 2], color: ACERO },
    { k: 'cil', nombre: 'Sonda de temperatura', d: 9.5, largo: L + 90, eje: 'z', c: [0, 0, (L + 90) / 2 - 20], tapas: true, color: INOX },
    { k: 'cil', nombre: 'Cabeza de la sonda', d: 60, largo: 40, eje: 'z', c: [0, 0, L + 90 + 10], tapas: true, color: JUNTA },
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
    { k: 'tubo', nombre: 'Aislamiento A15–A60', forma: f(p.A + 2 * e + 100, B + 2 * e + 100), pared: 50, largo: L, z: 0, color: AISL },
    { k: 'tubo', nombre: 'Conducto', forma: f(p.A, B), pared: 1, largo: L + 400, z: 0, color: DUCTO },
  ];
  return { piezas, nota: `Penetración cortafuegos (hojas 29A–29G): manguito de acero de ${e} mm (tabla 29J-1) y ${L} mm, con aislamiento, atravesando el mamparo (aquí vertical también para las cubiertas). Esquema.` };
}

// ---- Marco para separadores de agua (34A) ----
export function escenaSeparador(p: { A: number; B: number; R: number }): Escena | null {
  if (!ok(p.A, p.B)) return null; const R = p.R > 0 ? p.R : 50, f = 40;
  return { piezas: [
    { k: 'placa', nombre: 'Chapa del casco (hueco A×B)', forma: rect(p.A + 400, p.B + 400), hueco: rect(p.A, p.B, R), t: 10, z: 0, color: ESTR },
    { k: 'placa', nombre: 'Anillo de refuerzo (AH-36, 10 mm)', forma: rect(p.A, p.B, R), hueco: rect(p.A - 2 * f, p.B - 2 * f, Math.max(R - f, 5)), agujeros: agujerosPerim(p.A - f, p.B - f, 10, 150, 10), t: 10, z: 10, color: ACERO },
    { k: 'placa', nombre: 'Separador de agua', forma: rect(p.A - 2 * f + 20, p.B - 2 * f + 20, Math.max(R - f, 5)), t: 20, z: 25, color: INOX },
  ], nota: 'Marco fabricado para separadores de agua (hoja 34A): anillo de refuerzo con taladros M10 sobre la chapa del casco y separador atornillado. A, B y R son dimensiones exteriores; B en vertical. Esquema.' };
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
    if (e.kind === 'brida') { const f = e.entrada; const g = f.t === 'circ' ? { t: 'circ', d: f.d + 80 } as const : { t: 'rect', w: f.b + 80, h: f.a + 80 } as const; piezas.push({ k: 'placa', nombre, forma: g, hueco: forma(f), t: Math.max(e.largo, 6), z, color }); z += Math.max(e.largo, 6); continue; }
    if ((e.kind === 'reduccion' || e.kind === 'transicion') && e.salida) { piezas.push({ k: 'loft', nombre, s1: sec(e.entrada), s2: sec(e.salida), L: e.largo, stub: 0, color }); z += e.largo; continue; }
    piezas.push({ k: 'tubo', nombre, forma: forma(e.entrada), pared: 2, largo: e.largo, z, color }); z += e.largo;
  }
  return piezas.length ? { piezas, nota: 'Ensamblaje esquemático: los codos y derivaciones se dibujan rectos; es ilustrativo.' } : null;
}
