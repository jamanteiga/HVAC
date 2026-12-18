// Exportación del modelo 3D de ductos a IFC4 (IfcDuctSegment con sólido extruido) y a STEP AP214 (sólidos facetados),
// e importación de una referencia (estructura, equipos…) como nube de puntos desde OBJ, IFC, STEP, PLY o XYZ.
import type { DuctRow } from '../engine/types';
import type { Tramo3d } from '../engine/ductos3d';

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const f = (x: number) => { const s = (Math.round(x * 1000) / 1000).toString(); return s.includes('.') || s.includes('e') ? s : s + '.'; };
const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
/** Marco local de un tramo: eje w = sentido, u = ancho (horizontal salvo tramos verticales), v = alto. */
export function marcoTramo(t: Tramo3d): { w: V; u: V; v: V } {
  const w = norm(sub(t.p1, t.p0)), vert = Math.abs(w[2]) > 0.999, u = norm(vert ? [1, 0, 0] : cross(w, [0, 0, 1])), v = norm(cross(w, u));
  return { w, u: norm(cross(v, w)), v };
}
const IFC64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
/** GlobalId de IFC (22 caracteres) determinista a partir de un texto */
export function guidIfc(seed: string): string {
  let h1 = 2166136261, h2 = 5381, h3 = 33; const n: number[] = [];
  for (let i = 0; i < 4; i++) { for (const c of seed + i) { h1 = Math.imul(h1 ^ c.charCodeAt(0), 16777619) >>> 0; h2 = (Math.imul(h2, 33) + c.charCodeAt(0)) >>> 0; h3 = (h3 * 31 + c.charCodeAt(0)) >>> 0; } n.push(h1 ^ h3, h2); }
  const bits = n.map(x => (x >>> 0).toString(2).padStart(32, '0')).join('').slice(0, 128);
  let out = IFC64[parseInt(bits.slice(0, 2), 2)]; for (let i = 2; i < 128; i += 6) out += IFC64[parseInt(bits.slice(i, i + 6).padEnd(6, '0'), 2)]; return out;
}
export function aIfc(D: DuctRow[], lay: Map<string, Tramo3d>, proyecto = 'HVAC'): string {
  let id = 0; const L: string[] = [], add = (s: string) => { L.push(`#${++id}=${s};`); return id; };
  const pt = (p: number[]) => add(`IFCCARTESIANPOINT((${p.map(f).join(',')}))`), dr = (p: number[]) => add(`IFCDIRECTION((${p.map(f).join(',')}))`);
  const ax = (o: number[], z?: number[], x?: number[]) => add(`IFCAXIS2PLACEMENT3D(#${pt(o)},${z ? '#' + dr(z) : '$'},${x ? '#' + dr(x) : '$'})`);
  const u = add("IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)"), ang = add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)'), ua = add(`IFCUNITASSIGNMENT((#${u},#${ang}))`);
  const wcs = ax([0, 0, 0]), ctx = add(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#${wcs},$)`), sub3 = add(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,#${ctx},$,.MODEL_VIEW.,$)`);
  const proj = add(`IFCPROJECT(${q(guidIfc('proj' + proyecto))},$,${q(proyecto)},$,$,$,$,(#${ctx}),#${ua})`);
  const lp = (o: number[]) => add(`IFCLOCALPLACEMENT($,#${ax(o)})`);
  const site = add(`IFCSITE(${q(guidIfc('site'))},$,'Emplazamiento',$,$,#${lp([0, 0, 0])},$,$,.ELEMENT.,$,$,$,$,$)`), bld = add(`IFCBUILDING(${q(guidIfc('bld'))},$,'Instalación',$,$,#${lp([0, 0, 0])},$,$,.ELEMENT.,$,$,$)`), sto = add(`IFCBUILDINGSTOREY(${q(guidIfc('sto'))},$,'Nivel 0',$,$,#${lp([0, 0, 0])},$,$,.ELEMENT.,0.)`);
  add(`IFCRELAGGREGATES(${q(guidIfc('r1'))},$,$,$,#${proj},(#${site}))`); add(`IFCRELAGGREGATES(${q(guidIfc('r2'))},$,$,$,#${site},(#${bld}))`); add(`IFCRELAGGREGATES(${q(guidIfc('r3'))},$,$,$,#${bld},(#${sto}))`);
  const els: number[] = [];
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || !(t.long > 0)) continue; const m = marcoTramo(t);
    const perfil = t.forma === 'circ' ? add(`IFCCIRCLEPROFILEDEF(.AREA.,$,$,${f(t.d / 2)})`) : add(`IFCRECTANGLEPROFILEDEF(.AREA.,$,$,${f(t.a)},${f(t.h)})`);
    const solido = add(`IFCEXTRUDEDAREASOLID(#${perfil},#${ax([0, 0, 0])},#${dr([0, 0, 1])},${f(t.long)})`);
    const rep = add(`IFCSHAPEREPRESENTATION(#${sub3},'Body','SweptSolid',(#${solido}))`), pds = add(`IFCPRODUCTDEFINITIONSHAPE($,$,(#${rep}))`);
    const pl = add(`IFCLOCALPLACEMENT($,#${ax(t.p0, m.w, m.u)})`), nombre = `${r.codigo ?? ''} ${r.comp?.nombre ?? ''}`.trim() || r.uid;
    els.push(r.comp ? add(`IFCDUCTFITTING(${q(guidIfc(r.uid))},$,${q(nombre)},${q(r.linea ?? '')},$,#${pl},#${pds},$,.NOTDEFINED.)`) : add(`IFCDUCTSEGMENT(${q(guidIfc(r.uid))},$,${q(nombre)},${q(r.linea ?? '')},$,#${pl},#${pds},$,.RIGIDSEGMENT.)`));
  }
  if (els.length) add(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${q(guidIfc('rc'))},$,$,$,(${els.map(e => '#' + e).join(',')}),#${sto})`);
  return ['ISO-10303-21;', 'HEADER;', "FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');", `FILE_NAME(${q(proyecto + '.ifc')},${q(new Date().toISOString().slice(0, 19))},(''),(''),'HVAC','HVAC','');`, "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;', ...L, 'ENDSEC;', 'END-ISO-10303-21;'].join('\n');
}
/** Vértices de cada tramo como sólido facetado: perfil circular de 24 lados o rectangular */
function solidoFacetado(t: Tramo3d): V[][] {
  const m = marcoTramo(t), N = t.forma === 'circ' ? 24 : 4;
  const ring = (o: V): V[] => Array.from({ length: N }, (_, i) => {
    if (t.forma === 'circ') { const a = (i / N) * Math.PI * 2, r = t.d / 2; return [o[0] + r * (Math.cos(a) * m.u[0] + Math.sin(a) * m.v[0]), o[1] + r * (Math.cos(a) * m.u[1] + Math.sin(a) * m.v[1]), o[2] + r * (Math.cos(a) * m.u[2] + Math.sin(a) * m.v[2])] as V; }
    const sx = [1, -1, -1, 1][i] * t.a / 2, sy = [1, 1, -1, -1][i] * t.h / 2; return [o[0] + sx * m.u[0] + sy * m.v[0], o[1] + sx * m.u[1] + sy * m.v[1], o[2] + sx * m.u[2] + sy * m.v[2]] as V;
  });
  const A = ring(t.p0), B = ring(t.p1), caras: V[][] = [A.slice().reverse(), B];
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; caras.push([A[i], A[j], B[j], B[i]]); }
  return caras;
}
export function aStep(D: DuctRow[], lay: Map<string, Tramo3d>, proyecto = 'HVAC'): string {
  let id = 0; const L: string[] = [], add = (s: string) => { L.push(`#${++id}=${s};`); return id; };
  const app = add("APPLICATION_CONTEXT('automotive design')"); add(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${app})`);
  const pc = add(`PRODUCT_CONTEXT('',#${app},'mechanical')`), prod = add(`PRODUCT(${q(proyecto)},${q(proyecto)},'',(#${pc}))`), pdc = add(`PRODUCT_DEFINITION_CONTEXT('part definition',#${app},'design')`);
  const pdf = add(`PRODUCT_DEFINITION_FORMATION('','',#${prod})`), pd = add(`PRODUCT_DEFINITION('design','',#${pdf},#${pdc})`), pds = add(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
  const len = add("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))"), an = add('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'), sa = add('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
  const unc = add(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-03),#${len},'distance_accuracy_value','')`);
  const ctx = add(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${len},#${an},#${sa}))REPRESENTATION_CONTEXT('',''))`);
  const sols: number[] = [];
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || !(t.long > 0)) continue; const pts = new Map<string, number>(), P = (p: V) => { const k = p.map(x => x.toFixed(3)).join(','); let n = pts.get(k); if (n == null) { n = add(`CARTESIAN_POINT('',(${p.map(f).join(',')}))`); pts.set(k, n); } return n; };
    const caras = solidoFacetado(t).map(c => { const loop = add(`POLY_LOOP('',(${c.map(p => '#' + P(p)).join(',')}))`), b = add(`FACE_OUTER_BOUND('',#${loop},.T.)`); return add(`FACE('',(#${b}))`); });
    const sh = add(`CLOSED_SHELL('',(${caras.map(c => '#' + c).join(',')}))`); sols.push(add(`FACETED_BREP(${q(`${r.codigo ?? ''} ${r.comp?.nombre ?? r.linea ?? ''}`.trim() || r.uid)},#${sh})`));
  }
  const ax = add("AXIS2_PLACEMENT_3D('',#" + add("CARTESIAN_POINT('',(0.,0.,0.))") + ',#' + add("DIRECTION('',(0.,0.,1.))") + ',#' + add("DIRECTION('',(1.,0.,0.))") + ')');
  const rep = add(`FACETED_BREP_SHAPE_REPRESENTATION('',(#${ax}${sols.map(s => ',#' + s).join('')}),#${ctx})`); add(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${rep})`);
  return ['ISO-10303-21;', 'HEADER;', "FILE_DESCRIPTION(('Ductos 3D'),'2;1');", `FILE_NAME(${q(proyecto + '.stp')},${q(new Date().toISOString().slice(0, 19))},(''),(''),'HVAC','HVAC','');`, "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));", 'ENDSEC;', 'DATA;', ...L, 'ENDSEC;', 'END-ISO-10303-21;'].join('\n');
}
/** Puntos (x,y,z en mm) de un archivo de referencia: OBJ (v), IFC/STEP (CARTESIAN_POINT), PLY ASCII y XYZ/TXT/CSV. Se submuestrea a `max` puntos. */
export function puntosDeArchivo(texto: string, nombre: string, max = 30000): number[] {
  const ext = nombre.toLowerCase().split('.').pop() ?? '', P: number[] = [], num = (s: string) => s.split(/[,\s;]+/).filter(Boolean).map(Number);
  if (ext === 'obj') { for (const l of texto.split(/\r?\n/)) if (l.startsWith('v ')) { const n = num(l.slice(2)); if (n.length >= 3 && n.slice(0, 3).every(isFinite)) P.push(n[0], n[1], n[2]); } }
  else if (ext === 'ifc' || ext === 'stp' || ext === 'step') { const re = /(?:IFCCARTESIANPOINT|CARTESIAN_POINT)\s*\(\s*(?:'[^']*'\s*,\s*)?\(([^)]*)\)\s*\)/gi; let m: RegExpExecArray | null; while ((m = re.exec(texto))) { const n = num(m[1]); if (n.length === 3 && n.every(isFinite)) P.push(n[0], n[1], n[2]); } }
  else if (ext === 'ply') { const i = texto.indexOf('end_header'); const nv = Number(/element vertex (\d+)/.exec(texto)?.[1] ?? 0); const ls = texto.slice(i).split(/\r?\n/).slice(1, 1 + nv); for (const l of ls) { const n = num(l); if (n.length >= 3 && n.slice(0, 3).every(isFinite)) P.push(n[0], n[1], n[2]); } }
  else for (const l of texto.split(/\r?\n/)) { const n = num(l); if (n.length >= 3 && n.slice(0, 3).every(isFinite)) P.push(n[0], n[1], n[2]); }
  const N = P.length / 3; if (N <= max) return P; const paso = N / max, out: number[] = []; for (let k = 0; k < max; k++) { const i = Math.floor(k * paso) * 3; out.push(P[i], P[i + 1], P[i + 2]); } return out;
}
/** Distancia mínima de un segmento (con radio) a la nube de referencia: libre = distancia del eje − radio */
export function distARef(p0: V, p1: V, radio: number, pts: number[]): { libre: number; punto: V | null } {
  let best = Infinity, bp: V | null = null; const d = sub(p1, p0), L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
  for (let i = 0; i < pts.length; i += 3) { const w: V = [pts[i] - p0[0], pts[i + 1] - p0[1], pts[i + 2] - p0[2]]; const k = Math.max(0, Math.min(1, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / L2)); const dd = Math.hypot(w[0] - k * d[0], w[1] - k * d[1], w[2] - k * d[2]); if (dd < best) { best = dd; bp = [pts[i], pts[i + 1], pts[i + 2]]; } }
  return { libre: best - radio, punto: bp };
}
