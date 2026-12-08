import * as THREE from 'three';
import type { Escena } from '../engine/escena3d';
import { grupoDeEscena } from '../ui/Visor3D';
import { coordsCadena, circulosDe, resumenTaladros, tablaPiezas, type Circulo } from './cotas2d';

/** Plano 2D acotado (alzado, perfil, planta e isométrica) generado a partir de la escena 3D de una ficha. */
export interface Seg { a: [number, number]; b: [number, number]; vis: boolean }
export interface Vista { nombre: string; segs: Seg[]; minX: number; maxX: number; minY: number; maxY: number; acotar: boolean; bx: [number, number, number]; by: [number, number, number]; eje: 'x' | 'y' | 'z' | null }

const DEFS: { nombre: string; d: [number, number, number]; up: [number, number, number]; acotar: boolean }[] = [
  { nombre: 'ALZADO', d: [0, 0, 1], up: [0, 1, 0], acotar: true },
  { nombre: 'PERFIL', d: [1, 0, 0], up: [0, 1, 0], acotar: true },
  { nombre: 'PLANTA', d: [0, 1, 0], up: [0, 0, -1], acotar: true },
  { nombre: 'ISOMÉTRICA', d: [1, 0.7, 1.2], up: [0, 1, 0], acotar: false },
];
/** Escalas normalizadas (denominador), de mayor a menor ampliación. */
export const ESCALAS = [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500];
const MAX_MUESTRAS = 9000;

function aristas(grupo: THREE.Group): [THREE.Vector3, THREE.Vector3][] {
  grupo.updateMatrixWorld(true);
  const out: [THREE.Vector3, THREE.Vector3][] = [];
  grupo.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const pos = new THREE.EdgesGeometry(m.geometry, 30).getAttribute('position');
    for (let i = 0; i + 1 < pos.count; i += 2) out.push([new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld), new THREE.Vector3().fromBufferAttribute(pos, i + 1).applyMatrix4(m.matrixWorld)]);
  });
  return out;
}

export function vistasDe(escena: Escena): Vista[] {
  const grupo = grupoDeEscena(escena);
  const meshes: THREE.Mesh[] = [];
  grupo.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { meshes.push(m); (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { x.side = THREE.DoubleSide; }); } });
  const ar = aristas(grupo);
  const tam = new THREE.Box3().setFromObject(grupo).getSize(new THREE.Vector3()).length() || 1;
  const rc = new THREE.Raycaster();
  const vistas = DEFS.map(def => {
    const d = new THREE.Vector3(...def.d).normalize(), up = new THREE.Vector3(...def.up).normalize();
    const bx = new THREE.Vector3().crossVectors(up, d).normalize(), by = new THREE.Vector3().crossVectors(d, bx).normalize();
    const prj = (p: THREE.Vector3): [number, number] => [p.dot(bx), p.dot(by)];
    const conOculta = ar.length <= MAX_MUESTRAS / 2;
    const paso = tam / 30;
    const segs: Seg[] = [];
    const visible = (p: THREE.Vector3) => { rc.set(p.clone().addScaledVector(d, tam * 1e-3), d); return rc.intersectObjects(meshes, false).length === 0; };
    ar.forEach(([a, b]) => {
      const n = conOculta ? Math.min(12, Math.max(1, Math.ceil(a.distanceTo(b) / paso))) : 1;
      let ini = a.clone(), vIni = conOculta ? visible(a.clone().lerp(b, 0.5 / n)) : true;
      for (let i = 1; i <= n; i++) {
        const fin = a.clone().lerp(b, i / n), vSig = i < n && conOculta ? visible(a.clone().lerp(b, (i + 0.5) / n)) : vIni;
        if (i === n || vSig !== vIni) { segs.push({ a: prj(ini), b: prj(fin), vis: vIni }); ini = fin; vIni = vSig; }
      }
    });
    const xs = segs.flatMap(s => [s.a[0], s.b[0]]), ys = segs.flatMap(s => [s.a[1], s.b[1]]);
    return { nombre: def.nombre, segs, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys), acotar: def.acotar, bx: [bx.x, bx.y, bx.z], by: [by.x, by.y, by.z], eje: def.acotar ? (Math.abs(d.x) > 0.5 ? 'x' : Math.abs(d.y) > 0.5 ? 'y' : 'z') : null } as Vista;
  });
  grupo.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); });
  return vistas;
}

const f = (v: number) => (Math.round(v * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });

export type FormatoPlano = 'a4' | 'a3';
/** Vistas de la hoja: las cuatro, solo alzado y planta, o las tres ortogonales (sin isométrica). */
export type VistasPlano = 'todas' | 'alzpl' | 'orto';
export interface OpcionesPlano { titulo: string; ficha?: string; copic?: string; nota?: string; formato?: FormatoPlano; vistas?: VistasPlano }
const SEL: Record<VistasPlano, { nombres: string[]; cols: number; rows: number }> = {
  todas: { nombres: ['ALZADO', 'PERFIL', 'PLANTA', 'ISOMÉTRICA'], cols: 2, rows: 2 },
  alzpl: { nombres: ['ALZADO', 'PLANTA'], cols: 2, rows: 1 },
  orto: { nombres: ['ALZADO', 'PERFIL', 'PLANTA'], cols: 3, rows: 1 },
};

/** Genera el PDF (A4 apaisado) y lo descarga. Devuelve el nombre del archivo. */
export async function planoPdf(escena: Escena, o: OpcionesPlano): Promise<string> {
  const { jsPDF } = await import('jspdf');
  const sel = SEL[o.vistas ?? 'todas'], fmtP = o.formato ?? 'a4';
  const vistas = vistasDe(escena).filter(v => sel.nombres.includes(v.nombre));
  const circulos = circulosDe(escena);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: fmtP });
  const W = fmtP === 'a3' ? 420 : 297, H = fmtP === 'a3' ? 297 : 210, M = 8, TB = 24; // márgenes y altura del cajetín
  const areaW = W - 2 * M, areaH = H - 2 * M - TB, qw = areaW / sel.cols, qh = areaH / sel.rows, pad = 17;
  doc.setDrawColor(0); doc.setTextColor(0); doc.setLineWidth(0.5); doc.rect(M, M, W - 2 * M, H - 2 * M);
  doc.setLineWidth(0.2); for (let c = 1; c < sel.cols; c++) doc.line(M + c * qw, M, M + c * qw, M + areaH); for (let r = 1; r < sel.rows; r++) doc.line(M, M + r * qh, W - M, M + r * qh); doc.line(M, M + areaH, W - M, M + areaH);
  // escala común de las tres vistas acotadas
  const orto = vistas.filter(v => v.acotar);
  const cabe = (n: number) => orto.every(v => (v.maxX - v.minX) / n <= qw - 2 * pad && (v.maxY - v.minY) / n <= qh - 2 * pad - 4);
  const esc = ESCALAS.find(cabe) ?? ESCALAS[ESCALAS.length - 1];
  const flecha = (x: number, y: number, dx: number, dy: number) => { const L = 2.2, w = 0.6; doc.setFillColor(0, 0, 0); doc.triangle(x, y, x - dx * L + dy * w, y - dy * L - dx * w, x - dx * L - dy * w, y - dy * L + dx * w, 'F'); };
  const pos = vistas.map((_, i) => [i % sel.cols, Math.floor(i / sel.cols)]);
  vistas.forEach((v, i) => {
    const qx = M + pos[i][0] * qw, qy = M + pos[i][1] * qh;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.text(v.nombre + (v.acotar ? '' : '  (sin escala)'), qx + 3, qy + 5);
    const wv = v.maxX - v.minX, hv = v.maxY - v.minY;
    const k = v.acotar ? 1 / esc : Math.min((qw - 2 * pad) / (wv || 1), (qh - 2 * pad - 4) / (hv || 1));
    const ox = qx + qw / 2 - (v.minX + wv / 2) * k, oy = qy + qh / 2 + 2 + (v.minY + hv / 2) * k; // eje Y del dibujo hacia abajo
    const X = (x: number) => ox + x * k, Y = (y: number) => oy - y * k;
    doc.setLineDashPattern([], 0);
    doc.setLineWidth(0.3); v.segs.filter(s => s.vis).forEach(s => doc.line(X(s.a[0]), Y(s.a[1]), X(s.b[0]), Y(s.b[1])));
    doc.setLineWidth(0.12); doc.setLineDashPattern([1, 0.8], 0); v.segs.filter(s => !s.vis).forEach(s => doc.line(X(s.a[0]), Y(s.a[1]), X(s.b[0]), Y(s.b[1])));
    doc.setLineDashPattern([], 0); doc.setLineWidth(0.15); doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
    if (v.acotar && wv > 0 && hv > 0) {
      const x0 = X(v.minX), x1 = X(v.maxX), yb = Y(v.minY), yt = Y(v.maxY);
      const cx = coordsCadena(v.segs, 'x', v.minX, v.maxX, k), cy = coordsCadena(v.segs, 'y', v.minY, v.maxY, k);
      const cadH = cx.length > 2, cadV = cy.length > 2, yd = yb + (cadH ? 12 : 6), xd = x1 + (cadV ? 12 : 6);
      doc.setFontSize(6.5);
      // cadena horizontal (cotas parciales) y total
      if (cadH) {
        const yc = yb + 6; cx.forEach(c => doc.line(X(c), yb + 1, X(c), yc + 1.5));
        for (let i = 0; i + 1 < cx.length; i++) { const a = X(cx[i]), b = X(cx[i + 1]); const est = b - a < 5; if (est) { doc.line(a - 3, yc, b + 3, yc); flecha(a, yc, 1, 0); flecha(b, yc, -1, 0); } else { doc.line(a, yc, b, yc); flecha(a, yc, -1, 0); flecha(b, yc, 1, 0); } if (est) doc.setFontSize(5.5); doc.text(f(cx[i + 1] - cx[i]), (a + b) / 2, yc + (est ? 3 : -1), { align: 'center' }); if (est) doc.setFontSize(6.5); }
      }
      doc.line(x0, yb + 1, x0, yd + 1.5); doc.line(x1, yb + 1, x1, yd + 1.5); doc.line(x0, yd, x1, yd); flecha(x0, yd, -1, 0); flecha(x1, yd, 1, 0);
      doc.text(f(wv), (x0 + x1) / 2, yd - 1, { align: 'center' });
      // cadena vertical y total
      if (cadV) {
        const xc = x1 + 6; cy.forEach(c => doc.line(x1 + 1, Y(c), xc + 1.5, Y(c)));
        for (let i = 0; i + 1 < cy.length; i++) { const a = Y(cy[i]), b = Y(cy[i + 1]); const est = Math.abs(a - b) < 5, sg = Math.sign(b - a) || 1; if (est) { doc.line(xc, a - sg * 3, xc, b + sg * 3); flecha(xc, a, 0, sg); flecha(xc, b, 0, -sg); } else { doc.line(xc, a, xc, b); flecha(xc, a, 0, 1); flecha(xc, b, 0, -1); } doc.text(f(cy[i + 1] - cy[i]), xc - (est ? 3 : 1), (a + b) / 2, { angle: 90, align: 'center' }); }
      }
      doc.line(x1 + 1, yb, xd + 1.5, yb); doc.line(x1 + 1, yt, xd + 1.5, yt); doc.line(xd, yt, xd, yb); flecha(xd, yt, 0, -1); flecha(xd, yb, 0, 1);
      doc.text(f(hv), xd - 1, (yt + yb) / 2, { angle: 90, align: 'center' });
      // diámetros y taladros de las circunferencias que esta vista ve de frente
      const cs = circulos.filter(c => c.eje === v.eje);
      const P = (c: Circulo): [number, number] => [X(c.c[0] * v.bx[0] + c.c[1] * v.bx[1] + c.c[2] * v.bx[2]), Y(c.c[0] * v.by[0] + c.c[1] * v.by[1] + c.c[2] * v.by[2])];
      const vistos = new Set<string>(), grupos = new Map<string, Circulo[]>();
      cs.filter(c => c.tipo !== 'taladro').filter(c => { const q = [...P(c).map(z => Math.round(z * 10)), Math.round(c.d * 10)].join('|'); if (vistos.has(q)) return false; vistos.add(q); return true; }).forEach(c => { const key = P(c).map(q => Math.round(q)).join('|'); grupos.set(key, [...(grupos.get(key) ?? []), c]); });
      doc.setFontSize(6.5);
      grupos.forEach(g => g.sort((p, q) => q.d - p.d).forEach((c, i) => {
        const r = (c.d * k) / 2; if (r < 1.2) return; const [px, py] = P(c), ang = ((35 + 32 * i) * Math.PI) / 180, ux = Math.cos(ang), uy = -Math.sin(ang);
        const ax = px - ux * r, ay = py - uy * r, bx = px + ux * r, by = py + uy * r;
        doc.setLineWidth(0.15); doc.line(ax - ux * 4, ay - uy * 4, bx + ux * 4, by + uy * 4); flecha(ax, ay, -ux, -uy); flecha(bx, by, ux, uy);
        doc.text('Ø' + f(c.d), bx + ux * 4.5, by + uy * 4.5 + 1, { align: ux >= 0 ? 'left' : 'right' });
      }));
      resumenTaladros(cs).forEach(g => {
        const [px, py] = P(g.ejemplo), L = Math.hypot(px - X(0), py - Y(0)) || 1, ux = L > 0.01 ? (px - X(0)) / L : 0.7, uy = L > 0.01 ? (py - Y(0)) / L : -0.7, r = Math.max((g.d * k) / 2, 0.4);
        const sx = px + ux * r, sy = py + uy * r, ex = px + ux * (r + 7), ey = py + uy * (r + 7);
        doc.setLineWidth(0.15); doc.line(sx, sy, ex, ey); flecha(sx, sy, -ux, -uy);
        doc.text(`${g.n}×Ø${f(g.d)}`, ex + (ux >= 0 ? 0.8 : -0.8), ey + 1, { align: ux >= 0 ? 'left' : 'right' });
      });
      doc.setFontSize(7);
    }
  });
  // cajetín
  const ty = M + areaH;
  doc.setLineWidth(0.2); doc.line(W - M - 100, ty, W - M - 100, H - M); doc.line(W - M - 100, ty + 12, W - M, ty + 12);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(doc.splitTextToSize(o.titulo, W - 2 * M - 108).slice(0, 2), M + 3, ty + 7);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
  doc.text(`Escala: 1:${esc}   ·   Cotas en mm (totales, en cadena, Ø y taladros)   ·   Trazos: aristas ocultas`, M + 3, ty + 15);
  const notaTxt = doc.splitTextToSize('Modelo esquemático generado con los datos de la ficha; no sustituye al plano de detalle del fabricante.' + (o.nota ? ' ' + o.nota : ''), W - 2 * M - 108) as string[];
  doc.text(notaTxt.length > 2 ? [notaTxt[0], notaTxt[1].replace(/\s*\S*$/, '') + ' … (nota completa en la hoja 2)'] : notaTxt, M + 3, ty + 19);
  const fecha = new Date().toLocaleDateString('es-ES');
  doc.text(`Ficha: ${o.ficha ?? '—'}`, W - M - 97, ty + 5); doc.text(`COPIC: ${o.copic ?? '—'}`, W - M - 97, ty + 9.5);
  doc.text(`Fecha: ${fecha}`, W - M - 97, ty + 17); doc.text('Proyecto HVAC', W - M - 97, ty + 21);
  // hoja 2: todas las dimensiones por pieza
  const filas = tablaPiezas(escena);
  doc.addPage(fmtP, 'landscape'); doc.setLineWidth(0.5); doc.rect(M, M, W - 2 * M, H - 2 * M);
  let yy = M + 8; const cab = () => { doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(`${o.titulo} · dimensiones de las piezas (mm)`, M + 3, yy); yy += 6; doc.setFontSize(8); doc.text('Pieza', M + 3, yy); doc.text('Tipo', M + 62, yy); doc.text('Dimensiones', M + 95, yy); doc.setLineWidth(0.2); doc.line(M + 2, yy + 1.5, W - M - 2, yy + 1.5); yy += 6; doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); };
  cab();
  if (o.nota) { const nl = doc.splitTextToSize('Nota: ' + o.nota, W - 2 * M - 8) as string[]; doc.text(nl, M + 3, yy); yy += nl.length * 3.6 + 2; }
  filas.forEach(r => {
    const dim = doc.splitTextToSize(r.dims || '—', W - M - 95 - 4), nom = doc.splitTextToSize(r.nombre, 56), h = Math.max(dim.length, nom.length) * 3.6 + 1.5;
    if (yy + h > H - M - 4) { doc.addPage(fmtP, 'landscape'); doc.setLineWidth(0.5); doc.rect(M, M, W - 2 * M, H - 2 * M); yy = M + 8; cab(); }
    doc.text(nom, M + 3, yy); doc.text(r.tipo, M + 62, yy); doc.text(dim, M + 95, yy); yy += h;
  });
  const nombre = 'plano_' + (o.ficha ?? o.titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) + '.pdf';
  doc.save(nombre);
  return nombre;
}

/** Descarga un DXF (R12, mm, escala 1:1) con alzado, perfil y planta del componente. */
export async function planoDxf(escena: Escena, o: OpcionesPlano): Promise<string> {
  const { dxfDe } = await import('./dxf');
  const txt = dxfDe(vistasDe(escena), o.titulo);
  const nombre = 'plano_' + (o.ficha ?? o.titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) + '.dxf';
  const url = URL.createObjectURL(new Blob([txt], { type: 'application/dxf' }));
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  return nombre;
}
