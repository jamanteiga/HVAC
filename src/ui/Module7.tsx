import { Card, Text, Title3 } from '@fluentui/react-components';
import { PenetracionEstructural } from './m6_nuevos';
import { NormaRefuerzos, NormaTaladros, NormaMamparos, NormaUniones } from './m7_norma';
import { TituloCtx } from './m6common';
import { M7_SUBS } from './m7subs';

/** Módulo 7: penetración estructural. Apartados 7.1 a 7.5 (se eligen en el menú lateral). */
export function Module7({ sub = '7.1' }: { sub?: string }) {
  const s = M7_SUBS.some(x => x[0] === sub) ? sub : '7.1', tit = M7_SUBS.find(x => x[0] === s)![1];
  return (
    <TituloCtx.Provider value={`${s} · ${tit}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
        <Card style={{ flexShrink: 0 }}><Title3>{s} · {tit}</Title3><Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo intermedio · amarillo: resultado. Decimales con punto o coma. Doble clic sobre una tabla para ampliarla.</Text></Card>
        <div style={{ maxWidth: 1000 }}>
          {s === '7.1' && <PenetracionEstructural />}{s === '7.2' && <NormaRefuerzos />}{s === '7.3' && <NormaTaladros />}{s === '7.4' && <NormaMamparos />}{s === '7.5' && <NormaUniones />}
        </div>
      </div>
    </TituloCtx.Provider>
  );
}
