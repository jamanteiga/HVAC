import { useEffect, useRef, useState } from 'react';
import type { AccionRueda, NivelRueda, SecRueda } from '../engine/ductos3dNodo';

const R_IN = 40, R_OUT = 122, MARGEN = R_OUT + 14;
const rad = (g: number) => (g * Math.PI) / 180;
/** Diferencia angular mínima entre dos ángulos, en grados (0–180). */
const dif = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
const pt = (r: number, ang: number) => `${(r * Math.cos(rad(ang))).toFixed(2)},${(-r * Math.sin(rad(ang))).toFixed(2)}`;
const sector = (ang: number, w: number) => { const a0 = ang - w / 2, a1 = ang + w / 2, big = w > 180 ? 1 : 0; return `M ${pt(R_IN, a0)} L ${pt(R_OUT, a0)} A ${R_OUT} ${R_OUT} 0 ${big} 0 ${pt(R_OUT, a1)} L ${pt(R_IN, a1)} A ${R_IN} ${R_IN} 0 ${big} 1 ${pt(R_IN, a0)} Z`; };

/**
 * Rueda de inserción (menú radial) al estilo de Inventor / SolidWorks. Se abre al mantener pulsado un nodo:
 * se puede soltar sobre un sector (gesto rápido) o hacer clic en él; los que tienen submenú abren otra rueda donde está el cursor.
 */
export function RuedaNodo({ x, y, raiz, onAccion, onClose }: { x: number; y: number; raiz: NivelRueda; onAccion: (a: AccionRueda) => void; onClose: () => void }) {
  const cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v)), centro = (px: number, py: number): [number, number] => [cl(px, MARGEN, window.innerWidth - MARGEN), cl(py, MARGEN + 6, window.innerHeight - MARGEN - 30)];
  const [pila, setPila] = useState<{ nivel: NivelRueda; c: [number, number] }[]>([{ nivel: raiz, c: centro(x, y) }]), [hov, setHov] = useState<SecRueda | null>(null), primera = useRef(true), ref = useRef<HTMLDivElement>(null);
  const { nivel, c } = pila[pila.length - 1];
  useEffect(() => { ref.current?.focus(); }, []);
  const bajo = (e: React.MouseEvent): { r: number; sec: SecRueda | null } => {
    const dx = e.clientX - c[0], dy = e.clientY - c[1], r = Math.hypot(dx, dy); if (r < R_IN - 6) return { r, sec: null };
    const ang = (Math.atan2(-dy, dx) * 180) / Math.PI; let mejor: SecRueda | null = null, md = 1e9;
    for (const s of nivel.sec) { const d = dif(ang, s.ang); if (d <= s.w / 2 + 3 && d < md) { md = d; mejor = s; } } return { r, sec: mejor };
  };
  const elige = (s: SecRueda, e: React.MouseEvent) => {
    if (s.motivo) return;
    if (s.hijos) { setPila(p => [...p, { nivel: s.hijos!, c: centro(e.clientX, e.clientY) }]); setHov(null); } else if (s.accion) { onAccion(s.accion); onClose(); }
  };
  const atras = () => { if (pila.length > 1) { setPila(p => p.slice(0, -1)); setHov(null); } else onClose(); };
  return <div ref={ref} data-testid="rueda3d" tabIndex={-1} style={{ position: 'fixed', inset: 0, zIndex: 1260, outline: 'none', cursor: 'default' }}
    onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); atras(); } }} onContextMenu={e => { e.preventDefault(); atras(); }}
    onMouseMove={e => setHov(bajo(e).sec)}
    onMouseUp={e => { const { r, sec } = bajo(e); if (primera.current) { primera.current = false; if (r < R_IN || !sec) return; } if (sec) elige(sec, e); else if (r < R_IN) atras(); else if (r > R_OUT + 20) onClose(); }}>
    <svg width={2 * MARGEN} height={2 * MARGEN} viewBox={`${-MARGEN} ${-MARGEN} ${2 * MARGEN} ${2 * MARGEN}`} style={{ position: 'fixed', left: c[0] - MARGEN, top: c[1] - MARGEN, pointerEvents: 'none', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,.35))' }}>
      {nivel.sec.map(s => { const on = hov?.id === s.id && !s.motivo, mid = (R_IN + R_OUT) / 2 + 2, [tx, ty] = pt(mid, s.ang).split(',').map(Number);
        return <g key={s.id} data-testid={`rueda-s-${s.id}`} data-off={s.motivo ? '1' : undefined} opacity={s.motivo ? 0.4 : 1}>
          <path d={sector(s.ang, s.w)} fillOpacity={0.94} style={{ fill: on ? '#0d9488' : 'Canvas', stroke: '#0d9488', strokeWidth: 1.5 }} />
          <text x={tx} y={ty - (s.sub ? 3 : -4)} textAnchor="middle" style={{ fontSize: 12, fontWeight: 700, fill: on ? '#fff' : 'CanvasText' }}>{s.label}</text>
          {s.sub && <text x={tx} y={ty + 11} textAnchor="middle" style={{ fontSize: 9.5, fill: on ? '#e6fffb' : '#777' }}>{s.sub}</text>}
          {s.hijos && <text x={(R_OUT - 7) * Math.cos(rad(s.ang))} y={-(R_OUT - 7) * Math.sin(rad(s.ang)) + 4} textAnchor="middle" style={{ fontSize: 11, fill: on ? '#fff' : '#0d9488' }}>▸</text>}
        </g>; })}
      <circle data-testid="rueda-centro" r={R_IN - 6} style={{ fill: 'Canvas', stroke: '#0d9488', strokeWidth: 1.5 }} />
      <text y={4} textAnchor="middle" style={{ fontSize: 10.5, fontWeight: 700, fill: 'CanvasText' }}>{pila.length > 1 ? '◂ atrás' : 'cerrar'}</text>
    </svg>
    <div data-testid="rueda-info" style={{ position: 'fixed', left: c[0] - 150, width: 300, top: c[1] + R_OUT + 8, textAlign: 'center', pointerEvents: 'none', fontSize: 12 }}>
      <span style={{ background: 'Canvas', color: 'CanvasText', border: '1px solid #0d9488', borderRadius: 10, padding: '2px 10px', boxShadow: '0 2px 8px rgba(0,0,0,.25)' }}>{hov?.motivo ? <span style={{ color: '#b00020' }}>{hov.motivo}</span> : hov ? hov.label + (hov.sub ? ` · ${hov.sub}` : '') : nivel.titulo}</span>
    </div>
  </div>;
}
