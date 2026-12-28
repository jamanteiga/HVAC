// Geometrías, materiales y utilidades de dibujo del visor 3D de conductos (con cachés para poder dibujar miles de tramos).
import * as THREE from 'three';
import type { Tramo3d } from '../engine/ductos3d';
import { ejeAnchoBase } from '../engine/ductos3d';
import { taladros, type BridaGeo } from '../engine/bridas3d';
import { ejeLateral, type Codo, type Reductor, type Deriv, type Pantalon } from '../engine/ductos3dPiezas';

export type FormaT = Tramo3d['forma'];
/** Contorno (círculo, rectángulo u óvalo) para dibujar la sección del conducto. */
export function trazar(p: THREE.Path, forma: FormaT, w: number, h: number) {
  if (forma === 'circ') { p.absarc(0, 0, w / 2, 0, Math.PI * 2, false); return; }
  const r = forma === 'oval' ? Math.min(w, h) / 2 : 0, x = -w / 2, y = -h / 2;
  if (r < 0.01) { p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.lineTo(x, y); return; }
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); p.lineTo(x + w, y + h - r); p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  p.lineTo(x + r, y + h); p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); p.lineTo(x, y + r); p.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
}
export const dimsT = (t: Tramo3d) => ({ w: t.forma === 'circ' ? t.d : t.a, h: t.forma === 'circ' ? t.d : t.h });
/** Perfil hueco: chapa de espesor e alrededor de la sección w × h. */
export function perfilHueco(forma: FormaT, w: number, h: number, e: number): THREE.Shape {
  const ee = Math.max(0.05, Math.min(e, Math.min(w, h) / 4)), sh = new THREE.Shape(); trazar(sh, forma, w, h);
  const ho = new THREE.Path(); trazar(ho, forma, w - 2 * ee, h - 2 * ee); sh.holes.push(ho); return sh;
}
const cache = new Map<string, THREE.BufferGeometry>(), aristasCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export function limpiarCache() { cache.forEach(g => g.dispose()); cache.clear(); }
/** Tubo hueco de longitud 1 (eje Z, centrado): se escala en Z para cada tramo. Una sola geometría por tipo de sección. */
export function geoTuboUnit(forma: FormaT, w: number, h: number, e: number, seg: number): THREE.BufferGeometry {
  const k = `t|${forma}|${w}|${h}|${e}|${seg}`; let g = cache.get(k);
  if (!g) { g = new THREE.ExtrudeGeometry(perfilHueco(forma, w, h, e), { depth: 1, bevelEnabled: false, curveSegments: seg }); g.translate(0, 0, -0.5); g.userData.c = 1; cache.set(k, g); }
  return g;
}
/** Cilindro macizo de eje Z y longitud 1 (vista simbólica). */
export function geoSimbolo(): THREE.BufferGeometry { let g = cache.get('simb'); if (!g) { g = new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2); g.userData.c = 1; cache.set('simb', g); } return g; }
const aristasCache5 = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Aristas de la geometría; con ángulo pequeño (5°) salen también las generatrices de los tubos (vistas alámbrica y de líneas ocultas). */
export function geoAristas(g: THREE.BufferGeometry, ang = 30): THREE.BufferGeometry { const C = ang < 10 ? aristasCache5 : aristasCache; let a = C.get(g); if (!a) { a = new THREE.EdgesGeometry(g, ang); a.userData.c = 1; C.set(g, a); } return a; }

/** Codo: arco de radio R con la sección del tramo de entrada (barrido del perfil hueco). */
/** Eje del codo: tramo recto propio (si lo hay) + arco circular exacto + tramo recto. Curva analítica (parametrizada por longitud de arco) para que las caras de los extremos queden
 *  exactamente perpendiculares a los ductos contiguos: una Catmull-Rom por puntos del arco tiene una tangente final aproximada y deja una cuña entre el codo y el ducto. */
class CurvaCodo extends THREE.Curve<THREE.Vector3> {
  private C: THREE.Vector3; private uOut: THREE.Vector3;
  constructor(private a: THREE.Vector3, private n: THREE.Vector3, private u: THREE.Vector3, private R: number, private th: number, private Ls: number) {
    super(); this.C = a.clone().addScaledVector(n, R); this.uOut = n.clone().multiplyScalar(Math.sin(th)).addScaledVector(u, Math.cos(th));
  }
  private arco(f: number, o: THREE.Vector3) { return o.copy(this.C).addScaledVector(this.n, -this.R * Math.cos(f)).addScaledVector(this.u, this.R * Math.sin(f)); }
  getPoint(t: number, target = new THREE.Vector3()) {
    const { R, th, Ls } = this, arc = R * th, s = Math.min(Math.max(t, 0), 1) * (arc + 2 * Ls);
    if (s < Ls) return target.copy(this.a).addScaledVector(this.u, s - Ls);
    if (s <= Ls + arc) return this.arco((s - Ls) / R, target);
    return this.arco(th, target).addScaledVector(this.uOut, s - Ls - arc);
  }
}
export function geoCodo(c: Codo, seg: number): THREE.BufferGeometry {
  const k = `c|${c.a.map(v => v.toFixed(1))}|${c.tipo ?? ''}|${c.recto ?? 0}|${c.B.forma}|${c.B.d}|${c.B.a}|${c.B.h}|${c.A.forma}|${c.A.d}|${c.A.a}|${c.A.h}|${c.A.pared}|${c.R.toFixed(1)}|${c.theta.toFixed(3)}|${c.n.map(v => v.toFixed(2))}|${c.uA.map(v => v.toFixed(2))}|${(c.A.ex ?? []).map(v => v.toFixed(2))}|${seg}`; let g = cache.get(k);
  if (g) return g;
  const A = c.A, { w, h } = dimsT(A), pts: THREE.Vector3[] = [], N = Math.max(8, Math.round(c.theta / (Math.PI / 2) * (seg >= 20 ? 24 : 10)));
  const a = new THREE.Vector3(...c.a), n = new THREE.Vector3(...c.n), u = new THREE.Vector3(...c.uA), C = a.clone().addScaledVector(n, c.R);
  if (c.tipo === 'dosRadios' && A.forma !== 'circ') { g = geoCodoAncho(c, N); g.userData.c = 1; cache.set(k, g); return g; }
  const Ls = c.recto ?? 0;
  // El perfil se orienta con el marco real de la curva (el que usa ExtrudeGeometry): el ancho de la sección va siempre según el eje del ancho del tramo
  // y el alto en la otra dirección, sea cual sea la orientación inicial arbitraria del marco.
  const ejeX = new THREE.Vector3(...(c.A.ex ?? ejeAnchoBase(u.toArray()))), pasos = (N + (Ls > 0 ? 2 : 0)) * 2, curva = new CurvaCodo(a, n, u, c.R, c.theta, Ls), fr = curva.computeFrenetFrames(pasos, false);
  const ew = ejeX.clone().addScaledVector(fr.tangents[0], -ejeX.dot(fr.tangents[0])).normalize(), cx = ew.dot(fr.normals[0]), cy = ew.dot(fr.binormals[0]);
  const base = perfilHueco(A.forma, w, h, A.pared), rot = (q: THREE.Vector2) => new THREE.Vector2(q.x * cx - q.y * cy, q.x * cy + q.y * cx), ext = base.extractPoints(seg), sh = new THREE.Shape(ext.shape.map(rot));
  for (const ho of ext.holes) sh.holes.push(new THREE.Path(ho.map(rot)));
  const B = c.B, b = dimsT(B), distinta = B.forma !== A.forma || Math.abs(b.w - w) > 0.5 || Math.abs(b.h - h) > 0.5;
  if (distinta) g = barridoCodo(curva, pasos, ext.shape, ext.holes, cx, cy, A.forma, { w, h }, B.forma, b);
  else g = new THREE.ExtrudeGeometry(sh, { steps: pasos, bevelEnabled: false, curveSegments: seg, extrudePath: curva });
  g.userData.c = 1; cache.set(k, g); return g;
}
/** Medida de «tamaño» de un punto respecto a una sección centrada: 1 en su contorno exterior (cuadro para rectangular, elipse para circular/oval). */
const calibre = (f: FormaT, w: number, h: number, x: number, y: number) => (f === 'rect' ? Math.max(Math.abs(x) / (w / 2), Math.abs(y) / (h / 2)) : Math.hypot(x / (w / 2), y / (h / 2)));
/** Codo entre dos secciones distintas (A a la entrada, B a la salida): barrido capa a capa en el que el perfil pasa de la sección de A a la de B a lo largo del eje, sin escalón.
 *  A escala si las dos formas son iguales; por «calibre» radial si una es circular y la otra rectangular (el contorno de A pasa exactamente al contorno de B). La última capa queda
 *  en la sección de B. Cada capa se coloca con el marco de Frenet de la curva (igual que ExtrudeGeometry, con el perfil girado cx, cy para que el ancho siga el eje `ex`). */
function barridoCodo(curva: THREE.Curve<THREE.Vector3>, pasos: number, shape: THREE.Vector2[], huecos: THREE.Vector2[][], cx: number, cy: number, fA: FormaT, a: { w: number; h: number }, fB: FormaT, b: { w: number; h: number }): THREE.BufferGeometry {
  const P = curva.getSpacedPoints(pasos), F = curva.computeFrenetFrames(pasos, false), mismaForma = fA === fB;
  const limpia = (pts: THREE.Vector2[]) => (pts.length > 1 && pts[0].equals(pts[pts.length - 1]) ? pts.slice(0, -1) : pts);
  const contornos = [limpia(shape), ...huecos.map(limpia)];
  const morfa = (q: THREE.Vector2, t: number): [number, number] => {
    if (mismaForma) return [q.x * (1 - t + t * b.w / a.w), q.y * (1 - t + t * b.h / a.h)];
    const m = calibre(fA, a.w, a.h, q.x, q.y), r = Math.hypot(q.x, q.y); let tx = q.x, ty = q.y;
    if (r > 1e-9) { const ux = q.x / r, uy = q.y / r, gb = calibre(fB, b.w, b.h, ux, uy); tx = ux * m / gb; ty = uy * m / gb; }
    return [(1 - t) * q.x + t * tx, (1 - t) * q.y + t * ty];
  };
  /** Vértice de la capa j del contorno c, punto i. */
  const V = contornos.map(ct => Array.from({ length: pasos + 1 }, (_, j) => ct.map(q => {
    const [x, y] = morfa(q, j / pasos), ox = x * cx - y * cy, oy = x * cy + y * cx;
    return new THREE.Vector3().copy(P[j]).addScaledVector(F.normals[j], ox).addScaledVector(F.binormals[j], oy);
  })));
  const pos: number[] = [], tri = (u: THREE.Vector3, v: THREE.Vector3, w: THREE.Vector3, ref: THREE.Vector3, sentido: number) => {   // sentido +1: normal hacia `ref`; −1: en sentido contrario
    const n = new THREE.Vector3().subVectors(v, u).cross(new THREE.Vector3().subVectors(w, u)); if (n.dot(ref) * sentido < 0) [v, w] = [w, v]; pos.push(u.x, u.y, u.z, v.x, v.y, v.z, w.x, w.y, w.z);
  };
  contornos.forEach((ct, c) => { const n = ct.length; for (let i = 0; i < n; i++) { const i2 = (i + 1) % n; for (let j = 0; j < pasos; j++) {
    const a0 = V[c][j][i], b0 = V[c][j][i2], c0 = V[c][j + 1][i2], d0 = V[c][j + 1][i], fuera = new THREE.Vector3().subVectors(a0, P[j]), s = c === 0 ? 1 : -1;
    tri(a0, b0, c0, fuera, s); tri(a0, c0, d0, fuera, s); } } });
  const todos = contornos.flat(), tr = THREE.ShapeUtils.triangulateShape(contornos[0], contornos.slice(1)), desde = contornos.map((_, c) => contornos.slice(0, c).reduce((q, x) => q + x.length, 0));
  const cuenta = (c: number, i: number) => ({ c, i });
  const idx = (k: number) => { let c = desde.length - 1; while (desde[c] > k) c--; return cuenta(c, k - desde[c]); };
  for (const [j, sent] of [[0, -1], [pasos, 1]] as const) for (const [p, q, r] of tr) { const A0 = idx(p), B0 = idx(q), C0 = idx(r); tri(V[A0.c][j][A0.i], V[B0.c][j][B0.i], V[C0.c][j][C0.i], F.tangents[j], sent); }
  void todos;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/** Reducción: transición hueca entre las secciones de A y B. */
export function geoReductor(r: Reductor, seg: number): THREE.BufferGeometry {
  const A = r.A, B = r.B, a = dimsT(A), b = dimsT(B), ox = r.offL?.[0] ?? 0, oy = r.offL?.[1] ?? 0, rb = r.rotB || 0, cr = Math.cos(rb), sr = Math.sin(rb), k = `r|${ox.toFixed(1)}|${oy.toFixed(1)}|${rb.toFixed(3)}|${A.forma}|${a.w}|${a.h}|${A.pared}|${B.forma}|${b.w}|${b.h}|${B.pared}|${seg}`; let g = cache.get(k);
  if (g) return g;
  const N = Math.max(24, seg * 2), anillo = (forma: FormaT, w: number, h: number) => { const p = new THREE.Path(); trazar(p, forma, w, h); return p.getSpacedPoints(N).slice(0, N); };
  const pos: number[] = [], idx: number[] = [], L = Math.hypot(r.p1[0] - r.p0[0], r.p1[1] - r.p0[1], r.p1[2] - r.p0[2]);
  const capas = [[anillo(A.forma, a.w, a.h), anillo(B.forma, b.w, b.h), 0], [anillo(A.forma, a.w - 2 * A.pared, a.h - 2 * A.pared), anillo(B.forma, b.w - 2 * B.pared, b.h - 2 * B.pared), 1]] as [THREE.Vector2[], THREE.Vector2[], number][];
  for (const [p0, p1] of capas) { const base = pos.length / 3; for (const q of p0) pos.push(q.x, q.y, 0); for (const q of p1) pos.push(q.x * cr - q.y * sr + ox, q.x * sr + q.y * cr + oy, L); for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(base + i, base + j, base + N + i, base + j, base + N + j, base + N + i); } }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.c = 1; cache.set(k, g); return g;
}

export type Preset = 'galv' | 'inox' | 'alu' | 'pintado';
export const PRESETS: Record<Preset, { nombre: string; color: number; metal: number; rough: number }> = {
  galv: { nombre: 'Acero galvanizado', color: 0xb4bcc4, metal: 0.8, rough: 0.38 },
  inox: { nombre: 'Acero inoxidable', color: 0xdfe3e6, metal: 0.95, rough: 0.2 },
  alu: { nombre: 'Aluminio', color: 0xc6cbd0, metal: 0.85, rough: 0.3 },
  pintado: { nombre: 'Pintado (azul)', color: 0x8fb4d9, metal: 0.2, rough: 0.6 },
};
export const rotuloTex = new Map<string, THREE.SpriteMaterial>();
/** Rótulo de línea: texto pequeño y negro intenso, de tamaño constante en pantalla (material compartido por texto). */
export function etiquetaTexto(t: string): THREE.Sprite {
  let m = rotuloTex.get(t);
  if (!m) { const c = document.createElement('canvas'), g = c.getContext('2d')!; g.font = 'bold 44px sans-serif'; const w = Math.ceil(g.measureText(t).width) + 12; c.width = w; c.height = 60; const g2 = c.getContext('2d')!; g2.font = 'bold 44px sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = '#000'; g2.fillText(t, w / 2, 32);
    m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false }); m.userData.w = w; rotuloTex.set(t, m); if (rotuloTex.size > 600) { const k = rotuloTex.keys().next().value!; rotuloTex.get(k)?.map?.dispose(); rotuloTex.get(k)?.dispose(); rotuloTex.delete(k); } }
  const sp = new THREE.Sprite(m), h = 0.016; sp.scale.set(h * (m.userData.w as number) / 60, h, 1); sp.renderOrder = 5; return sp;
}

/** Costura helicoidal de un espirotubo: dos hélices muy juntas (el reborde) sobre la pared exterior, de eje Z, longitud L y centradas en el origen. */
export function geoEspiral(R: number, L: number, paso: number): THREE.BufferGeometry {
  const p = Math.max(paso, L / 300), N = 28, vueltas = L / p, tot = Math.max(2, Math.ceil(vueltas * N)), r = R + 0.4, dz = Math.min(6, p / 6), pos: number[] = [];
  for (const off of [0, dz]) for (let i = 0; i < tot; i++) {
    const z0 = i / N * p + off, z1 = (i + 1) / N * p + off; if (z1 > L) break; const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
    pos.push(r * Math.cos(a0), r * Math.sin(a0), z0 - L / 2, r * Math.cos(a1), r * Math.sin(a1), z1 - L / 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
/** Paso de la espiral de un espirotubo (mm) */
export const pasoEspiral = (d: number) => Math.max(60, Math.min(160, d * 0.5));

/** Álabe de un codo rectangular: lámina de radio r (a eje, desde el centro de curvatura) y altura H fuera del plano. */
export function geoAlabe(c: Codo, r: number, H: number, seg: number): THREE.BufferGeometry {
  const a = new THREE.Vector3(...c.a), n = new THREE.Vector3(...c.n), u = new THREE.Vector3(...c.uA), C = a.clone().addScaledVector(n, c.R), b = new THREE.Vector3().crossVectors(n, u).normalize(), N = Math.max(8, Math.round(c.theta / (Math.PI / 2) * (seg >= 20 ? 24 : 10)));
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const f = c.theta * i / N, p = C.clone().addScaledVector(n, -r * Math.cos(f)).addScaledVector(u, r * Math.sin(f)); for (const k of [-1, 1]) { const q = p.clone().addScaledVector(b, k * H / 2); pos.push(q.x, q.y, q.z); } if (i) { const j = 2 * i; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Codo rectangular de ancho variable (dos radios): el ancho en el plano de curvatura pasa del de entrada al de salida; el eje conserva el radio R. */
function geoCodoAncho(c: Codo, N: number): THREE.BufferGeometry {
  const a = new THREE.Vector3(...c.a), n = new THREE.Vector3(...c.n), u = new THREE.Vector3(...c.uA), C = a.clone().addScaledVector(n, c.R), b = new THREE.Vector3().crossVectors(n, u).normalize();
  const enPlano = (t: Tramo3d) => { const ex = new THREE.Vector3(...(t.ex ?? ejeAnchoBase([t.v[0], t.v[1], t.v[2]]))); return Math.abs(n.dot(ex)) > 0.7; };
  const dA = c.A, dB = c.B, wA = enPlano(dA) ? dA.a : dA.h, hA = enPlano(dA) ? dA.h : dA.a, wB = enPlano(dB) ? dB.a : dB.h, hB = enPlano(dB) ? dB.h : dB.a;
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const f = c.theta * i / N, t = i / N, er = n.clone().multiplyScalar(-Math.cos(f)).addScaledVector(u, Math.sin(f)), p = C.clone().addScaledVector(er, c.R), w = wA + (wB - wA) * t, h = hA + (hB - hA) * t;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(er, sx * w / 2).addScaledVector(b, sy * h / 2); pos.push(q.x, q.y, q.z); }
    if (i) { const o = 4 * (i - 1), m = 4 * i; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(o + k, o + k2, m + k2, o + k, m + k2, m + k, o + k, m + k2, o + k2, o + k, m + k, m + k2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Pieza de derivación rectangular: el ramal se ensancha con un radio de garganta r al llegar a la pared (T con radio: ambos lados; zapato: solo aguas abajo). */
export function geoDeriv(d: Deriv): THREE.BufferGeometry {
  const dir = new THREE.Vector3(...d.dir), fa0 = new THREE.Vector3(...d.fa), fa = fa0.clone().addScaledVector(dir, -fa0.dot(dir)).normalize(), ob = new THREE.Vector3().crossVectors(dir, fa).normalize(), p0 = new THREE.Vector3(...d.p0);
  const N = 8, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const s = d.L * i / N, rt = (d.rotB ?? 0) * (1 - (d.L - s) / d.L), cr = Math.cos(rt), sr = Math.sin(rt), e = d.r - Math.sqrt(Math.max(0, d.r * d.r - (d.r - s) * (d.r - s))), c = p0.clone().addScaledVector(dir, s);
    const lo = d.tipo === 'zapato' ? -d.wb / 2 : -d.wb / 2 - e, hi = d.wb / 2 + e;
    for (const [x, y] of [[lo, -d.hb / 2], [hi, -d.hb / 2], [hi, d.hb / 2], [lo, d.hb / 2]]) { const q = c.clone().addScaledVector(fa, x * cr - y * sr).addScaledVector(ob, x * sr + y * cr); pos.push(q.x, q.y, q.z); }
    if (i) { const o = 4 * (i - 1), m = 4 * i; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(o + k, o + k2, m + k2, o + k, m + k2, m + k, o + k, m + k2, o + k2, o + k, m + k, m + k2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Pieza de transición del pantalón: de media sección del tramo, desplazada hacia un lado, a la sección y eje de la salida. */
export function geoPantalon(d: Pantalon): THREE.BufferGeometry {
  const dir = new THREE.Vector3(...d.dir), lat = new THREE.Vector3(...d.lat), fa = new THREE.Vector3(...(d.fa ?? ejeLateral(d.lat, d.dir))), ob = new THREE.Vector3().crossVectors(dir, fa).normalize(), p0 = new THREE.Vector3(...d.p0);
  const N = 8, M = d.circ ? 24 : 4, pos: number[] = [], idx: number[] = [], uA = d.uA ? new THREE.Vector3(...d.uA) : null;   // el arranque se apoya en la cara final del ducto de origen (plano ⟂ uA) y se funde con la salida (t = 1)
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = p0.clone().addScaledVector(dir, d.L * t).addScaledVector(lat, 1 - t), w = d.w0 + (d.wb - d.w0) * t, h = d.h0 + (d.hb - d.h0) * t;
    const rt = (d.rotB ?? 0) * t, cr = Math.cos(rt), sr = Math.sin(rt);
    for (let k = 0; k < M; k++) { let x: number, y: number; if (d.circ) { const f = 2 * Math.PI * k / M; x = Math.cos(f) * w / 2; y = Math.sin(f) * h / 2; } else { [x, y] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k].map((q, j) => q * (j ? h : w) / 2); } const xr = x * cr - y * sr, yr = x * sr + y * cr, q = c.clone().addScaledVector(fa, xr).addScaledVector(ob, yr); if (uA) q.addScaledVector(uA, -q.clone().sub(p0).dot(uA) * (1 - t)); pos.push(q.x, q.y, q.z); }
    if (i) { const o = M * (i - 1), m = M * i; for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; idx.push(o + k, o + k2, m + k2, o + k, m + k2, m + k, o + k, m + k2, o + k2, o + k, m + k, m + k2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const cacheBrida = new Map<string, THREE.BufferGeometry>();
/** Brida real: contorno exterior (círculo, o rectángulo con esquinas redondeadas), hueco del conducto y taladros de fijación; espesor `b.t` centrado en Z. Con `solo` = 'junta' sin taladros. */
export function geoBrida(b: BridaGeo, grosor = b.t, taladrosSi = true): THREE.BufferGeometry {
  const k = `${b.forma}|${b.sub}|${b.De ?? b.D}|${b.Di ?? b.B}|${b.E ?? ''}|${b.C ?? ''}|${b.Db ?? b.M}|${b.N ?? ''}|${b.R ?? ''}|${b.n}|${b.dTal}|${grosor}|${taladrosSi}`, c = cacheBrida.get(k); if (c) return c;
  const sh = new THREE.Shape();
  if (b.forma === 'circ') { sh.absarc(0, 0, b.De! / 2, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, b.Di! / 2, 0, Math.PI * 2, true); sh.holes.push(h); }
  else {
    const W = b.D!, H = b.E!, r = Math.min(14, W / 4, H / 4), x = -W / 2, y = -H / 2;
    sh.moveTo(x + r, y); sh.lineTo(x + W - r, y); sh.quadraticCurveTo(x + W, y, x + W, y + r); sh.lineTo(x + W, y + H - r); sh.quadraticCurveTo(x + W, y + H, x + W - r, y + H); sh.lineTo(x + r, y + H); sh.quadraticCurveTo(x, y + H, x, y + H - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
    const h = new THREE.Path(), bw = b.B!, bh = b.C!, rh = Math.max(0, Math.min(b.R ?? 0, bw / 2 - 0.01, bh / 2 - 0.01));
    if (rh > 0.01) { const hx = -bw / 2, hy = -bh / 2; h.moveTo(hx + rh, hy); h.absarc(hx + rh, hy + rh, rh, -Math.PI / 2, -Math.PI, true); h.lineTo(hx, hy + bh - rh); h.absarc(hx + rh, hy + bh - rh, rh, Math.PI, Math.PI / 2, true); h.lineTo(hx + bw - rh, hy + bh); h.absarc(hx + bw - rh, hy + bh - rh, rh, Math.PI / 2, 0, true); h.lineTo(hx + bw, hy + rh); h.absarc(hx + bw - rh, hy + rh, rh, 0, -Math.PI / 2, true); h.closePath(); }
    else { h.moveTo(-bw / 2, -bh / 2); h.lineTo(-bw / 2, bh / 2); h.lineTo(bw / 2, bh / 2); h.lineTo(bw / 2, -bh / 2); h.closePath(); } sh.holes.push(h);
  }
  if (taladrosSi) for (const [tx, ty] of taladros(b)) { const h = new THREE.Path(); h.absarc(tx, ty, b.dTal / 2, 0, Math.PI * 2, true); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: grosor, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -grosor / 2); cacheBrida.set(k, g); return g;
}

const cacheAnillo = new Map<string, THREE.BufferGeometry>();
/** Anillo de una penetración (8.2): tubo hueco de interior C×D (esquinas redondeadas de radio interior R), pared e y longitud L (eje Z, centrado). Circular: Ø interior C. */
export function geoAnilloPen(circ: boolean, c: number, d: number, e: number, R: number, L: number): THREE.BufferGeometry {
  const k = `${circ}|${c}|${d}|${e}|${R}|${L}`, g0 = cacheAnillo.get(k); if (g0) return g0;
  const redondo = (sh: THREE.Path, w: number, h: number, r: number) => { const x = -w / 2, y = -h / 2, rr = Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01)); sh.moveTo(x + rr, y); sh.lineTo(x + w - rr, y); sh.absarc(x + w - rr, y + rr, rr, -Math.PI / 2, 0, false); sh.lineTo(x + w, y + h - rr); sh.absarc(x + w - rr, y + h - rr, rr, 0, Math.PI / 2, false); sh.lineTo(x + rr, y + h); sh.absarc(x + rr, y + h - rr, rr, Math.PI / 2, Math.PI, false); sh.lineTo(x, y + rr); sh.absarc(x + rr, y + rr, rr, Math.PI, 1.5 * Math.PI, false); sh.closePath(); };
  const sh = new THREE.Shape(), ho = new THREE.Path();
  if (circ) { sh.absarc(0, 0, c / 2 + e, 0, Math.PI * 2, false); ho.absarc(0, 0, c / 2, 0, Math.PI * 2, true); }
  else { redondo(sh, c + 2 * e, d + 2 * e, R + e); redondo(ho, c, d, R); }
  sh.holes.push(ho);
  const g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -L / 2); g.userData.c = 1; cacheAnillo.set(k, g); return g;
}
