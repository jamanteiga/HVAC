// Exportación del modelo 3D de una ficha (o del montaje de fichas) a STEP AP214 (.step), en mm y con los ejes de la escena (Z = eje del conducto).
// Cada cuerpo se escribe como sólido B-rep (MANIFOLD_SOLID_BREP con caras planas triangulares): lo abren Inventor, SolidWorks y NX como sólidos importados (sin historial de operaciones).
// Dos modos: «pieza» (un único producto con todos los cuerpos) y «montaje» (un producto por pieza de la escena + ensamblaje que los agrupa).
import * as THREE from 'three';
import type { Escena } from '../engine/escena3d';

type Tri = [number, number, number];
interface Cuerpo { pts: number[]; tris: Tri[]; }       // vértices (x,y,z en mm, soldados) y triángulos con orientación saliente
export interface Componente { nombre: string; cuerpos: Cuerpo[] }

const nombreSeguro = (t: string) => t.replace(/[\\/:*?"<>|\s·]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'componente';
const txt = (s: string) => s.replace(/\\/g, '\\\\').replace(/'/g, "''").replace(/[^\x20-\x7e]+/g, m => '\\X2\\' + [...m].map(c => c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join('') + '\\X0\\'); // ASCII + escapes \X2\ de STEP
const num = (v: number) => { const s = (Math.round(v * 1e4) / 1e4).toString(); return /^-?\d+$/.test(s) ? s + '.' : /e/i.test(s) ? v.toFixed(4) : s; };
function descargar(blob: Blob, nombre: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

/** Cuerpo cerrado (o abierto) a partir de una malla: suelda vértices, descarta triángulos degenerados y respeta el signo del determinante de la matriz. */
function cuerpoDeMalla(m: THREE.Mesh): Cuerpo | null {
  const geo = m.geometry as THREE.BufferGeometry, pos = geo.getAttribute('position'); if (!pos) return null;
  const idx = geo.getIndex(), n = idx ? idx.count : pos.count, M = m.matrixWorld, flip = M.determinant() < 0;
  const mapa = new Map<string, number>(), pts: number[] = [], tris: Tri[] = [], v = new THREE.Vector3();
  const vert = (i: number) => { v.fromBufferAttribute(pos, i).applyMatrix4(M); const k = `${Math.round(v.x * 100)},${Math.round(v.y * 100)},${Math.round(v.z * 100)}`; let r = mapa.get(k); if (r === undefined) { r = pts.length / 3; mapa.set(k, r); pts.push(v.x, v.y, v.z); } return r; };
  for (let i = 0; i + 2 < n; i += 3) {
    const a = vert(idx ? idx.getX(i) : i), b = vert(idx ? idx.getX(i + 1) : i + 1), c = vert(idx ? idx.getX(i + 2) : i + 2);
    if (a === b || b === c || a === c) continue;
    tris.push(flip ? [a, c, b] : [a, b, c]);
  }
  return tris.length ? { pts, tris } : null;
}
function cerrado(c: Cuerpo): boolean {
  const cnt = new Map<string, number>();
  for (const [a, b, d] of c.tris) for (const [p, q] of [[a, b], [b, d], [d, a]]) { const k = p < q ? `${p}_${q}` : `${q}_${p}`, s = p < q ? 1 : -1; cnt.set(k, (cnt.get(k) ?? 0) + s); }
  for (const s of cnt.values()) if (s !== 0) return false;
  return true;
}

/** Componentes de una escena: uno por pieza de primer nivel (los grupos incluyen todos sus cuerpos). `nombres` sustituye a los de las piezas. */
export async function componentesDeEscena(escena: Escena, nombres?: string[]): Promise<Componente[]> {
  const { grupoDeEscena } = await import('../ui/Visor3D');
  const g = grupoDeEscena(escena); g.updateMatrixWorld(true);
  let hijos: THREE.Object3D[] = g.children, piezas = escena.piezas as { nombre?: string; piezas?: unknown[] }[];
  // una escena con un único grupo (caso habitual de las fichas) se abre un nivel: cada pieza del grupo es un componente
  const unico = piezas.length === 1 && piezas[0].piezas ? piezas[0] : null;
  if (unico && hijos[0]?.children.length === unico.piezas!.length) { piezas = unico.piezas as typeof piezas; hijos = hijos[0].children; }
  return hijos.map((o, i) => {
    const cuerpos: Cuerpo[] = [];
    o.traverse(h => { const m = h as THREE.Mesh; if (m.isMesh) { const c = cuerpoDeMalla(m); if (c) cuerpos.push(c); } });
    const p = piezas[i];
    return { nombre: nombres?.[i] ?? p?.nombre ?? `Pieza ${i + 1}`, cuerpos };
  }).filter(c => c.cuerpos.length);
}

class W {
  n = 0; out: string[] = [];
  e(s: string) { this.out.push(`#${++this.n}=${s};`); return this.n; }
}

/** Texto STEP de un conjunto de componentes. modo 'pieza' = un solo producto; 'montaje' = ensamblaje de un producto por componente. */
export function textoSTEP(titulo: string, comps: Componente[], modo: 'pieza' | 'montaje', fecha = new Date()): string {
  const w = new W();
  const ctx = w.e("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  w.e(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${ctx})`);
  const pc = w.e(`PRODUCT_CONTEXT('',#${ctx},'mechanical')`);
  const pdc = w.e(`PRODUCT_DEFINITION_CONTEXT('part definition',#${ctx},'design')`);
  const lu = w.e('(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))');
  const au = w.e('(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))');
  const su = w.e('(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())');
  const unc = w.e(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(0.01),#${lu},'distance_accuracy_value','confusion accuracy')`);
  const rc = w.e(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${unc})) GLOBAL_UNIT_ASSIGNED_CONTEXT((#${lu},#${au},#${su})) REPRESENTATION_CONTEXT('ctx','3D'))`);
  const origen = () => { const p = w.e('CARTESIAN_POINT(\'\',(0.,0.,0.))'), z = w.e("DIRECTION('',(0.,0.,1.))"), x = w.e("DIRECTION('',(1.,0.,0.))"); return w.e(`AXIS2_PLACEMENT_3D('',#${p},#${z},#${x})`); };

  /** Producto con su definición; devuelve ids de PRODUCT_DEFINITION y PRODUCT_DEFINITION_SHAPE. */
  const producto = (nombre: string, ref: string) => {
    const pr = w.e(`PRODUCT('${txt(ref)}','${txt(nombre)}','',(#${pc}))`);
    const pf = w.e(`PRODUCT_DEFINITION_FORMATION('','',#${pr})`);
    const pd = w.e(`PRODUCT_DEFINITION('design','',#${pf},#${pdc})`);
    const pds = w.e(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
    return { pd, pds };
  };
  const solidos = new Set<number>();
  const cuerpo = (c: Cuerpo, nombre: string) => {
    const P = (i: number): [number, number, number] => [c.pts[3 * i], c.pts[3 * i + 1], c.pts[3 * i + 2]];
    const pid = new Map<number, number>(), vid = new Map<number, number>(), aristas = new Map<string, number>();
    const punto = (i: number) => { let r = pid.get(i); if (r === undefined) { const q = P(i); r = w.e(`CARTESIAN_POINT('',(${num(q[0])},${num(q[1])},${num(q[2])}))`); pid.set(i, r); } return r; };
    const vert = (i: number) => { let r = vid.get(i); if (r === undefined) { r = w.e(`VERTEX_POINT('',#${punto(i)})`); vid.set(i, r); } return r; };
    const arista = (p: number, q: number) => { // arista única por par de vértices, de menor a mayor índice
      const k = `${p}_${q}`; let r = aristas.get(k);
      if (r === undefined) {
        const A = P(p), B = P(q), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
        const dir = w.e(`DIRECTION('',(${num(d[0] / L)},${num(d[1] / L)},${num(d[2] / L)}))`), vec = w.e(`VECTOR('',#${dir},${num(L)})`), ln = w.e(`LINE('',#${punto(p)},#${vec})`);
        r = w.e(`EDGE_CURVE('',#${vert(p)},#${vert(q)},#${ln},.T.)`); aristas.set(k, r);
      } return r;
    };
    const caras = c.tris.map(t => {
      const oe = [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].map(([p, q]) => `#${w.e(`ORIENTED_EDGE('',*,*,#${p < q ? arista(p, q) : arista(q, p)},${p < q ? '.T.' : '.F.'})`)}`);
      const A = P(t[0]), B = P(t[1]), C = P(t[2]), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], ln = Math.hypot(nn[0], nn[1], nn[2]) || 1, lu = Math.hypot(u[0], u[1], u[2]) || 1;
      const dn = w.e(`DIRECTION('',(${num(nn[0] / ln)},${num(nn[1] / ln)},${num(nn[2] / ln)}))`), dr = w.e(`DIRECTION('',(${num(u[0] / lu)},${num(u[1] / lu)},${num(u[2] / lu)}))`);
      const pl = w.e(`PLANE('',#${w.e(`AXIS2_PLACEMENT_3D('',#${punto(t[0])},#${dn},#${dr})`)})`);
      const lp = w.e(`EDGE_LOOP('',(${oe.join(',')}))`), fb = w.e(`FACE_OUTER_BOUND('',#${lp},.T.)`);
      return '#' + w.e(`ADVANCED_FACE('',(#${fb}),#${pl},.T.)`);
    });
    if (cerrado(c)) { const id = w.e(`MANIFOLD_SOLID_BREP('${txt(nombre)}',#${w.e(`CLOSED_SHELL('',(${caras.join(',')}))`)})`); solidos.add(id); return id; }
    return w.e(`SHELL_BASED_SURFACE_MODEL('${txt(nombre)}',(#${w.e(`OPEN_SHELL('',(${caras.join(',')}))`)}))`);
  };
  const forma = (nombre: string, pds: number, items: number[], ax: number) => {
    const sr = w.e(`${items.length && items.every(i => solidos.has(i)) ? 'ADVANCED_BREP_SHAPE_REPRESENTATION' : 'SHAPE_REPRESENTATION'}('${txt(nombre)}',(#${ax}${items.map(i => ',#' + i).join('')}),#${rc})`);
    w.e(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${sr})`); return sr;
  };

  if (modo === 'pieza' || comps.length === 1) {
    const { pds } = producto(titulo, nombreSeguro(titulo));
    const items = comps.flatMap(c => c.cuerpos.map((b, i) => cuerpo(b, c.cuerpos.length > 1 ? `${c.nombre} ${i + 1}` : c.nombre)));
    forma(titulo, pds, items, origen());
  } else {
    const asm = producto(titulo, nombreSeguro(titulo)), axA = origen();
    const hijos = comps.map((c, k) => {
      const p = producto(c.nombre, `${nombreSeguro(titulo)}_${k + 1}`), ax = origen();
      const sr = forma(c.nombre, p.pds, c.cuerpos.map((b, i) => cuerpo(b, c.cuerpos.length > 1 ? `${c.nombre} ${i + 1}` : c.nombre)), ax);
      return { p, ax, sr, nombre: c.nombre };
    });
    const srA = forma(titulo, asm.pds, [], axA);
    hijos.forEach((h, k) => {
      const nauo = w.e(`NEXT_ASSEMBLY_USAGE_OCCURRENCE('${k + 1}','${txt(h.nombre)}','',#${asm.pd},#${h.p.pd},$)`);
      const pds2 = w.e(`PRODUCT_DEFINITION_SHAPE('','',#${nauo})`);
      const idt = w.e(`ITEM_DEFINED_TRANSFORMATION('','',#${h.ax},#${axA})`);
      const rr = w.e(`(REPRESENTATION_RELATIONSHIP('','',#${h.sr},#${srA}) REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#${idt}) SHAPE_REPRESENTATION_RELATIONSHIP())`);
      w.e(`CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#${rr},#${pds2})`);
    });
  }
  const iso = fecha.toISOString().slice(0, 19);
  return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('${txt(titulo)}'),'2;1');\nFILE_NAME('${txt(nombreSeguro(titulo))}.step','${iso}',('HVAC'),(''),'HVAC web','HVAC','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 3 1 1 }'));\nENDSEC;\nDATA;\n${w.out.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
}

export async function exportarStep(escena: Escena, titulo: string, modo: 'pieza' | 'montaje', nombres?: string[]): Promise<string> {
  const comps = await componentesDeEscena(escena, nombres);
  if (!comps.length) throw new Error('Sin geometría');
  const n = nombreSeguro(titulo) + (modo === 'montaje' ? '_montaje' : '') + '.step';
  descargar(new Blob([textoSTEP(titulo, comps, modo)], { type: 'application/step' }), n); return n;
}
