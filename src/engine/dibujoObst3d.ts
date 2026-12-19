// Herramientas de dibujo de obstáculos: convierten los puntos que da el usuario (osnap) en obstáculos del trazado.
import type { Obstaculo3d, V3 } from './obstaculos3d';

export type Herr = 'plancha' | 'cenefa' | 'refuerzo' | 'perfil' | 'tuberia' | 'bandeja' | 'ducto' | 'equipo';
export const ACEROS = ['AH36', 'DH36'] as const;
export interface ParamsObst {
  material: string; atravesable: boolean; fuego: boolean; nombre: string;
  /** plancha / cenefa: espesor (mm) */ esp: number;
  /** refuerzo: alma (plancha vertical) alto × espesor, y ala (perfil a 90°) ancho × espesor · perfil: ancho × espesor */ almaH: number; almaE: number; alaW: number; alaE: number;
  /** tubería: Ø y aislante · bandeja / ducto: ancho × alto */ d: number; ais: number; ancho: number; alto: number;
}
export const PARAMS_DEF: ParamsObst = { material: 'AH36', atravesable: true, fuego: false, nombre: '', esp: 10, almaH: 200, almaE: 8, alaW: 100, alaE: 10, d: 100, ais: 0, ancho: 300, alto: 60 };
/** Puntos que necesita cada herramienta: 2 (fijo) o 0 (poligonal: se termina a mano) */
export const PUNTOS: Record<Herr, number> = { plancha: 2, cenefa: 2, refuerzo: 2, perfil: 2, equipo: 2, tuberia: 0, bandeja: 0, ducto: 0 };
export const NOM_HERR: Record<Herr, string> = { plancha: 'Plancha / cubierta', cenefa: 'Cenefa', refuerzo: 'Refuerzo (alma + ala)', perfil: 'Perfil', tuberia: 'Tubería', bandeja: 'Bandeja eléctrica', ducto: 'Otro ducto', equipo: 'Equipo' };

const caja = (lo: V3, hi: V3): { a: V3; b: V3 } => ({ a: [Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1]), Math.min(lo[2], hi[2])], b: [Math.max(lo[0], hi[0]), Math.max(lo[1], hi[1]), Math.max(lo[2], hi[2])] });
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Eje dominante del segmento (0 X, 1 Y, 2 Z) y si es oblicuo (otro eje con más del 5 % de la longitud) */
export function ejeSeg(a: V3, b: V3): { e: 0 | 1 | 2; oblicuo: boolean } { const d = sub(b, a).map(Math.abs), L = Math.hypot(d[0], d[1], d[2]) || 1, e = (d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2) as 0 | 1 | 2; return { e, oblicuo: d.some((x, i) => i !== e && x / L > 0.05) }; }
/** Caja de una pieza alargada que va de a a b con sección w (horizontal) × h (vertical, Z), centrada en el eje. Si es oblicua, es la caja envolvente. */
function barra(a: V3, b: V3, w: number, h: number): { a: V3; b: V3; inclinado: boolean } {
  const { e, oblicuo } = ejeSeg(a, b), lo: V3 = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], hi: V3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
  const ex: V3 = [0, 0, 0]; if (oblicuo) { ex[0] = w / 2; ex[1] = w / 2; ex[2] = h / 2; } else if (e === 0) { ex[1] = w / 2; ex[2] = h / 2; } else if (e === 1) { ex[0] = w / 2; ex[2] = h / 2; } else { ex[0] = w / 2; ex[1] = h / 2; }
  return { ...caja([lo[0] - ex[0], lo[1] - ex[1], lo[2] - ex[2]], [hi[0] + ex[0], hi[1] + ex[1], hi[2] + ex[2]]), inclinado: oblicuo };
}
let _n = 0; const nuevoId = () => `o${Date.now().toString(36)}${(_n++).toString(36)}`;

/** Obstáculos que genera una herramienta con sus puntos. Todos los de un mismo dibujo comparten `grupo`. */
export function generaObstaculos(h: Herr, pts: V3[], p: ParamsObst, existentes = 0): Obstaculo3d[] {
  const grupo = nuevoId(), base = (tipo: Obstaculo3d['tipo'], nom: string, x: Partial<Obstaculo3d>): Obstaculo3d => ({ id: nuevoId(), grupo, tipo, nombre: nom, forma: 'caja', a: [0, 0, 0], b: [0, 0, 0], atravesable: false, ...x });
  const nom = (def: string) => p.nombre.trim() || `${def} ${existentes + 1}`, acero = p.material, fu = p.fuego || undefined;
  if (pts.length < 2) return [];
  const [A, B] = pts;
  if (h === 'plancha' || h === 'cenefa') { // 2 esquinas opuestas sobre un plano; el espesor se aplica al eje en que está más plana
    const d = sub(B, A).map(Math.abs), k = (d[0] <= d[1] && d[0] <= d[2] ? 0 : d[1] <= d[2] ? 1 : 2), c = caja(A, B), lo = [...c.a] as V3, hi = [...c.b] as V3, m = (A[k] + B[k]) / 2; lo[k] = m - p.esp / 2; hi[k] = m + p.esp / 2;
    return [base(h === 'cenefa' ? 'cenefa' : 'estructura', nom(h === 'cenefa' ? 'Cenefa' : 'Plancha'), { a: lo, b: hi, material: h === 'cenefa' ? 'Aluminio' : acero, atravesable: p.atravesable, fuego: fu })];
  }
  if (h === 'perfil') { const r = barra(A, B, p.alaW, p.alaE); return [base('refuerzo', nom('Perfil'), { a: r.a, b: r.b, material: acero, atravesable: false, fuego: fu, inclinado: r.inclinado || undefined })]; }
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
    if (h === 'tuberia') out.push(base('tuberia', nom('Tubería') + suf, { forma: 'cilindro', a, b, d: p.d, ais: p.ais || undefined, inclinado: ejeSeg(a, b).oblicuo || undefined }));
    else { const r = barra(a, b, p.ancho, p.alto); out.push(base(h === 'bandeja' ? 'bandeja' : 'ducto', nom(h === 'bandeja' ? 'Bandeja' : 'Ducto') + suf, { a: r.a, b: r.b, inclinado: r.inclinado || undefined })); }
  }
  return out;
}
/** Copias de un dibujo: n copias separadas `paso` mm en la dirección `dir` (refuerzos cada X mm, bandejas paralelas…). */
export function copiaGrupo(obst: Obstaculo3d[], grupo: string, n: number, paso: number, dir: V3): Obstaculo3d[] {
  const src = obst.filter(o => o.grupo === grupo), out: Obstaculo3d[] = [];
  for (let k = 1; k <= n; k++) { const g = nuevoId(), off: V3 = [dir[0] * paso * k, dir[1] * paso * k, dir[2] * paso * k]; for (const o of src) out.push({ ...o, id: nuevoId(), grupo: g, a: [o.a[0] + off[0], o.a[1] + off[1], o.a[2] + off[2]], b: [o.b[0] + off[0], o.b[1] + off[1], o.b[2] + off[2]] }); }
  return out;
}
