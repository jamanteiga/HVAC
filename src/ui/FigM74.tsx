import React from 'react';
import { C } from './m6common';

/** Figuras del apartado 7.4 (mamparos, puntales, puertas, empotramientos y orificios grandes) en vectorial, blanco y negro,
 *  con los valores sobre las cotas. Las zonas rojas (trama cruzada) y azules (trama diagonal) del plano se mantienen como tramas. */
export type Val = Record<string, { t?: string; ent?: boolean } | undefined>;
const k = '#000';
const ln = (x1: number, y1: number, x2: number, y2: number, w = 1.2, d?: string) => <line key={`${x1},${y1},${x2},${y2},${w},${d ?? ''}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={k} strokeWidth={w} strokeDasharray={d} />;
const fl = (x: number, y: number, ux: number, uy: number, L = 11, W = 3.2) => <polygon key={`f${x},${y},${ux},${uy}`} points={`${x},${y} ${x + ux * L - uy * W},${y + uy * L + ux * W} ${x + ux * L + uy * W},${y + uy * L - ux * W}`} fill={k} />;
const hd = (xa: number, xb: number, y: number) => <g key={`h${xa},${xb},${y}`}>{ln(xa, y, xb, y, 1)}{fl(xa, y, 1, 0)}{fl(xb, y, -1, 0)}</g>;
const vd = (x: number, ya: number, yb: number) => <g key={`v${x},${ya},${yb}`}>{ln(x, ya, x, yb, 1)}{fl(x, ya, 0, 1)}{fl(x, yb, 0, -1)}</g>;
const ext = (x1: number, y1: number, x2: number, y2: number) => ln(x1, y1, x2, y2, 0.8);
const tx = (x: number, y: number, t: string, o: { a?: 'start' | 'middle' | 'end'; s?: number; rot?: boolean; i?: boolean; u?: boolean } = {}) => <text key={`x${x},${y},${t}`} x={x} y={y} fontSize={o.s ?? 15} textAnchor={o.a ?? 'start'} fontStyle={o.i ? 'italic' : undefined} textDecoration={o.u ? 'underline' : undefined} fill={k} transform={o.rot ? `rotate(-90 ${x} ${y})` : undefined}>{t}</text>;
const zz = (x: number, y: number, vert = true) => vert ? <polyline key={`z${x},${y}`} points={`${x},${y - 14} ${x},${y - 4} ${x - 6},${y} ${x + 6},${y + 4} ${x},${y + 8} ${x},${y + 18}`} fill="none" stroke={k} strokeWidth={1.2} /> : <polyline key={`z${x},${y}h`} points={`${x - 14},${y} ${x - 4},${y} ${x},${y - 6} ${x + 4},${y + 6} ${x + 8},${y} ${x + 18},${y}`} fill="none" stroke={k} strokeWidth={1.2} />;
const Defs = ({ id }: { id: string }) => <defs>
  <pattern id={`${id}cx`} width={7} height={7} patternUnits="userSpaceOnUse"><path d="M0,0 L7,7 M7,0 L0,7" stroke={k} strokeWidth={0.7} /></pattern>
  <pattern id={`${id}dg`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1={0} y1={0} x2={0} y2={6} stroke={k} strokeWidth={0.8} /></pattern>
</defs>;
/** Etiqueta con valor (verde = dato, amarillo = calculado); sin valor queda el texto del plano. */
const Lbl = ({ v, id, x, y, nom, rot, a = 'middle', s = 15, def }: { v: Val; id: string; x: number; y: number; nom: string; rot?: boolean; a?: 'start' | 'middle' | 'end'; s?: number; def?: string }) => {
  const e = v[id]; if (!e?.t) return tx(x, y + 5, def ?? nom, { a, s, rot });
  const w = e.t.length * 8.4 + 12;
  return <g transform={rot ? `rotate(-90 ${x} ${y})` : undefined}><rect x={a === 'middle' ? x - w / 2 : a === 'start' ? x : x - w} y={y - 11} width={w} height={22} rx={4} fill={e.ent ? C.in : C.out} stroke="#222" strokeWidth={1} /><text x={a === 'middle' ? x : a === 'start' ? x + w / 2 : x - w / 2} y={y + 5.5} fontSize={15} fontWeight={700} textAnchor="middle" fill="#000">{e.t}</text></g>;
};
const Svg = ({ w, h, label, children, id }: { w: number; h: number; label: string; children: React.ReactNode; id: string }) => <svg data-testid={`fig-${id}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} style={{ width: '100%', display: 'block', background: '#fff', fontFamily: 'Arial, sans-serif' }}><Defs id={id} />{children}</svg>;
const cx = (id: string) => `url(#${id}cx)`, dg = (id: string) => `url(#${id}dg)`;
const caja = (x: number, y: number, w: number, h: number, fill: string, sw = 1) => <rect key={`b${x},${y},${w},${h},${fill}`} x={x} y={y} width={w} height={h} fill={fill} stroke={k} strokeWidth={sw} />;

/** Penetraciones de mamparos, cubiertas y forro. Norma general. */
export function FigMamparo({ v }: { v: Val }) {
  const id = 'mp';
  return <Svg id={id} w={769} h={780} label="Penetraciones de mamparos, cubiertas y forro. Norma general">
    {/* puntal */}
    {ln(337, 20, 337, 162, 1.2)}{ln(357, 20, 357, 162, 1.2)}{ln(347, 20, 347, 175, 1, '12 4 3 4')}{caja(334, 158, 26, 7, k)}
    {tx(392, 62, 'PUNTAL Ó MAMPARO')}{ln(392, 68, 595, 68, 1.2)}{ln(392, 68, 350, 104, 1)}{fl(350, 104, -0.7, 0.7, 12, 3.5)}
    {hd(337, 357, 106)}{ext(337, 96, 337, 125)}{ext(357, 96, 357, 125)}{tx(302, 102, 'D')}
    {tx(252, 137, '2 D')}{ext(300, 135, 300, 160)}{ext(393, 135, 393, 160)}{hd(300, 393, 148)}
    {/* zonas rojas (trama cruzada) */}
    <rect x={172} y={165} width={386} height={23} fill={cx(id)} stroke={k} />
    <polygon points="300,188 396,188 432,222 264,222" fill={cx(id)} stroke={k} />
    <polygon points="262,188 300,188 270,222 262,222" fill={dg(id)} stroke={k} /><polygon points="396,188 432,188 432,222 410,222" fill={dg(id)} stroke={k} />
    <rect x={172} y={165} width={22} height={233} fill={cx(id)} stroke={k} />
    <rect x={258} y={188} width={17} height={467} fill={cx(id)} stroke={k} /><rect x={420} y={188} width={17} height={467} fill={cx(id)} stroke={k} />
    <rect x={172} y={378} width={386} height={22} fill={cx(id)} stroke={k} />{ln(172, 388, 558, 388, 1, '14 5 3 5')}
    <path d="M172,398 C175,470 196,560 215,665 L242,655 C226,572 207,480 194,398 Z" fill={cx(id)} stroke={k} />
    {ln(172, 163, 558, 163, 3)}
    {/* cotas superiores */}
    {tx(135, 130, 'ZONA 2')}{ln(135, 136, 210, 136, 1)}{ln(210, 124, 262, 180, 1)}{fl(262, 180, 0.6, 0.8, 12, 3.5)}
    {tx(437, 232, 'ZONA 3')}{ln(437, 238, 520, 238, 1)}{ln(527, 232, 548, 188, 1)}{fl(548, 188, 0.4, -0.9, 12, 3.5)}
    <path d="M258,292 A 135 135 0 0 0 437,292" fill="none" stroke={k} strokeWidth={1.2} />{ln(347, 163, 258, 292, 0.8, '8 5')}{ln(347, 163, 437, 292, 0.8, '8 5')}{fl(258, 292, 0.4, -0.9, 11, 3)}{fl(437, 292, -0.4, -0.9, 11, 3)}{tx(347, 304, '50°', { a: 'middle', s: 17 })}
    {tx(285, 332, 'ZONA 1')}{ln(285, 338, 375, 338, 1)}{ln(375, 338, 390, 350, 1)}{fl(390, 350, 0.7, 0.7, 12, 3.5)}
    {tx(570, 278, 'FORRO Ó CUBIERTA')}{tx(570, 298, 'Ó MAMPARO')}{ln(505, 288, 740, 288, 1)}{ln(505, 288, 470, 258, 1)}{fl(470, 258, -0.7, -0.7, 12, 3.5)}
    {tx(40, 418, 'FORRO Ó')}{tx(40, 440, 'CUBIERTA')}{ln(40, 426, 125, 426, 1)}{ln(125, 426, 170, 442, 1)}{fl(170, 442, 0.9, 0.35, 12, 3.5)}
    {tx(590, 470, 'REFUERZO')}{ln(585, 478, 690, 478, 1)}{ln(585, 478, 506, 398, 1)}{fl(506, 398, -0.7, -0.7, 12, 3.5)}{ln(585, 478, 427, 452, 1)}{fl(427, 452, -0.95, -0.2, 12, 3.5)}
    {/* cotas de la izquierda */}
    {ext(75, 163, 170, 163)}{ext(75, 222, 262, 222)}{vd(80, 163, 222)}{tx(62, 195, '500', { a: 'middle', rot: true, s: 16 })}
    {ln(108, 290, 172, 290, 1)}{fl(172, 290, 1, 0)}{ln(195, 290, 225, 290, 1)}{fl(195, 290, -1, 0)}<Lbl v={v} id="borde" x={140} y={277} nom="150" s={16} />
    {/* cotas de la derecha */}
    {ext(540, 163, 620, 163)}{ext(560, 188, 620, 188)}{ln(612, 140, 612, 163, 1)}{fl(612, 163, 0, -1, 0.1)}{fl(612, 163, 0, 1, 11)}{ln(612, 215, 612, 188, 1)}{fl(612, 188, 0, -1)}{tx(603, 232, '150', { a: 'middle', rot: true, s: 16 })}
    {ext(560, 358, 628, 358)}{ext(560, 388, 628, 388)}{ext(560, 418, 628, 418)}{vd(618, 358, 388)}{vd(618, 388, 418)}
    <Lbl v={v} id="refuerzo" x={640} y={388} nom="50" a="start" s={16} def="" />{v.refuerzo?.t ? null : <>{tx(606, 372, '50', { a: 'middle', rot: true, s: 15 })}{tx(606, 414, '50', { a: 'middle', rot: true, s: 15 })}</>}
    {/* rotura del borde derecho */}
    {ln(558, 188, 558, 290, 1.2)}{zz(558, 200)}{ln(558, 290, 558, 560, 1.2)}{zz(558, 300)}{zz(558, 470)}{zz(558, 600)}{ln(558, 560, 558, 686, 1.2)}
    {/* tuberías */}
    <circle cx={388} cy={515} r={20} fill="#fff" stroke={k} strokeWidth={1.3} /><circle cx={390} cy={582} r={14} fill="#fff" stroke={k} strokeWidth={1.3} /><circle cx={238} cy={583} r={13} fill="#fff" stroke={k} strokeWidth={1.3} /><circle cx={457} cy={583} r={13} fill="#fff" stroke={k} strokeWidth={1.3} />
    <Lbl v={v} id="D1" x={388} y={515} nom="D" s={17} /><Lbl v={v} id="D2" x={390} y={582} nom="d" s={15} />
    {ext(340, 537, 372, 537)}{ext(340, 568, 378, 568)}{vd(345, 537, 568)}{ln(345, 568, 345, 685, 1)}
    <Lbl v={v} id="dp" x={331} y={634} nom="dp (mín) = D" rot s={15} />
    {ln(395, 688, 418, 688, 1)}{fl(418, 688, 1, 0)}{ext(437, 650, 437, 700)}{ext(558, 650, 558, 700)}{hd(437, 558, 688)}{tx(470, 678, '200 min')}
    {ln(268, 655, 268, 745, 1, '14 5 3 5')}{ext(232, 690, 232, 735)}{ext(304, 690, 304, 735)}{hd(232, 268, 705)}{hd(268, 304, 705)}{tx(240, 726, '50')}{tx(280, 726, '50')}
    {ln(268, 680, 362, 704, 1.2)}{zz(370, 706, false)}{ln(380, 706, 462, 706, 1.2)}{zz(470, 706, false)}{ln(480, 706, 558, 686, 1.2)}
    {tx(384, 770, 'Penetraciones de mamparos, cubiertas, y forro. norma general.', { a: 'middle', s: 15, i: true })}
  </Svg>;
}

/** Apoyo de puntales en cubierta. */
export function FigPuntal({ v }: { v: Val }) {
  const id = 'pu';
  return <Svg id={id} w={810} h={500} label="Apoyo de puntales en cubierta">
    {tx(40, 58, 'CUBIERTA')}{ln(40, 64, 140, 64, 1)}{ln(140, 64, 228, 94, 1)}{fl(228, 94, 0.95, 0.3, 12, 3.5)}
    {tx(388, 34, 'PUNTAL')}{ln(388, 40, 468, 40, 1)}{ln(388, 40, 330, 190, 1)}{fl(330, 190, -0.4, 0.9, 12, 3.5)}
    {/* cubierta con roturas */}
    {ln(228, 94, 228, 118, 1.2)}{zz(228, 140)}{ln(228, 160, 228, 200, 1.2)}{zz(228, 215)}{ln(228, 232, 228, 290, 1.2)}
    {ln(228, 94, 300, 94, 1.2)}{zz(306, 94, false)}{ln(316, 94, 385, 94, 1.2)}{zz(392, 94, false)}{ln(402, 94, 430, 94, 1.2)}
    {ln(430, 94, 430, 140, 1.2)}{zz(430, 152)}{ln(430, 168, 430, 215, 1.2)}{zz(430, 225)}{ln(430, 240, 430, 290, 1.2)}
    {ln(228, 290, 300, 290, 1.2, '14 5 3 5')}{zz(306, 290, false)}{ln(316, 290, 430, 290, 1.2, '14 5 3 5')}
    {/* perfiles azules (diagonal) y zona roja (cruzada) */}
    <rect x={320} y={94} width={18} height={196} fill={dg(id)} stroke={k} /><rect x={228} y={182} width={202} height={20} fill={dg(id)} stroke={k} />
    <polygon points="327,138 428,190 327,241 268,190" fill={cx(id)} stroke={k} />
    {ln(327, 120, 327, 262, 0.8, '12 4 3 4')}{ln(250, 190, 410, 190, 0.8, '12 4 3 4')}
    <circle cx={327} cy={190} r={9} fill="#fff" stroke={k} strokeWidth={2.2} />
    <circle cx={291} cy={146} r={20} fill="#fff" stroke={k} strokeWidth={1.2} /><circle cx={365} cy={146} r={20} fill="#fff" stroke={k} strokeWidth={1.2} /><circle cx={291} cy={238} r={20} fill="#fff" stroke={k} strokeWidth={1.2} /><circle cx={365} cy={238} r={20} fill="#fff" stroke={k} strokeWidth={1.2} />
    {/* cota 100 */}
    {ext(100, 182, 228, 182)}{ext(100, 202, 228, 202)}{ln(108, 150, 108, 182, 1)}{fl(108, 182, 0, -1, 0.1)}{fl(108, 182, 0, 1)}{ln(108, 235, 108, 202, 1)}{fl(108, 202, 0, -1)}{tx(92, 240, '100', { a: 'middle', rot: true, s: 16 })}
    {/* 200 mín al borde del puntal */}
    {ln(473, 270, 640, 100, 1)}{ln(425, 298, 452, 288, 1)}{ln(452, 288, 470, 262, 1)}{fl(450, 290, 0.7, -0.7, 11, 3.2)}
        <g transform="rotate(-45 484 232)"><text x={484} y={232} fontSize={15} fill={k}>200 MIN AL BORDE</text><text x={500} y={250} fontSize={15} fill={k}>DEL PUNTAL</text></g>
    {ln(300, 440, 452, 292, 1)}{ln(360, 232, 443, 316, 0.8)}{ln(374, 246, 418, 334, 0.8)}{fl(443, 316, -0.65, 0.75, 11, 3.2)}{fl(406, 336, 0.8, -0.6, 11, 3.2)}
    <g transform="rotate(-45 310 396)"><Lbl v={v} id="dist" x={338} y={392} nom="200 MIN" s={15} /></g>
    {tx(405, 478, 'Apoyo de puntales en cubierta.', { a: 'middle', i: true })}
  </Svg>;
}

/** Puertas y accesos (sin mamparo perpendicular / con mamparo perpendicular). */
export function FigPuertas({ v }: { v: Val }) {
  const id = 'pt';
  const R = (x: number, y: number, w: number, h: number, f: 'cx' | 'dg') => caja(x, y, w, h, f === 'cx' ? cx(id) : dg(id));
  return <Svg id={id} w={800} h={900} label="Puertas y accesos">
    {/* marco con roturas */}
    {[[190, 90, 190, 700], [698, 90, 698, 700]].map(([a, b, c, d], i) => ln(a, b, c, d, 1.2) && <g key={i}>{ln(a, b, c, d, 1.2)}{zz(a, 190)}{zz(a, 320)}{zz(a, 560)}</g>)}
    {ln(190, 90, 698, 90, 1.2)}{ln(190, 130, 698, 130, 1.2)}{ln(190, 422, 698, 422, 1.2)}
    {tx(516, 120, 'CUBIERTA', { s: 15 })}{tx(590, 402, 'CUBIERTA', { s: 15 })}
    {/* PUERTA SUPERIOR: sin mamparo */}
    {R(300, 130, 165, 52, 'dg')}{R(366, 182, 33, 33, 'dg')}{R(300, 182, 66, 66, 'cx')}{R(399, 182, 66, 66, 'cx')}
    <path d="M333,422 L333,250 Q333,222 361,222 L404,222 Q432,222 432,250 L432,422 Z" fill="#fff" stroke={k} strokeWidth={1.3} />
    {R(297, 388, 36, 34, 'cx')}{R(432, 388, 33, 34, 'cx')}
    {hd(300, 366, 112)}{ext(300, 100, 300, 128)}{ext(366, 100, 366, 128)}<Lbl v={v} id="P" x={333} y={101} nom="P" s={15} />
    {ext(250, 182, 300, 182)}{ext(250, 248, 300, 248)}{vd(268, 182, 248)}{tx(255, 218, 'P', { a: 'middle', rot: true })}
    {ext(465, 182, 505, 182)}{ext(465, 215, 505, 215)}{vd(488, 182, 215)}<Lbl v={v} id="L" x={500} y={198} nom="L" a="start" />
    {hd(333, 432, 297)}<Lbl v={v} id="B" x={383} y={285} nom="B" />
    {vd(383, 222, 422)}<Lbl v={v} id="H" x={370} y={330} nom="H" a="end" />
    {hd(296, 333, 345)}{hd(432, 470, 345)}{ext(296, 335, 296, 388)}{ext(470, 335, 470, 388)}{tx(310, 340, 'L')}{tx(448, 340, 'L')}
    {ext(465, 388, 535, 388)}{ext(465, 422, 535, 422)}{vd(528, 388, 422)}{tx(515, 412, 'L', { rot: true })}
    {tx(60, 270, 'SIN MAMPARO')}{tx(60, 290, 'PERPENDICULAR')}{ln(210, 270, 226, 270, 1)}{ln(226, 270, 226, 312, 1)}{fl(226, 312, 0, 1)}
    {/* PUERTA INFERIOR: con mamparo */}
    {R(261, 422, 72, 288, 'dg')}{R(333, 422, 33, 110, 'dg')}{R(366, 422, 200, 35, 'dg')}{R(399, 457, 166, 45, 'dg')}
    {R(297, 422, 69, 118, 'cx')}{R(399, 422, 66, 35, 'cx')}{R(497, 475, 68, 66, 'cx')}
    <path d="M333,710 L333,560 Q333,508 385,508 L500,508 Q530,508 530,540 L530,710 Z" fill="#fff" stroke={k} strokeWidth={1.3} />
    {R(297, 678, 36, 32, 'cx')}{R(530, 678, 36, 66, 'cx')}
    {ln(190, 710, 698, 710, 1.2)}{tx(402, 700, 'CUBIERTA', { s: 15 })}
    {tx(246, 640, 'MAMPARO', { rot: true, s: 16 })}
    {R(230, 710, 140, 38, 'cx')}{R(230, 748, 140, 38, 'dg')}{R(497, 710, 33, 38, 'cx')}
    {hd(399, 465, 548)}{ext(399, 500, 399, 560)}{ext(465, 500, 465, 560)}{tx(422, 542, 'P')}
    {ext(497, 748, 570, 748)}{hd(497, 565, 790)}{ext(497, 750, 497, 800)}{ext(565, 750, 565, 800)}{tx(522, 782, 'P')}
    {ext(150, 710, 230, 710)}{ext(150, 786, 230, 786)}{vd(178, 710, 786)}{tx(166, 752, 'P', { rot: true })}
    {hd(228, 261, 660)}{hd(333, 366, 660)}{tx(240, 650, 'L')}{tx(343, 650, 'L')}{ext(261, 640, 261, 700)}{ext(333, 640, 333, 700)}{ext(366, 640, 366, 700)}
    {hd(497, 530, 655)}{ext(497, 640, 497, 700)}{ext(530, 640, 530, 700)}{tx(510, 645, 'L')}
    {ext(530, 678, 620, 678)}{ext(530, 710, 620, 710)}{ext(530, 744, 620, 744)}{vd(610, 678, 710)}{vd(610, 710, 744)}{tx(597, 702, 'L', { rot: true })}{tx(597, 740, 'L', { rot: true })}
    {tx(60, 530, 'CON MAMPARO')}{tx(60, 550, 'PERPENDICULAR')}{ln(190, 530, 200, 530, 1)}{ln(200, 524, 225, 504, 1)}
    {ext(466, 422, 590, 422)}{ext(466, 457, 590, 457)}{ext(466, 502, 590, 502)}{vd(582, 422, 457)}{vd(582, 457, 502)}{tx(569, 445, 'L', { rot: true })}
    <text x={400} y={842} fontSize={15} fontStyle="italic" textAnchor="middle" fill={k}>Puertas y accesos</text>
  </Svg>;
}

/** Empotramientos de refuerzos primarios en mamparos (zonas rojas = cruzadas, azules = diagonal). */
export function FigEmpot({ v }: { v: Val }) {
  const id = 'em';
  return <Svg id={id} w={770} h={340} label="Empotramientos de refuerzos primarios en mamparos">
    {tx(95, 40, 'RIGIDIZADOR', { s: 15 })}{ln(95, 46, 200, 46, 1)}{ln(110, 48, 100, 150, 1)}
    {tx(202, 36, 'CUBIERTA O FORRO')}{ln(345, 36, 348, 102, 1)}
    {ln(70, 101, 375, 101, 3)}{ln(70, 150, 185, 150, 1.3)}{ln(185, 150, 185, 185, 1.3)}{ln(185, 185, 195, 185, 1.2)}
    <polygon points="70,101 145,101 145,185 100,185 70,150" fill={dg(id)} stroke={k} />
    <rect x={145} y={101} width={45} height={84} fill={cx(id)} stroke={k} /><rect x={190} y={101} width={55} height={49} fill={cx(id)} stroke={k} />
    <rect x={245} y={101} width={83} height={49} fill={dg(id)} stroke={k} />
    <polygon points="328,101 375,101 375,150 328,150" fill="#fff" stroke={k} />
    <rect x={90} y={101} width={55} height={49} fill={dg(id)} stroke={k} />
    {ln(190, 150, 190, 260, 2.5)}
    {ext(75, 70, 75, 100)}{ext(145, 70, 145, 100)}{ext(190, 70, 190, 100)}{ext(245, 70, 245, 100)}{ext(328, 70, 328, 100)}
    {hd(75, 145, 62)}{hd(145, 190, 62)}{hd(190, 245, 62)}{hd(245, 328, 62)}
    <Lbl v={v} id="l20a" x={110} y={80} nom="L/20" s={14} /><Lbl v={v} id="l20b" x={168} y={80} nom="L/20" s={14} /><Lbl v={v} id="l10" x={218} y={80} nom="L/10" s={14} /><Lbl v={v} id="l210" x={286} y={80} nom="L2/10" s={14} />
    {ext(30, 150, 100, 150)}{ext(30, 185, 100, 185)}{vd(50, 150, 185)}{tx(38, 172, 'L/20', { rot: true, s: 14 })}
    {tx(200, 215, 'MAMPARO O CUBIERTA')}{ln(215, 200, 200, 190, 1)}
    {/* figura derecha */}
    {ln(400, 101, 735, 101, 3)}{ln(540, 101, 540, 270, 3)}{ln(540, 150, 750, 150, 1)}
    <polygon points="430,101 500,101 500,225 455,225 430,150" fill={cx(id)} stroke={k} />
    <polygon points="430,101 445,101 445,185 430,150" fill={dg(id)} stroke={k} />
    <rect x={445} y={101} width={55} height={124} fill={dg(id)} stroke={k} /><rect x={500} y={101} width={40} height={124} fill={cx(id)} stroke={k} />
    <polygon points="540,150 600,150 540,215" fill={cx(id)} stroke={k} /><rect x={540} y={101} width={85} height={49} fill={cx(id)} stroke={k} />
    <rect x={625} y={101} width={55} height={49} fill={dg(id)} stroke={k} />
    {tx(555, 38, 'CUBIERTA O FORRO')}{ln(685, 38, 700, 100, 1)}
    {hd(540, 603, 62)}{hd(603, 685, 62)}<Lbl v={v} id="b2" x={572} y={80} nom="B/2" s={14} /><Lbl v={v} id="l210b" x={644} y={80} nom="L2/10" s={14} />
    {ext(603, 70, 603, 100)}{ext(685, 70, 685, 100)}
    {vd(630, 150, 215)}{tx(645, 192, 'H')}{hd(540, 600, 215)}{tx(565, 235, 'B')}{ext(600, 215, 600, 235)}
    {ext(410, 150, 450, 150)}{ext(410, 225, 455, 225)}{vd(425, 150, 225)}{tx(413, 195, 'L/20', { rot: true, s: 14 })}
    {tx(560, 278, 'MAMPARO O CUBIERTA')}{ln(560, 270, 540, 262, 1)}
    {tx(385, 282, 'MAMPARO O CUBIERTA', { s: 14 })}
    {tx(385, 330, 'Empotramientos de refuerzos primarios en mamparos', { i: true, s: 15 })}
  </Svg>;
}

/** Orificios de grandes dimensiones. */
export function FigHueco({ v }: { v: Val }) {
  const id = 'hu';
  const orif = (x: number, w: number) => <rect key={x} x={x} y={188} width={w} height={90} rx={26} fill="#fff" stroke={k} strokeWidth={1.4} />;
  return <Svg id={id} w={800} h={420} label="Orificios de grandes dimensiones">
    {ln(48, 108, 48, 340, 1)}{ln(48, 108, 740, 108, 1, '12 4 3 4')}
    <rect x={152} y={166} width={252} height={134} fill={cx(id)} stroke={k} /><rect x={500} y={166} width={238} height={134} fill={cx(id)} stroke={k} />
    <rect x={462} y={166} width={36} height={134} fill={dg(id)} stroke={k} />
    <rect x={330} y={190} width={110} height={88} rx={26} fill="#fff" stroke={k} strokeWidth={1.4} />
    <rect x={532} y={190} width={110} height={88} rx={26} fill="#fff" stroke={k} strokeWidth={1.4} />
    <rect x={178} y={192} width={110} height={84} rx={26} fill="#fff" stroke={k} strokeWidth={1.4} />
    <rect x={210} y={166} width={74} height={24} fill={dg(id)} stroke={k} /><rect x={210} y={278} width={74} height={22} fill={dg(id)} stroke={k} />
    <rect x={567} y={166} width={60} height={24} fill={dg(id)} stroke={k} /><rect x={567} y={278} width={60} height={22} fill={dg(id)} stroke={k} />
    {ln(472, 130, 472, 335, 1.4)}{ln(492, 130, 492, 335, 1.4)}
    {/* cotas */}
    {tx(222, 150, 'SI H<=B/2', { s: 14 })}{ln(215, 153, 380, 153, 0.8)}{ln(215, 153, 215, 185, 0.8)}
    {ext(470, 112, 470, 150)}{ext(494, 112, 494, 150)}{hd(470, 494, 124)}<Lbl v={v} id="H" x={482} y={104} nom="H" />
    {hd(494, 538, 136)}{tx(502, 128, '>B/4', { s: 14 })}{hd(538, 640, 150)}<Lbl v={v} id="b4" x={600} y={140} nom=">B/4" s={14} />
    <Lbl v={v} id="B" x={217} y={236} nom="B" rot s={16} /><text x={232} y={240} fontSize={16} fill={k}>A</text>
    {vd(240, 192, 276)}{hd(180, 288, 232)}
    <Lbl v={v} id="B2" x={120} y={160} nom=">B/4" s={13} rot />
    {tx(95, 235, '>B/8', { rot: true, s: 14 })}<Lbl v={v} id="b8" x={402} y={236} nom="B/8" rot s={14} />
    {hd(210, 245, 322)}{hd(462, 492, 322)}<Lbl v={v} id="b8b" x={330} y={314} nom=">B/8" s={14} />
    {tx(498, 320, 'ZONA 2: SI B/2<H<B', { s: 13 })}{tx(498, 336, 'ZONA 1: SI H>B', { s: 13 })}
    <polygon points="245,352 478,352 478,342 500,358 478,374 478,364 245,364" fill="#fff" stroke={k} />{tx(255, 362, 'SENTIDO DE ESFUERZOS PREDOMINANTES', { s: 12 })}
    {tx(480, 392, 'ZONA DE ESFUERZOS BAJOS', { s: 13 })}{ln(630, 382, 665, 300, 1)}
    {tx(400, 412, 'Orificios de grandes dimensiones', { a: 'middle', i: true })}
  </Svg>;
}
