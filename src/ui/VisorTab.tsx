import { useEffect, useState } from 'react';
import { FluentProvider, webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { Editor3d } from './Editor3d';
import { pedirDatos3d } from './sync3d';

/** Visor 3D en su propia pestaña del navegador: mismo editor que la ventana flotante, sincronizado con la tabla de Ductos 3D de la pestaña principal.
 *  Usa el aspecto y los colores del sistema operativo (claro u oscuro) y controles nativos. */
export function VisorTab() {
  const [oscuro, setOscuro] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  useEffect(() => { document.title = 'Visor 3D · Ductos 3D'; pedirDatos3d(); const m = window.matchMedia?.('(prefers-color-scheme: dark)'); const f = () => setOscuro(!!m?.matches); m?.addEventListener('change', f); return () => m?.removeEventListener('change', f); }, []);
  return <FluentProvider theme={oscuro ? webDarkTheme : webLightTheme} style={{ height: '100%', background: 'Canvas', color: 'CanvasText', colorScheme: 'light dark' }}>
    <div data-testid="visor-tab" style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: 8, boxSizing: 'border-box', gap: 6, background: 'Canvas', color: 'CanvasText' }}>
      <div style={{ fontWeight: 600, fontSize: 13 }}>Visor 3D · Ductos 3D <span style={{ fontWeight: 400, opacity: 0.7 }}>— sincronizado con la tabla de la pestaña principal (proa +X · babor +Y · arriba +Z, mm)</span></div>
      <div style={{ flex: 1, minHeight: 0 }}><Editor3d /></div>
    </div>
  </FluentProvider>;
}
