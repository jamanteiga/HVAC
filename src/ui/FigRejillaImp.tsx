import React from 'react';

/** Figura vectorial (negro sobre blanco) de la rejilla de impulsión KOOLAIR serie 20/21: vista en perspectiva y sección por L con las cotas del catálogo 20.1 (págs. 2–3 y 8).
 *  Redibujada a partir del esquema de las hojas 22C-1/22C-2 (vista + sección); el fondo se exagera en la sección (no está a escala). */
export function FigRejillaImp({ L, H, aletas, doble, comp, marco }: { L: number; H: number; aletas: 'H' | 'V'; doble: boolean; comp: boolean; marco: boolean }) {
  const f = (v: number) => String(Math.round(v * 10) / 10), K = '#111', t = { fontFamily: 'Arial, sans-serif', fontSize: 11, fill: K } as const;
  // —— vista en perspectiva ——
  const s1 = Math.min(230 / (L + 28), 120 / (H + 28)), pw = (L + 28) * s1, ph = (H + 28) * s1, x0 = 70, y0 = 62, dx = 46, dy = -30, g = 24 * s1;
  const nb = Math.max(3, Math.min(9, Math.round((aletas === 'H' ? H : L) / 40)));
  const lamas = Array.from({ length: nb }, (_, i) => aletas === 'H' ? <line key={i} x1={x0 + g} x2={x0 + pw - g} y1={y0 + g + (i + 0.5) * (ph - 2 * g) / nb} y2={y0 + g + (i + 0.5) * (ph - 2 * g) / nb} stroke={K} strokeWidth={1.6} /> : <line key={i} y1={y0 + g} y2={y0 + ph - g} x1={x0 + g + (i + 0.5) * (pw - 2 * g) / nb} x2={x0 + g + (i + 0.5) * (pw - 2 * g) / nb} stroke={K} strokeWidth={1.6} />);
  // —— sección por L ——
  const cx = 230, yF = 470, kd = 2, s2 = 250 / (L + 28), P = (L + 28) * s2, wL = (L - 20) * s2, hL = L * s2, e = 6 * kd, fondo = 33 * kd, tot = 69 * kd, xo = cx - P / 2;
  const nbl = Math.max(3, Math.min(14, Math.round((L - 20) / 20))), bl = Array.from({ length: nbl }, (_, i) => cx - wL / 2 + (i + 0.5) * wL / nbl);
  const yB1 = yF - e - 13 * kd, yB2 = yF - e - 26 * kd, yC = yF - fondo - 18 * kd;
  const flecha = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={K} strokeWidth={0.8} markerStart="url(#frI)" markerEnd="url(#frI)" />;
  const cotaH = (xa: number, xb: number, y: number, txt: string, ty = y - 4) => <g><line x1={xa} x2={xa} y1={y - 5} y2={y + 5} stroke={K} strokeWidth={0.6} />{xb !== xa && <line x1={xb} x2={xb} y1={y - 5} y2={y + 5} stroke={K} strokeWidth={0.6} />}{flecha(xa, y, xb, y)}<text x={(xa + xb) / 2} y={ty} textAnchor="middle" {...t}>{txt}</text></g>;
  const cotaV = (x: number, ya: number, yb: number, txt: string) => <g><line x1={x - 5} x2={x + 5} y1={ya} y2={ya} stroke={K} strokeWidth={0.6} /><line x1={x - 5} x2={x + 5} y1={yb} y2={yb} stroke={K} strokeWidth={0.6} />{flecha(x, ya, x, yb)}<text x={x + 7} y={(ya + yb) / 2 + 4} {...t}>{txt}</text></g>;
  const ySup = yF - (comp ? tot : fondo) - 12;
  return (
    <svg viewBox="0 0 500 560" style={{ width: '100%', maxWidth: 560, background: '#fff', display: 'block' }} data-testid="fig-rejimp" role="img" aria-label="Rejilla de impulsión: vista y sección con cotas">
      <defs><marker id="frI" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill={K} /></marker>
        <pattern id="frH" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke={K} strokeWidth="0.8" /></pattern></defs>
      {/* vista en perspectiva: cuerpo detrás, marco delante */}
      <g fill="#fff" stroke={K} strokeWidth={1.2} strokeLinejoin="round">
        <path d={`M${x0 + g} ${y0 + g} l${dx} ${dy} h${pw - 2 * g} v${ph - 2 * g} l${-dx} ${-dy}`} />
        <path d={`M${x0} ${y0} l${dx * 0.18} ${dy * 0.18} h${pw} v${ph} l${-dx * 0.18} ${-dy * 0.18} z`} />
        <rect x={x0} y={y0} width={pw} height={ph} />
        <rect x={x0 + g} y={y0 + g} width={pw - 2 * g} height={ph - 2 * g} />
      </g>
      {lamas}
      <text x={x0 + pw / 2} y={y0 + ph + 18} textAnchor="middle" {...t}>{`Marco ${f(L + 28)} × ${f(H + 28)} · zona de lamas ${f(L - 20)} × ${f(H - 20)}`}</text>
      <rect x={150} y={y0 + ph + 30} width={140} height={24} fill="none" stroke={K} strokeWidth={1} /><text x={220} y={y0 + ph + 46} textAnchor="middle" {...t} style={{ ...t, fontWeight: 700 }}>VISTA</text>
      {/* sección */}
      <g stroke={K} strokeWidth={1.2} fill="none">
        <rect x={xo} y={yF - e} width={P} height={e} fill="#fff" />
        <path d={`M${cx - wL / 2} ${yF - e} V${yF - fondo} H${cx + wL / 2} V${yF - e}`} />
        {marco && <path d={`M${cx - hL / 2} ${yF - e} V${yF - fondo} M${cx + hL / 2} ${yF - e} V${yF - fondo}`} strokeWidth={2.2} strokeDasharray="5 3" />}
        <rect x={xo - 40} y={yF - fondo} width={40 + (P - hL) / 2 - 0} height={fondo - e} fill="url(#frH)" stroke="none" opacity={0.0} />
        <rect x={cx - hL / 2 - 46} y={yF - fondo} width={46} height={fondo - e} fill="url(#frH)" />
        <rect x={cx + hL / 2} y={yF - fondo} width={46} height={fondo - e} fill="url(#frH)" />
        {aletas === 'H' ? <line x1={cx - wL / 2 + 2} x2={cx + wL / 2 - 2} y1={yB1} y2={yB1} strokeWidth={2.4} /> : bl.map((x, i) => <line key={i} x1={x} x2={x} y1={yB1 - 14} y2={yB1 + 14} strokeWidth={2.2} />)}
        {doble && (aletas === 'H' ? bl.map((x, i) => <line key={i} x1={x} x2={x} y1={yB2 - 12} y2={yB2 + 12} strokeWidth={2.2} />) : <line x1={cx - wL / 2 + 2} x2={cx + wL / 2 - 2} y1={yB2} y2={yB2} strokeWidth={2.4} />)}
        {comp && <g><path d={`M${cx - wL / 2} ${yF - fondo} V${yF - tot} H${cx + wL / 2} V${yF - fondo}`} /><line x1={cx - wL / 2 + 2} x2={cx + wL / 2 - 2} y1={yC} y2={yC} strokeWidth={2.2} strokeDasharray="14 4" /></g>}
      </g>
      {/* cotas */}
      {cotaH(cx - hL / 2, cx + hL / 2, ySup, marco ? `Hueco ${f(L)} × ${f(H)}` : `Hueco (L−5) × (H−5) = ${f(L - 5)} × ${f(H - 5)}`)}
      {cotaH(xo, xo + (P - wL) / 2, yF + 24, '24', yF + 20)}{cotaH(cx - wL / 2, cx + wL / 2, yF + 24, `L−20 = ${f(L - 20)}`, yF + 20)}{cotaH(cx + wL / 2, xo + P, yF + 24, '24', yF + 20)}
      {cotaH(xo, xo + P, yF + 46, `L+28 = ${f(L + 28)}`, yF + 42)}
      {cotaV(xo + P + 62, yF - e, yF, '6')}{cotaV(xo + P + 62, yF - fondo, yF, '33')}{comp && cotaV(xo + P + 100, yF - tot, yF, '69')}
      <text x={cx - hL / 2 - 44} y={yF - fondo - 4} {...t}>Paramento</text>
      <text x={cx - wL / 2 + 6} y={yB1 + 22} {...t}>{aletas === 'H' ? 'Aletas horizontales (0°)' : 'Aletas verticales (0°)'}</text>
      {comp && <text x={cx - wL / 2 + 4} y={yC - 8} {...t}>Compuerta 29-O</text>}
      <rect x={150} y={yF + 62} width={140} height={24} fill="none" stroke={K} strokeWidth={1} /><text x={220} y={yF + 78} textAnchor="middle" {...t} style={{ ...t, fontWeight: 700 }}>SECCIÓN (L)</text>
    </svg>
  );
}
