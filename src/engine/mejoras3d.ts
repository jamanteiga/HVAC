import type { DuctRow } from '../engine/types';
import { ejeAnchoBase, type Tramo3d } from './ductos3d';
import { piezas3d, type Codo } from './ductos3dPiezas';
import { codoRectangular } from './components';
import { unionesBridadas, penetracion2De, type BridaGeo } from './bridas3d';

type V3 = [number, number, number];
const cod = (D: DuctRow[], uid: string) => D.find(r => r.uid === uid)?.codigo ?? uid;
const medidas = (t: Tramo3d) => (t.forma === 'circ' ? `Ø${t.d}` : `${t.a}x${t.h}`);
export interface Hallazgo3 { uid: string; texto: string; nivel: 'info' | 'aviso' }

// ───── 1. Auditoría de uniones embridadas ─────
export function auditaUniones(D: DuctRow[], lay: Map<string, Tramo3d>): Hallazgo3[] {
  const out: Hallazgo3[] = [];
  for (const u of unionesBridadas(D, lay)) {
    const A = lay.get(u.a)!, B = lay.get(u.b)!, ref = `${cod(D, u.a)} → ${cod(D, u.b)}`;
    if (u.caraA.forma !== u.caraB.forma) { out.push({ uid: u.b, nivel: 'aviso', texto: `${ref}: una cara es circular y la otra rectangular; no pueden embridarse sin transición` }); continue; }
    if (u.adaptada) out.push({ uid: u.b, nivel: 'info', texto: `${ref}: la contrabrida se fabrica con el exterior, el patrón y los ${u.caraA.n} taladros Ø${u.caraA.dTal} de la brida ${u.caraA.estanca ? 'estanca' : 'del tramo'}` });
    const sec = (t: Tramo3d) => (t.forma === 'circ' ? `Ø${t.d}` : `${t.a}x${t.h}`);
    if (sec(A) !== sec(B)) out.push({ uid: u.b, nivel: 'aviso', texto: `${ref}: secciones distintas (${sec(A)} / ${sec(B)}); el hueco de la contrabrida sigue al contraducto` });
  }
  return out;
}

// ───── 2. Ficha de bridas y anillos de penetración ─────
export interface FichaBrida { uid: string; ref: string; cara: string; tipo: string; estanca: boolean; exterior: string; patron: string; n: number; dTal: number; espesor: number }
const fichaDe = (uid: string, ref: string, cara: string, b: BridaGeo): FichaBrida => ({ uid, ref, cara, tipo: b.sub, estanca: b.estanca, n: b.n, dTal: b.dTal, espesor: b.t,
  exterior: b.forma === 'circ' ? `ØDe ${b.De}` : `${b.D}×${b.E}`, patron: b.forma === 'circ' ? `ØDb ${b.Db}` : `${b.M}×${b.N}` });
export function fichasBridas(D: DuctRow[], lay: Map<string, Tramo3d>): FichaBrida[] {
  const out: FichaBrida[] = [];
  for (const u of unionesBridadas(D, lay)) { const ref = `${cod(D, u.a)} → ${cod(D, u.b)}`; out.push(fichaDe(u.a, ref, 'Brida', u.caraA), fichaDe(u.b, ref, u.adaptada ? 'Contrabrida' : 'Brida', u.caraB)); }
  for (const t of lay.values()) for (const p of t.pts ?? []) if (p.cat === 'pen') {
    const pn = penetracion2De(t, p.e1, null, p.estanca !== false); if (!pn) continue;
    out.push(fichaDe(t.uid, `${cod(D, t.uid)} · penetración @${Math.round(p.d)}`, `Anillo ${pn.cExt}×${pn.dExt} L${pn.L}`, pn.brida));
  }
  return out;
}

// ───── 3. Radio de codos ─────
export function codosReducidos(lay: Map<string, Tramo3d>): { uid: string; R: number }[] { return piezas3d([...lay.values()]).codos.filter(c => c.reducido).map(c => ({ uid: c.uid, R: Math.round(c.R) })); }

// ───── 5. Álabes de codos rectangulares ─────
/** Radios (a eje, desde el centro de curvatura) de los álabes de un codo rectangular según la tabla 1E-1; vacío si no los necesita. */
export function alabesDe(c: Codo): { radios: number[]; W: number; H: number } {
  const t = c.A; if (t.forma === 'circ') return { radios: [], W: 0, H: 0 };
  const ex = t.ex ?? ejeAnchoBase(c.uA), enPlano = Math.abs(c.n[0] * ex[0] + c.n[1] * ex[1] + c.n[2] * ex[2]) > 0.7, W = enPlano ? t.a : t.h, H = enPlano ? t.h : t.a;
  const ov = c.B.alabes; if (ov) {
    const Ri = c.R - W / 2, Ro = c.R + W / 2, n = Math.max(0, Math.round(ov.n));
    if (!n) return { radios: [], W, H };
    const pos = ov.pos && ov.pos.length === n ? ov.pos : Array.from({ length: n }, (_, k) => Math.log(Math.pow(Ro / Math.max(Ri, 1), (k + 1) / (n + 1))) / Math.log(Ro / Math.max(Ri, 1)));
    return { radios: pos.map(f => Math.round((Ri + Math.min(1, Math.max(0, f)) * (Ro - Ri)) * 10) / 10), W, H };
  }
  const r = codoRectangular({ A: Math.min(W, H), B: Math.max(W, H), X: Math.round(c.theta * 180 / Math.PI), R: c.R, plano: W <= H ? 'A' : 'B', thk: t.pared, nAlabes: null });
  return { radios: r.radios, W, H };
}

// ───── 6. Relación de aspecto y velocidad ─────
export function chequeoSeccion(D: DuctRow[], lay: Map<string, Tramo3d>, o: { maxAspecto?: number; velMax?: number } = {}): Hallazgo3[] {
  const maxA = o.maxAspecto ?? 3.5, out: Hallazgo3[] = [];
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.comp) continue;
    if (t.forma !== 'circ') { const asp = Math.max(t.a, t.h) / Math.min(t.a, t.h); if (asp > maxA + 1e-9) out.push({ uid: t.uid, nivel: 'aviso', texto: `${cod(D, t.uid)}: relación de aspecto ${asp.toFixed(1)}:1 > ${maxA}:1` }); }
    if (o.velMax && r.eCaudal) { const area = (t.forma === 'circ' ? Math.PI * t.d * t.d / 4 : t.a * t.h) / 1e6, v = r.eCaudal / 3600 / area; if (v > o.velMax) out.push({ uid: t.uid, nivel: 'aviso', texto: `${cod(D, t.uid)}: ${v.toFixed(1)} m/s > ${o.velMax} m/s con ${r.eCaudal} m³/h` }); }
  }
  return out;
}

// ───── 7. Reducciones que faltan ─────
export interface SugReduccion { uidA: string; uidB: string; texto: string; circ: boolean; d: number; a: number; h: number }
export function sugiereReducciones(D: DuctRow[], lay: Map<string, Tramo3d>): SugReduccion[] {
  const out: SugReduccion[] = [];
  for (const rb of D) {
    const ua = rb.continuaDe; if (!ua) continue; const A = lay.get(ua), B = lay.get(rb.uid); if (!A || !B || A.comp || B.comp) continue;
    if ((A.forma === 'circ') !== (B.forma === 'circ')) continue;
    const same = A.forma === 'circ' ? Math.abs(A.d - B.d) < 1 : Math.abs(A.a - B.a) < 1 && Math.abs(A.h - B.h) < 1; if (same) continue;
    out.push({ uidA: ua, uidB: rb.uid, circ: A.forma === 'circ', d: B.d, a: B.a, h: B.h, texto: `${cod(D, ua)} (${medidas(A)}) → ${cod(D, rb.uid)} (${medidas(B)}): cambio de sección sin pieza` });
  }
  return out;
}

// ───── 8. Registros de inspección sugeridos ─────
export interface SugRegistro { uid: string; d: number; motivo: string }
export function sugiereRegistros(D: DuctRow[], lay: Map<string, Tramo3d>, cadaMm = 6000): SugRegistro[] {
  const out: SugRegistro[] = [];
  for (const r of D) {
    const t = lay.get(r.uid); if (!t || t.comp || r.inactivo) continue;
    const tapas = (t.pts ?? []).filter(p => p.cat === 'tapa').map(p => p.d);
    const cubierto = (d: number) => tapas.some(x => Math.abs(x - d) < 600);
    for (let d = cadaMm; d < t.long - 300; d += cadaMm) if (!cubierto(d)) out.push({ uid: t.uid, d, motivo: `cada ${cadaMm / 1000} m` });
    if (t.long > 1500 && !tapas.length && !out.some(o => o.uid === t.uid)) { const prev = lay.get(r.continuaDe ?? ''), esDamper = prev?.comp === 'damper' || prev?.comp === 'valvula'; if (esDamper) out.push({ uid: t.uid, d: 300, motivo: 'después de damper/válvula' }); }
  }
  return out;
}

// ───── 11. Revisiones: instantánea y comparación ─────
export interface InstTramo { uid: string; codigo: string; linea: string; p0: V3; p1: V3; medidas: string; aire: string }
export interface Instantanea { nombre: string; fecha: string; tramos: InstTramo[] }
export function instantanea(nombre: string, D: DuctRow[], lay: Map<string, Tramo3d>): Instantanea {
  return { nombre, fecha: new Date().toISOString(), tramos: D.map(r => lay.get(r.uid)).filter((t): t is Tramo3d => !!t).map(t => ({ uid: t.uid, codigo: cod(D, t.uid), linea: t.linea, p0: t.p0, p1: t.p1, medidas: medidas(t), aire: t.aire })) };
}
export interface Diferencias { nuevos: string[]; borrados: string[]; cambiados: { uid: string; texto: string }[] }
export function comparaInst(a: Instantanea, b: Instantanea): Diferencias {
  const ma = new Map(a.tramos.map(t => [t.uid, t])), mb = new Map(b.tramos.map(t => [t.uid, t])), d: Diferencias = { nuevos: [], borrados: [], cambiados: [] };
  for (const [u, t] of mb) { const x = ma.get(u); if (!x) { d.nuevos.push(t.codigo); continue; }
    const c: string[] = [], L = (q: InstTramo) => Math.round(Math.hypot(q.p1[0] - q.p0[0], q.p1[1] - q.p0[1], q.p1[2] - q.p0[2]));
    if (x.medidas !== t.medidas) c.push(`${x.medidas} → ${t.medidas}`); if (L(x) !== L(t)) c.push(`longitud ${L(x)} → ${L(t)}`); if (x.aire !== t.aire) c.push(`aire ${x.aire} → ${t.aire}`);
    if (x.p0.some((v, i) => Math.abs(v - t.p0[i]) > 1)) c.push('posición'); if (x.linea !== t.linea) c.push(`línea ${x.linea} → ${t.linea}`);
    if (c.length) d.cambiados.push({ uid: u, texto: `${t.codigo}: ${c.join(', ')}` }); }
  for (const [u, t] of ma) if (!mb.has(u)) d.borrados.push(t.codigo);
  return d;
}

// ───── 12. Estado de fabricación ─────
export const COLOR_FAB: Record<string, number> = { pendiente: 0xdc2626, cortado: 0xf59e0b, montado: 0x16a34a };
export const NOMBRE_FAB: Record<string, string> = { pendiente: 'Pendiente', cortado: 'Cortado', montado: 'Montado' };

// ───── 15–17. Mallas y exportaciones ─────
export interface MallaT { uid: string; nombre: string; linea: string; color: number; pos: number[]; idx: number[] }
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const COL_AIRE = (a: string) => (a === 'extraccion' ? 0x2563eb : a === 'retorno' ? 0x16a34a : 0x94a3b8);
/** Malla cerrada (sin codos ni reductores: el eje de cada tramo, completo) de cada tramo; para OBJ, glTF y DXF. */
export function malla3d(D: DuctRow[], lay: Map<string, Tramo3d>, seg = 24): MallaT[] {
  const out: MallaT[] = [];
  for (const t of lay.values()) {
    const u = nrm(sub(t.p1, t.p0)), ex = nrm((t.ex as V3) ?? ejeAnchoBase(u)), ey = nrm(crz(u, ex)), ring: [number, number][] = [];
    if (t.forma === 'circ') for (let i = 0; i < seg; i++) { const f = 2 * Math.PI * i / seg; ring.push([Math.cos(f) * t.d / 2, Math.sin(f) * t.d / 2]); }
    else ring.push([-t.a / 2, -t.h / 2], [t.a / 2, -t.h / 2], [t.a / 2, t.h / 2], [-t.a / 2, t.h / 2]);
    const n = ring.length, pos: number[] = [], idx: number[] = [];
    for (const P of [t.p0, t.p1]) for (const [x, y] of ring) pos.push(P[0] + ex[0] * x + ey[0] * y, P[1] + ex[1] * x + ey[1] * y, P[2] + ex[2] * x + ey[2] * y);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + j, i, n + j, n + i); }
    for (let i = 1; i < n - 1; i++) { idx.push(0, i + 1, i); idx.push(n, n + i, n + i + 1); }
    out.push({ uid: t.uid, nombre: cod(D, t.uid), linea: t.linea || 'SIN_LINEA', color: COL_AIRE(String(t.aire)), pos, idx });
  }
  return out;
}
export function aObj(m: MallaT[]): string {
  let s = '# HVAC · Ductos 3D · mm · X proa, Y babor, Z arriba\n', base = 1;
  for (const q of m) { s += `o ${q.nombre.replace(/\s+/g, '_')}\ng ${q.linea.replace(/\s+/g, '_')}\n`; for (let i = 0; i < q.pos.length; i += 3) s += `v ${q.pos[i].toFixed(1)} ${q.pos[i + 1].toFixed(1)} ${q.pos[i + 2].toFixed(1)}\n`; for (let i = 0; i < q.idx.length; i += 3) s += `f ${q.idx[i] + base} ${q.idx[i + 1] + base} ${q.idx[i + 2] + base}\n`; base += q.pos.length / 3; }
  return s;
}
/** glTF 2.0 con el buffer incrustado (base64). Unidades: metros (glTF); eje Z arriba → Y arriba. */
export function aGltf(m: MallaT[]): string {
  const bufs: Uint8Array[] = [], bv: object[] = [], acc: object[] = [], meshes: object[] = [], nodes: object[] = [], mats: object[] = [], matDe = new Map<number, number>(); let off = 0;
  const push = (b: Uint8Array, target: number) => { const pad = (4 - (b.byteLength % 4)) % 4, bb = new Uint8Array(b.byteLength + pad); bb.set(b); bufs.push(bb); bv.push({ buffer: 0, byteOffset: off, byteLength: b.byteLength, target }); off += bb.byteLength; return bv.length - 1; };
  for (const q of m) {
    const p = new Float32Array(q.pos.length); for (let i = 0; i < q.pos.length; i += 3) { p[i] = q.pos[i] / 1000; p[i + 1] = q.pos[i + 2] / 1000; p[i + 2] = -q.pos[i + 1] / 1000; }
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[i + k]); mx[k] = Math.max(mx[k], p[i + k]); }
    const ia = new Uint32Array(q.idx), b1 = push(new Uint8Array(p.buffer), 34962), b2 = push(new Uint8Array(ia.buffer), 34963);
    acc.push({ bufferView: b1, componentType: 5126, count: p.length / 3, type: 'VEC3', min: mn, max: mx }); acc.push({ bufferView: b2, componentType: 5125, count: ia.length, type: 'SCALAR' });
    if (!matDe.has(q.color)) { matDe.set(q.color, mats.length); mats.push({ pbrMetallicRoughness: { baseColorFactor: [((q.color >> 16) & 255) / 255, ((q.color >> 8) & 255) / 255, (q.color & 255) / 255, 1], metallicFactor: 0.3, roughnessFactor: 0.6 }, doubleSided: true }); }
    meshes.push({ name: q.nombre, primitives: [{ attributes: { POSITION: acc.length - 2 }, indices: acc.length - 1, material: matDe.get(q.color) }] }); nodes.push({ mesh: meshes.length - 1, name: q.nombre });
  }
  const tot = new Uint8Array(off); let o = 0; for (const b of bufs) { tot.set(b, o); o += b.byteLength; }
  let bin = ''; for (let i = 0; i < tot.length; i += 0x8000) bin += String.fromCharCode(...tot.subarray(i, i + 0x8000));
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(tot).toString('base64');
  return JSON.stringify({ asset: { version: '2.0', generator: 'HVAC Ductos 3D' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials: mats, accessors: acc, bufferViews: bv, buffers: [{ byteLength: off, uri: `data:application/octet-stream;base64,${b64}` }] });
}
/** DXF R12 en 3D: una capa por línea, 3DFACE por cada triángulo y el eje de cada tramo en la capa EJES. */
export function aDxf3d(m: MallaT[], lay: Map<string, Tramo3d>): string {
  const L: string[] = ['0', 'SECTION', '2', 'ENTITIES'], f = (n: number) => n.toFixed(2), capa = (s: string) => s.replace(/[^A-Za-z0-9_\-]/g, '_').slice(0, 30) || '0';
  for (const q of m) for (let i = 0; i < q.idx.length; i += 3) { const v = [0, 1, 2].map(k => { const j = q.idx[i + k] * 3; return [q.pos[j], q.pos[j + 1], q.pos[j + 2]]; }); L.push('0', '3DFACE', '8', capa(q.linea));
    [0, 1, 2, 2].forEach((k, n) => { L.push(`${10 + n}`, f(v[k][0]), `${20 + n}`, f(v[k][1]), `${30 + n}`, f(v[k][2])); }); }
  for (const t of lay.values()) L.push('0', 'LINE', '8', 'EJES', '10', f(t.p0[0]), '20', f(t.p0[1]), '30', f(t.p0[2]), '11', f(t.p1[0]), '21', f(t.p1[1]), '31', f(t.p1[2]));
  L.push('0', 'ENDSEC', '0', 'EOF'); return L.join('\n');
}
/** IFC4 mínimo: cada tramo es un IfcDuctSegment con sección circular o rectangular extruida a lo largo del eje. Unidades: mm. */
export function aIfc(D: DuctRow[], lay: Map<string, Tramo3d>, proyecto = 'HVAC'): string {
  let n = 0; const L: string[] = [], id = () => ++n, e = (s: string) => { const k = id(); L.push(`#${k}=${s};`); return k; }, f = (x: number) => (Math.round(x * 100) / 100).toFixed(2), P = (v: readonly number[]) => `(${f(v[0])},${f(v[1])},${f(v[2])})`, D3 = (v: readonly number[]) => `(${v[0].toFixed(6)},${v[1].toFixed(6)},${v[2].toFixed(6)})`, S = (t: string) => `'${t.replace(/'/g, "''").replace(/[^\x20-\x7e]/g, '?')}'`;
  const guid = (() => { const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$'; let c = 0; return () => { c++; let s = ''; let x = c * 2654435761 % 4294967296; for (let i = 0; i < 22; i++) { s += A[x % 64]; x = Math.floor(x / 64) + (i + 7) * 131; } return `'${s}'`; }; })();
  const org = e(`IFCORGANIZATION($,'HVAC',$,$,$)`), app = e(`IFCAPPLICATION(#${org},'1.0','HVAC Ductos 3D','HVAC')`), per = e(`IFCPERSON($,'HVAC',$,$,$,$,$,$)`), po = e(`IFCPERSONANDORGANIZATION(#${per},#${org},$)`), own = e(`IFCOWNERHISTORY(#${po},#${app},$,.ADDED.,$,$,$,0)`);
  const mm = e(`IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)`), un = e(`IFCUNITASSIGNMENT((#${mm}))`), o0 = e(`IFCCARTESIANPOINT((0.,0.,0.))`), ax0 = e(`IFCAXIS2PLACEMENT3D(#${o0},$,$)`), ctx = e(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#${ax0},$)`);
  const body = e(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,#${ctx},$,.MODEL_VIEW.,$)`);
  const pr = e(`IFCPROJECT(${guid()},#${own},${S(proyecto)},$,$,$,$,(#${ctx}),#${un})`), lp0 = e(`IFCLOCALPLACEMENT($,#${ax0})`);
  const site = e(`IFCSITE(${guid()},#${own},'Sitio',$,$,#${lp0},$,$,.ELEMENT.,$,$,$,$,$)`), bld = e(`IFCBUILDING(${guid()},#${own},'Edificio',$,$,#${lp0},$,$,.ELEMENT.,$,$,$)`), st = e(`IFCBUILDINGSTOREY(${guid()},#${own},'Nivel',$,$,#${lp0},$,$,.ELEMENT.,0.)`);
  e(`IFCRELAGGREGATES(${guid()},#${own},$,$,#${pr},(#${site}))`); e(`IFCRELAGGREGATES(${guid()},#${own},$,$,#${site},(#${bld}))`); e(`IFCRELAGGREGATES(${guid()},#${own},$,$,#${bld},(#${st}))`);
  const els: number[] = [];
  for (const t of lay.values()) {
    const u = nrm(sub(t.p1, t.p0)), ex = nrm((t.ex as V3) ?? ejeAnchoBase(u)), c = e(`IFCCARTESIANPOINT(${P(t.p0)})`), zd = e(`IFCDIRECTION(${D3(u)})`), xd = e(`IFCDIRECTION(${D3(ex)})`);
    const pl = e(`IFCAXIS2PLACEMENT3D(#${c},#${zd},#${xd})`), p2 = e(`IFCAXIS2PLACEMENT2D(#${e(`IFCCARTESIANPOINT((0.,0.))`)},$)`);
    const prof = t.forma === 'circ' ? e(`IFCCIRCLEPROFILEDEF(.AREA.,$,#${p2},${f(t.d / 2)})`) : e(`IFCRECTANGLEPROFILEDEF(.AREA.,$,#${p2},${f(t.a)},${f(t.h)})`);
    const zd2 = e(`IFCDIRECTION((0.,0.,1.))`), sol = e(`IFCEXTRUDEDAREASOLID(#${prof},#${ax0},#${zd2},${f(t.long)})`), sr = e(`IFCSHAPEREPRESENTATION(#${body},'Body','SweptSolid',(#${sol}))`), ps = e(`IFCPRODUCTDEFINITIONSHAPE($,$,(#${sr}))`);
    const lp = e(`IFCLOCALPLACEMENT(#${lp0},#${pl})`); els.push(e(`IFCDUCTSEGMENT(${guid()},#${own},${S(cod(D, t.uid))},${S(`${t.linea} ${medidas(t)}`)},$,#${lp},#${ps},$,.RIGIDSEGMENT.)`));
  }
  if (els.length) e(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${guid()},#${own},$,$,(${els.map(x => `#${x}`).join(',')}),#${st})`);
  return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');\nFILE_NAME('red_ductos.ifc','${new Date().toISOString().slice(0, 19)}',('HVAC'),('HVAC'),'HVAC Ductos 3D','HVAC','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n${L.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
}

// ───── 5. Giro de un grupo de líneas ─────
import { layout3d, raizDe } from './ductos3d';
import { parcheSentido } from './ductos3dNodo';
/** Gira las líneas (con todo lo que cuelga) de los tramos `uids` un ángulo cualquiera alrededor de un eje paralelo a X, Y o Z que pasa por `pivote`
 *  (por defecto, el centro de los orígenes de esas líneas). Devuelve el parche de cada fila: origen de la principal y sentido de cada tramo. */
export function giraGrupo(D: DuctRow[], uids: string[], eje: 'x' | 'y' | 'z', grados: number, pivote?: V3): Record<string, Partial<DuctRow>> {
  const lay = layout3d(D), raices = [...new Set(uids.map(u => raizDe(D, u)?.uid).filter((x): x is string => !!x))], ids = new Set<string>(raices);
  let ch = true; while (ch) { ch = false; for (const r of D) { const up = r.continuaDe || r.padre; if (up && ids.has(up) && !ids.has(r.uid)) { ids.add(r.uid); ch = true; } } }
  const o = raices.map(u => lay.get(u)!.p0), c: V3 = pivote ?? (o.length ? [o.reduce((s, p) => s + p[0], 0) / o.length, o.reduce((s, p) => s + p[1], 0) / o.length, o.reduce((s, p) => s + p[2], 0) / o.length] : [0, 0, 0]);
  const a = grados * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), K = eje === 'x' ? [1, 0, 0] : eje === 'y' ? [0, 1, 0] : [0, 0, 1];
  const rot = (v: V3): V3 => { const d = K[0] * v[0] + K[1] * v[1] + K[2] * v[2], x = [K[1] * v[2] - K[2] * v[1], K[2] * v[0] - K[0] * v[2], K[0] * v[1] - K[1] * v[0]]; return [0, 1, 2].map(i => v[i] * co + x[i] * si + K[i] * d * (1 - co)) as V3; };
  const out: Record<string, Partial<DuctRow>> = {}, snap = (v: V3): V3 => v.map(x => (Math.abs(x) < 1e-9 ? 0 : Math.round(x * 1e6) / 1e6)) as V3;
  for (const u of ids) {
    const t = lay.get(u); if (!t) continue; const w = snap(rot(t.v)), patch: Partial<DuctRow> = { ...parcheSentido(w) };
    if (raices.includes(u)) { const q = rot([t.p0[0] - c[0], t.p0[1] - c[1], t.p0[2] - c[2]]); patch.x0 = Math.round((c[0] + q[0]) * 100) / 100; patch.y0 = Math.round((c[1] + q[1]) * 100) / 100; patch.z0 = Math.round((c[2] + q[2]) * 100) / 100; }
    out[u] = patch;
  }
  return out;
}
