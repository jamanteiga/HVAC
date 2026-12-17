import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface Memoria82 {
  proyecto: string; fecha: string; caso: string;
  datos: [string, string][];
  pens: { n: number; X: string; A: string; h: string; zona: string; b: string; D1: string; hMax: string; est: string }[];
  reglas: { txt: string; valor: string; lim: string; est: string }[];
  avisos: string[]; global: string; svg?: SVGSVGElement | null; /** zona completa de la ficha (cuadros de tamaños posibles, figura, contraconductos): se captura tal como se ve */ captura?: HTMLElement | null;
}

/** SVG de la figura → PNG sobre fondo blanco (para incrustar en el PDF). */
async function svgAPng(svg: SVGSVGElement): Promise<{ url: string; w: number; h: number } | null> {
  try {
    const vb = svg.viewBox.baseVal, w = vb && vb.width ? vb.width : svg.clientWidth, h = vb && vb.height ? vb.height : svg.clientHeight; if (!w || !h) return null;
    const cl = svg.cloneNode(true) as SVGSVGElement; cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', String(w)); cl.setAttribute('height', String(h));
    cl.querySelectorAll('foreignObject,title').forEach(e => e.remove());
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
    const img = new Image(); await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error('svg')); img.src = src; });
    const k = 2, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const g = cv.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/png'), w, h };
  } catch { return null; }
}

/** Helvetica estándar de jsPDF no tiene ≤ ≥ ✓ ✗ ₁…: se sustituyen por equivalentes ASCII. */
const S = (v: string) => v.replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/✓/g, 'OK').replace(/✗/g, 'NO').replace(/₁/g, '1').replace(/₂/g, '2').replace(/₃/g, '3').replace(/→/g, '->').replace(/Ø/g, 'D').replace(/—/g, '-').replace(/−/g, '-').replace(/·/g, '·');
const deep = <T,>(x: T): T => typeof x === 'string' ? S(x) as unknown as T : Array.isArray(x) ? x.map(deep) as unknown as T : x && typeof x === 'object' && !(x instanceof Element) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deep(v)])) as T : x;

/** Captura de la zona de la ficha tal como se ve (cuadros, figura, contraconductos), sobre fondo blanco y sin los botones. */
async function capturaPng(el: HTMLElement): Promise<{ url: string; w: number; h: number } | null> {
  try {
    const { default: html2canvas } = await import('html2canvas');
    const cv = await html2canvas(el, { backgroundColor: '#ffffff', scale: 2, logging: false, useCORS: true, ignoreElements: n => n.hasAttribute?.('data-html2canvas-ignore') });
    return { url: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
  } catch { return null; }
}

export async function memoria82Pdf(m0: Memoria82): Promise<string> {
  const m = { ...deep({ ...m0, svg: undefined, captura: undefined }), svg: m0.svg, captura: m0.captura } as Memoria82;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, mg = 14;
  doc.setFontSize(15); doc.setFont('helvetica', 'bold'); doc.text('Memoria de cálculo · 8.2 Refuerzos primarios', mg, 18);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text(`Proyecto: ${m.proyecto || '—'}   ·   Fecha: ${m.fecha}   ·   Caso del refuerzo: ${m.caso}`, mg, 24);
  doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(m.global.startsWith('NO') ? 190 : 30, m.global.startsWith('NO') ? 30 : 110, 30); doc.text(`Resultado: ${m.global}`, mg, 31); doc.setTextColor(0);
  autoTable(doc, { startY: 35, head: [['Dato', 'Valor']], body: m.datos, theme: 'grid', styles: { fontSize: 8.5, cellPadding: 1.2 }, headStyles: { fillColor: [60, 60, 60] }, margin: { left: mg, right: mg }, tableWidth: 90 });
  let y = (doc as any).lastAutoTable.finalY + 6;
  autoTable(doc, { startY: y, head: [['Pen.', 'X', 'A', 'h', 'Zona', 'b', 'D1', 'h máx.', 'Estado']], body: m.pens.map(p => [p.n, p.X, p.A, p.h, p.zona, p.b, p.D1, p.hMax, p.est]), theme: 'grid', styles: { fontSize: 8.5, cellPadding: 1.2 }, headStyles: { fillColor: [60, 60, 60] }, margin: { left: mg, right: mg } });
  y = (doc as any).lastAutoTable.finalY + 6;
  autoTable(doc, { startY: y, head: [['Regla de la norma', 'Valor', 'Límite', 'Estado']], body: m.reglas.map(r => [r.txt, r.valor, r.lim, r.est]), theme: 'grid', styles: { fontSize: 8, cellPadding: 1.1 }, headStyles: { fillColor: [60, 60, 60] }, columnStyles: { 0: { cellWidth: 98 } }, margin: { left: mg, right: mg },
    didParseCell: d => { if (d.section === 'body' && d.column.index === 3) d.cell.styles.textColor = String(d.cell.raw).startsWith('✗') ? [190, 30, 30] : [30, 110, 30]; } });
  y = (doc as any).lastAutoTable.finalY + 6;
  if (m.avisos.length) { doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.text('Avisos', mg, y); doc.setFont('helvetica', 'normal'); y += 4; m.avisos.forEach(a => { const l = doc.splitTextToSize('• ' + a, W - 2 * mg); if (y + l.length * 4 > 285) { doc.addPage(); y = 16; } doc.text(l, mg, y); y += l.length * 4 + 1; }); y += 3; }
  let fig = m.captura ? await capturaPng(m.captura) : null;
  if (!fig && m.svg) fig = await svgAPng(m.svg);
  if (fig) {
    doc.addPage(); doc.setFillColor(66, 165, 245); doc.rect(mg, 14, W - 2 * mg, 7, 'F'); doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(255); doc.text('PENETRACIONES EN REFUERZOS PRIMARIOS (BAOS Y ESLORAS)', mg + 2, 19); doc.setTextColor(0);
    const wMax = W - 2 * mg, hMax = 297 - 30 - 20, k = Math.min(wMax / fig.w, hMax / fig.h); doc.addImage(fig.url, 'PNG', mg, 24, fig.w * k, fig.h * k);
  }
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(120); doc.text(`HVAC · 8.2 Refuerzos primarios · ${i}/${n}`, mg, 292); doc.setTextColor(0); }
  const nombre = `HVAC-Memoria-8.2-${m.fecha.replace(/[^\d]/g, '').slice(0, 12)}.pdf`; doc.save(nombre); return nombre;
}
