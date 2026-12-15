import React from 'react';
import { C } from './m6common';

/** Brida rectangular con radio (6.2.6, det. 6H-1 y 6H-2) en vectorial, blanco y negro, con los valores sobre las cotas. Coordenadas del dibujo original. */
type V = Record<string, string | null | undefined>;
const k = '#000';
const ln = (x1: number, y1: number, x2: number, y2: number, w = 1.2, d?: string) => <line key={`${x1},${y1},${x2},${y2},${d ?? ''}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={k} strokeWidth={w} strokeDasharray={d} />;
const fl = (x: number, y: number, ux: number, uy: number, L = 11, W = 3.2) => <polygon key={`f${x},${y},${ux},${uy}`} points={`${x},${y} ${x + ux * L - uy * W},${y + uy * L + ux * W} ${x + ux * L + uy * W},${y + uy * L - ux * W}`} fill={k} />;
const hd = (xa: number, xb: number, y: number) => <g key={`h${xa},${xb},${y}`}>{ln(xa, y, xb, y)}{fl(xa, y, 1, 0)}{fl(xb, y, -1, 0)}</g>;
const vd = (x: number, ya: number, yb: number) => <g key={`v${x},${ya},${yb}`}>{ln(x, ya, x, yb)}{fl(x, ya, 0, 1)}{fl(x, yb, 0, -1)}</g>;
const tx = (x: number, y: number, t: string, o: { a?: 'start' | 'middle' | 'end'; b?: boolean; s?: number; rot?: boolean } = {}) => <text key={`x${x},${y},${t}`} x={x} y={y} fontSize={o.s ?? 17} fontWeight={o.b ? 700 : 400} textAnchor={o.a ?? 'start'} fill={k} transform={o.rot ? `rotate(-90 ${x} ${y})` : undefined}>{t}</text>;
const Box = ({ x, y, t, rot, mal, ent }: { x: number; y: number; t: string; rot?: boolean; mal?: boolean; ent?: boolean }) => { const w = t.length * 10 + 12; return <g transform={rot ? `rotate(-90 ${x} ${y})` : undefined}><rect x={x - w / 2} y={y - 11} width={w} height={22} rx={4} fill={mal ? '#d32f2f' : ent ? C.in : C.out} stroke="#222" strokeWidth={1} /><text x={x} y={y + 6} fontSize={16} fontWeight={700} textAnchor="middle" fill={mal ? '#fff' : '#000'}>{t}</text></g>; };

export function FigBridaRadio({ v, mal = [] }: { v: V; mal?: string[] }) {
  const T: React.ReactNode[] = [];
  const tg = (key: string, nom: string, x: number, y: number, o: { rot?: boolean } = {}) => {
    const val = v[key];
    T.push(val ? <Box key={`${key}${x}${y}`} x={x} y={y} t={`${nom} = ${val}`} rot={o.rot} mal={mal.includes(key)} /> : tx(x, y + 6, nom, { a: 'middle', b: true, rot: o.rot, s: 18 }));
  };
  tg('D', 'D', 410, 12); tg('M', 'M', 410, 47); tg('B', 'B', 410, 84); tg('E', 'E', 20, 288, { rot: true }); tg('N', 'N', 53, 288, { rot: true }); tg('C', 'C', 87, 288, { rot: true });
  tg('F2', 'F', 676, 317); tg('F1', 'F', 484, 427, { rot: true });
  const xs = [147, 277, 410, 543, 678], ys = [143, 215, 287, 358, 430];
  const agujeros: [number, number][] = [...xs.flatMap(x => [[x, 143], [x, 430]] as [number, number][]), ...ys.slice(1, 4).flatMap(y => [[147, y], [678, y]] as [number, number][])];
  const rb = (x: number, y: number, w: number, h: number, r: number, sw: number, d?: string) => <rect key={`r${x},${y},${sw},${d ?? ''}`} x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={k} strokeWidth={sw} strokeDasharray={d} />;
  return <svg data-testid="fig-brida-radio" viewBox="0 0 786 548" role="img" aria-label="Brida rectangular con radio (6.2.6)" style={{ width: '100%', display: 'block', background: '#fff', fontFamily: 'Arial, sans-serif' }}>
    {rb(120, 117, 585, 338, 16, 1.4)}
    {agujeros.map(([x, y]) => <g key={`${x},${y}`}><circle cx={x} cy={y} r={10} fill="none" stroke={k} strokeWidth={1.3} />{ln(x - 17, y, x + 17, y, 1, '8 3 2 3')}{ln(x, y - 17, x, y + 17, 1, '8 3 2 3')}</g>)}
    {rb(178, 176, 467, 221, 62, 1.2)}{rb(187, 185, 449, 203, 54, 1.2, '9 5')}{rb(195, 193, 433, 187, 48, 1.2, '9 5')}
    {ln(120, 17, 120, 120)}{ln(705, 17, 705, 120)}{hd(120, 705, 17)}
    {ln(147, 52, 147, 135)}{ln(678, 52, 678, 135)}{hd(147, 678, 52)}
    {ln(178, 90, 178, 176)}{ln(645, 90, 645, 176)}{hd(178, 645, 90)}
    {ln(22, 117, 125, 117)}{ln(22, 455, 125, 455)}{vd(22, 117, 455)}
    {ln(55, 143, 140, 143)}{ln(55, 430, 140, 430)}{vd(55, 143, 430)}
    {ln(87, 176, 178, 176)}{ln(87, 397, 178, 397)}{vd(87, 176, 397)}
    {v.R ? <Box x={262} y={222} t={`R = ${v.R}`} /> : tx(250, 226, 'R', { s: 20 })}{ln(215, 236, 283, 236)}{ln(215, 236, 197, 198)}{fl(197, 198, 0.42, 0.9, 16, 5)}
    {ln(645, 297, 645, 335)}{ln(705, 297, 705, 335)}{ln(645, 327, 705, 327)}{fl(645, 327, 1, 0)}{fl(705, 327, -1, 0)}
    {ln(400, 397, 497, 397)}{ln(440, 455, 497, 455)}{ln(487, 397, 487, 455)}{fl(487, 397, 0, 1)}{fl(487, 455, 0, -1)}
    {ln(568, 277, 568, 298)}<polygon points="558,277 568,255 578,277" fill={k} />{tx(572, 312, '6H', { s: 18 })}{ln(555, 287, 745, 287, 1.2, '16 4 3 4')}
    {ln(768, 280, 768, 298)}<polygon points="758,280 768,258 778,280" fill={k} />{tx(758, 312, '2', { s: 18 })}
    {tx(170, 527, 'n HOLES Ø12', { s: 18 })}{ln(160, 535, 302, 535, 1.2)}{ln(302, 535, 412, 442)}
    {tx(722, 492, 'R15', { s: 18 })}{ln(716, 498, 775, 498, 1.2)}{ln(716, 498, 700, 458)}{fl(700, 458, -0.5, -0.86, 14, 4)}
    <circle cx={643} cy={507} r={19} fill="none" stroke={k} strokeWidth={1.4} />{tx(643, 514, '1', { a: 'middle', s: 20 })}{ln(618, 450, 633, 490, 1.2)}
    {v.n ? <Box x={230} y={503} t={`n = ${v.n}`} /> : null}
    {T}
  </svg>;
}

export function FigBridaRadioDet({ v }: { v: V }) {
  const f = v.F, esp = v.esp ?? '6';
  return <svg data-testid="fig-brida-radio-det" viewBox="0 0 580 464" role="img" aria-label="Det. 6H-2: chapa, F, taladro Ø12" style={{ width: '100%', display: 'block', background: '#fff', fontFamily: 'Arial, sans-serif' }}>
    {tx(95, 28, 'EXT. DIM. (DUCT)', { s: 18 })}{ln(75, 40, 322, 40, 1.3)}{fl(325, 40, -1, 0, 16, 5)}
    <path d="M155,236 C148,170 125,120 160,92 C195,68 232,98 262,90 C284,84 304,82 320,82" fill="none" stroke={k} strokeWidth={1.4} />
    <rect x={318} y={82} width={11} height={154} fill={k} />
    <polygon points="318,236 329,236 340,252 329,252" fill={k} />
    <rect x={330} y={236} width={72} height={16} fill={k} /><rect x={447} y={236} width={58} height={16} fill={k} />
    {ln(152, 236, 318, 236, 1.2)}{ln(152, 252, 330, 252, 1.2)}
    {ln(425, 195, 425, 272, 1.2, '8 3 2 3')}{ln(402, 252, 402, 282)}{ln(447, 252, 447, 282)}{hd(402, 447, 270)}{tx(425, 297, 'Ø12', { a: 'middle', s: 18 })}
    {ln(330, 82, 330, 180)}{ln(505, 165, 505, 236)}{hd(330, 505, 172)}
    {f ? <Box x={417} y={158} t={`F = ${f}`} /> : tx(417, 160, 'F', { a: 'middle', b: true, s: 18 })}
    {ln(425, 200, 505, 200)}{fl(425, 200, 1, 0)}{fl(505, 200, -1, 0)}{tx(466, 190, '15', { a: 'middle', s: 18 })}
    {ln(505, 236, 560, 236)}{ln(505, 252, 560, 252)}{ln(545, 212, 545, 236)}{fl(545, 236, 0, -1, 11, 3.2)}{ln(545, 252, 545, 278)}{fl(545, 252, 0, 1, 11, 3.2)}{tx(540, 262, esp, { a: 'middle', s: 18, rot: true })}
    {tx(12, 284, 'TIGHT DUCT WITH INNER', { s: 17 })}{tx(12, 310, 'CORNER RADIUS', { s: 17 })}{ln(10, 322, 230, 322, 1.2)}{ln(230, 322, 270, 220, 1.2)}
    {ln(105, 388, 232, 388, 1.2)}{ln(208, 388, 208, 414, 1.2)}{ln(165, 388, 208, 414, 1.2)}<circle cx={241} cy={385} r={9} fill="none" stroke={k} strokeWidth={1.3} />{ln(247, 378, 322, 250, 1.2)}
    <rect x={320} y={372} width={125} height={52} fill="none" stroke={k} strokeWidth={1.3} />{tx(382, 405, 'DET. 6H-2', { a: 'middle', s: 17 })}
  </svg>;
}
