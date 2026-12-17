import { useEffect, useRef, useState } from 'react';

type V = [number, number, number];
const S = 64, C3 = S / 3;
/** css local → mundo (Z arriba): wx = cx, wy = −cz, wz = −cy */
const aMundo = (c: V): V => [c[0], -c[2], -c[1]];
interface Cara { nombre: string; css: string; n: V; xa: V; ya: V }
// Cada cara: transformación CSS, normal y ejes locales (x derecha, y abajo) expresados en el sistema css del cubo
const CARAS: Cara[] = [
  { nombre: 'Estribor', css: `translateZ(${S / 2}px)`, n: [0, 0, 1], xa: [1, 0, 0], ya: [0, 1, 0] },
  { nombre: 'Babor', css: `rotateY(180deg) translateZ(${S / 2}px)`, n: [0, 0, -1], xa: [-1, 0, 0], ya: [0, 1, 0] },
  { nombre: 'Proa', css: `rotateY(90deg) translateZ(${S / 2}px)`, n: [1, 0, 0], xa: [0, 0, -1], ya: [0, 1, 0] },
  { nombre: 'Popa', css: `rotateY(-90deg) translateZ(${S / 2}px)`, n: [-1, 0, 0], xa: [0, 0, 1], ya: [0, 1, 0] },
  { nombre: 'Arriba', css: `rotateX(90deg) translateZ(${S / 2}px)`, n: [0, -1, 0], xa: [1, 0, 0], ya: [0, 0, 1] },
  { nombre: 'Abajo', css: `rotateX(-90deg) translateZ(${S / 2}px)`, n: [0, 1, 0], xa: [1, 0, 0], ya: [0, 0, -1] },
];
/** ViewCube: cubo 3D en CSS con 6 caras, 12 aristas y 8 vértices pulsables (cada cara se divide en 3 × 3 zonas). `reg` entrega la función que orienta el cubo con la cámara. */
export function ViewCube({ onVista, reg }: { onVista: (dir: V) => void; reg: (fn: (m: number[]) => void) => void }) {
  const cubo = useRef<HTMLDivElement>(null), [h, setH] = useState('');
  useEffect(() => { reg(m => { if (cubo.current) cubo.current.style.transform = `matrix3d(${m[0]},${m[3]},${m[6]},0,${m[1]},${m[4]},${m[7]},0,${m[2]},${m[5]},${m[8]},0,0,0,0,1)`; }); }, [reg]);
  return <div data-testid="viewcube" style={{ position: 'absolute', right: 10, bottom: 10, width: S * 1.9, height: S * 1.9, perspective: 420, pointerEvents: 'none', userSelect: 'none' }}>
    <div ref={cubo} style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transformStyle: 'preserve-3d' }}>
      {CARAS.map(c => <div key={c.nombre} style={{ position: 'absolute', left: -S / 2, top: -S / 2, width: S, height: S, transform: c.css, transformStyle: 'preserve-3d' }}>
        {[-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => {
          const d = aMundo([c.n[0] + i * c.xa[0] + j * c.ya[0], c.n[1] + i * c.xa[1] + j * c.ya[1], c.n[2] + i * c.xa[2] + j * c.ya[2]]), k = `${c.nombre}${i}${j}`, centro = i === 0 && j === 0, on = h === k;
          return <div key={k} data-testid={`vc-${d.join(',')}`} title={centro ? c.nombre : 'Vista desde esta esquina/arista'} onClick={() => onVista(d)} onPointerEnter={() => setH(k)} onPointerLeave={() => setH('')}
            style={{ position: 'absolute', left: (i + 1) * C3, top: (j + 1) * C3, width: C3, height: C3, boxSizing: 'border-box', pointerEvents: 'auto', cursor: 'pointer', border: '1px solid #90a4ae', background: on ? '#f59e0b' : centro ? '#eceff1' : '#cfd8dc', color: '#263238', font: '700 9px sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'visible', whiteSpace: 'nowrap' }}>
            {centro && <span style={{ pointerEvents: 'none' }}>{c.nombre}</span>}</div>;
        }))}
      </div>)}
    </div>
  </div>;
}
