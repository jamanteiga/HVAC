import { useEffect, useRef, useState } from 'react';

type V = [number, number, number];
const FONDO: Record<string, string> = { PROA: 'linear-gradient(#dfe7f1,#c9d5e4)', POPA: 'linear-gradient(#dfe7f1,#c9d5e4)', BABOR: 'linear-gradient(#e3eaf3,#d0dbe8)', ESTRIBOR: 'linear-gradient(#e9eff6,#d7e1ed)', ARRIBA: 'linear-gradient(#f3f6fa,#e4ebf3)', ABAJO: 'linear-gradient(#cdd8e6,#bccbdc)' };
const S = 70, E = S * 0.2, M = S * 0.6, X0 = (i: number) => (i < 0 ? 0 : i === 0 ? E : E + M), LW = (i: number) => (i === 0 ? M : E);
/** css local → mundo (Z arriba): wx = cx, wy = −cz, wz = −cy */
const aMundo = (c: V): V => [c[0], -c[2], -c[1]];
interface Cara { nombre: string; css: string; n: V; xa: V; ya: V }
// Cada cara: transformación CSS, normal y ejes locales (x derecha, y abajo) expresados en el sistema css del cubo
const CARAS: Cara[] = [
  { nombre: 'ESTRIBOR', css: `translateZ(${S / 2}px)`, n: [0, 0, 1], xa: [1, 0, 0], ya: [0, 1, 0] },
  { nombre: 'BABOR', css: `rotateY(180deg) translateZ(${S / 2}px)`, n: [0, 0, -1], xa: [-1, 0, 0], ya: [0, 1, 0] },
  { nombre: 'PROA', css: `rotateY(90deg) translateZ(${S / 2}px)`, n: [1, 0, 0], xa: [0, 0, -1], ya: [0, 1, 0] },
  { nombre: 'POPA', css: `rotateY(-90deg) translateZ(${S / 2}px)`, n: [-1, 0, 0], xa: [0, 0, 1], ya: [0, 1, 0] },
  { nombre: 'ARRIBA', css: `rotateX(90deg) translateZ(${S / 2}px)`, n: [0, -1, 0], xa: [1, 0, 0], ya: [0, 0, 1] },
  { nombre: 'ABAJO', css: `rotateX(-90deg) translateZ(${S / 2}px)`, n: [0, 1, 0], xa: [1, 0, 0], ya: [0, 0, -1] },
];
/** ViewCube: cubo 3D en CSS con 6 caras, 12 aristas y 8 vértices pulsables (cada cara se divide en 3 × 3 zonas). `reg` entrega la función que orienta el cubo con la cámara. */
export function ViewCube({ onVista, onGiro, reg }: { onVista: (dir: V) => void; onGiro?: (grados: number) => void; reg: (fn: (m: number[]) => void) => void }) {
  const cubo = useRef<HTMLDivElement>(null), [h, setH] = useState('');
  useEffect(() => { reg(m => { if (cubo.current) cubo.current.style.transform = `matrix3d(${m[0]},${m[3]},${m[6]},0,${m[1]},${m[4]},${m[7]},0,${m[2]},${m[5]},${m[8]},0,0,0,0,1)`; }); }, [reg]);
  return <div data-testid="viewcube" style={{ position: 'absolute', right: 10, top: 10, width: S * 1.9, height: S * 1.9, perspective: 420, pointerEvents: 'none', userSelect: 'none' }}>
    <div ref={cubo} style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transformStyle: 'preserve-3d' }}>
      {CARAS.map(c => <div key={c.nombre} style={{ position: 'absolute', left: -S / 2, top: -S / 2, width: S, height: S, transform: c.css, transformStyle: 'preserve-3d', boxSizing: 'border-box', border: '1px solid #9fb2c8', background: FONDO[c.nombre], backfaceVisibility: 'hidden' }}>
        {[-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => {
          const d = aMundo([c.n[0] + i * c.xa[0] + j * c.ya[0], c.n[1] + i * c.xa[1] + j * c.ya[1], c.n[2] + i * c.xa[2] + j * c.ya[2]]), k = `${c.nombre}${i}${j}`, centro = i === 0 && j === 0, on = h === k;
          return <div key={k} data-testid={`vc-${d.join(',')}`} title={centro ? c.nombre : 'Vista desde esta esquina o arista'} onClick={() => onVista(d)} onPointerEnter={() => setH(k)} onPointerLeave={() => setH('')}
            style={{ position: 'absolute', left: X0(i), top: X0(j), width: LW(i), height: LW(j), boxSizing: 'border-box', pointerEvents: 'auto', cursor: 'pointer', background: on ? 'rgba(86,160,235,.55)' : 'transparent', color: '#6b7b8e', font: 'italic 600 8px sans-serif', letterSpacing: 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }}>
            {centro && <span style={{ pointerEvents: 'none' }}>{c.nombre}</span>}</div>;
        }))}
      </div>)}
    </div>
    <div data-testid="vc-extra" style={{ position: 'absolute', left: 0, right: 0, bottom: -4, display: 'flex', justifyContent: 'center', gap: 4, pointerEvents: 'auto' }}>
      {([['↶', -90, 'Girar la vista 90° a la izquierda alrededor del eje vertical'], ['⌂', 0, 'Vista isométrica (proa · estribor · arriba)'], ['↷', 90, 'Girar la vista 90° a la derecha alrededor del eje vertical']] as [string, number, string][]).map(([t, g, tip]) =>
        <button key={t} type="button" data-testid={g === 0 ? 'vc-iso' : g < 0 ? 'vc-giro-izq' : 'vc-giro-der'} title={tip} onClick={() => (g === 0 ? onVista([1, -1, 1]) : onGiro?.(g))} style={{ width: 22, height: 20, fontSize: 13, lineHeight: '16px', padding: 0, border: '1px solid #9fb2c8', borderRadius: 3, background: '#eef3f9', color: '#37506b', cursor: 'pointer' }}>{t}</button>)}
    </div>
  </div>;
}
