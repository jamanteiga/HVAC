import type { Vista } from './plano2d';

/** DXF (formato R12, ASCII) con las vistas ortogonales a escala 1:1 en mm: capas VISIBLE, OCULTA (trazos), COTAS y TEXTO. */
const n3 = (v: number) => (Math.round(v * 1000) / 1000).toFixed(3);
const g = (c: number, v: string | number) => `${c}\n${v}\n`;
const LINEA = (capa: string, x1: number, y1: number, x2: number, y2: number) => g(0, 'LINE') + g(8, capa) + g(10, n3(x1)) + g(20, n3(y1)) + g(30, '0.0') + g(11, n3(x2)) + g(21, n3(y2)) + g(31, '0.0');
const TEXTO = (x: number, y: number, h: number, t: string, rot = 0) => g(0, 'TEXT') + g(8, 'TEXTO') + g(10, n3(x)) + g(20, n3(y)) + g(30, '0.0') + g(40, n3(h)) + g(1, t.replace(/[\r\n]/g, ' ')) + (rot ? g(50, rot) : '');

export function dxfDe(vistas: Vista[], titulo: string): string {
  const ortos = vistas.filter(v => v.acotar);
  const anchoMax = Math.max(1, ...ortos.map(v => v.maxX - v.minX)), sep = anchoMax * 0.25 + 40;
  const alt = Math.max(1, ...ortos.map(v => v.maxY - v.minY)), h = Math.max(3, alt / 40);
  let ent = '', x0 = 0;
  for (const v of ortos) {
    const w = v.maxX - v.minX, hh = v.maxY - v.minY, ox = x0 - v.minX, oy = -v.minY;
    for (const s of v.segs) ent += LINEA(s.vis ? 'VISIBLE' : 'OCULTA', s.a[0] + ox, s.a[1] + oy, s.b[0] + ox, s.b[1] + oy);
    const yc = -h * 4, xc = x0 + w + h * 4; // cotas totales
    ent += LINEA('COTAS', x0, -h, x0, yc - h) + LINEA('COTAS', x0 + w, -h, x0 + w, yc - h) + LINEA('COTAS', x0, yc, x0 + w, yc) + TEXTO(x0 + w / 2 - h * 2, yc + h * 0.4, h, String(Math.round(w * 10) / 10));
    ent += LINEA('COTAS', x0 + w + h, 0, xc + h, 0) + LINEA('COTAS', x0 + w + h, hh, xc + h, hh) + LINEA('COTAS', xc, 0, xc, hh) + TEXTO(xc - h * 0.4, hh / 2 - h * 2, h, String(Math.round(hh * 10) / 10), 90);
    ent += TEXTO(x0, hh + h * 2, h * 1.4, v.nombre);
    x0 += w + sep;
  }
  ent += TEXTO(0, alt + h * 6, h * 1.8, titulo);
  const capa = (n: string, color: number, lt: string) => g(0, 'LAYER') + g(2, n) + g(70, 0) + g(62, color) + g(6, lt);
  return g(0, 'SECTION') + g(2, 'HEADER') + g(9, '$ACADVER') + g(1, 'AC1009') + g(0, 'ENDSEC')
    + g(0, 'SECTION') + g(2, 'TABLES')
    + g(0, 'TABLE') + g(2, 'LTYPE') + g(70, 2)
    + g(0, 'LTYPE') + g(2, 'CONTINUOUS') + g(70, 0) + g(3, 'Solid line') + g(72, 65) + g(73, 0) + g(40, '0.0')
    + g(0, 'LTYPE') + g(2, 'DASHED') + g(70, 0) + g(3, 'Dashed') + g(72, 65) + g(73, 2) + g(40, '6.0') + g(49, '4.0') + g(49, '-2.0') + g(0, 'ENDTAB')
    + g(0, 'TABLE') + g(2, 'LAYER') + g(70, 4) + capa('VISIBLE', 7, 'CONTINUOUS') + capa('OCULTA', 8, 'DASHED') + capa('COTAS', 3, 'CONTINUOUS') + capa('TEXTO', 2, 'CONTINUOUS') + g(0, 'ENDTAB')
    + g(0, 'ENDSEC') + g(0, 'SECTION') + g(2, 'ENTITIES') + ent + g(0, 'ENDSEC') + g(0, 'EOF');
}
