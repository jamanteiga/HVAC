import { useEffect } from 'react';
import { FluentProvider, Text } from '@fluentui/react-components';
import { fluentTheme, useUi } from '../theme';
import { Editor3d } from './Editor3d';
import { pedirDatos3d } from './sync3d';

/** Visor 3D en su propia pestaña del navegador: mismo editor que la ventana flotante, sincronizado con la tabla de Ductos 3D de la pestaña principal. */
export function VisorTab() {
  const { theme, custom } = useUi();
  useEffect(() => { document.title = 'Visor 3D · Ductos 3D'; pedirDatos3d(); }, []);
  return <FluentProvider theme={fluentTheme(theme, custom)} style={{ height: '100%', background: 'var(--bg, #fff)', color: 'var(--text, #111)' }}>
    <div data-testid="visor-tab" style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: 8, boxSizing: 'border-box', gap: 6 }}>
      <Text weight="semibold">Visor 3D · Ductos 3D <span style={{ fontWeight: 400, color: '#666' }}>— sincronizado con la tabla de la pestaña principal (proa +X · babor +Y · arriba +Z, mm)</span></Text>
      <div style={{ flex: 1, minHeight: 0 }}><Editor3d /></div>
    </div>
  </FluentProvider>;
}
