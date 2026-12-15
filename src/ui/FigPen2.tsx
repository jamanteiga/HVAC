import React from 'react';
import { C } from './m6common';

/** Det. 3D-1 (penetración tipo 2) redibujado en vectorial, blanco y negro, con los valores sobre las cotas. Coordenadas del dibujo original (1869 × 616). */
export interface FigPen2Props { tipo: 'rectangular' | 'oval' | 'circular'; v: Record<string, string | null | undefined>; mal?: boolean }

export function FigPen2({ tipo, v, mal }: FigPen2Props) {
  const k = '#000', T: React.ReactNode[] = [];
  const ln = (x1: number, y1: number, x2: number, y2: number, w = 1.6, d?: string) => <line key={`${x1},${y1},${x2},${y2},${d ?? ''}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={k} strokeWidth={w} strokeDasharray={d} />;
  const fl = (x: number, y: number, ux: number, uy: number, L = 17, W = 5) => <polygon key={`f${x},${y},${ux},${uy}`} points={`${x},${y} ${x + ux * L - uy * W},${y + uy * L + ux * W} ${x + ux * L + uy * W},${y + uy * L - ux * W}`} fill={k} />;
  const hd = (xa: number, xb: number, y: number) => <g key={`h${xa},${xb},${y}`}>{ln(xa, y, xb, y, 1.4)}{fl(xa, y, 1, 0)}{fl(xb, y, -1, 0)}</g>;
  const vd = (x: number, ya: number, yb: number) => <g key={`v${x},${ya},${yb}`}>{ln(x, ya, x, yb, 1.4)}{fl(x, ya, 0, 1)}{fl(x, yb, 0, -1)}</g>;
  const tx = (x: number, y: number, t: string, o: { a?: 'start' | 'middle' | 'end'; b?: boolean; s?: number; rot?: boolean; u?: boolean } = {}) => <text key={`x${x},${y},${t}`} x={x} y={y} fontSize={o.s ?? 25} fontWeight={o.b ? 700 : 400} textAnchor={o.a ?? 'start'} fill={k} textDecoration={o.u ? 'underline' : undefined} transform={o.rot ? `rotate(-90 ${x} ${y})` : undefined}>{t}</text>;
  /** Cota con valor: recuadro sobre el texto de la letra; si no hay valor queda la letra del plano. */
  const tg = (key: string, x: number, y: number, nom: string, o: { rot?: boolean; ent?: boolean; mal?: boolean; off?: boolean } = {}) => {
    const val = o.off ? null : v[key], t = val ? `${nom} = ${val}` : nom, w = val ? t.length * 15 + 16 : 0;
    if (!val) { T.push(<g key={`t${key}${x}${y}`}>{tx(x, y + 8, nom, { a: 'middle', b: true, rot: o.rot })}</g>); return; }
    T.push(<g key={`t${key}${x}${y}`} transform={o.rot ? `rotate(-90 ${x} ${y})` : undefined}><rect x={x - w / 2} y={y - 15} width={w} height={30} rx={5} fill={o.mal ? '#d32f2f' : o.ent ? C.in : C.out} stroke="#222" strokeWidth={1.2} /><text x={x} y={y + 8} fontSize={23} fontWeight={700} textAnchor="middle" fill={o.mal ? '#fff' : '#000'}>{t}</text></g>);
  };
  const rr = (x: number, y: number, w: number, h: number, r: number, sw = 1.6, d?: string) => <rect key={`r${x},${y},${w},${h},${sw}`} x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={k} strokeWidth={sw} strokeDasharray={d} />;
  const st = (cx: number, cy: number, w: number, h: number, sw = 1.6) => rr(cx - w / 2, cy - h / 2, w, h, h / 2, sw);
  const circle = (cx: number, cy: number, r: number, sw = 1.6, d?: string) => <circle key={`c${cx},${cy},${r},${sw}`} cx={cx} cy={cy} r={r} fill="none" stroke={k} strokeWidth={sw} strokeDasharray={d} />;
  const nota = (cx: number, cy: number, n: string) => <g key={`n${cx},${cy}`}>{circle(cx, cy, 22, 1.4)}{tx(cx, cy + 9, n, { a: 'middle' })}</g>;
  const rect = tipo === 'rectangular', oval = tipo === 'oval', circ = tipo === 'circular';
  tg('e', 475, 168, 'e', { ent: true }); tg('L', 322, 470, 'L');
  tg('e1', 278, 33, 'e1', { ent: true }); 
  const V1 = !rect, V2 = !oval, V3 = !circ;
  tg('E', 852, 160, 'E', { off: V1 }); tg('C', 852, 197, 'C', { mal, off: V1 }); tg('D', 818, 385, 'D', { rot: true, mal, off: V1 }); tg('F', 862, 385, 'F', { rot: true, off: V1 }); tg('R', 930, 405, 'R', { off: V1 }); tg('R1', 668, 543, 'R1', { off: V1 });
  tg('E', 1275, 160, 'E', { off: V2 }); tg('C', 1275, 214, 'C', { mal, off: V2 }); tg('D', 1262, 365, 'D', { rot: true, mal, off: V2 }); tg('F', 1492, 380, 'F', { rot: true, off: V2 });
  tg('ØD3', 1710, 160, 'ØD3', { off: V3 }); tg('ØD2', 1710, 197, 'ØD2', { off: V3 });
  return <svg data-testid="fig-pen2" viewBox="0 0 1869 620" role="img" aria-label="Penetración tipo 2 (Det. 3D-1)" style={{ width: '100%', display: 'block', background: '#fff', fontFamily: 'Arial, sans-serif' }}>
    {/* ───── sección lateral ───── */}
    {ln(122, 22, 122, 62, 1.6)}{ln(108, 42, 140, 42, 1.6)}<polygon points="140,26 162,42 140,58" fill={k} />{tx(88, 28, '3D', { s: 26 })}
    {ln(312, 20, 312, 455, 1.6, '16 7')}{ln(331, 20, 331, 455, 1.6, '16 7')}
    {ln(268, 33, 308, 33, 1.4)}{fl(311, 33, 1, 0, 18, 5)}{ln(333, 33, 372, 33, 1.4)}{fl(331, 33, -1, 0, 18, 5)}
    {tx(420, 52, 'N.T. OR TIGHT', { s: 24 })}{tx(433, 83, 'STRUCTURE', { s: 24 })}{ln(331, 104, 415, 60, 1.2)}{ln(415, 60, 572, 60, 1.2)}{ln(572, 60, 652, 98, 1.2)}
    {tx(90, 100, 'MOULDED LINE', { b: true, s: 22 })}{ln(88, 106, 218, 106, 1.4)}{ln(218, 106, 310, 160, 1.2)}
    {ln(131, 150, 248, 150, 1.4)}{ln(186, 128, 186, 172, 1.6)}<polygon points="186,128 212,150 186,172" fill="none" stroke={k} strokeWidth={1.6} />{circle(249, 150, 6, 1.4)}{ln(254, 154, 316, 212, 1.2)}
    {ln(59, 190, 182, 190, 1.4)}{ln(100, 154, 100, 212, 1.6)}{ln(58, 172, 78, 190, 1.4)}{ln(58, 208, 78, 190, 1.4)}{circle(188, 190, 6, 1.4)}{ln(193, 195, 224, 228, 1.2)}
    {/* conducto, compensación y brida */}
    <rect x={122} y={229} width={106} height={9} fill={k} /><rect x={122} y={392} width={106} height={9} fill={k} />
    <path d="M122,238 C116,270 130,290 118,320 C112,350 126,370 122,392" fill="none" stroke={k} strokeWidth={1.4} />
    <rect x={228} y={212} width={192} height={26} fill={k} /><rect x={228} y={392} width={192} height={25} fill={k} />
    <rect x={408} y={173} width={12} height={42} fill={k} /><rect x={408} y={232} width={12} height={8} fill={k} /><rect x={408} y={393} width={12} height={24} fill={k} /><rect x={408} y={432} width={12} height={28} fill={k} />
    {ln(407, 240, 407, 392, 1.4, '18 6')}
    <path d="M300,425 l12,6 l-12,6 M331,425 l-12,6 l12,6" fill="none" stroke={k} strokeWidth={1.3} />
    {tx(46, 436, 'COMPENSATION', { s: 24 })}{ln(44, 446, 198, 446, 1.4)}{ln(198, 446, 230, 418, 1.2)}
    {tx(20, 292, 'TIGHT OR', { s: 24 })}{tx(20, 326, 'N.T. DUCT', { s: 24 })}{ln(18, 304, 135, 304, 1.2)}{ln(135, 304, 162, 332, 1.2)}
    {ln(415, 135, 540, 135, 1.2)}{ln(312, 135, 415, 135, 1.4)}{fl(313, 135, 1, 0, 14, 4)}{ln(415, 118, 415, 150, 1.2)}{tx(437, 128, '100 MIN', { s: 25 })}
    {ln(441, 172, 441, 190, 1.4)}{fl(441, 190, 0, -1, 0.1)}{ln(441, 215, 441, 255, 1.4)}{ln(420, 190, 455, 190, 1.2)}{ln(420, 215, 455, 215, 1.2)}{ln(420, 238, 455, 238, 1.2)}{fl(441, 190, 0, 1, 18, 5)}{fl(441, 215, 0, -1, 18, 5)}
    {ln(228, 410, 228, 500, 1.2)}{ln(420, 455, 420, 500, 1.2)}{hd(228, 420, 492)}{tx(322, 482, '', {})}{tx(265, 530, 'PENETRATION', { b: true, s: 23 })}{ln(265, 538, 385, 538, 1.4)}
    {ln(122, 470, 122, 515, 1.6)}{ln(108, 498, 140, 498, 1.6)}<polygon points="140,482 162,498 140,514" fill={k} />{tx(100, 490, '2', { s: 26 })}
    {rr(240, 537, 160, 60, 0, 1.6)}{tx(320, 576, 'DET. 3D-1', { a: 'middle', s: 24 })}
    {/* ───── contorno de rotura y notas ───── */}
    <path d="M652,98 C700,115 900,125 1100,130 C1400,128 1700,110 1800,130 C1860,142 1869,170 1869,190" fill="none" stroke={k} strokeWidth={1.4} />
    <path d="M652,98 C620,180 612,260 592,350 C576,430 572,520 572,606 C750,580 900,600 1100,590 C1350,578 1600,590 1869,560" fill="none" stroke={k} strokeWidth={1.4} />
    {tx(1025, 38, 'NOTES:', { s: 25 })}{tx(1025, 68, '1.– FOR NOTES SEE SHEET 3E', { s: 25 })}
    {/* ───── vista 1: rectangular ───── */}
    {rr(668, 245, 367, 283, 32, 1.5, '16 8')}{rr(703, 278, 297, 219, 44, 1.5)}{rr(710, 286, 283, 204, 40, 2.6)}{rr(730, 308, 245, 162, 34, 1.5)}
    {ln(703, 175, 703, 300, 1.2)}{ln(1000, 175, 1000, 300, 1.2)}{hd(703, 1000, 175)}{ln(710, 210, 710, 300, 1.2)}{ln(995, 210, 995, 300, 1.2)}{hd(710, 995, 210)}
    {vd(818, 288, 487)}{vd(862, 288, 495)}
    {ln(942, 422, 955, 466, 1.4)}{fl(955, 466, 0.2, 0.98, 20, 5)}{tx(922, 420, '', {})}
    {ln(722, 478, 674, 530, 1.4)}{fl(722, 478, 0.68, -0.73, 22, 6)}{ln(640, 551, 678, 551, 1.4)}{ln(678, 551, 722, 478, 1.2)}
    {ln(938, 478, 1052, 530, 1.2)}{nota(1075, 540, '1')}
    {ln(800, 567, 895, 567, 1.4)}{tx(800, 560, 'FLANGE', { s: 24 })}{ln(895, 567, 910, 525, 1.2)}
    {/* ───── vista 2: oval ───── */}
    <ellipse cx={1275} cy={388} rx={202} ry={143} fill="none" stroke={k} strokeWidth={1.4} strokeDasharray="16 8" />
    {st(1275, 388, 340, 217, 1.5)}{st(1275, 388, 328, 205, 2.6)}{st(1275, 388, 300, 180, 1.5)}
    {ln(1105, 175, 1105, 340, 1.2)}{ln(1445, 175, 1445, 340, 1.2)}{hd(1105, 1445, 175)}{ln(1112, 230, 1112, 340, 1.2)}{ln(1438, 230, 1438, 340, 1.2)}{hd(1112, 1438, 230)}
    {ln(1275, 255, 1275, 522, 1.2, '18 6 3 6')}{ln(1075, 388, 1480, 388, 1.2, '18 6 3 6')}{ln(1208, 262, 1208, 515, 1.2, '18 6 3 6')}{ln(1342, 262, 1342, 515, 1.2, '18 6 3 6')}
    {vd(1278, 288, 480)}{ln(1440, 278, 1520, 278, 1.2)}{ln(1440, 480, 1520, 480, 1.2)}{vd(1508, 278, 480)}
    {ln(1450, 432, 1540, 562, 1.2)}{tx(1545, 560, 'FLANGE', { s: 24 })}{ln(1540, 567, 1640, 567, 1.4)}{ln(1384, 462, 1418, 500, 1.2)}{nota(1440, 515, '1')}
    <polygon points="1258,574 1285,535 1312,574" fill="none" stroke={k} strokeWidth={1.4} />{tx(1285, 568, 'C', { a: 'middle', s: 22 })}
    {/* ───── vista 3: circular ───── */}
    {circle(1712, 388, 146, 1.4, '16 8')}{circle(1712, 388, 105, 1.5)}{circle(1712, 388, 98, 2.6)}{circle(1712, 388, 82, 1.5)}
    {ln(1600, 175, 1600, 340, 1.2)}{ln(1817, 175, 1817, 340, 1.2)}{hd(1600, 1817, 175)}{ln(1605, 232, 1605, 340, 1.2)}{ln(1812, 232, 1812, 340, 1.2)}{hd(1605, 1812, 213)}
    {ln(1712, 240, 1712, 540, 1.2, '18 6 3 6')}{ln(1565, 388, 1860, 388, 1.2, '18 6 3 6')}
    {ln(1775, 532, 1738, 478, 1.2)}{nota(1795, 550, '2')}
    {T}
  </svg>;
}
