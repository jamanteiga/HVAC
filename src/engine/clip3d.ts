// Modo de recorte del visor 3D (adaptado del «Modo de recorte» de INV3D): oculta un lado de un plano, deja solo una franja o usa el modo manual M.
export type ClipPlaneName = 'XY' | 'XZ' | 'YZ';
export type ClipDir = '-x' | '+x' | '-y' | '+y' | '-z' | '+z';
export interface ClipTool {
  /** plano: oculta un lado · franja: solo se ve la rodaja entre dos planos · manual (M): punto + sentido */
  mode: 'plane' | 'slab' | 'manual'; plane: ClipPlaneName;
  /** posición del plano (0–1 del tamaño de la red) en los modos plano y franja */ pos: number; dir: ClipDir;
  /** punto designado en el modo M */ pt: [number, number, number];
  /** paso de las flechas y espesor de la franja (mm) */ step: number;
  /** modo M: parte visible (1 = 100 %, no se oculta nada) */ mpos: number; ptSet?: boolean;
  /** R: invierte el lado que se oculta */ flip: boolean;
  /** planos adicionales (se ve solo lo que queda del lado visible de TODOS los planos) */ extra?: ExtraPlano[];
  /** caja de sección: solo se ve lo que queda dentro (fracciones 0–1 del tamaño de la red en X, Y, Z) */ caja?: { lo: [number, number, number]; hi: [number, number, number] } | null;
}
export interface ExtraPlano { plane: ClipPlaneName; pos: number; flip: boolean }
export const CLIP0: ClipTool = { mode: 'plane', plane: 'XY', pos: 0.5, dir: '-x', pt: [0, 0, 0], step: 100, mpos: 1, flip: false, ptSet: false };
export const axOfPlane = (p: ClipPlaneName) => (p === 'XY' ? 2 : p === 'XZ' ? 1 : 0);
/** Modo M: coordenadas del plano en su eje para «nada oculto» (100 %) y «todo oculto» (0 %), con un pequeño margen */
export function manualRange(ct: ClipTool, mn: number[], mx: number[]) {
  const ax = 'xyz'.indexOf(ct.dir[1]), hideNeg = ct.dir[0] === '-' ? !ct.flip : ct.flip;
  const m = Math.max(0.5, 0.005 * (mx[ax] - mn[ax])), lo = mn[ax] - m, hi = mx[ax] + m;
  return { ax, hideNeg, none: hideNeg ? lo : hi, all: hideNeg ? hi : lo };
}
export const manualX = (ct: ClipTool, mn: number[], mx: number[]) => { const r = manualRange(ct, mn, mx); return r.all + ct.mpos * (r.none - r.all); };
export function manualMpos(ct: ClipTool, mn: number[], mx: number[], X: number) {
  const r = manualRange(ct, mn, mx), d = r.none - r.all; return Math.min(1, Math.max(0, Math.abs(d) < 1e-9 ? 1 : (X - r.all) / d));
}
/** Coordenada actual del plano en su eje */
export function coordPlano(ct: ClipTool, mn: number[], mx: number[]) {
  if (ct.mode === 'manual') return manualX(ct, mn, mx);
  const ax = axOfPlane(ct.plane); return mn[ax] + ct.pos * (mx[ax] - mn[ax]);
}
/** Planos de recorte como [nx, ny, nz, constante]: se oculta lo que queda en el lado negativo de cada plano (convención de THREE.Plane). */
export function planosRecorte(ct: ClipTool | null, mn: number[], mx: number[]): number[][] {
  if (!ct) return [];
  return [...planosBase(ct, mn, mx), ...planosExtra(ct, mn, mx)];
}
/** Planos adicionales y caja de sección */
export function planosExtra(ct: ClipTool, mn: number[], mx: number[]): number[][] {
  const out: number[][] = [];
  for (const e of ct.extra ?? []) { const ax = axOfPlane(e.plane), at = mn[ax] + e.pos * (mx[ax] - mn[ax]), k = e.flip ? 1 : -1, n = [0, 0, 0]; n[ax] = k; out.push([n[0], n[1], n[2], -k * at]); }
  if (ct.caja) for (let ax = 0; ax < 3; ax++) { const lo = mn[ax] + ct.caja.lo[ax] * (mx[ax] - mn[ax]), hi = mn[ax] + ct.caja.hi[ax] * (mx[ax] - mn[ax]), a = [0, 0, 0], b = [0, 0, 0]; a[ax] = 1; b[ax] = -1; out.push([a[0], a[1], a[2], -lo], [b[0], b[1], b[2], hi]); }
  return out;
}
function planosBase(ct: ClipTool, mn: number[], mx: number[]): number[][] {
  if (ct.mode === 'manual') {
    const { ax, hideNeg } = manualRange(ct, mn, mx), X = manualX(ct, mn, mx), n = [0, 0, 0]; n[ax] = hideNeg ? 1 : -1; return [[n[0], n[1], n[2], -n[ax] * X]];
  }
  const ax = axOfPlane(ct.plane), lo = mn[ax], hi = mx[ax], at = lo + ct.pos * (hi - lo), n = [0, 0, 0]; n[ax] = 1;
  if (ct.mode === 'slab') { const w = Math.max(1e-3, ct.step) / 2; return [[n[0], n[1], n[2], -(at - w)], [-n[0], -n[1], -n[2], at + w]]; }
  const k = ct.flip ? 1 : -1; return [[k * n[0], k * n[1], k * n[2], -k * at]]; // por defecto se oculta el lado + (se ve el interior desde arriba)
}
