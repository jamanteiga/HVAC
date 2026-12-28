import * as THREE from 'three';

/** Hueco prismático (mm, coordenadas del mundo) que se recorta de una malla: sección rectangular w×h (o circular Ø w) alrededor de `c`, con ejes ex/ey, y solo donde la coordenada a lo largo de `dir` supera `s0` respecto a `o`. */
export interface HuecoGl { c: readonly number[]; dir: readonly number[]; ex: readonly number[]; ey: readonly number[]; w: number; h: number; circ: boolean; /** origen de la coordenada s (eje del ducto) y umbral; s ≥ s0 se recorta */ o?: readonly number[]; s0?: number; /** hasta qué s se recorta (por defecto sin límite) */ s1?: number }

const f = (n: number) => n.toFixed(3);
const v = (a: readonly number[]) => `vec3(${f(a[0])},${f(a[1])},${f(a[2])})`;

/** Devuelve el material con los huecos recortados por `discard` en el fragment shader (no modifica el material original). Sin huecos devuelve el mismo. */
export function conHuecos<M extends THREE.Material>(mat: M, huecos: readonly HuecoGl[]): M {
  if (!huecos.length) return mat;
  const m = mat.clone() as M;
  const clave = huecos.map(h => [...h.c, ...h.dir, ...h.ex, ...h.ey, h.w, h.h, h.circ ? 1 : 0, h.s0 ?? -1e9, h.s1 ?? 1e9].map(x => Math.round(Number(x) * 100) / 100).join(',')).join(';');
  m.customProgramCacheKey = () => `huecos|${clave}`;
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const cuerpo = huecos.map(h => {
      const o = h.o ?? h.c, rel = `vHW - ${v(h.c)}`, s = `dot(vHW - ${v(o)}, ${v(h.dir)})`;
      const dentro = h.circ ? `length(vec2(dot(${rel}, ${v(h.ex)}), dot(${rel}, ${v(h.ey)}))) < ${f(h.w / 2)}` : `abs(dot(${rel}, ${v(h.ex)})) < ${f(h.w / 2)} && abs(dot(${rel}, ${v(h.ey)})) < ${f(h.h / 2)}`;
      return `if (${s} >= ${f(h.s0 ?? -1e9)} && ${s} <= ${f(h.s1 ?? 1e9)} && ${dentro}) discard;`;
    }).join('\n');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHW;').replace('void main() {', `void main() {\n${cuerpo}`);
  };
  return m;
}

/** ¿Está el punto p dentro del hueco? (misma regla que el shader; para pruebas) */
export function dentroHueco(p: readonly number[], h: HuecoGl): boolean {
  const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const o = h.o ?? h.c, r = [p[0] - h.c[0], p[1] - h.c[1], p[2] - h.c[2]], s = dot([p[0] - o[0], p[1] - o[1], p[2] - o[2]], h.dir);
  if (s < (h.s0 ?? -1e9) || s > (h.s1 ?? 1e9)) return false;
  const x = dot(r, h.ex), y = dot(r, h.ey);
  return h.circ ? Math.hypot(x, y) < h.w / 2 : Math.abs(x) < h.w / 2 && Math.abs(y) < h.h / 2;
}
