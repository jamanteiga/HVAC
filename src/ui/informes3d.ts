import type { DuctRow } from '../engine/types';
import { huecoRej } from '../engine/rejImp';
import type { Tramo3d } from '../engine/ductos3d';
import { esSoloCodo } from '../engine/ductos3d';
import type { ResultadoLim } from '../engine/spools3d';
import { JUNTA_MM } from '../engine/spools3d';
import { distSeg } from '../engine/ruta3d';
import { tipoBaseDeFila } from '../engine/componentesLinea';
import { BRIDAS } from './fichas3d';
import { unionesBridadas, tornilleriaDe, materialUnion } from '../engine/bridas3d';

type V3 = [number, number, number];
const enlace = (r: DuctRow) => r.continuaDe || r.padre || null;
const medidasDe = (t: Tramo3d) => (t.forma === 'circ' ? `Ø${t.d}${t.espiro ? ' espiro' : ''}` : `${t.a}x${t.h}${t.forma === 'oval' ? ' oval' : ''}`);

// ───────── 1. Lista de materiales por spool ─────────
export interface BomSpool { id: string; linea: string; medidas: string; tramos: number; largo: number; peso: number; bridas: Record<string, number>; juntas: number; codos: number; derivaciones: number; componentes: Record<string, number>; aislM2: number }
export interface Bom { /** tornillos, tuercas y arandelas de todas las uniones embridadas (el nº de taladros sale de la brida) */ tornilleria: Record<string, number>; spools: BomSpool[]; tubo: { medidas: string; metros: number; kg: number }[]; bridas: Record<string, number>; juntas: number; componentes: Record<string, number>; codos: number; derivaciones: number; aislM2: number }

/** Despiece de materiales de cada spool y total de la red. La tornillería no se cuenta: la app no tiene tabla de taladros por brida. */
export function bomSpools(D: DuctRow[], lay: Map<string, Tramo3d>, res: ResultadoLim): Bom {
  const porUid = new Map(D.map(r => [r.uid, r])), tipoBr = (r: DuctRow | undefined, sub?: string) => { if (sub && sub !== 'corte' && BRIDAS[sub]) return `Brida ${BRIDAS[sub].corto}`; const tp = r ? tipoBaseDeFila(r) : 'espiro', e = Object.entries(BRIDAS).find(([, v]) => v.tipos.includes(tp)); return `Brida ${e ? BRIDAS[e[0]].corto : 'según tipo'}`; };
  const area = (t: Tramo3d) => { if (!t.ais) return 0; const per = t.forma === 'circ' ? Math.PI * (t.d + 2 * t.ais) : 2 * (t.a + t.h + 4 * t.ais); return per * t.long / 1e6; };
  const spools: BomSpool[] = res.spools.map(s => {
    const b: BomSpool = { id: s.id, linea: s.linea, medidas: s.medidas, tramos: s.uids.length, largo: s.largo, peso: s.peso, bridas: {}, juntas: 0, codos: 0, derivaciones: 0, componentes: {}, aislM2: 0 };
    for (const u of s.uids) {
      const t = lay.get(u)!, r = porUid.get(u); if (!t) continue;
      if (t.brIni) { const k = tipoBr(r, t.brIni); b.bridas[k] = (b.bridas[k] ?? 0) + 1; } if (t.brFin) { const k = tipoBr(r, t.brFin); b.bridas[k] = (b.bridas[k] ?? 0) + 1; }
      if (t.comp) { const n = r?.comp?.nombre ?? t.comp; b.componentes[n] = (b.componentes[n] ?? 0) + 1; }
      if (r?.deriv) b.derivaciones++; else if (/codo/i.test(r?.elemento ?? '')) b.codos++;
      b.aislM2 += area(t);
    }
    b.juntas = Math.round(Object.values(b.bridas).reduce((a, x) => a + x, 0)) / 2; b.aislM2 = Math.round(b.aislM2 * 100) / 100; return b;
  });
  const tubo = new Map<string, { metros: number; kg: number }>();
  const soloCodo = new Set(D.filter(esSoloCodo).map(r => r.uid));
  for (const t of lay.values()) { if (t.comp || soloCodo.has(t.uid)) continue; const k = medidasDe(t), a = tubo.get(k) ?? { metros: 0, kg: 0 }; a.metros += t.long / 1000; const per = t.forma === 'circ' ? Math.PI * t.d : 2 * (t.a + t.h); a.kg += per * t.pared * t.long * 7850 * 1e-9; tubo.set(k, a); }
  const suma = (f: (s: BomSpool) => Record<string, number>) => { const o: Record<string, number> = {}; for (const s of spools) for (const [k, v] of Object.entries(f(s))) o[k] = (o[k] ?? 0) + v; return o; };
  const compTotal = () => { const o = suma(s => s.componentes); for (const r of D) { const rj = r.comp?.rej; if (!rj) continue; // rejilla 7.8.6: no va en ningún spool; se cuenta aquí con su marco MM (si lo lleva) y el hueco del paramento
    if (!res.spools.some(sp => sp.uids.includes(r.uid))) o[r.comp!.nombre] = (o[r.comp!.nombre] ?? 0) + 1;
    if (rj.marco) { const k = `Marco metálico MM ${rj.L}x${rj.H}`; o[k] = (o[k] ?? 0) + 1; }
    const hu = huecoRej(rj.L, rj.H, rj.marco), k2 = `Hueco libre en paramento ${hu.L}×${hu.H} mm`; o[k2] = (o[k2] ?? 0) + 1; } return o; };
  const tor: Record<string, number> = {}; for (const u of unionesBridadas(D, lay)) { const q = tornilleriaDe(u.caraA, JUNTA_MM), k = `${q.m}×${q.largo}`; tor[`Tornillo ${k} DIN 933`] = (tor[`Tornillo ${k} DIN 933`] ?? 0) + q.n; tor[`Tuerca ${q.m} DIN 934`] = (tor[`Tuerca ${q.m} DIN 934`] ?? 0) + q.n; tor[`Arandela ${q.m} DIN 125`] = (tor[`Arandela ${q.m} DIN 125`] ?? 0) + 2 * q.n; for (const m of materialUnion(u.caraA)) tor[m.nombre] = (tor[m.nombre] ?? 0) + 1; }
  return { tornilleria: tor, spools, tubo: [...tubo].map(([medidas, v]) => ({ medidas, metros: Math.round(v.metros * 100) / 100, kg: Math.round(v.kg * 10) / 10 })), bridas: suma(s => s.bridas), juntas: res.nJuntas, componentes: compTotal(), codos: spools.reduce((a, s) => a + s.codos, 0), derivaciones: spools.reduce((a, s) => a + s.derivaciones, 0), aislM2: Math.round(spools.reduce((a, s) => a + s.aislM2, 0) * 100) / 100 };
}
const txt = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `${v}× ${k}`).join('; ');
export const FUERA_SPOOLS = 'Fuera de spools';
/** Componentes del total que no figuran en ningún spool (rejillas, marcos MM, huecos de paramento…). */
const fueraDeSpools = (b: Bom) => { const o: Record<string, number> = {}; for (const [k, v] of Object.entries(b.componentes)) { const n = v - b.spools.reduce((a, s) => a + (s.componentes[k] ?? 0), 0); if (n > 0) o[k] = n; } return o; };
export const bomFilas = (b: Bom): (string | number)[][] => { const f: (string | number)[][] = b.spools.map(s => [s.id, s.linea, s.medidas, s.tramos, s.largo, s.peso, txt(s.bridas), s.juntas, s.codos, s.derivaciones, txt(s.componentes), s.aislM2]), x = fueraDeSpools(b); if (Object.keys(x).length) f.push([FUERA_SPOOLS, '', '', '', '', '', '', '', '', '', txt(x), '']); return f; };
export const BOM_CAB = ['Spool', 'Línea', 'Medidas', 'Tramos', 'Long. entre caras (mm)', 'Peso chapa (kg)', 'Bridas', `Juntas ${JUNTA_MM} mm (½ por brida)`, 'Codos', 'Derivaciones', 'Componentes', 'Aislamiento (m²)'];

export async function bomExcel(b: Bom): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs'), wb = new ExcelJS.Workbook(), w1 = wb.addWorksheet('Spools'), w2 = wb.addWorksheet('Total materiales');
  w1.addRow(BOM_CAB).font = { bold: true }; bomFilas(b).forEach(f => w1.addRow(f)); w1.columns.forEach(c => { c.width = 18; });
  w2.addRow(['Concepto', 'Detalle', 'Cantidad', 'Unidad']).font = { bold: true };
  b.tubo.forEach(t => w2.addRow(['Tubo', `${t.medidas} (${t.kg} kg)`, t.metros, 'm']));
  Object.entries(b.bridas).forEach(([k, v]) => w2.addRow(['Brida', k, v, 'ud']));
  w2.addRow(['Junta', `${JUNTA_MM} mm, una entre cada par de bridas`, b.juntas, 'ud']);
  Object.entries(b.componentes).forEach(([k, v]) => w2.addRow(['Componente', k, v, 'ud']));
  w2.addRow(['Codos', '', b.codos, 'ud']); w2.addRow(['Derivaciones', '', b.derivaciones, 'ud']); w2.addRow(['Aislamiento', 'superficie exterior', b.aislM2, 'm²']);
  Object.entries(b.tornilleria).forEach(([k, v]) => w2.addRow(['Tornillería', k, v, 'ud'])); w2.addRow([]); w2.addRow(['Nota', 'Tornillería: un juego por taladro de cada unión (tornillo, tuerca y 2 arandelas); métrica por el Ø del taladro y longitud = 2 espesores de brida + junta + tuerca + 2 mm.']); w2.columns.forEach(c => { c.width = 32; });
  const buf = await wb.xlsx.writeBuffer(); return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ───────── 5. Colisiones y holguras ─────────
export interface Colision { a: string; b: string; libre: number; texto: string }
const radio = (t: Tramo3d) => (t.forma === 'circ' ? t.d / 2 : Math.max(t.a, t.h) / 2) + (t.ais ?? 0);
/** Pares de tramos no conectados cuya distancia libre entre superficies (con aislamiento) es menor que `holgura` mm. Negativa = se atraviesan. */
export function colisiones3d(D: DuctRow[], lay: Map<string, Tramo3d>, holgura = 0): Colision[] {
  const ts = [...lay.values()], cod = new Map(D.map(r => [r.uid, r])), out: Colision[] = [];
  // dos tramos separados solo por un componente (compuerta, junta…) o por un tramo muy corto (≤ 1 m, codo/desvío) son el mismo ducto: no se comparan entre sí
  const ady = new Map<string, string[]>(); for (const r of D) { const e = enlace(r); if (e) { ady.set(r.uid, [...(ady.get(r.uid) ?? []), e]); ady.set(e, [...(ady.get(e) ?? []), r.uid]); } }
  const viaComp = (a: string, b: string) => (ady.get(a) ?? []).some(x => (cod.get(x)?.comp || (cod.get(x)?.longitud ?? 1e9) <= 1000) && (ady.get(x) ?? []).includes(b));
  const unidos = (a: string, b: string) => { const ra = cod.get(a), rb = cod.get(b); if (!ra || !rb) return false; const ea = enlace(ra), eb = enlace(rb); return ea === b || eb === a || (!!ea && ea === eb) || viaComp(a, b); };
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    const A = ts[i], B = ts[j]; if (unidos(A.uid, B.uid)) continue;
    const m = holgura + radio(A) + radio(B); let fuera = false;
    for (let k = 0; k < 3; k++) { if (Math.min(A.p0[k], A.p1[k]) - m > Math.max(B.p0[k], B.p1[k]) || Math.min(B.p0[k], B.p1[k]) - m > Math.max(A.p0[k], A.p1[k])) { fuera = true; break; } }
    if (fuera) continue;
    const libre = distSeg(A.p0 as V3, A.p1 as V3, B.p0 as V3, B.p1 as V3) - radio(A) - radio(B);
    if (libre < holgura) { const ca = cod.get(A.uid)?.codigo ?? A.uid, cb = cod.get(B.uid)?.codigo ?? B.uid; out.push({ a: A.uid, b: B.uid, libre: Math.round(libre), texto: `${ca} ↔ ${cb}: ${libre < 0 ? `se atraviesan (${Math.round(-libre)} mm)` : `distancia libre ${Math.round(libre)} mm`}` }); }
  }
  return out.sort((x, y) => x.libre - y.libre);
}

// ───────── 14. Auditoría de datos ─────────
export interface Hallazgo { uid: string; codigo: string; falta: string }
export function auditar3d(D: DuctRow[]): Hallazgo[] {
  const out: Hallazgo[] = [];
  for (const r of D) {
    if (r.comp) continue; const f: string[] = [], circ = r.forma === 'Circular' || r.forma === 'Circular-espiro' || (r.forma == null && (r.fDiam ?? r.eDiam) != null);
    if (circ ? (r.fDiam ?? r.eDiam) == null : (r.fAncho ?? r.eAncho) == null || (r.fAlto ?? r.eAlto) == null) f.push(circ ? 'Ø' : 'ancho/alto');
    if (!r.eCaudal) f.push('caudal'); if (!r.aire) f.push('tipo de aire'); if (!(r.linea ?? '').trim()) f.push('nº de línea'); if (!(r.longitud && r.longitud > 0)) f.push('longitud');
    if (!r.dhDiagrama) f.push('ØDh del diagrama'); if (!(r.bloque ?? '').trim()) f.push('bloque');
    if (f.length) out.push({ uid: r.uid, codigo: r.codigo ?? '', falta: `falta ${f.join(', ')}` });
  }
  return out;
}

// ───────── 15. Red + spools para INV3D ─────────
export function redParaInv3d(D: DuctRow[], lay: Map<string, Tramo3d>, res: ResultadoLim) {
  return { v: 1, from: 'HVAC', tipo: 'red-ductos-3d', juntaMm: JUNTA_MM, unidades: 'mm', ejes: 'X proa, Y babor, Z arriba',
    tramos: D.map(r => { const t = lay.get(r.uid); if (!t) return null; return { id: r.uid, codigo: r.codigo, linea: r.linea, aire: t.aire, p0: t.p0, p1: t.p1, largo: Math.round(t.long), forma: t.forma, d: t.d, a: t.a, h: t.h, espiro: !!t.espiro, pared: t.pared, aislamiento: t.ais ?? 0, brIni: t.brIni ?? null, brFin: t.brFin ?? null, componente: t.comp ?? null, spool: res.spoolDe.get(r.uid) ?? null }; }).filter(Boolean),
    spools: res.spools.map(s => ({ id: s.id, linea: s.linea, medidas: s.medidas, largo: s.largo, peso: s.peso, tramos: s.uids })), juntas: res.nJuntas };
}

// ───────── 9. Informe de revisión en PDF ─────────
export interface DatosInforme { proyecto: string; resumen?: string[]; distancias?: string[]; avisos: string[]; incumplen: string[]; colisiones: string[]; auditoria: string[]; notasAbiertas: string[]; bom: Bom; imagen?: string }
export async function informePdf(d: DatosInforme): Promise<Blob> {
  const { jsPDF } = await import('jspdf'), { default: autoTable } = await import('jspdf-autotable'), doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), mg = 12;
  doc.setFontSize(16); doc.text('Informe de revisión · Ductos 3D', mg, 16); doc.setFontSize(10); doc.text(`${d.proyecto || 'Proyecto'} · ${new Date().toLocaleDateString('es-ES')}`, mg, 22);
  if (d.imagen) { try { doc.addImage(d.imagen, 'PNG', mg, 26, W - 2 * mg, H - 40, undefined, 'FAST'); } catch { /* imagen no válida */ } }
  doc.setFontSize(7); doc.text('Captura del visor 3D', mg, H - 5);
  const sec = (titulo: string, filas: string[]) => { doc.addPage(); doc.setFontSize(12); doc.text(`${titulo} (${filas.length})`, mg, 16); autoTable(doc, { startY: 20, head: [[titulo]], body: filas.length ? filas.map(f => [f]) : [['Sin incidencias']], theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }, headStyles: { fillColor: [31, 58, 138] } }); };
  if (d.resumen) sec('Resumen de la red', d.resumen); if (d.distancias) sec('Distancias mínimas a obstáculos', d.distancias);
  sec('Avisos del modelo', d.avisos); sec('Tramos que no cumplen ØDh o velocidad', d.incumplen); sec('Colisiones y holguras', d.colisiones); sec('Datos que faltan', d.auditoria); sec('Notas de revisión abiertas', d.notasAbiertas);
  doc.addPage(); doc.setFontSize(12); doc.text(`Spools (${d.bom.spools.length}) · ${d.bom.juntas} juntas de ${JUNTA_MM} mm`, mg, 16);
  autoTable(doc, { startY: 20, head: [BOM_CAB], body: bomFilas(d.bom) as (string | number)[][], theme: 'grid', styles: { fontSize: 7, cellPadding: 1 }, headStyles: { fillColor: [31, 58, 138] } });
  return doc.output('blob');
}

// ───────── Etiquetas imprimibles de spool ─────────
/** Hoja A4 de etiquetas (2 × 5) con código, línea, medidas, longitud entre caras, peso, bridas y juntas de cada spool. */
export async function etiquetasPdf(proyecto: string, b: Bom): Promise<Blob> {
  const { jsPDF } = await import('jspdf'), doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, mg = 8, cw = (W - 2 * mg) / 2, ch = 52;
  b.spools.forEach((s, i) => {
    const k = i % 10; if (i && k === 0) doc.addPage(); const x = mg + (k % 2) * cw, y = mg + Math.floor(k / 2) * ch;
    doc.setDrawColor(0); doc.setLineWidth(0.4); doc.rect(x + 1, y + 1, cw - 2, ch - 2);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(s.id, x + 5, y + 14);
    doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text(`${proyecto || 'Proyecto'}`, x + cw - 5, y + 7, { align: 'right' });
    doc.setFontSize(10); doc.text(`Línea ${s.linea}  ·  ${s.medidas}`, x + 5, y + 22); doc.text(`Largo entre caras ${s.largo} mm  ·  ${s.peso} kg`, x + 5, y + 28);
    doc.setFontSize(8); doc.text(`Bridas: ${Object.entries(s.bridas).map(([k2, v]) => `${v}× ${k2}`).join('; ') || '—'}`, x + 5, y + 34, { maxWidth: cw - 10 });
    doc.text(`Juntas ${JUNTA_MM} mm: ${s.juntas}  ·  Codos ${s.codos}  ·  Derivaciones ${s.derivaciones}`, x + 5, y + 44);
  });
  return doc.output('blob');
}

/** Excel de la pérdida de carga por tramo (solo informativa). */
export async function perdidaExcel(filas: (string | number)[][], cab: string[], notas: string[]): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs'), wb = new ExcelJS.Workbook(), w = wb.addWorksheet('Pérdida de carga');
  w.addRow(cab).font = { bold: true }; filas.forEach(f => w.addRow(f)); w.columns.forEach((c, i) => { c.width = i === cab.length - 1 ? 60 : 16; });
  w.addRow([]); notas.forEach(n => w.addRow([n]));
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
