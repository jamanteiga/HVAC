import { Card, Tab, TabList, Text, Title3 } from '@fluentui/react-components';
import { usePS } from '../calcState';
import { PenetracionEstructural } from './m6_nuevos';
import { NormaRefuerzos, NormaTaladros, NormaMamparos, NormaUniones } from './m7_norma';
import { TituloCtx } from './m6common';

const PEST = [['sep', 'Separación d (pasos, soldaduras, refuerzos)'], ['ref', 'Refuerzos primarios'], ['tal', 'Taladros'], ['mam', 'Mamparos, puertas y huecos'], ['uni', 'Uniones de planchas']] as const;
/** Módulo 7: penetración estructural — separación d, refuerzos primarios, taladros, mamparos y uniones de planchas. */
export function Module7() {
  const [t, setT] = usePS<string>('m7.tab', 'sep');
  return (
    <TituloCtx.Provider value="7 · Penetración estructural">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
        <Card style={{ flexShrink: 0 }}><Title3>7 · Penetración estructural</Title3><Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo intermedio · amarillo: resultado. Decimales con punto o coma. Doble clic sobre una tabla para ampliarla.</Text>
          <TabList selectedValue={t} onTabSelect={(_, d) => setT(String(d.value))} size="small">{PEST.map(([k, n]) => <Tab key={k} value={k} data-testid={'m7-' + k}>{n}</Tab>)}</TabList></Card>
        <div style={{ maxWidth: 1000 }}>
          {t === 'sep' && <PenetracionEstructural />}{t === 'ref' && <NormaRefuerzos />}{t === 'tal' && <NormaTaladros />}{t === 'mam' && <NormaMamparos />}{t === 'uni' && <NormaUniones />}
        </div>
      </div>
    </TituloCtx.Provider>
  );
}
