import { useState } from 'react';
import { Card, Text, Title3 } from '@fluentui/react-components';
import { bridaCircularNoEstanca, F_MIN } from '../engine/components';
import { parseNum } from './DataGrid';

// Colores de la hoja: verde = dato manual · violeta = cálculo intermedio · amarillo = medidas finales.
const C = { in: '#b9e6a5', mid: '#d9c4f0', out: '#fff3a6', head: '#00b0f0' };
const cell: React.CSSProperties = { padding: '3px 8px', color: '#111', borderBottom: '1px solid rgba(0,0,0,.12)' };
const fmt = (v: number, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const Row = ({ label, color, children, unit, bold }: any) => (<tr style={{ background: color, fontWeight: bold ? 700 : 400 }}><td style={cell}>{label}</td><td style={{ ...cell, textAlign: 'right', width: 150 }}>{children}</td><td style={{ ...cell, textAlign: 'center', width: 60 }}>{unit}</td></tr>);
const field: React.CSSProperties = { width: 130, background: 'transparent', color: '#111', border: 'none', borderBottom: '1px solid #555', textAlign: 'right', fontSize: 13, padding: '2px 0' };

function BridaCircularNoEstanca() {
  const [d, setD] = useState(''), [tipo, setTipo] = useState<'circular' | 'espiro'>('circular'), [f, setF] = useState('35');
  const dd = parseNum(d), ff = parseNum(f);
  const r = dd != null && dd > 0 && ff != null ? bridaCircularNoEstanca({ dDucto: dd, espiro: tipo === 'espiro', f: ff }) : null;
  return (
    <Card style={{ padding: 0, overflow: 'hidden', width: 960, maxWidth: '100%' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>BRIDA CIRCULAR PARA DUCTO NO ESTANCO</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><img src="./img/brida-circular.png" alt="Brida circular: Di, Db, De y taladros" style={{ flex: '1 1 300px', minWidth: 0, maxWidth: '100%', height: 'auto' }} /><img src="./img/brida-detalle.png" alt="Detalle de la brida: espesor 3, F, taladro Ø12" style={{ flex: '1 1 300px', minWidth: 0, maxWidth: '100%', height: 'auto' }} /></div></td></tr>
          <Row label="ØDe ducto" color={C.in} unit="mm"><input value={d} onChange={e => setD(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Tipo de ducto" color={C.in} unit=""><select value={tipo} onChange={e => setTipo(e.target.value as any)} style={field}><option value="circular" style={{ color: '#111' }}>Circular</option><option value="espiro" style={{ color: '#111' }}>Espirotubo</option></select></Row>
          <Row label={`F (mínimo ${F_MIN} mm)`} color={C.in} unit="mm"><input value={f} onChange={e => setF(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label={tipo === 'espiro' ? 'Holgura ØDi = ØDe ducto + 5' : 'Holgura ØDi = ØDe ducto + 2'} color={C.mid} unit="mm">{r ? fmt(r.holgura, 0) : ''}</Row>
          <Row label="F aplicado" color={C.mid} unit="mm"><span style={{ color: r?.fCorregido ? '#b00020' : undefined }}>{r ? fmt(r.fAplicado, 2) : ''}</span></Row>
          <Row label="n calculado = ØDb · 3,14 / 60" color={C.mid} unit="">{r ? fmt(r.nCalc, 2) : ''}</Row>
          <Row label="Espesor de la brida" color={C.mid} unit="mm">3</Row>
          <Row label="COPIC · chapa de acero galvanizada, 3 mm de espesor" color={C.mid} unit="">11614801</Row>
          <Row label="ØDi" color={C.out} unit="mm" bold>{r ? fmt(r.Di) : ''}</Row>
          <Row label="ØDb" color={C.out} unit="mm" bold>{r ? fmt(r.Db) : ''}</Row>
          <Row label="ØDe" color={C.out} unit="mm" bold>{r ? fmt(r.De) : ''}</Row>
          <Row label="n (nº de taladros)" color={C.out} unit="" bold>{r ? r.n : ''}</Row>
          {r?.fCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 12 }}>F inferior al mínimo: se aplica {F_MIN} mm.</td></tr>}
        </tbody>
      </table>
    </Card>
  );
}

export function Module6() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Card><Title3>Dimensionado componentes</Title3>
        <Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo intermedio · amarillo: medidas finales. Decimales con punto o coma.</Text></Card>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <BridaCircularNoEstanca />
      </div>
    </div>
  );
}
