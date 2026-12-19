// Herramientas de dibujo de obstáculos: convierten los puntos que da el usuario (osnap) en obstáculos del trazado.
import { envolventeGirada, type CajaGirada, type Obstaculo3d, type V3 } from './obstaculos3d';

export type Herr = 'zonaMant' | 'zonaMont' | 'plancha' | 'planchaInc' | 'cenefa' | 'refuerzo' | 'perfil' | 'tuberia' | 'bandeja' | 'ducto' | 'equipo';
export const ACEROS = ['AH36', 'DH36'] as const;
export interface ParamsObst {
  material: string; atravesable: boolean; fuego: boolean; nombre: string;
  /** plancha / cenefa: espesor (mm) */ esp: number;
  /** refuerzo: alma (plancha vertical) alto × espesor, y ala (perfil a 90°) ancho × espesor · perfil: ancho × espesor */ almaH: number; almaE: number; alaW: number; alaE: number;
  /** tubería: Ø y aislante · bandeja / ducto: ancho × alto */ d: number; ais: number; ancho: number; alto: number;
}
export const PARAMS_DEF: ParamsObst = { material: 'AH36', atravesable: true, fuego: false, nombre: '', esp: 10, almaH: 200, almaE: 8, alaW: 100, alaE: 10, d: 100, ais: 0, ancho: 300, alto: 60 };
/** Puntos que necesita cada herramienta: 2 (fijo) o 0 (poligonal: se termina a mano) */
export const PUNTOS: Record<Herr, number> = { zonaMant: 2, zonaMont: 2, plancha: 2, planchaInc: 3, cenefa: 2, refuerzo: 2, perfil: 2, equipo: 2, tuberia: 0, bandeja: 0, ducto: 0 };
export const NOM_HERR: Record<Herr, string> = { zonaMant: 'Zona de mantenimiento', zonaMont: 'Zona de montaje', plancha: 'Plancha / cubierta', planchaInc: 'Plancha inclinada (3 puntos)', cenefa: 'Cenefa', refuerzo: 'Refuerzo (alma + ala)', perfil: 'Perfil', tuberia: 'Tubería', bandeja: 'Bandeja eléctrica', ducto: 'Otro ducto', equipo: 'Equipo' };

const caja = (lo: V3, hi: V3): { a: V3; b: V3 } => ({ a: [Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1]), Math.min(lo[2], hi[2])], b: [Math.max(lo[0], hi[0]), Math.max(lo[1], hi[1]), Math.max(lo[2], hi[2])] });
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Eje dominante del segmento (0 X, 1 Y, 2 Z) y si es oblicuo (otro eje con más del 5 % de la longitud) */
export function ejeSeg(a: V3, b: V3): { e: 0 | 1 | 2; oblicuo: boolean } { const d = sub(b, a).map(Math.abs), L = Math.hypot(d[0], d[1], d[2]) || 1, e = (d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2) as 0 | 1 | 2; return { e, oblicuo: d.some((x, i) => i !== e && x / L > 0.05) }; }
/** Caja de una pieza alargada que va de a a b con sección w (horizontal) × h (vertical, Z), centrada en el eje. Si es oblicua, es la caja envolvente. */
function barra(a: V3, b: V3, w: number, h: number): { a: V3; b: V3; inclinado: boolean; or?: CajaGirada } {
  const { e, oblicuo } = ejeSeg(a, b), lo: V3 = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], hi: V3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
  if (oblicuo) { // caja girada: eje a→b, ancho horizontal (u × Z; si es casi vertical, X) y alto en el tercer eje
    const d = sub(b, a), L = Math.hypot(d[0], d[1], d[2]), u: V3 = [d[0] / L, d[1] / L, d[2] / L]; let ww: V3 = [u[1], -u[0], 0]; const l = Math.hypot(ww[0], ww[1]); ww = l < 0.05 ? [1, 0, 0] : [ww[0] / l, ww[1] / l, 0];
    const or: CajaGirada = { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], u, w: ww, L, W: w, H: h }, env = envolventeGirada(or); return { ...env, inclinado: true, or };
  }
  const ex: V3 = [0, 0, 0]; if (e === 0) { ex[1] = w / 2; ex[2] = h / 2; } else if (e === 1) { ex[0] = w / 2; ex[2] = h / 2; } else { ex[0] = w / 2; ex[1] = h / 2; }
  return { ...caja([lo[0] - ex[0], lo[1] - ex[1], lo[2] - ex[2]], [hi[0] + ex[0], hi[1] + ex[1], hi[2] + ex[2]]), inclinado: false };
}
let _n = 0; const nuevoId = () => `o${Date.now().toString(36)}${(_n++).toString(36)}`;

/** Obstáculos que genera una herramienta con sus puntos. Todos los de un mismo dibujo comparten `grupo`. */
export function generaObstaculos(h: Herr, pts: V3[], p: ParamsObst, existentes = 0): Obstaculo3d[] {
  const grupo = nuevoId(), base = (tipo: Obstaculo3d['tipo'], nom: string, x: Partial<Obstaculo3d>): Obstaculo3d => ({ id: nuevoId(), grupo, tipo, nombre: nom, forma: 'caja', a: [0, 0, 0], b: [0, 0, 0], atravesable: false, ...x });
  const nom = (def: string) => p.nombre.trim() || `${def} ${existentes + 1}`, acero = p.material, fu = p.fuego || undefined;
  if (pts.length < 2) return [];
  const [A, B] = pts;
  if (h === 'zonaMant' || h === 'zonaMont') { // paralelepípedo entre dos esquinas opuestas: se puede tocar, no atravesar
    const c = caja(A, B); if (c.b.some((x, i) => x - c.a[i] < 1)) return [];
    return [base(h === 'zonaMant' ? 'mantenimiento' : 'montaje', nom(h === 'zonaMant' ? 'Zona de mantenimiento' : 'Zona de montaje'), { a: c.a, b: c.b })];
  }
  if (h === 'plancha' || h === 'cenefa') { // 2 esquinas opuestas sobre un plano; el espesor se aplica al eje en que está más plana
    const d = sub(B, A).map(Math.abs), k = (d[0] <= d[1] && d[0] <= d[2] ? 0 : d[1] <= d[2] ? 1 : 2), c = caja(A, B), lo = [...c.a] as V3, hi = [...c.b] as V3, m = (A[k] + B[k]) / 2; lo[k] = m - p.esp / 2; hi[k] = m + p.esp / 2;
    return [base(h === 'cenefa' ? 'cenefa' : 'estructura', nom(h === 'cenefa' ? 'Cenefa' : 'Plancha'), { a: lo, b: hi, material: h === 'cenefa' ? 'Aluminio' : acero, atravesable: p.atravesable, fuego: fu })];
  }
  if (h === 'planchaInc') { // arista A–B y un tercer punto C que da el plano y el ancho (distancia de C a la arista)
    if (pts.length < 3) return [];
    const d = sub(B, A), L = Math.hypot(d[0], d[1], d[2]), u: V3 = [d[0] / L, d[1] / L, d[2] / L], v = sub(pts[2], A), k = v[0] * u[0] + v[1] * u[1] + v[2] * u[2], pe: V3 = [v[0] - k * u[0], v[1] - k * u[1], v[2] - k * u[2]], W = Math.hypot(...pe);
    if (L < 1 || W < 1) return [];
    const w: V3 = [pe[0] / W, pe[1] / W, pe[2] / W], or: CajaGirada = { c: [A[0] + u[0] * L / 2 + w[0] * W / 2, A[1] + u[1] * L / 2 + w[1] * W / 2, A[2] + u[2] * L / 2 + w[2] * W / 2], u, w, L, W, H: p.esp }, env = envolventeGirada(or);
    return [base('estructura', nom('Plancha inclinada'), { a: env.a, b: env.b, or, material: acero, atravesable: p.atravesable, fuego: fu, inclinado: true })];
  }
  if (h === 'perfil') { const r = barra(A, B, p.alaW, p.alaE); return [base('refuerzo', nom('Perfil'), { a: r.a, b: r.b, or: r.or, material: acero, atravesable: false, fuego: fu, inclinado: r.inclinado || undefined })]; }
  if (h === 'refuerzo') { // alma: plancha vertical que cuelga bajo la línea; ala: perfil a 90° debajo del alma
    const { e } = ejeSeg(A, B); if (e === 2) { const r = barra(A, B, p.alaW, p.alaE); return [base('refuerzo', nom('Refuerzo'), { a: r.a, b: r.b, material: acero, fuego: fu })]; }
    const alma = barra(A, B, p.almaE, p.almaH), ala = barra(A, B, p.alaW, p.alaE), z = Math.max(A[2], B[2]); // la línea dibujada es el borde superior del alma
    const a1 = alma.a[2], b1 = alma.b[2], hh = p.almaH; void a1; void b1;
    const al = { a: [alma.a[0], alma.a[1], Math.min(A[2], B[2]) - hh] as V3, b: [alma.b[0], alma.b[1], z] as V3 };
    const af = { a: [ala.a[0], ala.a[1], Math.min(A[2], B[2]) - hh - p.alaE] as V3, b: [ala.b[0], ala.b[1], Math.min(A[2], B[2]) - hh] as V3 };
    return [base('refuerzo', nom('Refuerzo') + ' (alma)', { ...al, material: acero, fuego: fu }), base('refuerzo', nom('Refuerzo') + ' (ala)', { ...af, material: acero, fuego: fu })];
  }
  if (h === 'equipo') { const c = caja(A, B); return [base('equipo', nom('Equipo'), { a: c.a, b: c.b })]; }
  const out: Obstaculo3d[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1]; if (Math.hypot(...sub(b, a)) < 1) continue; const suf = pts.length > 2 ? ` (tramo ${i + 1})` : '';
    if (h === 'tuberia') out.push(base('tuberia', nom('Tubería') + suf, { forma: 'cilindro', a, b, d: p.d, ais: p.ais || undefined }));
    else { const r = barra(a, b, p.ancho, p.alto); out.push(base(h === 'bandeja' ? 'bandeja' : 'ducto', nom(h === 'bandeja' ? 'Bandeja' : 'Ducto') + suf, { a: r.a, b: r.b, or: r.or, inclinado: r.inclinado || undefined })); }
  }
  return out;
}
/** Copias de un dibujo: n copias separadas `paso` mm en la dirección `dir` (refuerzos cada X mm, bandejas paralelas…). */
export function copiaGrupo(obst: Obstaculo3d[], grupo: string, n: number, paso: number, dir: V3): Obstaculo3d[] {
  const src = obst.filter(o => o.grupo === grupo), out: Obstaculo3d[] = [];
  for (let k = 1; k <= n; k++) { const g = nuevoId(), off: V3 = [dir[0] * paso * k, dir[1] * paso * k, dir[2] * paso * k]; for (const o of src) out.push({ ...o, id: nuevoId(), grupo: g, a: [o.a[0] + off[0], o.a[1] + off[1], o.a[2] + off[2]], b: [o.b[0] + off[0], o.b[1] + off[1], o.b[2] + off[2]] }); }
  return out;
}

// ───────── Agarres: editar un obstáculo ya dibujado ─────────
export interface Agarre { id: 'a' | 'b' | 'c'; p: V3; nombre: string }
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/** Extremos del eje de un obstáculo (cilindro, caja girada) o esquinas opuestas (caja) */
function extremos(o: Obstaculo3d): [V3, V3] { if (o.or) { const r = o.or; return [[r.c[0] - r.u[0] * r.L / 2, r.c[1] - r.u[1] * r.L / 2, r.c[2] - r.u[2] * r.L / 2], [r.c[0] + r.u[0] * r.L / 2, r.c[1] + r.u[1] * r.L / 2, r.c[2] + r.u[2] * r.L / 2]]; } return [o.a, o.b]; }
/** Agarres: los dos extremos y el centro (el centro mueve todo el elemento) */
export function gripsDe(o: Obstaculo3d): Agarre[] { const [a, b] = extremos(o), cen = o.or ? o.or.c : mid(o.a, o.b), caja = o.forma === 'caja' && !o.or; return [{ id: 'a', p: a, nombre: caja ? 'esquina A' : 'extremo A' }, { id: 'b', p: b, nombre: caja ? 'esquina B' : 'extremo B' }, { id: 'c', p: cen, nombre: 'centro (mueve todo)' }]; }
/** Agarre más cercano a un punto */
export function gripCercano(o: Obstaculo3d, p: V3): Agarre { const g = gripsDe(o); return g.reduce((m, x) => (Math.hypot(...sub(x.p, p)) < Math.hypot(...sub(m.p, p)) ? x : m)); }
/** Traslada todo el obstáculo */
export function trasladaObst(o: Obstaculo3d, d: V3): Obstaculo3d {
  const mv = (p: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
  return { ...o, a: mv(o.a), b: mv(o.b), or: o.or ? { ...o.or, c: mv(o.or.c) } : undefined };
}
/** Mueve un agarre a un punto nuevo: el centro traslada; un extremo estira (la caja girada recalcula su eje y vuelve a caja recta si queda alineada) */
export function muevePunto(o: Obstaculo3d, id: Agarre['id'], dest: V3): Obstaculo3d {
  const g = gripsDe(o); if (id === 'c') return trasladaObst(o, sub(dest, g[2].p));
  if (o.forma === 'cilindro') return { ...o, ...(id === 'a' ? { a: dest } : { b: dest }) };
  if (o.or) { const [e0, e1] = extremos(o), n = id === 'a' ? barra(dest, e1, o.or.W, o.or.H) : barra(e0, dest, o.or.W, o.or.H); return { ...o, a: n.a, b: n.b, or: n.or, inclinado: n.inclinado || undefined }; }
  const c = caja(id === 'a' ? dest : o.a, id === 'b' ? dest : o.b); return { ...o, a: c.a, b: c.b };
}

/** Zona de mantenimiento o montaje alrededor de un tramo o componente: `detras` mm antes de su inicio, `delante` mm después de su final y `lat` mm por los cuatro lados transversales.
 *  Con `sigue` la zona queda anclada al elemento y se traslada con él. */
export function zonaAlrededor(t: { uid: string; p0: V3; p1: V3; v: V3; forma: string; d: number; a: number; h: number; ais?: number }, tipo: 'mantenimiento' | 'montaje', o: { detras: number; delante: number; lat: number; sigue: boolean; nombre?: string }, n = 0): Obstaculo3d | null {
  const L = Math.hypot(t.p1[0] - t.p0[0], t.p1[1] - t.p0[1], t.p1[2] - t.p0[2]); if (L < 1) return null;
  const rd = (t.forma === 'circ' ? t.d / 2 : Math.max(t.a, t.h) / 2) + (t.ais ?? 0), e = ejeSeg(t.p0, t.p1).e, lo: V3 = [0, 0, 0], hi: V3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const a = Math.min(t.p0[k], t.p1[k]), b = Math.max(t.p0[k], t.p1[k]); if (k === e) { const sg = t.p1[k] >= t.p0[k] ? 1 : -1; lo[k] = sg > 0 ? a - o.detras : a - o.delante; hi[k] = sg > 0 ? b + o.delante : b + o.detras; } else { lo[k] = a - rd - o.lat; hi[k] = b + rd + o.lat; } }
  const nm = o.nombre?.trim() || `${tipo === 'montaje' ? 'Zona de montaje' : 'Zona de mantenimiento'} ${n + 1}`;
  return { id: nuevoId(), grupo: nuevoId(), tipo, nombre: nm, forma: 'caja', a: lo, b: hi, atravesable: false, ancla: o.sigue ? { uid: t.uid, p0: [...t.p0] as V3 } : undefined };
}
/** Traslada las zonas ancladas según el movimiento de su elemento (traslación del inicio). Devuelve la misma lista si nada cambió. */
export function sigueAncla(obst: Obstaculo3d[], lay: Map<string, { p0: V3 }>): Obstaculo3d[] {
  let cambio = false; const out = obst.map(o => { if (!o.ancla) return o; const t = lay.get(o.ancla.uid); if (!t) return o; const d = sub(t.p0 as V3, o.ancla.p0); if (Math.hypot(...d) < 0.5) return o; cambio = true; return { ...trasladaObst(o, d), ancla: { uid: o.ancla.uid, p0: [...t.p0] as V3 } }; });
  return cambio ? out : obst;
}
