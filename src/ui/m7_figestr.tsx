import React from 'react';
import { Button } from '@fluentui/react-components';
import { C } from './m6common';

export type CfgE = 'pasos' | 'soldadura' | 'refuerzo' | 'union';
/** Paso en planta: a = dimensión en el sentido de d, b = perpendicular, r = radio de esquina (circular: a = b = D). */
export interface PasoE { a: number; b: number; r: number; circ: boolean; na: string; nb: string }
export interface FigEstrProps {
  cfg: CfgE; pasos: PasoE[]; e: string;
  d: number | null;        // d que se dibuja (proyecto o mínima)
  dTxt: string;            // texto de d: «d = 80» o «d ≥ 50»
  proy: boolean;           // d es del proyecto (verde) o calculada (amarilla)
  mal: boolean;            // d del proyecto no cumple
  prop: string | null;     // propuesta (texto azul), solo si mal
  onAdaptar: () => void; onRestaurar: () => void; hayRestaurar: boolean; latente: boolean;
}
const AZ = '#7ec0ff', RJ = '#d32f2f';
export const ESTILO_FIGE = '@keyframes feLat{0%,100%{opacity:1}50%{opacity:.35}}[data-fe-lat]{animation:feLat 1.4s ease-in-out infinite}@keyframes feLatI{0%,100%{box-shadow:0 0 0 0 rgba(255,160,0,.95);background:#ffe082}50%{box-shadow:0 0 0 7px rgba(255,160,0,0);background:#fff8e1}}input[data-fe-lat]{animation:feLatI 1.4s ease-in-out infinite}';

/** Vuelo de una etiqueta azul desde el origen al destino (1,5 s). */
export function vuelaTag(src: Element | null, dst: Element | null, texto: string, fin: () => void) {
  if (!src || !dst) { fin(); return; }
  const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect(), v = document.createElement('div'), hh = Math.max(a.height, 20);
  v.textContent = texto;
  Object.assign(v.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${hh}px`, background: AZ, border: '1px solid #1565c0', borderRadius: '4px', font: 'bold 13px sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: '99999', pointerEvents: 'none' });
  document.body.appendChild(v);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + hh / 2);
  const an = v.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 40}px) scale(1.25)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.9)` }], { duration: 1500, easing: 'ease-in-out', fill: 'forwards' });
  an.onfinish = () => { v.remove(); fin(); dst.animate([{ boxShadow: '0 0 0 0 rgba(33,150,243,.9)' }, { boxShadow: '0 0 0 12px rgba(33,150,243,0)' }], { duration: 700 }); };
}

/** Planta a escala de 7.1: pasos (circulares o rectangulares con esquinas redondeadas), soldadura, refuerzo o unión, y la cota d. */
export function FigEstr(p: FigEstrProps) {
  const { cfg, pasos, e } = p, VW = 860, mX = 70;
  const completo = pasos.length > 0 && pasos.every(q => q.a > 0 && q.b > 0) && p.d != null && p.d > 0;
  const P = completo ? pasos : pasos.map(q => ({ ...q, a: q.a > 0 ? q.a : 100, b: q.b > 0 ? q.b : 100 }));
  const d = completo ? p.d! : p.d != null && p.d > 0 ? p.d : 60;
  const banda = cfg === 'refuerzo' ? Math.max(0.06 * (P[0].a + d), 8) : 0; // ancho dibujado del refuerzo (no es dato)
  // extensión en el sentido de d (mm): pasos: a1 + d + a2; soldadura/refuerzo: a + d + banda; unión: d + a + d
  const ext = cfg === 'pasos' ? P[0].a + d + (P[1]?.a ?? P[0].a) : cfg === 'union' ? 2 * d + P[0].a : P[0].a + d + banda;
  const bMax = Math.max(...P.map(q => q.b)), k = Math.min((VW - 2 * mX) / ext, 150 / bMax), W = ext * k, x0 = (VW - W) / 2;
  const yC = 130, hB = bMax * k, yB = yC + hB / 2, plateT = yC - hB / 2 - 24, plateB = yB + 24;
  const fs = Math.max(10, Math.min(13, 12));
  // posiciones de los pasos (borde izquierdo) y de la referencia
  let lf: number[] = [], ref: { x: number; w: number }[] = [];
  if (cfg === 'pasos') { lf = [x0, x0 + (P[0].a + d) * k]; if (P.length < 2) P.push({ ...P[0] }); }
  else if (cfg === 'union') { lf = [x0 + d * k]; ref = [{ x: x0, w: 0 }, { x: x0 + W, w: 0 }]; }
  else { lf = [x0]; ref = [{ x: x0 + (P[0].a + d) * k, w: banda * k }]; }
  const nP = cfg === 'pasos' ? 2 : 1;
  const tag = (x: number, y: number, t: string, kind: 'in' | 'out' | 'mal' | 'azul', a: 'm' | 'e' | 's' = 'm', dataAzul?: string, lat?: boolean) => {
    const w = t.length * fs * 0.55 + 10, x1 = a === 'm' ? x - w / 2 : a === 's' ? x : x - w, bg = kind === 'mal' ? RJ : kind === 'azul' ? AZ : kind === 'in' ? C.in : C.out;
    return <g key={`${t}${x}${y}`} data-azul={dataAzul} {...(lat ? { 'data-fe-lat': '1' } : {})}><rect x={x1} y={y - 9} width={w} height={18} rx={3} fill={bg} stroke={kind === 'mal' ? '#8b0000' : '#555'} strokeWidth={0.7} /><text x={x1 + w / 2} y={y + 4} fontSize={fs} textAnchor="middle" fill={kind === 'mal' ? '#fff' : '#000'} fontWeight={kind === 'mal' || kind === 'azul' ? 700 : 400}>{t}</text></g>;
  };
  const ln = (x1: number, y1: number, x2: number, y2: number, dash = '') => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#000" strokeWidth={0.7} strokeDasharray={dash || undefined} />;
  const hd = (xa: number, xb: number, y: number, c = '#000') => <g stroke={c} fill={c}>{ln(xa, y, xb, y)}<polygon points={`${xa},${y} ${xa + 8},${y - 3} ${xa + 8},${y + 3}`} /><polygon points={`${xb},${y} ${xb - 8},${y - 3} ${xb - 8},${y + 3}`} /></g>;
  const vd = (x: number, ya: number, yb: number) => <g stroke="#000" fill="#000">{ln(x, ya, x, yb)}<polygon points={`${x},${ya} ${x - 3},${ya + 8} ${x + 3},${ya + 8}`} /><polygon points={`${x},${yb} ${x - 3},${yb - 8} ${x + 3},${yb - 8}`} /></g>;
  const ext2 = (x: number, ya: number, yb: number) => ln(x, ya, x, yb, '3 3');
  const yD = yB + 22, yDp = yB + 44, yA = yB + 70; // fila de d, fila de la propuesta azul, fila de a/D
  const Tg: React.ReactNode[] = [];
  const T = (n: React.ReactNode) => { Tg.push(n); return null; };
  // etiqueta de d
  const dX = cfg === 'pasos' ? x0 + P[0].a * k + (d * k) / 2 : cfg === 'union' ? x0 + (d * k) / 2 : x0 + P[0].a * k + (d * k) / 2;
  const dDib = <>{hd(dX - (d * k) / 2, dX + (d * k) / 2, yD, p.mal ? RJ : '#000')}{ext2(dX - (d * k) / 2, yB, yD + 6)}{ext2(dX + (d * k) / 2, yB, yD + 6)}</>;
  T(tag(dX, yD, p.dTxt, p.mal ? 'mal' : p.proy ? 'in' : 'out', 'm', undefined, p.latente));
  if (cfg === 'union') { const dX2 = x0 + W - (d * k) / 2; T(<g key="dx2">{hd(dX2 - (d * k) / 2, dX2 + (d * k) / 2, yD, p.mal ? RJ : '#000')}{ext2(dX2 - (d * k) / 2, yB, yD + 6)}{ext2(dX2 + (d * k) / 2, yB, yD + 6)}{tag(dX2, yD, p.dTxt, p.mal ? 'mal' : p.proy ? 'in' : 'out', 'm', undefined, p.latente)}</g>); }
  // propuesta azul (solo si d del proyecto no cumple)
  const propX = cfg === 'union' ? x0 + (d * k) / 2 : dX;
  const gapEstrecho = d * k < 90;
  const tPropX = gapEstrecho && cfg !== 'union' ? dX + 4 : propX;
  if (p.prop) T(tag(tPropX, yDp, p.prop, 'azul', 'm', 'd'));
  // cotas de los pasos: a (en el sentido de d) debajo, b (perpendicular) a la izquierda del primero / derecha del último
  const cotas = lf.slice(0, nP).map((x, i) => {
    const q = P[i], w = q.a * k, nm = P.length > 1 && cfg === 'pasos' ? `${i + 1}` : '', ya = yA + (cfg === 'pasos' && i % 2 ? 0 : 0);
    return <g key={`c${i}`}>{ext2(x, yB, ya + 6)}{ext2(x + w, yB, ya + 6)}{hd(x, x + w, ya)}
      {T(tag(x + w / 2, ya, q.circ ? `D${nm} = ${fmtN(q.a)}` : `${q.na}${nm} = ${fmtN(q.a)}`, 'in'))}
      {!q.circ && (() => { const xv = i === 0 ? x - 22 : x + w + 22, hh = q.b * k; return <g>{ext2(x, yC - hh / 2, yC - hh / 2)}{vd(xv, yC - hh / 2, yC + hh / 2)}{ln(xv, yC - hh / 2, i === 0 ? x : x + w, yC - hh / 2, '3 3')}{ln(xv, yC + hh / 2, i === 0 ? x : x + w, yC + hh / 2, '3 3')}<g transform={`rotate(-90 ${xv} ${yC})`}>{tag(xv, yC, `${q.nb}${nm} = ${fmtN(q.b)}`, 'in')}</g></g>; })()}
    </g>;
  });
  const anillo = (x: number, q: PasoE, i: number) => {
    const w = q.a * k, h = q.b * k, y = yC - h / 2, rr = q.circ ? Math.min(w, h) / 2 : Math.min(q.r * k, Math.min(w, h) / 2);
    return <g key={`a${i}`}><rect x={x} y={y} width={w} height={h} rx={rr} fill="#fff" stroke="#000" strokeWidth={3} /><rect x={x + 5} y={y + 5} width={Math.max(w - 10, 1)} height={Math.max(h - 10, 1)} rx={Math.max(rr - 5, 0)} fill="none" stroke="#000" strokeWidth={0.9} />{!q.circ && q.r > 0 && w > 70 && h > 40 && <text x={x + w / 2} y={yC + 4} fontSize={11} textAnchor="middle">r = {fmtN(q.r)}</text>}</g>;
  };
  const nombreRef = cfg === 'soldadura' ? 'soldadura' : cfg === 'refuerzo' ? 'refuerzo soldado' : 'unión de planchas';
  return <div data-testid="fig-estr" style={{ position: 'relative' }}>
    <style>{ESTILO_FIGE}</style>
    <svg viewBox={`0 0 ${VW} ${yA + 40}`} style={{ width: '100%', maxWidth: 900, display: 'block', margin: '0 auto', background: '#fff', fontFamily: 'Arial, sans-serif' }} role="img" aria-label="Planta del paso y de la distancia d">
      <rect x={mX - 40} y={plateT} width={VW - 2 * mX + 80} height={plateB - plateT} fill="#f6f6f6" stroke="#000" strokeWidth={1} />
      <text x={VW - mX + 36} y={plateT - 5} fontSize={11} textAnchor="end">Plancha soporte · e = {e.replace('.', ',')} mm</text>
      {ref.map((r, i) => cfg === 'refuerzo'
        ? <g key={`r${i}`}><rect x={r.x} y={plateT + 6} width={Math.max(r.w, 6)} height={plateB - plateT - 12} fill="url(#fe-h)" stroke="#000" strokeWidth={1.2} /><text x={r.x + Math.max(r.w, 6) + 6} y={plateT + 20} fontSize={11}>{nombreRef}</text></g>
        : <g key={`r${i}`}><line x1={r.x} y1={plateT + 6} x2={r.x} y2={plateB - 6} stroke="#000" strokeWidth={4} /><text x={r.x + (i === 1 ? -6 : 6)} y={plateT + 20} fontSize={11} textAnchor={i === 1 ? 'end' : 'start'}>{nombreRef}</text></g>)}
      <defs><pattern id="fe-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#000" strokeWidth="1" /></pattern></defs>
      {lf.slice(0, nP).map((x, i) => anillo(x, P[i], i))}
      {dDib}{cotas}
      {Tg}
    </svg>
    {!completo && <div style={{ fontSize: 12, textAlign: 'center', color: '#555' }}>Esquema sin escala: indica {pasos.some(q => !(q.a > 0 && q.b > 0)) ? 'las dimensiones del paso' : 'los datos'} para dibujarlo a escala.</div>}
    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', padding: '4px 12px' }}>
      {p.hayRestaurar && <Button data-testid="btn-restaurar-pe" onClick={p.onRestaurar}>Restaurar valores anteriores</Button>}
      {p.mal && p.prop && <Button appearance="primary" data-testid="btn-adaptar-pe" onClick={p.onAdaptar}>Adaptar</Button>}
    </div>
  </div>;
}
const fmtN = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
