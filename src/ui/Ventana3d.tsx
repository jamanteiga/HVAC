import { useEffect, useRef, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { Editor3d } from './Editor3d';
import { abrirVisor3dPestana } from './sync3d';

/** Ventana flotante con el visor 3D: se abre al 80 % del área, se mueve por la barra, se redimensiona por la esquina inferior derecha y se cierra con ✕. */
export function Ventana3d({ onClose }: { onClose: () => void }) {
  const [pos, setPos] = useState({ x: Math.round(window.innerWidth * 0.1), y: Math.round(window.innerHeight * 0.1) }); // se abre al 80 % del área, centrada
  const [hx, setHx] = useState(false); const panel = useRef<HTMLDivElement>(null);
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
          <Button size="small" data-testid="v3d-pestana" onClick={() => { abrirVisor3dPestana(); }} title="Abre el visor 3D en otra pestaña del navegador (queda sincronizado con la tabla)">Abrir en pestaña nueva</Button>
          <button type="button" data-testid="v3d-cerrar" aria-label="Cerrar" title="Cerrar" onClick={onClose} onMouseEnter={() => setHx(true)} onMouseLeave={() => setHx(false)} style={{ width: 46, height: 32, margin: '-10px -14px -10px 4px', border: 'none', background: hx ? '#e81123' : 'transparent', color: hx ? '#fff' : 'inherit', fontSize: 16, cursor: 'default', alignSelf: 'flex-start' }}>✕</button>
        </div>
        <div style={{ flex: 1, minHeight: 0, padding: 8 }}><Editor3d /></div>
      </div>
    </div>
  );
}
