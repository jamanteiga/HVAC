import type { CSSProperties } from 'react';

/** Etiqueta superpuesta: (x, y) = centro sobre la imagen original (px nativos). t = texto personalizado. */
export interface Cota { k: string; l?: string; x: number; y: number; rot?: boolean; ang?: number /* giro en grados */; izq?: boolean /* (x, y) = borde izquierdo del texto, alineado a la izquierda */; t?: (val: string | null) => string }
export interface CotasCfg { src: string; w: number; h: number; fs: number; etq: Cota[]; pad?: number /* px nativos de espacio extra bajo la imagen */ }

/** Imagen con los valores calculados escritos encima de las letras de cota (E = valor, C = valor…). */
export function FotoCotas({ cfg, v, mal = [], verde = [], alt, style, maxWidth }: { cfg: CotasCfg; v: Record<string, string | null | undefined>; mal?: string[]; verde?: string[]; alt: string; style?: CSSProperties; maxWidth?: number }) {
  return (
    <div style={{ width: '100%', maxWidth, containerType: 'inline-size', minWidth: 0, paddingBottom: cfg.pad ? `${(cfg.pad / cfg.w) * 100}%` : undefined, ...style }}>
      <div style={{ position: 'relative' }}>
      <img loading="lazy" decoding="async" src={cfg.src} alt={alt} style={{ width: '100%', height: 'auto', display: 'block' }} />
      {cfg.etq.map((e, i) => {
        const val = v[e.k] ?? null; const rojo = mal.includes(e.k), vd = verde.includes(e.k);
        return (
          <span key={e.k + i} style={{ position: 'absolute', left: `${(e.x / cfg.w) * 100}%`, top: `${(e.y / cfg.h) * 100}%`, transform: `translate(${e.izq ? '0' : '-50%'},-58%)${e.rot ? ' rotate(-90deg)' : e.ang ? ` rotate(${e.ang}deg)` : ''}`, background: '#fff', padding: '0 0.8cqw 0.4cqw', fontSize: `${cfg.fs}cqw`, lineHeight: 1, fontWeight: 700, whiteSpace: 'pre', textAlign: e.izq ? 'left' : 'center', color: val ? (rojo ? '#b00020' : vd ? '#1b6e2f' : '#0b3d91') : '#111' }}>
            {e.t ? e.t(val) : `${e.l ?? e.k}${val ? ` = ${val}` : ''}`}
          </span>
        );
      })}
      </div>
    </div>
  );
}

const nT = (txt: string) => (val: string | null) => `n${val ? ` = ${val}` : ''} ${txt}`;
const rectBase = (o: { D: [number, number]; M: [number, number]; B: [number, number]; E: [number, number]; N: [number, number]; C: [number, number]; n: [number, number]; txt: string }): Cota[] => [
  { k: 'D', x: o.D[0], y: o.D[1] }, { k: 'M', x: o.M[0], y: o.M[1] }, { k: 'B', x: o.B[0], y: o.B[1] },
  { k: 'E', x: o.E[0], y: o.E[1], rot: true }, { k: 'N', x: o.N[0], y: o.N[1], rot: true }, { k: 'C', x: o.C[0], y: o.C[1], rot: true },
  { k: 'n', x: o.n[0], y: o.n[1], t: nT(o.txt) },
];

export const COTAS: Record<string, CotasCfg> = {
  dif22a1: { src: './img/dif22a1.png', w: 442, h: 263, fs: 3.6, etq: [{ k: 'DN1', x: 22, y: 117, rot: true }, { k: 'DN2', x: 252, y: 186 }, { k: 'H', x: 367, y: 145, rot: true, t: v => `H = ${v ?? ''}`.replace(/ = $/, '') }] },
  dif22a2: { src: './img/dif22a2.png', w: 471, h: 234, fs: 3.6, etq: [{ k: 'D', x: 195, y: 9 }, { k: 'F', x: 66, y: 106, rot: true }, { k: 'A', x: 62, y: 157 }, { k: 'E', x: 130, y: 219 }, { k: 'L', x: 232, y: 219 }, { k: 'B', x: 323, y: 129, rot: true }] },
  dif22b: { src: './img/dif22b.png', w: 419, h: 341, fs: 3.4, etq: [{ k: 'U', x: 181, y: 133, t: v => `U×U${v ? ` = ${v}×${v}` : ''}` }, { k: 'dn', x: 181, y: 148, t: v => `ØDN1${v ? ` = ${v}` : ''}` }, { k: 'A', x: 181, y: 297, t: v => `A×A${v ? ` = ${v}×${v}` : ''}` }] },
  dif22c: { src: './img/dif22c.png', w: 404, h: 431, fs: 3.4, etq: [{ k: 'B', x: 168, y: 190, t: v => `B×B${v ? ` = ${v}×${v}` : ''}` }, { k: 'dn', x: 168, y: 216, t: v => `DN${v ? ` = ${v}` : ''}` }, { k: 'A', x: 168, y: 343, t: v => `A×A${v ? ` = ${v}×${v}` : ''}` }] },
  vm24a1: { src: './img/vm24a1.png', w: 626, h: 422, fs: 3.2, etq: [{ k: 'e', x: 198, y: 343 }, { k: 'e2', l: 'e', x: 358, y: 350 }, { k: 'C', x: 282, y: 349 }, { k: 'X', x: 333, y: 243 }, { k: 'Da', x: 459, y: 190, rot: true }, { k: 'Db', x: 491, y: 190, rot: true }] },
  vm24a3: { src: './img/vm24a3.png', w: 458, h: 462, fs: 3.4, etq: [{ k: 'S', l: 'S°', x: 270, y: 16 }, { k: 'd', l: 'Ød', x: 441, y: 133 }, { k: 'n', x: 93, y: 334, t: v => `n = ${v ?? ''} HOLES` }, { k: 'D1', x: 232, y: 170, ang: -48 }, { k: 'D2', x: 215, y: 262, ang: -48 }] },
  'brida-circular': { src: './img/brida-circular.png', w: 800, h: 645, fs: 3.8, etq: [{ k: 'Di', x: 665, y: 290, rot: true }, { k: 'Db', x: 708, y: 290, rot: true }, { k: 'De', x: 757, y: 290, rot: true }, { k: 'n', x: 185, y: 570, t: nT('HOLES Ø12') }] },
  brida4: { src: './img/brida4.png', w: 686, h: 492, fs: 3.8, etq: [{ k: 'Di', l: 'ØD1', x: 585, y: 240, rot: true }, { k: 'Db', l: 'ØDb', x: 620, y: 240, rot: true }, { k: 'De', l: 'ØDe', x: 655, y: 240, rot: true }, { k: 'n', x: 110, y: 472, t: nT('HOLES Ø7') }] },
  brida2: { src: './img/brida2.png', w: 894, h: 604, fs: 3.3, etq: [{ k: 'D1', l: 'ØD1', x: 783, y: 300, rot: true }, { k: 'Db', l: 'ØDb', x: 818, y: 300, rot: true }, { k: 'De', l: 'ØDe', x: 862, y: 300, rot: true }, { k: 'n', x: 125, y: 550, t: nT('HOLES Ø12') }] },
  'brida-rect': { src: './img/brida-rect.png', w: 910, h: 653, fs: 3.4, etq: [...rectBase({ D: [462, 10], M: [462, 48], B: [462, 87], E: [55, 330], N: [92, 330], C: [127, 330], n: [150, 605], txt: 'HOLES Ø12' }), { k: 'F2', x: 750, y: 372 }, { k: 'F1', x: 603, y: 437, rot: true }] },
  'brida-rect2': { src: './img/brida-rect2.png', w: 809, h: 574, fs: 3.4, etq: [...rectBase({ D: [408, 8], M: [408, 41], B: [408, 80], E: [31, 300], N: [65, 300], C: [98, 300], n: [125, 551], txt: 'HOLES Ø12' }), { k: 'F2', x: 655, y: 339 }, { k: 'F1', x: 533, y: 397, rot: true }] },
  'brida-radio': { src: './img/brida-radio.png', w: 786, h: 540, fs: 3.5, etq: [...rectBase({ D: [410, 8], M: [410, 43], B: [410, 80], E: [20, 288], N: [53, 288], C: [87, 288], n: [235, 521], txt: 'HOLES Ø12' }), { k: 'R', x: 250, y: 226 }, { k: 'F2', l: 'F', x: 676, y: 317 }, { k: 'F1', l: 'F', x: 484, y: 427, rot: true }] },
  'brida-rect4': { src: './img/brida-rect4.png', w: 734, h: 534, fs: 3.0, etq: rectBase({ D: [358, 20], M: [358, 47], B: [358, 76], E: [23, 268], N: [52, 268], C: [82, 268], n: [100, 492], txt: 'HOLES Ø7' }) },
  'brida-rect6': { src: './img/brida-rect6.png', w: 793, h: 607, fs: 3.4, etq: [...rectBase({ D: [412, 20], M: [412, 53], B: [412, 88], E: [25, 305], N: [57, 305], C: [88, 305], n: [245, 543], txt: 'HOLES Ø7' }), { k: 'R', x: 250, y: 247 }] },
  'brida-rect-detalle': { src: './img/brida-rect-detalle.png', w: 610, h: 595, fs: 4.4, etq: [{ k: 'esp', x: 457, y: 508, t: val => `Espesor = ${val ?? ''} mm` }] },
  'brida4-detalle': { src: './img/brida4-detalle.png', w: 558, h: 398, fs: 4.6, pad: 50, etq: [{ k: 'esp', x: 435, y: 428, t: val => `Espesor = ${val ?? ''} mm` }] },
  'brida-rect4-detalle': { src: './img/brida-rect4-detalle.png', w: 493, h: 368, fs: 4.8, pad: 45, etq: [{ k: 'esp', x: 380, y: 395, t: val => `Espesor = ${val ?? ''} mm` }] },
  'junta1': { src: './img/junta-pasamuros1.png', w: 810, h: 457, fs: 3.1, etq: [{ k: 'AxB', x: 200, y: 262, rot: true, t: val => val ?? 'A × B' }, { k: 'AxB', x: 668, y: 262, rot: true, t: val => val ?? 'A × B' }] },
  'junta2': { src: './img/junta-pasamuros2.png', w: 568, h: 452, fs: 3.6, etq: [{ k: 'GxH', x: 483, y: 262, rot: true, t: val => val ?? 'G × H' }, { k: 'JxK', x: 536, y: 262, rot: true, t: val => val ?? 'J × K' }] },
  'jn-flex': { src: './img/jn-flex.png', w: 745, h: 327, fs: 3.4, etq: [{ k: 'DN', l: 'ØDN', x: 222, y: 233, rot: true }] },
  'jn-male': { src: './img/jn-male.png', w: 556, h: 398, fs: 3.3, etq: [{ k: 'DN', l: 'ØDN', x: 15, y: 182, rot: true }, { k: 'De', l: 'ØDe', x: 111, y: 212, rot: true }] },
  'jn-female': { src: './img/jn-female.png', w: 442, h: 386, fs: 3.6, etq: [{ k: 'DN', l: 'ØDN', x: 70, y: 355 }, { k: 'Di', l: 'ØDi', x: 373, y: 136, rot: true }] },
  'jn-brida': { src: './img/jn-brida.png', w: 832, h: 482, fs: 3, etq: [{ k: 'AxB', x: 213, y: 262, rot: true, t: val => val ?? 'A × B' }, { k: 'AxB', x: 683, y: 262, rot: true, t: val => val ?? 'A × B' }] },
  'jn-acopl': { src: './img/jn-acopl.png', w: 589, h: 541, fs: 3.6, etq: [{ k: 'GxH', x: 508, y: 250, rot: true, t: val => val ?? 'G × H' }, { k: 'JxK', x: 541, y: 250, rot: true, t: val => val ?? 'J × K' }] },
  'jn-sold': { src: './img/jn-sold.png', w: 567, h: 251, fs: 4, etq: [{ k: 'AxB', x: 497, y: 165, rot: true, t: val => val ?? 'A × B' }] },
  'jn-bushed': { src: './img/jn-bushed.png', w: 834, h: 584, fs: 2.8, etq: [{ k: 'dim', x: 745, y: 250, rot: true, t: val => val ?? 'DN / A × B' }] },
  'jn-flanged': { src: './img/jn-flanged.png', w: 622, h: 388, fs: 3.6, etq: [{ k: 'DN', l: 'ØDN', x: 72, y: 217, rot: true }] },
  'jn-metu': { src: './img/jn-metu.png', w: 734, h: 393, fs: 3.4, etq: [{ k: 'AxB', x: 370, y: 197, rot: true, t: val => val ?? 'A × B' }] },
  'pen1-rect': { src: './img/pen1.png', w: 1429, h: 520, fs: 1.5, etq: [{ k: 'E', x: 602, y: 41 }, { k: 'C', x: 606, y: 76 }, { k: 'A', x: 605, y: 103 }, { k: 'B', x: 543, y: 206, rot: true }, { k: 'D', x: 576, y: 206, rot: true }, { k: 'F', x: 606, y: 206, rot: true }] },
  'pen1-oval': { src: './img/pen1.png', w: 1429, h: 520, fs: 1.5, etq: [{ k: 'E', x: 968, y: 41 }, { k: 'C', x: 967, y: 68 }, { k: 'A', x: 965, y: 93 }, { k: 'B', x: 908, y: 203, rot: true }, { k: 'D', x: 941, y: 203, rot: true }, { k: 'F', x: 981, y: 203, rot: true }] },
  'pen1-circ': { src: './img/pen1.png', w: 1429, h: 520, fs: 1.5, etq: [{ k: 'D3', l: 'ØD3', x: 1270, y: 28 }, { k: 'D2', l: 'ØD2', x: 1268, y: 64 }, { k: 'D1', l: 'ØD1', x: 1267, y: 96 }] },
  'pen3-rect': { src: './img/pen3.png', w: 1290, h: 520, fs: 2.2, etq: [{ k: 'C', x: 480, y: 145 }, { k: 'E', x: 480, y: 170 }, { k: 'D', x: 490, y: 317, rot: true }, { k: 'F', x: 527, y: 317, rot: true }] },
  'pen3-oval': { src: './img/pen3.png', w: 1290, h: 520, fs: 2.2, etq: [{ k: 'C', x: 822, y: 145 }, { k: 'E', x: 822, y: 176 }, { k: 'D', x: 797, y: 310, rot: true }, { k: 'F', x: 848, y: 310, rot: true }] },
  'pen3-circ': { src: './img/pen3.png', w: 1290, h: 520, fs: 2.2, etq: [{ k: 'D2', l: 'ØD2', x: 1155, y: 141 }, { k: 'D3', l: 'ØD3', x: 1155, y: 166 }] },
  'pen45-rect': { src: './img/pen45.png', w: 1172, h: 570, fs: 2.4, etq: [{ k: 'AxB', x: 117, y: 255, rot: true, t: val => val ?? 'A × B' }, { k: 'CxD', x: 668, y: 255, rot: true, t: val => val ?? 'C × D' }] },
  'pen45-circ': { src: './img/pen45.png', w: 1172, h: 570, fs: 2.4, etq: [{ k: 'D1', l: 'ØD1', x: 92, y: 255, rot: true }, { k: 'D2', l: 'ØD2', x: 628, y: 255, rot: true }] },
  'nwt-helic': { src: './img/nwt-helic.png', w: 700, h: 360, fs: 3.2, etq: [{ k: 'Di', l: 'ØDi', x: 230, y: 177, rot: true }] },
  'nwt-red': { src: './img/nwt-red.png', w: 520, h: 860, fs: 4, etq: [{ k: 'DN1', l: 'ØDN1', x: 125, y: 232, rot: true }, { k: 'a', x: 135, y: 313 }, { k: 'L', x: 265, y: 313 }, { k: 'a2', l: 'a', x: 390, y: 313 }, { k: 'a', x: 123, y: 777 }, { k: 'L', x: 255, y: 777 }, { k: 'a2', l: 'a', x: 380, y: 777 }] },
  'nwt-acopl': { src: './img/nwt-acopl.png', w: 390, h: 440, fs: 5.4, etq: [{ k: 'a', x: 72, y: 380 }, { k: 'a', x: 186, y: 380 }, { k: 'DN1', l: 'ØDN1', x: 352, y: 225, rot: true }] },
  der90: { src: './img/der90.png', w: 1035, h: 827, fs: 2.6, etq: [{ k: 'd3', l: 'Ød3', x: 570, y: 52 }, { k: 'H', x: 66, y: 412, rot: true }, { k: 'L', x: 567, y: 790 }, { k: 'd1', l: 'Ød1', x: 988, y: 540, rot: true }] },
  der90a: { src: './img/der90a.png', w: 875, h: 709, fs: 2.6, etq: [{ k: 'D3', l: 'ØD3', x: 432, y: 24 }, { k: 'd3', l: 'Ød3', x: 432, y: 73 }, { k: 'H', x: 20, y: 367, rot: true }, { k: 'L', x: 430, y: 680 }, { k: 'd1', l: 'Ød1', x: 773, y: 472, rot: true }, { k: 'D1', l: 'ØD1', x: 812, y: 472, rot: true }] },
  codo90a: { src: './img/codo90a.png', w: 825, h: 718, fs: 2.6, etq: [{ k: 'L', x: 495, y: 10 }, { k: 'L', x: 35, y: 415, rot: true }, { k: 'd', l: 'Ød', x: 778, y: 290, rot: true }, { k: 'D', l: 'ØD', x: 368, y: 680 }, { k: 'rm', x: 652, y: 545, ang: 37 }] },
  codo60a: { src: './img/codo60a.png', w: 752, h: 655, fs: 2.6, etq: [{ k: 'L', x: 345, y: 28, ang: -25 }, { k: 'L', x: 35, y: 395, rot: true }, { k: 'd', l: 'Ød', x: 682, y: 190, ang: 62 }, { k: 'D', l: 'ØD', x: 375, y: 618 }, { k: 'rm', x: 652, y: 490, ang: 30 }] },
  codo45a: { src: './img/codo45a.png', w: 660, h: 609, fs: 2.8, etq: [{ k: 'L', x: 137, y: 80, ang: -42 }, { k: 'L', x: 12, y: 378, rot: true }, { k: 'd', l: 'Ød', x: 520, y: 122, ang: 45 }, { k: 'D', l: 'ØD', x: 312, y: 568 }, { k: 'rm', x: 596, y: 428, ang: 22 }] },
  codo30a: { src: './img/codo30a.png', w: 406, h: 341, fs: 3.6, etq: [{ k: 'L', x: 42, y: 118, ang: -50 }, { k: 'L', x: 14, y: 244, rot: true }, { k: 'd', l: 'Ød', x: 262, y: 68, ang: 28 }, { k: 'D', l: 'ØD', x: 192, y: 320 }, { k: 'rm', x: 362, y: 224, ang: 8 }] },
  codo15a: { src: './img/codo15a.png', w: 415, h: 322, fs: 3.6, etq: [{ k: 'L', x: 19, y: 209, rot: true }, { k: 'd', l: 'Ød', x: 230, y: 62, ang: 14 }, { k: 'D', l: 'ØD', x: 200, y: 285 }, { k: 'rm', x: 378, y: 190, ang: 3 }] },
  acopmacho: { src: './img/acopmacho.png', w: 399, h: 298, fs: 4.2, etq: [{ k: 'd1', l: 'Ød1', x: 322, y: 150, rot: true }, { k: 'D1', l: 'ØD1', x: 368, y: 150, rot: true }] },
  acophembra: { src: './img/acophembra.png', w: 513, h: 459, fs: 4.4, etq: [{ k: 'd1', l: 'Ød1', x: 414, y: 190, rot: true }, { k: 'D1', l: 'ØD1', x: 470, y: 190, rot: true }, { k: 'L', x: 165, y: 423 }] },
  taponq: { src: './img/taponq.png', w: 389, h: 481, fs: 4.4, etq: [{ k: 'd', l: 'Ød', x: 270, y: 188, rot: true }, { k: 'D', l: 'ØD', x: 329, y: 205, rot: true }, { k: 'L', x: 110, y: 441 }] },
  taponr: { src: './img/taponr.png', w: 382, h: 469, fs: 4.4, etq: [{ k: 'd', l: 'Ød', x: 283, y: 187, rot: true }, { k: 'D', l: 'ØD', x: 339, y: 187, rot: true }] },
  espiroais: { src: './img/espiroais.png', w: 1113, h: 483, fs: 2.1, etq: [{ k: 'L', x: 510, y: 20, t: v => `L = ${v ?? ''} mm` }, { k: 'd', l: 'Ød', x: 1035, y: 205, rot: true }, { k: 'D', l: 'ØD', x: 1076, y: 205, rot: true }] },
  espiroac: { src: './img/espiroac.png', w: 698, h: 307, fs: 2.5, etq: [{ k: 'L', x: 318, y: 13, t: v => `L = ${v ?? ''} mm` }, { k: 'd', l: 'Ød', x: 643, y: 128, rot: true }, { k: 'D', l: 'ØD', x: 680, y: 128, rot: true }] },
  estanco: { src: './img/estanco.png', w: 315, h: 340, fs: 5, etq: [{ k: 'D', x: 152, y: 22, t: v => `ØD = ${v ?? ''}` }, { k: 'e', x: 112, y: 217, t: v => `e = ${v ?? ''}` }] },
  csold90: { src: './img/csold90.png', w: 633, h: 596, fs: 3, etq: [{ k: 'e', x: 92, y: 535, t: v => `e = ${v ?? ''}` }, { k: 'a', x: 358, y: 518, t: v => `a = ${v ?? ''}` }, { k: 'D', x: 288, y: 558, t: v => `ØD = ${v ?? ''}` }] },
  csold45: { src: './img/csold45.png', w: 299, h: 289, fs: 6, etq: [{ k: 'e', x: 33, y: 246, t: v => `e = ${v ?? ''}` }, { k: 'a', x: 200, y: 240, t: v => `a = ${v ?? ''}` }, { k: 'D', x: 155, y: 263, t: v => `ØD = ${v ?? ''}` }] },
  mallacirc: { src: './img/mallacirc.png', w: 625, h: 943, fs: 3.4, etq: [{ k: 'A', x: 582, y: 375, rot: true, t: v => `ØA = ${v ?? ''}` }, { k: 'n', x: 528, y: 82, t: v => `n = ${v ?? ''} × Ø7` }] },
  mallarect: { src: './img/mallarect.png', w: 449, h: 531, fs: 4, etq: [{ k: 'C', x: 222, y: 52, t: v => `C = ${v ?? ''}` }, { k: 'D', x: 410, y: 183, rot: true, t: v => `D = ${v ?? ''}` }, { k: 'n', x: 338, y: 11, t: v => `n = ${v ?? ''} × Ø7` }] },
  termcirc: { src: './img/termcirc.png', w: 837, h: 352, fs: 3.2, etq: [{ k: 'D', x: 230, y: 12, t: v => `ØD = ${v ?? ''}` }, { k: 'L', x: 340, y: 148, rot: true, t: v => `L = ${v ?? ''}` }, { k: 'A', x: 228, y: 262, t: v => `ØA = ${v ?? ''}` }, { k: 'n', x: 50, y: 183, t: v => `n = ${v ?? ''} × Ø7` }, { k: 'x', x: 156, y: 100, t: v => `x = ${v ?? ''}°` }] },
  termrect1: { src: './img/termrect1.png', w: 492, h: 332, fs: 4, etq: [{ k: 'AB', x: 190, y: 17, t: v => v ?? 'A × B' }, { k: 'L', x: 285, y: 150, rot: true, t: v => `L = ${v ?? ''}` }, { k: 'CD', x: 190, y: 240, t: v => v ?? 'C × D' }, { k: 'n', x: 50, y: 188, t: v => `n = ${v ?? ''} × Ø7` }, { k: 'x', x: 160, y: 122, t: v => `x = ${v ?? ''}°` }] },
  termrect2: { src: './img/termrect2.png', w: 747, h: 762, fs: 2.6, etq: [{ k: 'A', x: 385, y: 550, t: v => `A = ${v ?? ''}` }, { k: 'C', x: 385, y: 598, t: v => `C = ${v ?? ''}` }, { k: 'B', x: 598, y: 330, rot: true, t: v => `B = ${v ?? ''}` }, { k: 'D', x: 653, y: 325, rot: true, t: v => `D = ${v ?? ''}` }] },
  term21a1: { src: './img/term21a1.png', w: 798, h: 685, fs: 3, etq: [{ k: 'DN', x: 338, y: 78, t: v => `ØDN1 = ${v ?? ''}` }, { k: 'e', x: 400, y: 117, t: v => `e = ${v ?? ''}` }, { k: 'a', x: 88, y: 250, rot: true, t: v => `a = ${v ?? ''}` }, { k: 'L', x: 23, y: 288, rot: true, t: v => `L = ${v ?? ''}` }, { k: 'A', x: 338, y: 427, t: v => `ØA = ${v ?? ''}` }] },
  term21a2: { src: './img/term21a2.png', w: 593, h: 414, fs: 3, etq: [{ k: 'DN', x: 195, y: 60, t: v => `ØDN1 = ${v ?? ''}` }, { k: 'e', x: 292, y: 79, t: v => `e = ${v ?? ''}` }, { k: 'a', x: 56, y: 155, rot: true, t: v => `a = ${v ?? ''}` }, { k: 'L', x: 20, y: 175, rot: true, t: v => `L = ${v ?? ''}` }, { k: 'A', x: 213, y: 261, t: v => `ØA = ${v ?? ''}` }] },
  term21a3: { src: './img/term21a3.png', w: 559, h: 412, fs: 3.6, etq: [{ k: 'DN', x: 210, y: 70, t: v => `ØDN1 = ${v ?? ''}` }, { k: 'e', x: 383, y: 93, t: v => `e = ${v ?? ''}` }, { k: 'a', x: 45, y: 170, rot: true, t: v => `a = ${v ?? ''}` }, { k: 'A', x: 210, y: 263, t: v => `ØA = ${v ?? ''}` }] },
  term8e1: { src: './img/term8e1.png', w: 720, h: 230, fs: 3, etq: [] },
  bellcirc: { src: './img/bellcirc.png', w: 1369, h: 508, fs: 2.4, etq: [{ k: 'D', x: 640, y: 32, t: v => `ØD = ${v ?? ''}` }, { k: 'A', x: 640, y: 462, t: v => `ØA = ${v ?? ''}` }, { k: 'R', x: 332, y: 240, t: v => `R = ${v ?? ''}` }, { k: 'n', x: 72, y: 225, t: v => `n = ${v ?? ''} × Ø7` }] },
  bellrect1: { src: './img/bellrect1.png', w: 1268, h: 483, fs: 2.6, etq: [{ k: 'AB', x: 410, y: 22, t: v => v ?? 'A × B' }, { k: 'CD', x: 440, y: 368, t: v => v ?? 'C × D' }, { k: 'R', x: 152, y: 200, t: v => `R = ${v ?? ''}` }, { k: 'n', x: 975, y: 175, t: v => `n = ${v ?? ''} × Ø7  ` }] },
  bellrect2: { src: './img/bellrect2.png', w: 756, h: 792, fs: 2.8, etq: [{ k: 'A', x: 370, y: 570, t: v => `A = ${v ?? ''}` }, { k: 'C', x: 360, y: 631, t: v => `C = ${v ?? ''}` }, { k: 'B', x: 612, y: 318, rot: true, t: v => `B = ${v ?? ''}` }, { k: 'D', x: 675, y: 305, rot: true, t: v => `D = ${v ?? ''}` }] },
  dif12a1: { src: './img/dif12a1.png', w: 859, h: 518, fs: 3.2, etq: [{ k: 'A', x: 267, y: 10, t: v => `A = ${v ?? ''}` }, { k: 'D', x: 275, y: 48, t: v => `D = ${v ?? ''}` }, { k: 'F', x: 267, y: 376, t: v => `F = ${v ?? ''}` }, { k: 'H', x: 267, y: 427, t: v => `H = ${v ?? ''}` }] },
  dif12a2: { src: './img/dif12a2.png', w: 759, h: 476, fs: 3.2, etq: [{ k: 'C', x: 490, y: 18, t: v => `C = ${v ?? ''}` }, { k: 'E', x: 490, y: 336, t: v => `E = ${v ?? ''}` }, { k: 'G', x: 490, y: 380, t: v => `G = ${v ?? ''}` }] },
  rej12b1: { src: './img/rej12b-1.png', w: 705, h: 424, fs: 3.2, etq: [{ k: 'A', x: 255, y: 26, t: v => `A = ${v ?? ''}` }, { k: 'D', x: 262, y: 112, t: v => `D = ${v ?? ''}` }, { k: 'B', x: 558, y: 116, rot: true, t: v => `B = ${v ?? ''}` }, { k: 'T', x: 4, y: 385, izq: true, t: v => v ?? '' }, { k: 'T2', x: 345, y: 385, izq: true, t: v => v ?? '' }], pad: 40 },
  rej12b2: { src: './img/rej12b-2.png', w: 692, h: 425, fs: 3.2, etq: [{ k: 'C', x: 423, y: 113, t: v => `C = ${v ?? ''}` }, { k: 'T', x: 4, y: 372, izq: true, t: v => v ?? '' }] },
  rej12c1: { src: './img/rej12c-1.png', w: 710, h: 411, fs: 3.2, etq: [{ k: 'A', x: 258, y: 26, t: v => `A = ${v ?? ''}` }, { k: 'D', x: 262, y: 111, t: v => `D = ${v ?? ''}` }, { k: 'B', x: 566, y: 116, rot: true, t: v => `B = ${v ?? ''}` }, { k: 'T', x: 4, y: 371, izq: true, t: v => v ?? '' }, { k: 'T2', x: 345, y: 371, izq: true, t: v => v ?? '' }], pad: 40 },
  rej12c2: { src: './img/rej12c-2.png', w: 728, h: 416, fs: 3.2, etq: [{ k: 'C', x: 460, y: 114, t: v => `C = ${v ?? ''}` }, { k: 'T', x: 4, y: 368, izq: true, t: v => v ?? '' }] },
  dmp20f: { src: './img/dmp20f.png', w: 527, h: 538, fs: 4, etq: [{ k: 'd', l: 'Ød', x: 489, y: 250, rot: true }, { k: 'L', x: 242, y: 452 }] },
  dmp20g: { src: './img/dmp20g.png', w: 491, h: 547, fs: 4, etq: [{ k: 'd', l: 'Ød', x: 453, y: 250, rot: true }, { k: 'L', x: 207, y: 452 }] },
  dmp20h: { src: './img/dmp20h.png', w: 479, h: 543, fs: 4, etq: [{ k: 'd', l: 'Ød', x: 22, y: 242, rot: true }, { k: 'L', x: 270, y: 388 }] },
  dmp20i: { src: './img/dmp20i.png', w: 586, h: 549, fs: 4, etq: [{ k: 'd', l: 'Ød', x: 469, y: 253, rot: true }, { k: 'D', l: 'ØD', x: 548, y: 254, rot: true }, { k: 'L', x: 223, y: 454 }] },
  dmp20j: { src: './img/dmp20j.png', w: 568, h: 524, fs: 4, etq: [{ k: 'd', l: 'Ød', x: 453, y: 243, rot: true }, { k: 'D', l: 'ØD', x: 530, y: 246, rot: true }, { k: 'L', x: 210, y: 446 }] },
  dmp20k: { src: './img/dmp20k.png', w: 522, h: 530, fs: 4, etq: [{ k: 'd', l: 'Ød', x: 72, y: 240, rot: true }, { k: 'D', l: 'ØD', x: 10, y: 238, rot: true }, { k: 'L', x: 317, y: 442 }] },
  koo12e1: { src: './img/koo12e1.png', w: 333, h: 349, fs: 4, etq: [] },
  koo12e2: { src: './img/koo12e2.png', w: 274, h: 363, fs: 5, etq: [{ k: 'B', x: 66, y: 30, t: v => `B = ${v ?? ''}` }, { k: 'A', x: 66, y: 235, t: v => `A = ${v ?? ''}` }] },
  koo12e3: { src: './img/koo12e3.png', w: 457, h: 202, fs: 3.8, etq: [{ k: 'L', x: 292, y: 168, t: v => `L−5 = ${v ?? ''}` }, { k: 'H', x: 64, y: 122, rot: true, t: v => `H−5 = ${v ?? ''}` }] },
  redhh: { src: './img/redhh.png', w: 599, h: 392, fs: 3.2, etq: [{ k: 'L', x: 298, y: 32 }, { k: 'D1', l: 'ØD1', x: 28, y: 235, rot: true }, { k: 'd1', l: 'Ød1', x: 103, y: 235, rot: true }, { k: 'd2', l: 'Ød2', x: 437, y: 235, rot: true }, { k: 'D2', l: 'ØD2', x: 543, y: 235, rot: true }] },
  'junta-circ': { src: './img/junta-pasamuros-circ.png', w: 668, h: 402, fs: 3.2, etq: [{ k: 'DN', l: 'ØDN', x: 55, y: 232, rot: true }] },
};
export const cotaNum = (x: number | null | undefined) => (x == null ? null : x.toLocaleString('es-ES', { maximumFractionDigits: 2 }));
