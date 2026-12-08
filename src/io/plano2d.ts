import * as THREE from 'three';
import type { Escena } from '../engine/escena3d';
import { grupoDeEscena } from '../ui/Visor3D';

/** Plano 2D acotado (alzado, perfil, planta e isométrica) generado a partir de la escena 3D de una ficha. */
export interface Seg { a: [number, number]; b: [number, number]; vis: boolean }
export interface Vista { nombre: string; segs: Seg[]; minX: number; maxX: number; minY: number; maxY: number; acotar: boolean }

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
    return { nombre: def.nombre, segs, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys), acotar: def.acotar } as Vista;
  });
  grupo.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); });
  return vistas;
}

const f = (v: number) => (Math.round(v * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });

export interface OpcionesPlano { titulo: string; ficha?: string; copic?: string; nota?: string }

/** Genera el PDF (A4 apaisado) y lo descarga. Devuelve el nombre del archivo. */
export async function planoPdf(escena: Escena, o: OpcionesPlano): Promise<string> {
  const { jsPDF } = await import('jspdf');
  const vistas = vistasDe(escena);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297, H = 210, M = 8, TB = 24; // márgenes y altura del cajetín
  const areaW = W - 2 * M, areaH = H - 2 * M - TB, qw = areaW / 2, qh = areaH / 2, pad = 13;
  doc.setDrawColor(0); doc.setTextColor(0); doc.setLineWidth(0.5); doc.rect(M, M, W - 2 * M, H - 2 * M);
  doc.setLineWidth(0.2); doc.line(M + qw, M, M + qw, M + areaH); doc.line(M, M + qh, W - M, M + qh); doc.line(M, M + areaH, W - M, M + areaH);
  // escala común de las tres vistas acotadas
  const orto = vistas.filter(v => v.acotar);
  const cabe = (n: number) => orto.every(v => (v.maxX - v.minX) / n <= qw - 2 * pad && (v.maxY - v.minY) / n <= qh - 2 * pad - 4);
  const esc = ESCALAS.find(cabe) ?? ESCALAS[ESCALAS.length - 1];
  const flecha = (x: number, y: number, dx: number, dy: number) => { const L = 2.2, w = 0.6; doc.setFillColor(0, 0, 0); doc.triangle(x, y, x - dx * L + dy * w, y - dy * L - dx * w, x - dx * L - dy * w, y - dy * L + dx * w, 'F'); };
  const pos = [[0, 0], [1, 0], [0, 1], [1, 1]];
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
      const x0 = X(v.minX), x1 = X(v.maxX), yb = Y(v.minY), yt = Y(v.maxY), yd = yb + 6, xd = x1 + 6;
      // cota horizontal
      doc.line(x0, yb + 1, x0, yd + 1.5); doc.line(x1, yb + 1, x1, yd + 1.5); doc.line(x0, yd, x1, yd); flecha(x0, yd, -1, 0); flecha(x1, yd, 1, 0);
      doc.text(f(wv), (x0 + x1) / 2, yd - 1, { align: 'center' });
      // cota vertical
      doc.line(x1 + 1, yb, xd + 1.5, yb); doc.line(x1 + 1, yt, xd + 1.5, yt); doc.line(xd, yt, xd, yb); flecha(xd, yt, 0, -1); flecha(xd, yb, 0, 1);
      doc.text(f(hv), xd - 1, (yt + yb) / 2, { angle: 90, align: 'center' });
    }
  });
  // cajetín
  const ty = M + areaH;
  doc.setLineWidth(0.2); doc.line(W - M - 100, ty, W - M - 100, H - M); doc.line(W - M - 100, ty + 12, W - M, ty + 12);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(doc.splitTextToSize(o.titulo, W - 2 * M - 108).slice(0, 2), M + 3, ty + 7);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
  doc.text(`Escala: 1:${esc}   ·   Cotas en mm   ·   Línea de trazos: aristas ocultas`, M + 3, ty + 15);
  doc.text(doc.splitTextToSize('Modelo esquemático generado con los datos de la ficha; no sustituye al plano de detalle del fabricante.' + (o.nota ? ' ' + o.nota : ''), W - 2 * M - 108), M + 3, ty + 19);
  const fecha = new Date().toLocaleDateString('es-ES');
  doc.text(`Ficha: ${o.ficha ?? '—'}`, W - M - 97, ty + 5); doc.text(`COPIC: ${o.copic ?? '—'}`, W - M - 97, ty + 9.5);
  doc.text(`Fecha: ${fecha}`, W - M - 97, ty + 17); doc.text('Proyecto HVAC', W - M - 97, ty + 21);
  const nombre = 'plano_' + (o.ficha ?? o.titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) + '.pdf';
  doc.save(nombre);
  return nombre;
}
