/** Norma de geometría de las penetraciones en refuerzos primarios, taladros, mamparos, huecos y uniones de planchas. */
export type Estado = 'ok' | 'cond' | 'no';
export interface Regla { id: string; txt: string; valor: string; lim: string; est: Estado; nota?: string }
const r1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
const ge = (v: number, l: number) => v >= l - 1e-9;
export const estadoGlobal = (rs: Regla[]): Estado => rs.some(r => r.est === 'no') ? 'no' : rs.some(r => r.est === 'cond') ? 'cond' : 'ok';

// ───────────────────────── Zonas a lo largo del refuerzo (casos A–D) ─────────────────────────
export type CasoL = 'A' | 'B' | 'C' | 'D';
export type Zona = 'roja' | 'azul' | 'gris';
export interface Tramo { x0: number; x1: number; zona: Zona }
/** Reparto del refuerzo de clara L en zonas roja / azul / gris.
 *  A, C, D: rojo en el primer y último L/10, azul en el 2.º-3.º y 8.º-9.º, gris el resto.
 *  B (con elemento transversal intermedio en xt): rojo en los extremos y ±L/10 del transversal, azul en el L/10 contiguo a cada rojo. */
export function zonasL(caso: CasoL, L: number, xt?: number): Tramo[] | null {
  if (!(L > 0)) return null;
  const u = L / 10; let rojo: [number, number][], azul: [number, number][];
  if (caso === 'B') {
    // xt opcional: sin elemento transversal solo cuentan los extremos del caso B (roja L/10 y azul L/10 en cada extremo)
    if (xt == null) { rojo = [[0, u], [L - u, L]]; azul = [[u, 2 * u], [L - 2 * u, L - u]]; }
    else {
      if (!(xt > 0 && xt < L)) return null;
      rojo = [[0, u], [xt - u, xt + u], [L - u, L]];
      azul = [[u, 2 * u], [xt - 2 * u, xt - u], [xt + u, xt + 2 * u], [L - 2 * u, L - u]];
    }
  } else { rojo = [[0, u], [L - u, L]]; azul = [[u, 3 * u], [L - 3 * u, L - u]]; }
  const cortes = new Set<number>([0, L]);
  for (const [a, b] of [...rojo, ...azul]) { cortes.add(Math.max(0, Math.min(L, a))); cortes.add(Math.max(0, Math.min(L, b))); }
  const xs = [...cortes].sort((a, b) => a - b), out: Tramo[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const m = (xs[i] + xs[i + 1]) / 2; if (xs[i + 1] - xs[i] < 1e-9) continue;
    const zona: Zona = rojo.some(([a, b]) => m > a && m < b) ? 'roja' : azul.some(([a, b]) => m > a && m < b) ? 'azul' : 'gris';
    const ult = out[out.length - 1];
    if (ult && ult.zona === zona) ult.x1 = xs[i + 1]; else out.push({ x0: xs[i], x1: xs[i + 1], zona });
  }
  return out;
}
const PESO: Record<Zona, number> = { roja: 2, azul: 1, gris: 0 };
/** Zona más restrictiva que toca la penetración, de ancho A y centro en x. */
export function zonaPenetracion(tr: Tramo[], x: number, A: number): Zona {
  let z: Zona = 'gris';
  for (const t of tr) if (t.x1 > x - A / 2 + 1e-9 && t.x0 < x + A / 2 - 1e-9 && PESO[t.zona] > PESO[z]) z = t.zona;
  return z;
}

/** Zonas que toca una penetración de ancho A centrada en x. */
export function zonasTocadas(tr: Tramo[], x: number, A: number): Zona[] {
  const z = new Set<Zona>();
  for (const t of tr) if (t.x1 > x - A / 2 + 1e-9 && t.x0 < x + A / 2 - 1e-9) z.add(t.zona);
  return (['roja', 'azul', 'gris'] as Zona[]).filter(k => z.has(k));
}

export type Comp = 'ninguna' | 'pletina' | 'alternativa';
export interface RefIn { H: number; t: number; D: number; A: number; s: number; dp: number; de: number; b: number; d: number; r: number; zona: Zona; comp: Comp; b1?: number; t1?: number }
export function refuerzoPrimario(p: RefIn): { reglas: Regla[]; est: Estado; Dmax: number; rMin: number; b1Min: number | null } | null {
  const { H, D, A, s, zona } = p;
  if (![H, D, A, s].every(v => isFinite(v) && v > 0)) return null;
  const R: Regla[] = [], Dmax = zona === 'roja' ? 0 : Math.ceil(zona === 'azul' ? H / 3 : H / 2);
  R.push(zona === 'roja'
    ? { id: 'zona', txt: 'Zona del refuerzo', valor: 'roja', lim: 'no se permite penetrar', est: 'no', nota: 'Zona roja INVIOLABLE: no se puede penetrar.' }
    : { id: 'D', txt: `D ≤ ${zona === 'azul' ? 'H/3 (zona azul)' : 'H/2 (zona gris)'}`, valor: r1(D), lim: `≤ ${r1(Dmax)}`, est: ge(Dmax, D) ? 'ok' : 'no' });
  if (zona === 'azul') R.push({ id: 'estr', txt: 'Zona azul: avisar a Estructuras', valor: 'penetración en zona azul', lim: 'análisis por Estructuras', est: 'cond', nota: 'Zona azul: se puede tocar, pero hay que avisar a Estructuras para que analicen la penetración.' });
  R.push({ id: 'A', txt: 'A ≤ 2·D', valor: r1(A), lim: `≤ ${r1(2 * D)}`, est: ge(2 * D, A) ? 'ok' : 'no' });
  R.push({ id: 'dp', txt: 'dp ≥ A (separación entre penetraciones)', valor: r1(p.dp), lim: `≥ ${r1(A)}`, est: ge(p.dp, A) ? 'ok' : 'no' });
  const deMin = Math.max(s / 5, 75);
  R.push({ id: 'de', txt: 'de ≥ s/5 (mín. 75 mm) al longitudinal', valor: r1(p.de), lim: `≥ ${r1(deMin)}`,
    est: ge(p.de, deMin) ? 'ok' : ge(p.de, 60) ? 'cond' : 'no', nota: ge(p.de, deMin) ? undefined : ge(p.de, 60) ? 'de < s/5: se cierra el paso del longitudinal con corbata estanca (de mín. = 60 mm).' : 'Aun con corbata estanca, de mín. = 60 mm.' });
  R.push({ id: 'b', txt: 'b ≥ 15 % H (al ala)', valor: r1(p.b), lim: `≥ ${r1(0.15 * H)}`, est: ge(p.b, 0.15 * H) ? 'ok' : 'no' });
  R.push({ id: 'd', txt: 'd (dh) ≥ 0 al paso del longitudinal', valor: r1(p.d), lim: '≥ 0', est: p.d >= 0 ? 'ok' : p.d >= -30 ? 'cond' : 'no',
    nota: p.d >= 0 ? undefined : p.d >= -30 ? 'd < 0: se cierra el paso del longitudinal con corbata estanca (d mín. = −30 mm).' : 'd por debajo de −30 mm.' });
  const rBase = Math.max(D / 8, 25), rMin = p.comp === 'ninguna' ? rBase : Math.max(rBase, 0.2 * D);
  R.push({ id: 'r', txt: p.comp === 'ninguna' ? 'r ≥ D/8 (mín. 25 mm)' : 'r ≥ máx(D/8, 25 mm; 0,2·D de la figura de compensación)', valor: r1(p.r), lim: `≥ ${r1(rMin)}`, est: ge(p.r, rMin) ? 'ok' : 'no' });
  if (zona === 'azul' && p.comp === 'ninguna') R.push({ id: 'comp', txt: 'Zona azul: compensación tipo pletina', valor: 'sin compensación', lim: 'obligatoria', est: 'no', nota: 'Criterio conservador: en zona azul se exige compensación (pletina) además del análisis de Estructuras.' });
  let b1Min: number | null = null;
  if (p.comp !== 'ninguna') {
    const t1 = p.t1 ?? NaN, b1 = p.b1 ?? NaN, Sp = D * p.t, Sc = 0.25 * Sp;
    R.push({ id: 't1', txt: 't1 ≥ t (espesor del alma)', valor: r1(t1), lim: `≥ ${r1(p.t)}`, est: ge(t1, p.t) ? 'ok' : 'no' });
    if (t1 > 0) b1Min = Sc / t1;
    R.push({ id: 'Sc', txt: 'Sc = b1·t1 ≥ 0,25·Sp (Sp = D·t)', valor: r1(b1 * t1), lim: `≥ ${r1(Sc)}`, est: ge(b1 * t1, Sc) ? 'ok' : 'no', nota: b1Min != null ? `b1 mín. = ${r1(b1Min)} mm con t1 = ${r1(t1)} mm.` : undefined });
    if (p.comp === 'alternativa') { R.push({ id: 'pl', txt: 'Pletina mínima 60×6', valor: `${r1(b1)}×${r1(t1)}`, lim: '≥ 60×6', est: ge(b1, 60) && ge(t1, 6) ? 'ok' : 'no' }); }
  }
  return { reglas: R, est: estadoGlobal(R), Dmax, rMin, b1Min };
}

/** Valores que fija la norma para una penetración en un refuerzo primario. Cada valor se calcula en cuanto están sus datos (dp solo necesita A, b solo H…); `null` si faltan o no aplica. */
export function refuerzoMin(p: { H?: number; t?: number; s?: number; D?: number; A?: number; zona?: Zona | null; t1?: number }) {
  const pos = (v?: number) => (v != null && isFinite(v) && v > 0 ? v : null);
  const H = pos(p.H), t = pos(p.t), s = pos(p.s), D = pos(p.D), A = pos(p.A), zona = p.zona ?? null; // s = null: no hay longitudinales (no aplican de ni d)
  const t1 = pos(p.t1) ?? t, rBase = D != null ? Math.max(D / 8, 25) : null, Sc = D != null && t != null ? 0.25 * D * t : null;
  const R: Regla[] = [];
  if (zona === 'roja') R.push({ id: 'zona', txt: 'Zona roja', valor: 'inviolable', lim: 'no se puede penetrar', est: 'no' });
  if (A != null && D != null) R.push({ id: 'A', txt: 'A ≤ 2·D', valor: r1(A), lim: `≤ ${r1(2 * D)}`, est: ge(2 * D, A) ? 'ok' : 'no' });
  const Dmax = H != null && zona != null && zona !== 'roja' ? Math.ceil(zona === 'azul' ? H / 3 : H / 2) : null;
  if (Dmax != null && D != null) R.push({ id: 'Dmax', txt: zona === 'azul' ? 'D ≤ H/3 (zona azul)' : 'D ≤ H/2 (zona gris)', valor: r1(D), lim: `≤ ${r1(Dmax)}`, est: ge(Dmax, D) ? 'ok' : 'no' });
  const completo = zona != null && A != null && D != null, est: Estado | null = !completo ? null : estadoGlobal(R) === 'no' ? 'no' : zona === 'azul' ? 'cond' : 'ok';
  return {
    reglas: R, est, zona, pletina: zona == null ? null : zona === 'azul' ? 'obligatoria' as const : 'opcional' as const,
    dpMin: A, deMin: s != null ? Math.max(s / 5, 75) : null, deMinCorbata: 60, bMin: H != null ? 0.15 * H : null, dMin: s != null ? 0 : null, dMinCorbata: -30, conLongitudinales: s != null,
    rMin: rBase, rMinPletina: rBase != null && D != null ? Math.max(rBase, 0.2 * D) : null, t1, Sc, b1Min: Sc != null && t1 != null ? Sc / t1 : null,
    Dmax, D1Rec: H != null && D != null ? H - 0.15 * H - D : null, A2D: D != null ? 2 * D : null,
  };
}

/** Separación entre penetraciones contiguas (1–3) de un mismo refuerzo: distancia libre entre bordes = (Xi+1 − Xi) − (Ai + Ai+1)/2 ≥ dpi = Ai. */
export function separacionPenetraciones(p: { A?: number | null; X?: number | null }[]): Regla[] {
  const R: Regla[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i], b = p[i + 1]; if (!a.A || !b.A || a.X == null || b.X == null) continue;
    if (b.X <= a.X) { R.push({ id: `ord${i + 1}`, txt: `X${i + 2} > X${i + 1} (orden de las penetraciones)`, valor: `X${i + 2} = ${r1(b.X)}`, lim: `> ${r1(a.X)}`, est: 'no' }); continue; }
    const libre = (b.X - a.X) - (a.A + b.A) / 2;
    R.push({ id: `dp${i + 1}`, txt: `Distancia libre entre penetraciones ${i + 1} y ${i + 2} ≥ dp${i + 1} = A${i + 1}`, valor: r1(libre), lim: `≥ ${r1(a.A)}`, est: ge(libre, a.A) ? 'ok' : 'no' });
  }
  return R;
}

// ───────────────────────── Taladros ─────────────────────────
export type ElemT = 'ala' | 'marco';
export interface TalIn { elem: ElemT; dia: number; canto: number; soldadura?: number; alma?: number; refuerzo?: number; rayada: boolean }
export function taladro(p: TalIn): { reglas: Regla[]; est: Estado } | null {
  if (!(p.dia > 0)) return null;
  const R: Regla[] = [], ala = p.elem === 'ala', cMin = Math.max(p.dia, 10);
  R.push({ id: 'canto', txt: 'Distancia al canto ≥ Ø del taladro (mín. 10 mm)', valor: r1(p.canto), lim: `≥ ${r1(cMin)}`, est: ge(p.canto, cMin) ? 'ok' : 'no' });
  const sol = ala ? 20 : 25;
  if (p.soldadura != null) R.push({ id: 'sol', txt: `Distancia a un cordón de soldadura ≥ ${sol} mm`, valor: r1(p.soldadura), lim: `≥ ${sol}`, est: ge(p.soldadura, sol) ? 'ok' : 'no' });
  if (ala && p.alma != null) R.push({ id: 'alma', txt: 'Distancia al alma ≥ 20 mm', valor: r1(p.alma), lim: '≥ 20', est: ge(p.alma, 20) ? 'ok' : 'no' });
  if (p.refuerzo != null) { const m = ala ? 20 : 30; R.push({ id: 'ref', txt: `Distancia a un refuerzo ≥ ${m} mm`, valor: r1(p.refuerzo), lim: `≥ ${m}`, est: ge(p.refuerzo, m) ? 'ok' : 'no' }); }
  if (p.rayada) R.push({ id: 'ray', txt: 'En zona rayada: broca máx. 8 mm', valor: r1(p.dia), lim: '≤ 8', est: p.dia <= 8 ? 'ok' : 'no' });
  return { reglas: R, est: estadoGlobal(R) };
}

// ───────────────────────── Mamparos, cubiertas y forro ─────────────────────────
export function mamparoGeneral(p: { D1: number; D2?: number; borde?: number; refuerzo?: number; dp?: number; puntal?: number }): { reglas: Regla[]; est: Estado } | null {
  if (!(p.D1 > 0)) return null;
  const R: Regla[] = [], Dm = Math.max(p.D1, p.D2 ?? 0);
  if (p.borde != null) R.push({ id: 'borde', txt: 'Distancia al borde (forro, cubierta o mamparo) ≥ 150 mm', valor: r1(p.borde), lim: '≥ 150', est: ge(p.borde, 150) ? 'ok' : 'no' });
  if (p.refuerzo != null) R.push({ id: 'ref', txt: 'Distancia al refuerzo ≥ 50 mm (a cada lado)', valor: r1(p.refuerzo), lim: '≥ 50', est: ge(p.refuerzo, 50) ? 'ok' : 'no' });
  if (p.dp != null) R.push({ id: 'dp', txt: 'dp ≥ D (entre dos penetraciones, D la mayor)', valor: r1(p.dp), lim: `≥ ${r1(Dm)}`, est: ge(p.dp, Dm) ? 'ok' : 'no' });
  if (p.puntal != null) R.push({ id: 'pun', txt: 'Distancia al puntal ≥ 200 mm', valor: r1(p.puntal), lim: '≥ 200', est: ge(p.puntal, 200) ? 'ok' : 'no' });
  return { reglas: R, est: estadoGlobal(R) };
}
/** Puertas y accesos: L = 150, P = 300 hasta 800×2000; L = 250, P = 500 por encima. */
export function puertaZonas(B: number, H: number): { L: number; P: number; grande: boolean } | null {
  if (!(B > 0 && H > 0)) return null;
  const grande = B > 800 || H > 2000;
  return grande ? { L: 250, P: 500, grande } : { L: 150, P: 300, grande };
}
/** Empotramiento de refuerzos primarios en mamparos: tramos L/20, L/10 y L2/10. */
export function empotramiento(L: number, L2?: number): { l20: number; l10: number; l210: number | null } | null {
  if (!(L > 0)) return null;
  return { l20: L / 20, l10: L / 10, l210: L2 != null && L2 > 0 ? L2 / 10 : null };
}
/** Orificios de grandes dimensiones B×H: zona según H/B y distancias B/4, B/8, B/2. */
export function orificioGrande(B: number, H: number): { zona: 'baja' | 'dos' | 'uno'; b2: number; b4: number; b8: number } | null {
  if (!(B > 0 && H > 0)) return null;
  return { zona: H <= B / 2 ? 'baja' : H < B ? 'dos' : 'uno', b2: B / 2, b4: B / 4, b8: B / 8 };
}

// ───────────────────────── Uniones de planchas ─────────────────────────
export interface UnionOut { zona: 1 | 2 | 3; est: Estado; txt: string }
/** dist = distancia libre del borde del paso a la unión soldada (≤ 0 si la cruza). Franja de 40 mm: se autoriza si σ VON MISES < 120 MPa o el tubo soldado tiene t ≥ 6 mm. */
export function unionPlanchas(p: { dist: number; sigma?: number; tubo?: number }): UnionOut | null {
  if (!isFinite(p.dist)) return null;
  if (p.dist > 40) return { zona: 1, est: 'ok', txt: 'Zona 1: fuera de la franja de 40 mm, sin restricción.' };
  if (p.dist <= 0) return { zona: 3, est: 'no', txt: 'Zona 3: el paso toca o cruza la unión; no se permite (supuesto: la norma no escribe la nota de esta zona).' };
  const ok = (p.sigma != null && p.sigma < 120) || (p.tubo != null && p.tubo >= 6);
  return ok ? { zona: 2, est: 'ok', txt: 'Zona 2 (franja de 40 mm): autorizada (σ VON MISES < 120 MPa o tubo soldado ≥ 6 mm).' }
    : { zona: 2, est: 'no', txt: 'Zona 2 (franja de 40 mm): solo se autoriza si σ VON MISES < 120 MPa o el tubo soldado tiene t ≥ 6 mm.' };
}

/** Tres tamaños alternativos (A × h) entre el tamaño actual (recortado a la norma) y el máximo: h = Dmax (H/3 azul, H/2 gris, redondeado arriba) y A = 2·h.
 *  Salen el máximo y dos intermedios (1/3 y 2/3 del recorrido); cambian al modificar A o h. Si el actual ya es el máximo (o no hay valores), se usan A = 2·h, 1,75·h y 1,5·h.
 *  Zona roja: inviolable, sin alternativas. */
export function alternativasPenetracion(p: { H: number; zona: Zona | null | undefined; A?: number; h?: number; /** forma: R rectangular, O oval, C circular (A = h = Ø) */ tipo?: 'R' | 'O' | 'C'; /** hueco mínimo para que el ducto quepa: A = ancho + 2t − 2e, h = alto + 2t − 2e */ ducto?: { A: number; h: number } }): { A: number; h: number; nombre: string; fuera?: boolean }[] {
  const { H, zona } = p;
  if (!(H > 0) || !zona || zona === 'roja') return [];
  const hM = Math.ceil((zona === 'azul' ? H / 3 : H / 2) - 1e-9), aM = 2 * hM, e = 1e-9;
  if (p.tipo === 'C') { // circular: una sola medida (Ø = A = h), de lo que deja pasar el ducto (o de la actual) al máximo de la zona
    const sal: { A: number; h: number; nombre: string; fuera?: boolean }[] = [], vistas = new Set<string>();
    const mkC = (d: number, nombre: string, fuera = false) => { if (d >= 1 && !vistas.has(String(d))) { vistas.add(String(d)); sal.push({ A: d, h: d, nombre, ...(fuera ? { fuera } : {}) }); } };
    if (p.ducto && p.ducto.A > 0) {
      const d0 = Math.ceil(Math.max(p.ducto.A, p.ducto.h || 0) - e);
      if (d0 > hM) { mkC(d0, `Mínimo para el ducto: supera el máximo de la zona ${zona} (Ø ${hM})`, true); mkC(hM, 'Máximo de la norma (el ducto no cabe)', true); return sal; }
      mkC(d0, 'Ajustado al ducto'); mkC(Math.ceil(d0 + (hM - d0) * 0.5 - e), 'Con holgura'); mkC(hM, 'Máximo de la norma');
      return sal;
    }
    const c0 = Math.min(Math.max(p.h || p.A || 0, 0), hM);
    if (c0 > 0) { mkC(hM, 'Máximo de la norma'); mkC(Math.ceil(c0 + (hM - c0) * 2 / 3 - e), 'Intermedio alto'); mkC(Math.ceil(c0 + (hM - c0) / 3 - e), 'Intermedio bajo'); }
    mkC(hM, 'Máximo de la norma'); mkC(Math.ceil(hM * 0.85 - e), 'Ø = 85 % del máximo'); mkC(Math.ceil(hM * 0.7 - e), 'Ø = 70 % del máximo');
    return sal.slice(0, 3);
  }
  if (p.ducto && p.ducto.A > 0 && p.ducto.h > 0) { // se parte del ducto: del hueco justo que lo deja pasar al máximo de la norma
    const A0 = Math.ceil(p.ducto.A - e), h0 = Math.max(Math.ceil(p.ducto.h - e), Math.ceil(A0 / 2 - e));
    if (h0 > hM || A0 > aM) return [{ A: A0, h: h0, nombre: `Mínimo para el ducto: supera el máximo de la zona ${zona} (${aM} × ${hM})`, fuera: true }, { A: aM, h: hM, nombre: 'Máximo de la norma (el ducto no cabe)', fuera: true }];
    const t = (f: number, nombre: string) => { const h = Math.ceil(h0 + (hM - h0) * f - e), A = Math.min(Math.max(Math.ceil(A0 + (aM - A0) * f - e), A0), 2 * h); return { A, h, nombre }; };
    const vistas = new Set<string>(), out: { A: number; h: number; nombre: string }[] = [];
    for (const a of [t(0, 'Ajustado al ducto'), t(0.5, 'Con holgura'), t(1, 'Máximo (A = 2·h)')]) { const k = `${a.A}x${a.h}`; if (!vistas.has(k)) { vistas.add(k); out.push(a); } }
    return out;
  }
  const h0 = Math.min(Math.max(p.h ?? 0, 0), hM), a0 = Math.min(Math.max(p.A ?? 0, 0), aM, 2 * h0 || aM);
  const mk = (f: number, nombre: string) => { const h = Math.ceil(h0 + (hM - h0) * f - e), A = Math.min(Math.floor(a0 + (aM - a0) * f + e), 2 * h); return { A, h, nombre }; };
  const base = [mk(1, 'Máximo (A = 2·h)'), mk(2 / 3, 'Intermedio alto'), mk(1 / 3, 'Intermedio bajo')];
  const relleno = [{ A: aM, h: hM, nombre: 'Máximo (A = 2·h)' }, { A: Math.floor(1.75 * hM + e), h: hM, nombre: 'A = 1,75·h' }, { A: Math.floor(1.5 * hM + e), h: hM, nombre: 'A = 1,5·h' }];
  const vistas = new Set<string>(), out: { A: number; h: number; nombre: string }[] = [];
  for (const a of (p.A ?? 0) > 0 && (p.h ?? 0) > 0 ? [...base, ...relleno] : relleno) { const k = `${a.A}x${a.h}`; if (a.A >= 1 && a.h >= 1 && !vistas.has(k) && out.length < 3) { vistas.add(k); out.push(a); } }
  return out;
}

type PenXA = { A: number; X: number };
const sinFallo = (p: PenXA[]) => separacionPenetraciones(p).every(r => r.est !== 'no');
/** X válida más cercana a la actual para la penetración i: dentro de la clara, fuera de zona roja y cumpliendo orden y separación con las demás. null si no hay. */
export function proponerX(pens: PenXA[], i: number, L: number, tr: Tramo[] | null): number | null {
  const a = pens[i]; if (!(L > 0) || !a || !(a.A > 0)) return null;
  const ok = (X: number) => X - a.A / 2 >= -1e-9 && X + a.A / 2 <= L + 1e-9 && (!tr || zonaPenetracion(tr, X, a.A) !== 'roja') && sinFallo(pens.map((p, k) => (k === i ? { A: p.A, X } : p)));
  const x0 = Math.round(a.X);
  for (let d = 0; d <= Math.ceil(L); d++) { if (ok(x0 + d)) return x0 + d; if (d > 0 && ok(x0 - d)) return x0 - d; }
  return null;
}
/** ¿Puede la penetración i tener ancho A manteniendo separación con las vecinas y sin tocar zona roja? */
export function anchoCompatible(pens: PenXA[], i: number, A: number, tr: Tramo[] | null): { ok: boolean; motivo?: string } {
  const a = pens[i]; if (!a) return { ok: true };
  if (tr && zonaPenetracion(tr, a.X, A) === 'roja') return { ok: false, motivo: 'toca la zona roja' };
  const r = separacionPenetraciones(pens.map((p, k) => (k === i ? { A, X: p.X } : p))).find(x => { const k = parseInt(x.id.replace(/\D/g, '')); return x.est === 'no' && (k - 1 === i || k === i); });
  return r ? { ok: false, motivo: `incumple la separación (${r.id.startsWith('dp') ? 'dp' + r.id.slice(2) : 'orden'})` } : { ok: true };
}

export type ResGris = { ok: true; X: number[] } | { ok: false; falta: number; caben: number };
/** Coloca las penetraciones (en orden) dentro de la(s) zona(s) gris con las A actuales, sin modificarlas: la distancia libre entre vecinas es exactamente dp = A de la izquierda.
 *  Cada grupo se desplaza lo mínimo posible respecto a las X actuales (X0). Si no caben, informa de cuántas caben y cuánto falta. */
export function colocarEnGris(A: number[], tr: Tramo[] | null, X0?: (number | null)[]): ResGris {
  const gris = (tr ?? []).filter(t => t.zona === 'gris').map(t => ({ a: Math.floor(t.x0) + 1, b: Math.ceil(t.x1) - 1 })).filter(t => t.b > t.a), n = A.length; // el borde del anillo no puede coincidir con la línea de cota de la zona: al menos 1 mm dentro
  if (!n || !gris.length || A.some(a => !(a > 0))) return { ok: false, falta: 0, caben: 0 };
  let mejor: { X: number[]; coste: number } | null = null;
  const asig: number[] = [];
  const evalua = () => {
    const X: number[] = Array(n).fill(0);
    for (let g = 0; g < gris.length; g++) {
      const idx = asig.map((v, i) => (v === g ? i : -1)).filter(i => i >= 0); if (!idx.length) continue;
      const off: number[] = []; let pos = 0; idx.forEach(i => { off.push(pos + A[i] / 2); pos += A[i] + A[i]; });
      const S = pos - A[idx[idx.length - 1]]; if (gris[g].b - gris[g].a < S - 1e-9) return;
      const obj = idx.map((i, k) => (X0 && X0[i] != null ? (X0[i] as number) - off[k] : NaN)).filter(v => !Number.isNaN(v)).sort((u, v) => u - v);
      const ideal = obj.length ? obj[Math.floor((obj.length - 1) / 2)] : gris[g].a + Math.floor((gris[g].b - gris[g].a - S) / 2);
      const ini = Math.round(Math.min(Math.max(ideal, gris[g].a), gris[g].b - S));
      idx.forEach((i, k) => { X[i] = ini + off[k]; });
    }
    if (!separacionPenetraciones(A.map((a, i) => ({ A: a, X: X[i] }))).every(r => r.est !== 'no')) return;
    const coste = X0 ? X.reduce((s, x, i) => s + Math.abs(x - (X0[i] ?? x)), 0) : 0;
    if (!mejor || coste < mejor.coste) mejor = { X, coste };
  };
  const rec = (i: number, minG: number) => { if (i === n) { evalua(); return; } for (let g = minG; g < gris.length; g++) { asig[i] = g; rec(i + 1, g); } };
  rec(0, 0);
  if (mejor) return { ok: true, X: (mejor as { X: number[] }).X };
  const total = A.reduce((s, a, i) => s + a + (i < n - 1 ? a : 0), 0), mayor = Math.max(...gris.map(g => g.b - g.a));
  let caben = 0, acum = 0; for (let i = 0; i < n; i++) { acum += A[i] + (i > 0 ? A[i - 1] : 0); if (acum <= mayor) caben = i + 1; else break; }
  return { ok: false, falta: gris.length === 1 ? Math.max(0, Math.round(total - mayor)) : 0, caben };
}

// ───────────────────────── Propuesta de solución (h, A, X, b) ─────────────────────────
export interface PropPen { i: number; X0: number | null; A0: number; h0: number; X: number | null; A: number; h: number; zona: Zona | null; b: number; D1: number; cambios: string[]; ok: boolean; motivo?: string }
/** Para cada penetración propone la combinación más cercana a la actual que cumple: X fuera de zona roja y con la separación dp, h ≤ H/3 (azul) o H/2 (gris),
 *  A ≤ 2·h (se sube h si cabe en su tope y, si no, se reduce A), b = 15 % H y D₁ = H − (b + h) ≥ b. No toca nada que ya cumpla. */
export function proponerSolucion(p: { H: number; L: number; tr: Tramo[] | null; pens: { A: number; h: number; X: number | null }[] }): PropPen[] {
  const { H, L, tr } = p, r1 = (v: number) => Math.round(v * 10) / 10, b = r1(0.15 * H), pens = p.pens.map(q => ({ A: q.A, h: q.h, X: q.X ?? L / 2 }));
  return pens.map((q0, i) => {
    const cambios: string[] = [], q = pens[i]; let A = q.A, h = q.h, X = q.X;
    for (let it = 0; it < 4; it++) {
      const z = tr && A > 0 ? zonaPenetracion(tr, X, A) : null;
      if (z === 'roja') { const nx = proponerX(pens.map((o, k) => (k === i ? { A, X } : { A: o.A, X: o.X })), i, L, tr); if (nx != null) X = nx; }
      const z2 = tr && A > 0 ? zonaPenetracion(tr, X, A) : null, hMax = Math.floor((z2 === 'azul' ? H / 3 : H / 2) + 1e-9);
      if (h > hMax) h = hMax;
      if (A > 2 * h + 1e-9) { if (Math.ceil(A / 2 - 1e-9) <= hMax) h = Math.ceil(A / 2 - 1e-9); else A = Math.floor(2 * h + 1e-9); }
      q.A = A; q.h = h; q.X = X;
    }
    const zona = tr && A > 0 ? zonaPenetracion(tr, X, A) : null, D1 = r1(H - b - h);
    if (Math.abs(X - (p.pens[i].X ?? L / 2)) > 1e-9 && p.pens[i].X != null) cambios.push(`X ${r1(p.pens[i].X!)} → ${r1(X)}`);
    if (p.pens[i].X == null) cambios.push(`X = ${r1(X)}`);
    if (Math.abs(A - p.pens[i].A) > 1e-9) cambios.push(`A ${r1(p.pens[i].A)} → ${r1(A)}`);
    if (Math.abs(h - p.pens[i].h) > 1e-9) cambios.push(`h ${r1(p.pens[i].h)} → ${r1(h)}`);
    const sep = separacionPenetraciones(pens.map(o => ({ A: o.A, X: o.X }))).some(r => r.est === 'no');
    const motivo = zona === 'roja' ? 'no hay posición X fuera de zona roja' : sep ? 'no se puede mantener la separación dp con las vecinas' : D1 + 1e-9 < b ? `D₁ = ${D1} < b = ${b}` : !(h > 0 && A > 0) ? 'faltan datos' : undefined;
    return { i, X0: p.pens[i].X, A0: p.pens[i].A, h0: p.pens[i].h, X, A, h, zona, b, D1, cambios, ok: !motivo, motivo };
  });
}
