import { useEffect, useRef, useState } from 'react';

type V = [number, number, number];
const S = 66, E = S * 0.2, M = S * 0.6, X0 = (i: number) => (i < 0 ? 0 : i === 0 ? E : E + M), LW = (i: number) => (i === 0 ? M : E);
/** css local → mundo (Z arriba): wx = cx, wy = −cz, wz = −cy */
const aMundo = (c: V): V => [c[0], -c[2], -c[1]];
interface Cara { nombre: string; css: string; n: V; xa: V; ya: V }
// Cada cara: transformación CSS, normal y ejes locales (x derecha, y abajo) expresados en el sistema css del cubo
const CARAS: Cara[] = [
  { nombre: 'FRENTE', css: `translateZ(${S / 2}px)`, n: [0, 0, 1], xa: [1, 0, 0], ya: [0, 1, 0] },
  { nombre: 'ATRÁS', css: `rotateY(180deg) translateZ(${S / 2}px)`, n: [0, 0, -1], xa: [-1, 0, 0], ya: [0, 1, 0] },
  { nombre: 'DERECHA', css: `rotateY(90deg) translateZ(${S / 2}px)`, n: [1, 0, 0], xa: [0, 0, -1], ya: [0, 1, 0] },
  { nombre: 'IZQUIERDA', css: `rotateY(-90deg) translateZ(${S / 2}px)`, n: [-1, 0, 0], xa: [0, 0, 1], ya: [0, 1, 0] },
  { nombre: 'ARRIBA', css: `rotateX(90deg) translateZ(${S / 2}px)`, n: [0, -1, 0], xa: [1, 0, 0], ya: [0, 0, 1] },
  { nombre: 'ABAJO', css: `rotateX(-90deg) translateZ(${S / 2}px)`, n: [0, 1, 0], xa: [1, 0, 0], ya: [0, 0, -1] },
];
/** ViewCube: cubo 3D en CSS con 6 caras, 12 aristas y 8 vértices pulsables (cada cara se divide en 3 × 3 zonas). `reg` entrega la función que orienta el cubo con la cámara. */
export function ViewCube({ onVista, reg }: { onVista: (dir: V) => void; reg: (fn: (m: number[]) => void) => void }) {
  const cubo = useRef<HTMLDivElement>(null), [h, setH] = useState('');
  useEffect(() => { reg(m => { if (cubo.current) cubo.current.style.transform = `matrix3d(${m[0]},${m[3]},${m[6]},0,${m[1]},${m[4]},${m[7]},0,${m[2]},${m[5]},${m[8]},0,0,0,0,1)`; }); }, [reg]);
  return <div data-testid="viewcube" style={{ position: 'absolute', left: 10, top: 10, width: S * 1.9, height: S * 1.9, perspective: 420, pointerEvents: 'none', userSelect: 'none' }}>
    <div data-testid="vc-home" title="Inicio: vista isométrica" onClick={() => onVista([-1, -1, 0.75])} style={{ position: 'absolute', left: 0, top: 0, width: 22, height: 22, pointerEvents: 'auto', cursor: 'pointer', fontSize: 15, lineHeight: '22px', textAlign: 'center', border: '1px solid #8d97a1', borderRadius: 4, background: '#eef1f4', color: '#2b3640' }}>⌂</div>
    <div ref={cubo} style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transformStyle: 'preserve-3d' }}>
      {CARAS.map(c => <div key={c.nombre} style={{ position: 'absolute', left: -S / 2, top: -S / 2, width: S, height: S, transform: c.css, transformStyle: 'preserve-3d' }}>
        {[-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => {
          const d = aMundo([c.n[0] + i * c.xa[0] + j * c.ya[0], c.n[1] + i * c.xa[1] + j * c.ya[1], c.n[2] + i * c.xa[2] + j * c.ya[2]]), k = `${c.nombre}${i}${j}`, centro = i === 0 && j === 0, on = h === k;
          return <div key={k} data-testid={`vc-${d.join(',')}`} title={centro ? c.nombre : 'Vista desde esta esquina o arista'} onClick={() => onVista(d)} onPointerEnter={() => setH(k)} onPointerLeave={() => setH('')}
            style={{ position: 'absolute', left: X0(i), top: X0(j), width: LW(i), height: LW(j), boxSizing: 'border-box', pointerEvents: 'auto', cursor: 'pointer', border: '1px solid #8d97a1', background: on ? '#6fb1ee' : centro ? 'linear-gradient(#f4f6f8,#dfe4e9)' : '#c3cad2', color: '#2b3640', font: '700 8px sans-serif', letterSpacing: 0.3, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'visible', whiteSpace: 'nowrap' }}>
            {centro && <span style={{ pointerEvents: 'none' }}>{c.nombre}</span>}</div>;
        }))}
      </div>)}
    </div>
  </div>;
}
