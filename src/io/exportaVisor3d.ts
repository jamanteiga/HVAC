import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AIRES, infoAire, nomenclatura, nombreServicio } from '../engine/ductos3d';
import type { Tramo3d, Aviso3d } from '../engine/ductos3d';
import type { DuctRow } from '../engine/types';

export interface Visor3dPdf { proyecto: string; imagen: string | null; filas: DuctRow[]; tramos: Map<string, Tramo3d>; avisos: Aviso3d[]; ancho: number; alto: number }

/** PDF del visor 3D: hoja 1 con la vista actual (fondo blanco) y la leyenda; siguientes hojas con la tabla de tramos y los avisos. */
export function exportarVisor3d(v: Visor3dPdf) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = 297, H = 210, mg = 10, fecha = new Date().toLocaleDateString('es-ES');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Red de conductos · Vista 3D', mg, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(`${v.proyecto || 'Proyecto'}  ·  ${fecha}  ·  ${v.filas.length} tramos`, mg, 17);
  const aw = W - 2 * mg - 52, ah = H - 28 - mg;
  if (v.imagen) {
    const r = v.ancho / Math.max(1, v.alto); let iw = aw, ih = aw / r; if (ih > ah) { ih = ah; iw = ah * r; }
    doc.setDrawColor(180); doc.rect(mg, 22, iw, ih); doc.addImage(v.imagen, 'PNG', mg, 22, iw, ih);
  }
  // Leyenda
  const lx = W - mg - 48; let ly = 26; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('Sentido del aire', lx, ly); doc.setFont('helvetica', 'normal'); ly += 5;
  for (const a of AIRES) { doc.setTextColor((a.color >> 16) & 255, (a.color >> 8) & 255, a.color & 255); doc.text('->', lx, ly); doc.setTextColor(0); doc.text(`${a.nombre} (${a.abr})`, lx + 8, ly); ly += 5; }
  doc.setFontSize(8); doc.text('Ejes: +X proa · +Y babor · +Z arriba', lx, ly + 3);
  // Tabla de tramos
  doc.addPage();
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Tramos', mg, 12);
  const cuerpo = v.filas.map(r => {
    const t = v.tramos.get(r.uid), n = nomenclatura(r.linea), dim = !t ? '' : t.forma === 'circ' ? `Ø${t.d}` : `${t.a}x${t.h}`;
    return [r.codigo ?? '', r.linea ?? '', n.servicio ? nombreServicio(n.servicio) : '', infoAire(r.aire).nombre, r.forma ?? '', dim, t ? String(t.pared) : '', t ? String(Math.round(t.long)) : '', t?.libre ? `Libre (${t.v.map(c => Math.round(c * 1000) / 1000).join(', ')})` : r.dir ?? t?.dir ?? '', t ? `${Math.round(t.p0[0])}, ${Math.round(t.p0[1])}, ${Math.round(t.p0[2])}` : '', t ? `${Math.round(t.p1[0])}, ${Math.round(t.p1[1])}, ${Math.round(t.p1[2])}` : ''];
  });
  autoTable(doc, { startY: 16, head: [['Cód.', 'Línea', 'Servicio', 'Aire', 'Tipo', 'Medidas (mm)', 'Espesor', 'Long. (mm)', 'Sentido', 'Inicio X,Y,Z', 'Final X,Y,Z']], body: cuerpo, theme: 'grid', styles: { fontSize: 7.5, cellPadding: 1 }, headStyles: { fillColor: [60, 60, 60] }, margin: { left: mg, right: mg } });
  if (v.avisos.length) {
    const cod = (u: string) => v.filas.find(r => r.uid === u)?.codigo ?? '';
    autoTable(doc, { startY: ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 20) + 8, head: [['Tramo', 'Aviso']], body: v.avisos.map(a => [cod(a.uid), a.texto]), theme: 'grid', styles: { fontSize: 7.5, cellPadding: 1 }, headStyles: { fillColor: [160, 40, 40] }, margin: { left: mg, right: mg } });
  }
  doc.save(`visor3d_${new Date().toISOString().slice(0, 10)}.pdf`);
}
