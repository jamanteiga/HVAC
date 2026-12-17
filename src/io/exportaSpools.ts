import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DuctRow } from '../engine/types';
import type { Tramo3d } from '../engine/ductos3d';
import { type ResultadoSpools, JUNTA_MM } from '../engine/spools3d';

const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
/** Proyección isométrica (x: proa, y: babor, z: arriba) → plano (u hacia la derecha, v hacia arriba), en mm. */
export const iso = (p: readonly number[]): [number, number] => [(p[0] - p[1]) * C30, (p[0] + p[1]) * S30 + p[2]];

export interface SegIso { uid: string; spool: string | null; codigo: string; a: [number, number]; b: [number, number]; long: number; medidas: string; comp?: string; brIni: boolean; brFin: boolean; pts: { cat: string; d: number }[] }
export function segmentosIso(D: DuctRow[], lay: Map<string, Tramo3d>, res: ResultadoSpools): SegIso[] {
  const cod = new Map(D.map(r => [r.uid, r.codigo ?? '']));
  return [...lay.values()].map(t => ({ uid: t.uid, spool: res.spoolDe.get(t.uid) ?? null, codigo: cod.get(t.uid) ?? '', a: iso(t.p0), b: iso(t.p1), long: Math.round(t.long), medidas: t.forma === 'circ' ? `Ø${t.d}` : `${t.a}x${t.h}`, comp: t.comp, brIni: !!t.brIni, brFin: !!t.brFin, pts: (t.pts ?? []).map(p => ({ cat: p.cat, d: p.d })) }));
}
const PAL: [number, number, number][] = [[31, 119, 180], [214, 39, 40], [44, 160, 44], [255, 127, 14], [148, 103, 189], [140, 86, 75], [227, 119, 194], [23, 190, 207], [188, 189, 34], [90, 90, 90]];
export const colSpool = (id: string | null) => (id ? PAL[(parseInt(id.slice(1), 10) - 1 + PAL.length) % PAL.length] : [120, 120, 120] as [number, number, number]);

function caja(segs: SegIso[]) { const xs = segs.flatMap(s => [s.a[0], s.b[0]]), ys = segs.flatMap(s => [s.a[1], s.b[1]]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }

/** Dibuja los segmentos en el recuadro (x, y, w, h) de la hoja, a escala común. Devuelve la función de conversión. */
function dibuja(doc: jsPDF, segs: SegIso[], x: number, y: number, w: number, h: number, cotas: boolean, rotulos: boolean) {
  if (!segs.length) return;
  const b = caja(segs), bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0), k = Math.min((w - 24) / bw, (h - 24) / bh), ox = x + (w - bw * k) / 2, oy = y + (h + bh * k) / 2;
  const P = (p: [number, number]): [number, number] => [ox + (p[0] - b.x0) * k, oy - (p[1] - b.y0) * k];
  doc.setDrawColor(200); doc.rect(x, y, w, h);
  const cen = new Map<string, { x: number; y: number; n: number }>();
  for (const s of segs) {
    const [c0, c1, c2] = colSpool(s.spool), a = P(s.a), e = P(s.b), cp = !!s.comp;
    doc.setDrawColor(c0, c1, c2); doc.setLineWidth(cp ? 1.6 : 0.7); if (cp) doc.setLineDashPattern([1.2, 0.8], 0); doc.line(a[0], a[1], e[0], e[1]); doc.setLineDashPattern([], 0);
    const dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    doc.setLineWidth(0.5); const tick = (p: [number, number]) => doc.line(p[0] - nx * 1.8, p[1] - ny * 1.8, p[0] + nx * 1.8, p[1] + ny * 1.8);
    if (s.brIni) tick(a); if (s.brFin) tick(e);
    for (const q of s.pts) { const f = s.long > 0 ? q.d / s.long : 0, pp: [number, number] = [a[0] + dx * f, a[1] + dy * f]; doc.setDrawColor(146, 64, 14); doc.circle(pp[0], pp[1], 1.1, 'S'); doc.setFontSize(5); doc.setTextColor(146, 64, 14); doc.text(q.cat === 'pen' ? 'P' : q.cat === 'tapa' ? 'T' : 'S', pp[0] + 1.6, pp[1] - 1.2); doc.setTextColor(0); }
    if (cotas && s.long > 0) { doc.setFontSize(6); doc.setTextColor(0); doc.text(`${s.long}`, (a[0] + e[0]) / 2 + nx * 2.6, (a[1] + e[1]) / 2 + ny * 2.6, { align: 'center' }); }
    if (s.spool && !cp) { const m = cen.get(s.spool) ?? { x: 0, y: 0, n: 0 }; m.x += (a[0] + e[0]) / 2; m.y += (a[1] + e[1]) / 2; m.n++; cen.set(s.spool, m); }
  }
  if (rotulos) for (const [id, m] of cen) { const [c0, c1, c2] = colSpool(id); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(c0, c1, c2); doc.text(id, m.x / m.n + 2, m.y / m.n - 2.5); doc.setTextColor(0); doc.setFont('helvetica', 'normal'); }
  doc.setLineWidth(0.2); doc.setDrawColor(0);
  // brújula isométrica
  const bx = x + w - 20, by = y + h - 8; doc.setFontSize(6);
  for (const [t, v] of [['Proa', iso([1, 0, 0])], ['Babor', iso([0, 1, 0])], ['Arriba', iso([0, 0, 1])]] as [string, [number, number]][]) { doc.line(bx, by, bx + v[0] * 8, by - v[1] * 8); doc.text(t, bx + v[0] * 9.5, by - v[1] * 9.5, { align: 'center' }); }
}

export interface SpoolsPdf { proyecto: string; D: DuctRow[]; lay: Map<string, Tramo3d>; res: ResultadoSpools }
export function exportarSpoolsPdf(v: SpoolsPdf) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = 297, H = 210, mg = 10, fecha = new Date().toLocaleDateString('es-ES'), segs = segmentosIso(v.D, v.lay, v.res);
  const cab = (t: string) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(t, mg, 12); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text(`${v.proyecto || 'Proyecto'}  ·  ${fecha}`, mg, 17); };
  cab('Isométrico de spools · general'); dibuja(doc, segs, mg, 20, W - 2 * mg, H - 30, false, true);
  doc.setFontSize(7); doc.text('Isométrico sin escala de ángulos reales · cotas en mm · trazo discontinuo = accesorio en línea · marca transversal = brida · P/T/S = penetración/tapa/sonda', mg, H - 5);
  doc.addPage(); cab('Lista de spools y accesorios');
  autoTable(doc, { startY: 20, head: [['Spool', 'Línea', 'Medidas', 'Tramos', 'Long. entre caras (mm)', 'Peso chapa (kg)', 'Bridas', 'Ramales', 'Penetr./tapas/sondas']], body: v.res.spools.map(s => [s.id, s.linea, s.medidas, String(s.uids.length), String(s.largo), String(s.peso), String(s.nBridas), String(s.nRamales), String(s.nPuntos)]), theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }, headStyles: { fillColor: [60, 60, 60] },
    foot: [['Total', '', '', String(v.res.spools.reduce((a, s) => a + s.uids.length, 0)), String(v.res.spools.reduce((a, s) => a + s.largo, 0)), String(Math.round(v.res.spools.reduce((a, s) => a + s.peso, 0) * 10) / 10), '', '', '']], footStyles: { fillColor: [230, 230, 230], textColor: 0 } });
  if (v.res.accesorios.length) autoTable(doc, { startY: ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 20) + 8, head: [['Cód.', 'Accesorio', 'Largo (mm)', 'Entre spool', 'y spool']], body: v.res.accesorios.map(a => [a.codigo, a.nombre, String(a.largo), a.spoolAntes ?? '—', a.spoolDespues ?? '—']), theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }, headStyles: { fillColor: [60, 60, 60] } });
  doc.setFontSize(7); doc.text(`Peso de chapa de acero (densidad 7850 kg/m3) sin aislante ni accesorios. ${v.res.nJuntas} junta(s) de ${JUNTA_MM} mm entre bridas; longitud medida entre caras de brida.`, mg, H - 5);
  for (const s of v.res.spools) {
    doc.addPage(); const mios = segs.filter(x => x.spool === s.id); cab(`Spool ${s.id} · ${s.linea} · ${s.medidas} · ${s.largo} mm · ${s.peso} kg`);
    dibuja(doc, mios, mg, 20, W - 2 * mg, 120, true, false);
    autoTable(doc, { startY: 146, head: [['Cód.', 'Medidas', 'Long. (mm)', 'Brida ini.', 'Brida fin', 'Puntos']], body: mios.map(m => [m.codigo, m.medidas, String(m.long), m.brIni ? 'Sí' : '', m.brFin ? 'Sí' : '', m.pts.map(p => `${p.cat}@${p.d}`).join(' ')]), theme: 'grid', styles: { fontSize: 7.5, cellPadding: 0.8 }, headStyles: { fillColor: [60, 60, 60] }, margin: { left: mg, right: mg } });
  }
  doc.save(`spools_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** DXF (ASCII, AutoCAD R12) del isométrico: una capa por spool con el eje de cada tramo, capa de cotas, accesorios y rótulos. */
export function dxfSpools(D: DuctRow[], lay: Map<string, Tramo3d>, res: ResultadoSpools): string {
  const segs = segmentosIso(D, lay, res), o: string[] = [], g = (c: number, v: string | number) => o.push(String(c), String(v));
  const capas = [...new Set(segs.map(s => (s.comp ? 'ACCESORIOS' : s.spool ?? 'SIN_SPOOL'))), 'COTAS', 'ROTULOS', 'BRIDAS'];
  g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$INSUNITS'); g(70, 4); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES'); g(0, 'TABLE'); g(2, 'LAYER'); g(70, capas.length);
  capas.forEach((n, i) => { g(0, 'LAYER'); g(2, n); g(70, 0); g(62, (i % 7) + 1); g(6, 'CONTINUOUS'); });
  g(0, 'ENDTAB'); g(0, 'ENDSEC'); g(0, 'SECTION'); g(2, 'ENTITIES');
  const f = (n: number) => n.toFixed(3), linea = (l: string, a: [number, number], b: [number, number]) => { g(0, 'LINE'); g(8, l); g(10, f(a[0])); g(20, f(a[1])); g(30, 0); g(11, f(b[0])); g(21, f(b[1])); g(31, 0); };
  const texto = (l: string, p: [number, number], h: number, t: string, ang = 0) => { g(0, 'TEXT'); g(8, l); g(10, f(p[0])); g(20, f(p[1])); g(30, 0); g(40, h); g(1, t.replace(/[^\x20-\x7E]/g, c => (c === 'Ø' ? '%%c' : c === '·' ? '-' : '?'))); g(50, f(ang)); };
  const cen = new Map<string, { x: number; y: number; n: number }>();
  for (const s of segs) {
    const l = s.comp ? 'ACCESORIOS' : s.spool ?? 'SIN_SPOOL'; linea(l, s.a, s.b);
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, m: [number, number] = [(s.a[0] + s.b[0]) / 2 + nx * 90, (s.a[1] + s.b[1]) / 2 + ny * 90];
    if (s.long > 0) texto('COTAS', m, 60, String(s.long), (Math.atan2(dy, dx) * 180) / Math.PI);
    const tick = (p: [number, number]) => linea('BRIDAS', [p[0] - nx * 80, p[1] - ny * 80], [p[0] + nx * 80, p[1] + ny * 80]); if (s.brIni) tick(s.a); if (s.brFin) tick(s.b);
    if (s.spool && !s.comp) { const c = cen.get(s.spool) ?? { x: 0, y: 0, n: 0 }; c.x += (s.a[0] + s.b[0]) / 2; c.y += (s.a[1] + s.b[1]) / 2; c.n++; cen.set(s.spool, c); }
  }
  for (const [id, c] of cen) texto('ROTULOS', [c.x / c.n + 60, c.y / c.n + 120], 110, id);
  g(0, 'ENDSEC'); g(0, 'EOF'); return o.join('\r\n');
}
