import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { ductoRectangular } from '../engine/weights';
import { escenaDuctoRect } from '../engine/escena3d';
import { Ampliable, C, Fila3D, Row, fmt, fotoJ, notaJ, selJ } from './m6common';

/** Conducto rectangular fabricado de acero galvanizado (detalle 1A-1, tablas 1A-1 y 1A-2). */
export function DuctoRect() {
  const [as, setA] = usePS('drc.a', '400'), [bs, setB] = usePS('drc.b', '300'), [ls, setL] = usePS('drc.l', '1000'), [est, setEst] = usePS('drc.e', '0');
  const a = parseNum(as), b = parseNum(bs), L = parseNum(ls), r = a && b && a > 0 && b > 0 ? ductoRectangular(a, b, est === '1') : null;
  const ok = !!r && L != null && L > 0;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CONDUCTO RECTANGULAR (DET. 1A-1, TABLAS 1A-1 Y 1A-2)</th></tr></thead>
        <tbody>
          {fotoJ(<div style={{ fontSize: 13, padding: 8 }}>Sección A × B con espesor e en toda la chapa (acero galvanizado). El espesor depende de la mayor dimensión y de si el conducto es estanco al agua.</div>)}
          <Row label="Tipo de conducto" color={C.in} unit=""><select value={est} onChange={e => setEst(e.target.value)} style={selJ}><option value="0">No estanco</option><option value="1">Estanco al agua</option></select></Row>
          <Row label="A · dimensión" color={C.in} unit="mm"><input value={as} onChange={e => setA(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="B · dimensión" color={C.in} unit="mm"><input value={bs} onChange={e => setB(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="L · longitud" color={C.in} unit="mm"><input value={ls} onChange={e => setL(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="e · espesor (tabla 1A-1)" color={C.out} unit="mm" bold>{r ? fmt(r.e, 1) : ''}</Row>
          <Row label="Relación A/B (máx. 3,5)" color={C.mid} unit="">{r ? fmt(r.relacion, 2) + (r.relacion > 3.5 ? ' · supera 3,5' : '') : ''}</Row>
          <Row label="M · masa por metro" color={C.mid} unit="kg/m">{r ? fmt(r.kgm, 2) : ''}</Row>
          <Row label="m · masa para la longitud L" color={C.out} unit="kg" bold>{ok ? fmt(r!.kgm * L! / 1000, 2) : ''}</Row>
          {notaJ('Espesores: no estanco 1 mm hasta 760 mm de mayor dimensión y 1,5 mm por encima; estanco 2 / 2,5 / 3 mm según la tabla 1A-1. Masa calculada con acero de 7,85 kg/dm³.')}
          <Fila3D id="drc" inv3d={null} escena={ok ? escenaDuctoRect({ a: a!, b: b!, e: r!.e, L: L! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
