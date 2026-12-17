import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, HeadingLevel, WidthType, PageOrientation, Header, Footer, PageNumber, AlignmentType, ShadingType } from 'docx';
import { Project } from '../engine/types';
import { buildReport, SeccionId } from './report';
import { calcDuct, nivelesDuctos, ordenArbol } from '../engine/ducts';
import { cumplimiento, coherencia } from '../engine/cumplimiento';
import { incumplimientos } from '../engine/incumplimientos';
import { fichasDeLinea } from '../engine/terminales';
import { notasConducto } from '../engine/components';
import { SECCIONES } from '../ui/seccionesM6';
import { numVista } from '../ui/numVista';
import { ESTADOS_LINEA } from '../engine/types';

const fname = (p: Project, ext: string) => `HVAC_${(p.design.codigo || p.design.nombre || 'proyecto').replace(/[^\w-]+/g, '_')}.${ext}`;

export async function exportExcel(p: Project, incluir?: SeccionId[]) {
  const rep = buildReport(p, incluir); const wb = new ExcelJS.Workbook(); wb.creator = 'HVAC';
  rep.sections.forEach((s, i) => {
    const ws = wb.addWorksheet(s.title.slice(0, 31));
    ws.addRow(i === 0 ? [rep.title] : [s.title]).font = { bold: true, size: 13 };
    if (i === 0) rep.meta.forEach(([k, v]) => ws.addRow([k, v]));
    ws.addRow([]);
    const h = ws.addRow(s.head); h.font = { bold: true }; h.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E5E5' } }; });
    s.body.forEach(r => ws.addRow(r));
    ws.columns.forEach(c => { c.width = 16; });
    ws.getColumn(1).width = i === 0 ? 44 : 14;
  });
  saveAs(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname(p, 'xlsx'));
}

const hoy = () => new Date().toLocaleDateString('es-ES');
const cab = (p: Project) => [p.design.nombre || 'Proyecto sin nombre', p.design.codigo].filter(Boolean).join(' · ');

/** PDF: bloque de datos del proyecto en la primera página, cabecera en todas las páginas y pie con fecha y nº de página. */
export function exportPdf(p: Project, incluir?: SeccionId[]) {
  const rep = buildReport(p, incluir); const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text(rep.title, 14, 18);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90);
  doc.text(`Informe generado el ${hoy()}`, 14, 24); doc.setTextColor(0);
  autoTable(doc, { startY: 28, body: rep.meta.reduce<string[][]>((a, [k, v], i) => { if (i % 3 === 0) a.push([]); a[a.length - 1].push(k, v || '—'); return a; }, []),
    theme: 'plain', styles: { fontSize: 9, cellPadding: 1.4 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 24 }, 2: { fontStyle: 'bold', cellWidth: 28 }, 4: { fontStyle: 'bold', cellWidth: 28 } }, margin: { left: 14, right: 14 },
    tableLineColor: [0, 103, 192], tableLineWidth: 0 });
  let y = ((doc as any).lastAutoTable?.finalY ?? 40) + 8;
  doc.setDrawColor(0, 103, 192); doc.setLineWidth(0.5); doc.line(14, y - 4, W - 14, y - 4);
  rep.sections.forEach(s => {
    if (y > H - 40) { doc.addPage(); y = 22; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(0, 80, 160); doc.text(s.title, 14, y); doc.setTextColor(0);
    autoTable(doc, { startY: y + 2, head: [s.head], body: s.body, styles: { fontSize: 7, cellPadding: 1.2 }, headStyles: { fillColor: [0, 103, 192] }, theme: 'grid', margin: { left: 14, right: 14, top: 16, bottom: 14 },
      didParseCell: d => { if (s.id === 'cumpl' && d.section === 'body' && d.column.index >= 3) { const t = String(d.cell.raw); if (t === 'NO' || t === 'INCUMPLE') { d.cell.styles.textColor = [197, 15, 31]; d.cell.styles.fontStyle = 'bold'; } else if (t === 'Aviso' || t === 'Revisar') { d.cell.styles.textColor = [179, 107, 0]; d.cell.styles.fontStyle = 'bold'; } } if (s.id === 'incumpl' && d.section === 'body' && d.column.index === 0) { const t = String(d.cell.raw); if (t === 'Incumple') d.cell.styles.textColor = [197, 15, 31]; else if (t === 'Aviso') d.cell.styles.textColor = [179, 107, 0]; d.cell.styles.fontStyle = 'bold'; } } });
    y = ((doc as any).lastAutoTable?.finalY ?? y) + 10;
  });
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110);
    if (i > 1) { doc.text(cab(p), 14, 9); doc.text('HVAC · Ventilación', W - 14, 9, { align: 'right' }); doc.setDrawColor(200); doc.setLineWidth(0.2); doc.line(14, 11, W - 14, 11); }
    doc.line(14, H - 10, W - 14, H - 10); doc.text(`${cab(p)} · ${hoy()}`, 14, H - 6); doc.text(`Página ${i} de ${n}`, W - 14, H - 6, { align: 'right' }); doc.setTextColor(0);
  }
  doc.save(fname(p, 'pdf'));
}

/** Word: título y tabla de datos del proyecto, cabecera y pie (con nº de página) en todas las hojas. */
export async function exportWord(p: Project, incluir?: SeccionId[]) {
  const rep = buildReport(p, incluir);
  const cell = (t: string, o: { bold?: boolean; fill?: string; color?: string } = {}) => new TableCell({ shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined, children: [new Paragraph({ children: [new TextRun({ text: t, bold: o.bold, size: 14, color: o.color })] })] });
  const metaRows: TableRow[] = []; for (let i = 0; i < rep.meta.length; i += 3) metaRows.push(new TableRow({ children: rep.meta.slice(i, i + 3).flatMap(([k, v]) => [cell(k, { bold: true, fill: 'EEF3FA' }), cell(v || '—')]) }));
  const kids: (Paragraph | Table)[] = [new Paragraph({ text: rep.title, heading: HeadingLevel.TITLE }),
    new Paragraph({ children: [new TextRun({ text: `Informe generado el ${hoy()}`, color: '666666', size: 18 })] }), new Paragraph(''),
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: metaRows }), new Paragraph('')];
  rep.sections.forEach(s => {
    kids.push(new Paragraph({ text: s.title, heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 100 } }));
    kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ tableHeader: true, children: s.head.map(h => cell(h, { bold: true, fill: 'D9E6F5' })) }),
      ...s.body.map(r => new TableRow({ children: r.map((c, j) => s.id === 'incumpl' && j === 0 ? cell(c, { bold: true, color: c === 'Incumple' ? 'C50F1F' : c === 'Aviso' ? 'B36B00' : undefined }) : cell(c)) }))] }));
  });
  const doc = new Document({ sections: [{ properties: { page: { size: { orientation: PageOrientation.LANDSCAPE } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${cab(p)}  ·  HVAC Ventilación`, size: 16, color: '666666' })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${hoy()}  ·  Página `, size: 16, color: '666666' }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '666666' }), new TextRun({ text: ' de ', size: 16, color: '666666' }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '666666' })] })] }) },
    children: kids }] });
  saveAs(await Packer.toBlob(doc), fname(p, 'docx'));
}

const AZUL_CLIENTE = 'FFBDD7EE';
/** Exporta la tabla de Conductos (con valores numéricos) a un .xlsx. */
export async function exportDuctosExcel(p: Project) {
  const niv = nivelesDuctos(p.ducts); const wb = new ExcelJS.Workbook(); wb.creator = 'HVAC';
  const ws = wb.addWorksheet('Conductos');
  const head = ['ID', 'Bloque', 'Sistema', 'Nivel', 'Ref.', 'Sale de (Ref.)', 'Continuación de (Ref.)', 'Nº línea', 'Tipo conducto', 'ØDh diagrama (mm)', 'V teórica diagrama (m/s)', 'Q diagrama (m³/h)', 'Alto conducto (mm)', 'Ancho conducto (mm)', 'Diámetro conducto (mm)', 'V calculada en ducto (m/s)', 'ØDh calculado (mm)'];
  const h = ws.addRow(head); h.font = { bold: true }; h.alignment = { wrapText: true, vertical: 'middle' };
  h.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E5E5' } }; });
  const r2 = (v: number | null | undefined, d: number) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
  const ref = new Map(p.ducts.map(x => [x.uid, x.codigo || '']));
  ordenArbol(p.ducts).forEach((r, k) => { const c = calcDuct(r, p.design);
    const row = ws.addRow([k + 1, r.bloque || null, r.sistema, niv.get(r.uid) ?? 1, r.codigo || null, r.padre ? ref.get(r.padre) || null : null, r.continuaDe ? ref.get(r.continuaDe) || null : null, r.linea || null, r.forma ?? null, r.dhDiagrama ?? null, r2(c.velTeor, 2), r.eCaudal ?? null, r.fAlto ?? null, r.fAncho ?? null, r.fDiam ?? null, r2(c.velForan, 2), r2(c.dEq, 1)]);
    const dc = row.getCell(17); if (c.dhOk != null) dc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.dhOk ? 'FFC6EFCE' : 'FFFFC7CE' } };
    row.outlineLevel = Math.min(7, (niv.get(r.uid) ?? 1) - 1);
    const vc = row.getCell(16); if (c.state === 'low' || c.state === 'equal') vc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6EFCE' } }; else if (c.state === 'high') vc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.dhOk === true ? AZUL_CLIENTE : 'FFFFC7CE' } }; // velocidad alta pero ØDh del diagrama (cliente) cumplido: azul
  });
  ws.addRow([]);
  const ley = (argb: string, txt: string) => { const lr = ws.addRow([null, txt]); lr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } }; lr.getCell(1).border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }; };
  const lt = ws.addRow(['Leyenda']); lt.font = { bold: true };
  ley('FFC6EFCE', 'Verde: cumple (OK)'); ley('FFFFC7CE', 'Rojo: no cumple'); ley(AZUL_CLIENTE, 'Azul: de acuerdo a Cliente (ØDh del diagrama cumplido; la velocidad calculada supera la teórica, se mantiene por ser el ØDh indicado por el cliente)');
  ws.columns.forEach((c, i) => { c.width = i === 7 ? 18 : 14; }); ws.views = [{ state: 'frozen', ySplit: 1 }];
  saveAs(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname(p, 'xlsx').replace('HVAC_', 'Conductos_'));
}

/** Paquete de documentación: un PDF por sistema con tablas del módulo 2, cumplimiento, avisos y fichas del módulo 6 aplicables a cada línea . */
export function sistemasDelProyecto(p: Project): string[] { return [...new Set(p.ducts.map(r => String(r.sistema ?? 'sin sistema')))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })); }
export async function exportPaquetePdf(p: Project, sistemas?: string[]) {
  const lista = sistemas ?? sistemasDelProyecto(p);
  for (const sis of lista) { pdfSistema(p, sis); await new Promise(r => setTimeout(r, 400)); }
  return lista.length;
}
function pdfSistema(p: Project, sis: string) {
  const ducts = ordenArbol(p.ducts).filter(r => String(r.sistema ?? 'sin sistema') === sis), uids = new Set(ducts.map(r => r.uid));
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }); const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text(`Sistema ${sis}`, 14, 18);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90);
  doc.text([p.design.nombre, p.design.codigo, p.design.cliente, p.design.buque].filter(Boolean).join(' · ') || 'Proyecto sin nombre', 14, 24); doc.text(`Generado el ${hoy()} · ${ducts.length} líneas`, 14, 29); doc.setTextColor(0);
  const niv = nivelesDuctos(p.ducts); const f1 = (v: number | null | undefined, d = 1) => (v == null ? '' : v.toLocaleString('es-ES', { maximumFractionDigits: d }));
  const sec = (t: string, y: number) => { if (y > H - 40) { doc.addPage(); y = 22; } doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(0, 80, 160); doc.text(t, 14, y); doc.setTextColor(0); return y; };
  const tabla = (y: number, head: string[], body: string[][]) => { autoTable(doc, { startY: y + 2, head: [head], body, styles: { fontSize: 7, cellPadding: 1.2 }, headStyles: { fillColor: [0, 103, 192] }, theme: 'grid', margin: { left: 14, right: 14, top: 16 } }); return ((doc as any).lastAutoTable?.finalY ?? y) + 9; };
  let y = sec('1. Conductos del sistema (módulo 2)', 38);
  y = tabla(y, ['Ref.', 'Nivel', 'Nº línea', 'Bloque', 'Tipo', 'ØDh diag. (mm)', 'Q diag. (m³/h)', 'V teór. (m/s)', 'Alto', 'Ancho', 'Ø', 'V calc. (m/s)', 'ØDh calc. (mm)', 'Estado', 'Comentario'],
    ducts.map(r => { const c = calcDuct(r, p.design); return [r.codigo ?? String(r.id), String(niv.get(r.uid) ?? 1), r.linea ?? '', r.bloque, r.forma ?? '', f1(r.dhDiagrama), f1(r.eCaudal), f1(c.velTeor, 2), f1(r.fAlto, 0), f1(r.fAncho, 0), f1(r.fDiam, 0), f1(c.velForan), f1(c.dEq), ESTADOS_LINEA.find(e => e[0] === (r.estado ?? 'pendiente'))![1], r.comentario ?? '']; }));
  const sim = { ok: 'Sí', no: 'NO', aviso: 'Aviso', na: '–' } as const, ks = ['vel', 'dh', 'asp', 'esp', 'term', 'v5401', 'bif', 'datos'];
  y = sec('2. Cumplimiento del pliego por línea', y);
  y = tabla(y, ['Ref.', 'Nº línea', 'Velocidad', 'ØDh', 'Aspecto', 'Espirotubo', 'Terminal', '5.4.0.1', 'Bifurc.', 'Datos', 'Resultado'],
    cumplimiento(p).filter(x => uids.has(x.uid)).map(x => [x.ref, x.linea, ...ks.map(k => sim[x.celdas[k].e]), x.global === 'no' ? 'INCUMPLE' : x.global === 'aviso' ? 'Revisar' : 'Cumple']));
  const av = [...incumplimientos(p), ...coherencia(p)].filter(i => i.modulo === 'ductos' && uids.has(i.uid));
  y = sec('3. Incumplimientos y avisos de coherencia', y);
  y = tabla(y, ['Gravedad', 'Ref.', 'Nº línea', 'Detalle'], av.length ? av.map(i => [i.gravedad === 'error' ? 'Incumple' : 'Aviso', i.ref, i.linea, i.mensaje]) : [['', '', '', 'Sin incumplimientos ni avisos']]);
  y = sec('4. Fichas del módulo 6 aplicables a cada línea', y);
  doc.setFontSize(8); doc.setTextColor(179, 0, 32); doc.setFont('helvetica', 'bold'); doc.text('USAR BAJO SU RESPONSABILIDAD', 14, y + 5); doc.setTextColor(0); doc.setFont('helvetica', 'normal');
  y = tabla(y + 6, ['Ref.', 'Nº línea', 'Medidas', 'Fichas aplicables (apartado del módulo 6)', 'Observaciones'],
    ducts.map(r => {
      const circ = r.forma ? r.forma.startsWith('Circular') : (r.fDiam ?? 0) > 0, nc = notasConducto(circ ? { d: r.fDiam } : { a: r.fAlto, b: r.fAncho });
      const fichas = fichasDeLinea(r).map(sb => SECCIONES.find(x => x.sub === sb)).filter(Boolean).map(x => `${numVista(x!.num)} ${x!.titulo.replace(/ \(.*/, '')}`).join('; ');
      return [r.codigo ?? '', r.linea ?? '', circ ? (r.fDiam ? `Ø${r.fDiam}` : '') : r.fAlto && r.fAncho ? `${r.fAlto}×${r.fAncho}` : '', fichas, nc?.acero ? `Sección ${nc.area.toFixed(3)} m² > 0,075 m²: acero (nota 3e)` : ''];
    }));
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110);
    if (i > 1) { doc.text(`${cab(p)} · Sistema ${sis}`, 14, 9); doc.setDrawColor(200); doc.setLineWidth(0.2); doc.line(14, 11, W - 14, 11); }
    doc.line(14, H - 10, W - 14, H - 10); doc.text(`${cab(p)} · ${hoy()}`, 14, H - 6); doc.text(`Página ${i} de ${n}`, W - 14, H - 6, { align: 'right' }); doc.setTextColor(0); }
  doc.save(`HVAC_${(p.design.codigo || p.design.nombre || 'proyecto').replace(/[^\w-]+/g, '_')}_sistema_${sis.replace(/[^\w-]+/g, '_')}.pdf`);
}

/** Lista de materiales de una línea del apartado 6 (sin códigos COPIC). */
export async function exportBomExcel(titulo: string, filas: { nombre: string; dim: string; cantidad: number; longitud: number | null; masa: number | null }[]) {
  const wb = new ExcelJS.Workbook(); wb.creator = 'HVAC'; const ws = wb.addWorksheet('Lista de materiales');
  const h = ws.addRow(['#', 'Elemento', 'Dimensión', 'Cantidad', 'Longitud total (mm)', 'Masa total (kg)']); h.font = { bold: true };
  h.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E5E5' } }; });
  filas.forEach((f, i) => ws.addRow([i + 1, f.nombre, f.dim, f.cantidad, f.longitud, f.masa == null ? null : Math.round(f.masa * 10) / 10]));
  ws.addRow([]); ws.addRow([titulo]).font = { italic: true };
  ws.columns.forEach((c, i) => { c.width = i === 1 ? 34 : 18; });
  saveAs(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Lista_materiales_linea.xlsx');
}
