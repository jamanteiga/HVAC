import { Card, Text, Title3 } from '@fluentui/react-components';
import { PenetracionEstructural } from './m6_nuevos';
import { TituloCtx } from './m6common';

/** Módulo 7: separación mínima «d» entre un paso y otro paso, una soldadura, un refuerzo o una unión a tope de la estructura. */
export function Module7() {
  return (
    <TituloCtx.Provider value="7 · Penetración estructural">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
        <Card style={{ flexShrink: 0 }}><Title3>7 · Penetración estructural</Title3><Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo intermedio · amarillo: resultado. Decimales con punto o coma. Doble clic sobre una tabla para ampliarla.</Text></Card>
        <div style={{ maxWidth: 1000 }}><PenetracionEstructural /></div>
      </div>
    </TituloCtx.Provider>
  );
}
