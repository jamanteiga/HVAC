import React from 'react';
import { C } from './m6common';

/** Valores que se superponen a las figuras: texto ya formateado («h1 = 160»); ent = dato introducido (verde), si no calculado (amarillo). */
export type ValPl = Record<string, { t?: string; ent?: boolean } | undefined>;

const mkDib = (V: ValPl) => {
  const T: React.ReactNode[] = [];
  const ln = (x1: number, y1: number, x2: number, y2: number, o: { w?: number; d?: string } = {}) => <line key={`l${x1}${y1}${x2}${y2}${o.d ?? ''}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#000" strokeWidth={o.w ?? 1} strokeDasharray={o.d} />;
  const fl = (x: number, y: number, dx: number, dy: number) => { const L = 9, w = 3; const nx = -dy, ny = dx; return <polygon key={`f${x}${y}${dx}${dy}`} points={`${x},${y} ${x + dx * L + nx * w},${y + dy * L + ny * w} ${x + dx * L - nx * w},${y + dy * L - ny * w}`} fill="#000" />; };
  const hd = (xa: number, xb: number, y: number, fuera = false) => fuera
    ? <g key={`h${xa}${xb}${y}`}>{ln(xa - 18, y, xa, y)}{ln(xb, y, xb + 18, y)}{fl(xa, y, 1, 0)}{fl(xb, y, -1, 0)}</g>
    : <g key={`h${xa}${xb}${y}`}>{ln(xa, y, xb, y)}{fl(xa, y, 1, 0)}{fl(xb, y, -1, 0)}</g>;
  const vd = (x: number, ya: number, yb: number, fuera = false) => fuera
    ? <g key={`v${x}${ya}${yb}`}>{ln(x, ya - 18, x, ya)}{ln(x, yb, x, yb + 18)}{fl(x, ya, 0, 1)}{fl(x, yb, 0, -1)}</g>
    : <g key={`v${x}${ya}${yb}`}>{ln(x, ya, x, yb)}{fl(x, ya, 0, 1)}{fl(x, yb, 0, -1)}</g>;
  const ext = (x1: number, y1: number, x2: number, y2: number) => ln(x1, y1, x2, y2, { w: 0.7, d: '4 3' });
  /** Etiqueta de cota: con valor, recuadro verde/amarillo; sin valor, solo la letra. a: m centrada, e = termina en x, s = empieza en x. */
  const tg = (k: string, x: number, y: number, nom: string, a: 'm' | 'e' | 's' = 'm', rot = false) => {
    const v = V[k], t = v?.t ?? nom, w = v?.t ? t.length * 7.2 + 10 : t.length * 7.5 + 4, x1 = a === 'm' ? x - w / 2 : a === 'e' ? x - w : x;
    T.push(<g key={`t${k}${x}${y}`} transform={rot ? `rotate(-90 ${x} ${y})` : undefined}>
      {v?.t && <rect x={x1} y={y - 9} width={w} height={18} rx={3} fill={v.ent ? C.in : C.out} stroke="#222" strokeWidth={0.8} />}
      <text x={x1 + w / 2} y={y + 4.5} fontSize={13} textAnchor="middle" fontWeight={v?.t ? 700 : 400} fill="#000">{t}</text></g>);
  };
  const txt = (x: number, y: number, t: string, a: 'start' | 'middle' | 'end' = 'start', rot = false) => <text key={`x${x}${y}${t}`} x={x} y={y} fontSize={12} textAnchor={a} fill="#000" transform={rot ? `rotate(-90 ${x} ${y})` : undefined}>{t}</text>;
  const rot = (x: number, y: number, w: number, h: number, r: number, wd = 1.4, dash?: string) => <rect key={`r${x}${y}${w}${h}${r}${wd}`} x={x} y={y} width={w} height={h} rx={r} fill="#fff" stroke="#000" strokeWidth={wd} strokeDasharray={dash} />;
  /** Gota abierta por el borde superior para el paso del longitudinal. */
  const gota = (x: number, y0: number, y1: number) => <path key={`g${x}`} d={`M${x - 14},${y0} V${y1 - 14} A14,14 0 0 0 ${x + 14},${y1 - 14} V${y0}`} fill="#fff" stroke="#000" strokeWidth={1.4} />;
  const rotura = (x: number, y0: number, y1: number) => <g key={`z${x}`}>{ln(x, y0, x, (y0 + y1) / 2 - 12, { d: '10 3 2 3', w: 0.8 })}<polyline points={`${x - 8},${(y0 + y1) / 2 - 4} ${x + 8},${(y0 + y1) / 2 + 4}`} stroke="#000" fill="none" />{ln(x, (y0 + y1) / 2 + 12, x, y1, { d: '10 3 2 3', w: 0.8 })}</g>;
  return { T, ln, hd, vd, ext, tg, txt, rot, gota, rotura };
};
const SVG = ({ h, children, label }: { h: number; children: React.ReactNode; label: string }) =>
  <svg viewBox={`0 0 880 ${h}`} role="img" aria-label={label} style={{ width: '100%', maxWidth: 900, display: 'block', margin: '0 auto', background: '#fff', fontFamily: 'Arial, sans-serif' }}>{children}</svg>;

/** Compensación tipo pletina: penetración rectangular bajo la plancha, con pletina en el alma y sección a la derecha. */
export function FigPletina1({ V }: { V: ValPl }) {
  const { T, ln, hd, vd, ext, tg, txt, rot, gota, rotura } = mkDib(V);
  tg('S', 307, 22, 'S'); tg('D1', 322, 94, 'D1', 's'); tg('d', 166, 128, 'd', 'e'); tg('h1', 248, 172, 'h1', 'e'); tg('A1', 315, 270, 'A1'); tg('de', 380, 292, 'de'); tg('H', 40, 150, 'H', 'm', true);
  tg('t', 740, 80, 't', 's'); tg('b1', 690, 230, 'b1'); tg('t1', 740, 208, 't1', 's');
  return <SVG h={310} label="Compensación tipo pletina para penetraciones en refuerzos primarios">
    {ln(20, 50, 560, 50, { w: 3 })}{ln(60, 250, 540, 250)}{ln(60, 256, 540, 256)}{rotura(30, 50, 256)}{rotura(550, 50, 256)}
    {gota(215, 50, 114)}{gota(400, 50, 114)}
    {ext(215, 36, 215, 52)}{ext(400, 36, 400, 52)}{hd(215, 400, 22)}
    {rot(270, 140, 90, 66, 12, 2.4)}{rot(276, 146, 78, 54, 7, 0.9)}
    {vd(322, 50, 140)}{ext(300, 140, 340, 140)}
    {ext(150, 114, 200, 114)}{ext(150, 140, 270, 140)}{vd(166, 114, 140, true)}
    {vd(248, 140, 206)}{ext(248, 140, 270, 140)}{ext(248, 206, 270, 206)}
    {ext(270, 206, 270, 276)}{ext(360, 206, 360, 276)}{hd(270, 360, 270)}{ext(400, 114, 400, 296)}{hd(360, 400, 292)}
    {vd(40, 50, 256, true)}
    {/* sección */}
    {ln(590, 50, 790, 50, { w: 3 })}{ln(687, 50, 687, 140)}{ln(693, 50, 693, 140)}{ln(687, 206, 687, 250)}{ln(693, 206, 693, 250)}
    {rot(668, 140, 50, 6, 0, 1.2)}{rot(668, 200, 50, 6, 0, 1.2)}{rot(660, 250, 66, 8, 0, 1.4)}
    {ln(693, 74, 740, 74, { w: 0.7 })}{ln(687, 86, 740, 86, { w: 0.7 })}{vd(713, 74, 86, true)}
    {ext(668, 206, 668, 222)}{ext(718, 206, 718, 222)}{hd(668, 718, 222)}
    {ext(718, 200, 740, 200)}{ext(718, 206, 740, 206)}{vd(733, 200, 206, true)}
    {T}
  </SVG>;
}

/** Compensación tipo pletina con paso redondeado (anillo con R mín = 0,2·D) y cuello soldado. */
export function FigPletina2({ V }: { V: ValPl }) {
  const { T, ln, hd, vd, ext, tg, txt, rot, gota, rotura } = mkDib(V);
  tg('S', 335, 22, 'S'); tg('H', 40, 150, 'H', 'm', true); tg('de', 400, 126, 'de'); tg('d', 190, 132, 'd', 'e'); tg('h1', 252, 190, 'h1', 'e'); tg('A1', 332, 270, 'A1');
  tg('t1', 760, 172, 't1', 's'); tg('b1', 690, 224, 'b1'); tg('t', 740, 216, 't', 's');
  return <SVG h={300} label="Compensación tipo pletina con paso redondeado">
    {ln(20, 50, 580, 50, { w: 3 })}{ln(60, 262, 560, 262)}{ln(60, 268, 560, 268)}{rotura(30, 50, 268)}{rotura(570, 50, 268)}
    {gota(245, 50, 114)}{gota(425, 50, 114)}
    {ext(245, 36, 245, 52)}{ext(425, 36, 425, 52)}{hd(245, 425, 22)}
    {rot(268, 138, 126, 96, 28, 2.2)}{rot(290, 152, 84, 68, 8, 1)}
    {ext(180, 114, 231, 114)}{ext(180, 152, 290, 152)}{vd(196, 114, 152, true)}
    {vd(256, 152, 220)}{ext(256, 220, 290, 220)}
    {ext(290, 220, 290, 256)}{ext(374, 220, 374, 256)}{hd(290, 374, 252)}
    {ext(425, 114, 425, 136)}{ext(374, 152, 374, 136)}{hd(374, 425, 130)}
    {ln(385, 228, 426, 246, { w: 0.9 })}{txt(430, 250, 'R mín = 0,2·D')}
    {vd(40, 50, 268, true)}
    {/* sección */}
    {ln(600, 50, 800, 50, { w: 3 })}{ln(687, 50, 687, 268)}{ln(693, 50, 693, 268)}
    {rot(666, 130, 54, 6, 0, 1.2)}{rot(666, 190, 54, 6, 0, 1.2)}{rot(656, 268, 74, 8, 0, 1.4)}
    <polygon key="c1" points="693,96 693,108 705,108" fill="#000" /><polygon key="c2" points="687,96 687,108 675,108" fill="#000" />
    {ln(705, 104, 735, 96, { w: 0.8 })}{txt(738, 94, 'Cuello a = 0,35·t')}{ln(720, 133, 760, 140, { w: 0.8 })}{txt(764, 142, 'Esmerilar cantos')}
    {vd(612, 50, 86)}{ext(600, 86, 687, 86)}{txt(606, 68, '10 a 20 mm', 'middle', true)}{txt(626, 70, 'según espesor', 'middle', true)}
    {ext(720, 190, 760, 190)}{ext(720, 196, 760, 196)}{vd(752, 190, 196, true)}
    {ext(666, 196, 666, 240)}{ext(720, 196, 720, 240)}{hd(666, 720, 236)}
    {T}
  </SVG>;
}

/** Alternativa a la compensación tipo pletina: marco de pletina 60×6 mín. con hueco alargado. Dos vistas. */
export function FigPletinaAlt({ V }: { V: ValPl }) {
  const { T, ln, hd, vd, ext, tg, txt, rot, gota, rotura } = mkDib(V);
  tg('S', 248, 22, 'S'); tg('H', 40, 150, 'H', 'm', true); tg('d', 110, 126, 'd', 'e'); tg('b', 112, 232, 'b', 'e'); tg('H', 462, 150, 'H', 'm', true); tg('b', 498, 236, 'b', 'e');
  return <SVG h={330} label="Alternativa a la compensación tipo pletina">
    {ln(20, 50, 420, 50, { w: 3 })}{ln(60, 250, 400, 250)}{ln(60, 256, 400, 256)}{rotura(30, 50, 256)}{rotura(410, 50, 256)}
    {gota(165, 50, 108)}{gota(330, 50, 108)}
    {ext(165, 36, 165, 52)}{ext(330, 36, 330, 52)}{hd(165, 330, 22)}
    {rot(158, 112, 178, 104, 0, 1.2)}{rot(196, 132, 104, 52, 26, 2)}
    {ext(120, 108, 151, 108)}{ext(120, 132, 196, 132)}{vd(130, 108, 132, true)}
    {vd(248, 184, 216)}{txt(254, 205, '10 a 20')}
    {ext(120, 216, 158, 216)}{ext(120, 250, 158, 250)}{vd(132, 216, 250)}
    {ln(215, 214, 222, 290, { w: 0.8 })}{txt(150, 304, 'Pletina 60×6 MÍN')}
    {vd(40, 50, 256, true)}
    {/* vista derecha */}
    {ln(470, 50, 860, 50, { w: 3 })}{ln(500, 250, 860, 250)}{ln(500, 256, 860, 256)}{rotura(480, 50, 256)}{ln(860, 40, 860, 280, { w: 1.6 })}
    {rot(500, 72, 200, 150, 0, 1.2)}{rot(540, 100, 120, 56, 28, 2)}
    {vd(600, 50, 72)}{txt(606, 66, '10 a 20')}
    {ln(704, 128, 760, 128, { w: 0.8 })}{txt(764, 124, '10 a 20')}{txt(764, 140, 'según espesor')}
    {ext(470, 222, 500, 222)}{ext(470, 250, 500, 250)}{vd(482, 222, 250, true)}
    {ln(640, 220, 648, 290, { w: 0.8 })}{txt(580, 304, 'Pletina 60×6 MÍN')}
    {vd(462, 50, 256, true)}
    {T}
  </SVG>;
}
