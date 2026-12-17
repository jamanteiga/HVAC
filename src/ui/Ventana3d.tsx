import { useEffect, useRef, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { Ductos3dPanel } from './Ductos3dPanel';
import { DIRS } from '../engine/ductos3d';
import type { Tramo3d } from '../engine/ductos3d';
import type { DuctRow, Dir3 } from '../engine/types';

/** Ventana flotante con el visor 3D: se abre al 80 % del área, se mueve por la barra, se redimensiona por la esquina inferior derecha y se cierra con ✕. */
export function Ventana3d({ tramos, etiquetas, seleccionado, onSelect, sel, onDir, onClose }: { tramos: Tramo3d[]; etiquetas: Map<string, string>; seleccionado: string | null; onSelect: (u: string) => void; sel: DuctRow | null; onDir: (uid: string, d: Dir3) => void; onClose: () => void }) {
  const [pos, setPos] = useState({ x: Math.round(window.innerWidth * 0.1), y: Math.round(window.innerHeight * 0.1) }); // se abre al 80 % del área, centrada
  const [ajuste, setAjuste] = useState(0); const [hx, setHx] = useState(false); const panel = useRef<HTMLDivElement>(null);
  // Ctrl + rueda no debe llegar al zoom del navegador (la rueda sola ya hace zoom del visor)
  useEffect(() => { const el = panel.current; if (!el) return; const h = (e: WheelEvent) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }; el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h); }, []);
  const arrastrar = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button,select')) return;
    const x0 = e.clientX - pos.x, y0 = e.clientY - pos.y; const el = e.currentTarget; el.setPointerCapture(e.pointerId);
    const mv = (ev: PointerEvent) => setPos({ x: Math.min(Math.max(ev.clientX - x0, 0), window.innerWidth - 200), y: Math.min(Math.max(ev.clientY - y0, 0), window.innerHeight - 40) });
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  };
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1200, pointerEvents: 'none' }}>
      <div ref={panel} data-testid="v3d-ventana" style={{ pointerEvents: 'auto', position: 'absolute', left: pos.x, top: pos.y, background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, width: '80vw', height: '80vh', minWidth: 360, minHeight: 240, maxWidth: `calc(100vw - ${pos.x}px)`, maxHeight: `calc(100vh - ${pos.y}px)`, resize: 'both', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 30px rgba(0,0,0,.45)', border: '1px solid rgba(128,128,128,.5)' }}>
        <div data-testid="v3d-barra" onPointerDown={arrastrar} title="Arrastra esta barra para mover la ventana; el borde inferior derecho la redimensiona" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: '1px solid rgba(128,128,128,.4)', cursor: 'move', flexWrap: 'wrap' }}>
          <Subtitle2>Vista 3D</Subtitle2>
          <Text size={200}>proa +X · babor +Y · arriba +Z (mm)</Text>
          <span style={{ flex: 1 }} />
          {sel && <Text size={200}>Seleccionado: <b>{sel.codigo}</b> {sel.linea}</Text>}
          {sel && <select aria-label="Sentido del tramo seleccionado" data-testid="v3d-dir" value={sel.dir ?? '+X'} onChange={e => onDir(sel.uid, e.target.value as Dir3)} style={{ fontSize: 12 }}>{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select>}
          <Button size="small" data-testid="v3d-encajar" onClick={() => setAjuste(n => n + 1)} title="Encuadra toda la red">Encajar</Button>
          <button type="button" data-testid="v3d-cerrar" aria-label="Cerrar" title="Cerrar" onClick={onClose} onMouseEnter={() => setHx(true)} onMouseLeave={() => setHx(false)} style={{ width: 46, height: 32, margin: '-10px -14px -10px 4px', border: 'none', background: hx ? '#e81123' : 'transparent', color: hx ? '#fff' : 'inherit', fontSize: 16, cursor: 'default', alignSelf: 'flex-start' }}>✕</button>
        </div>
        <div style={{ flex: 1, minHeight: 0, padding: 8 }}><Ductos3dPanel tramos={tramos} etiquetas={etiquetas} seleccionado={seleccionado} onSelect={onSelect} ajustar={ajuste} /></div>
      </div>
    </div>
  );
}
