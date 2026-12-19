import { useState } from 'react';
import { Button } from '@fluentui/react-components';
import type { Interf } from '../engine/interferencias3d';
const t = (s: string) => s; // lo traduce el traductor global del DOM
/** Lista de interferencias detectadas automáticamente; clic en una fila para seleccionar los elementos implicados. */
export function VentanaInterferencias({ lista, holg, setHolg, onSel }: { lista: Interf[]; holg: string; setHolg: (v: string) => void; onSel: (uids: string[]) => void }) {
  const [sol, setSol] = useState<'todas' | 'graves'>('todas'), graves = lista.filter(i => i.grave).length, ver = sol === 'graves' ? lista.filter(i => i.grave) : lista;
  return <div data-testid="int-win" style={{ fontSize: 12.5 }}>
    <div data-testid="int-res"><b>{lista.length}</b> {t('interferencias')} · <b style={{ color: graves ? '#b91c1c' : '#166534' }}>{graves}</b> {t('con atravesamiento')}</div>
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>{t('Holgura mínima')} <input data-testid="int-holg" value={holg} inputMode="decimal" style={{ width: 56 }} onKeyDown={e => e.stopPropagation()} onChange={e => setHolg(e.target.value)} /> mm
      <Button size="small" appearance={sol === 'todas' ? 'primary' : 'secondary'} onClick={() => setSol('todas')}>{t('Todas')}</Button><Button size="small" data-testid="int-graves" appearance={sol === 'graves' ? 'primary' : 'secondary'} onClick={() => setSol('graves')}>{t('Solo atravesamientos')}</Button></div>
    <div style={{ maxHeight: 320, overflow: 'auto', marginTop: 6 }}>{ver.length === 0 && <i>{t('Sin interferencias detectadas.')}</i>}
      {ver.map((i, k) => <div key={i.clave} data-testid={`int-fila-${k}`} onClick={() => onSel(i.uids)} style={{ cursor: 'pointer', padding: '3px 0', borderTop: '1px solid #e2e8f0', color: i.grave ? '#b91c1c' : '#b45309' }}>{i.tipo === 'obstaculo' ? '▣' : '⇄'} {i.texto}</div>)}</div>
  </div>;
}
