import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { penetracionTipo2, bridaRectangularTipo1, bridaRectangularTipo2, pesoBridaRectangular, PEN_THK, PEN_E1, PEN_L_MIN, F_MIN } from '../engine/components';
import { escenaBridaUnion, escenaConjuntoPen } from '../engine/escena3d';
import { parseNum } from './DataGrid';
import { Ampliable, C, Fila3D, Row, field, fmt, notaJ } from './m6common';
import { useDa, useDb } from './dimTrabajo';
import { filasMat } from './m6_juntas';
import { pInp, pSel } from './m6_pen';

/** Conjunto de montaje: penetración estanca (tipo 2, det. 3D-1) + brida estanca (6F-2) + junta rectangular 2F-1 + contrabrida + ducto rectangular. */
export function ConjuntoMontaje() {
  const [c, setC] = useDa('cjm.c', ''), [d, setD] = useDb('cjm.d', ''), [thk, setThk] = usePS('cjm.thk', ''), [e1, setE1] = usePS('cjm.e1', ''), [ee, setEe] = usePS('cjm.e', ''), [l, setL] = usePS('cjm.l', ''), [f, setF] = usePS('cjm.f', '35');
  const [est, setEst] = usePS<'no' | 'si'>('cjm.est', 'no');
  const cc = parseNum(c), dd = parseNum(d), tt = thk ? Number(thk) : null, e1v = e1 ? Number(e1) : null, eev = parseNum(ee), lv = parseNum(l), ff = Math.max(parseNum(f) ?? F_MIN, F_MIN), si = est === 'si';
  const r = penetracionTipo2({ tipo: 'rectangular', c: cc != null && cc > 0 ? cc : null, d: dd != null && dd > 0 ? dd : null, thk: tt, e1: e1v, e: eev, l: lv });
  const ok = r.cExt != null && r.dExt != null && tt != null && r.e != null && !r.cMenorD;
  const b2 = ok ? bridaRectangularTipo2({ alto: r.dExt!, ancho: r.cExt!, f1: ff, f2: ff }) : null;
  const bc = ok ? (si ? bridaRectangularTipo2 : bridaRectangularTipo1)({ alto: r.dExt!, ancho: r.cExt!, f1: ff, f2: ff }) : null;
  const kg2 = b2 ? pesoBridaRectangular(b2.D, b2.E, b2.B, b2.C, b2.n, b2.espesor) : null, kgc = bc ? pesoBridaRectangular(bc.D, bc.E, bc.B, bc.C, bc.n, bc.espesor) : null;
  const pen = ok ? { tipo: 'rectangular' as const, cExt: r.cExt!, dExt: r.dExt!, thk: tt!, E: r.E, F: r.F, R: r.R, R1: r.R1, D3: r.D3, e: r.e!, e1: e1v, L: r.L, bridas: escenaBridaUnion({ forma: 'rectangular', cExt: r.cExt!, dExt: r.dExt!, estanco: true, f: ff }) } : null;
  const contra = ok ? escenaBridaUnion({ forma: 'rectangular', cExt: r.cExt!, dExt: r.dExt!, estanco: si, f: ff }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CONJUNTO DE MONTAJE: PENETRACIÓN ESTANCA + BRIDA + JUNTA + CONTRABRIDA + DUCTO RECTANGULAR</th></tr></thead>
        <tbody>
          {r.cMenorD && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: debe cumplirse C ≥ D (ancho ≥ alto). Corrige C y D.</td></tr>}
          <Row label="Penetración estanca (rectangular)" color={C.mid} unit="">Tipo 2 (det. 3D-1) · brida estanca soldada (det. 6F-2)</Row>
          <Row label="Ancho del ducto C (interior, sin material)" color={C.in} unit="mm">{pInp(c, setC, r.cMenorD)}</Row>
          <Row label="Alto del ducto D (interior, sin material)" color={C.in} unit="mm">{pInp(d, setD, r.cMenorD)}</Row>
          <Row label="Espesor de material Thk" color={C.in} unit="mm">{pSel(thk, setThk, PEN_THK)}</Row>
          <Row label="e1 · espesor de la estructura" color={C.in} unit="mm">{pSel(e1, x => { setE1(x); setEe(x); }, PEN_E1)}</Row>
          <Row label="e · espesor de la compensación (por defecto = e1)" color={C.in} unit="mm">{pSel(ee, setEe, PEN_E1.filter(n => e1v == null || n >= e1v), e1v == null ? '—' : String(e1v))}</Row>
          <Row label={`L · longitud de la penetración (opcional, mínimo ${PEN_L_MIN})`} color={C.in} unit="mm">{pInp(l, setL)}</Row>
          <Row label={`F · ancho de las bridas (mínimo ${F_MIN})`} color={C.in} unit="mm">{pInp(f, setF)}</Row>
          <Row label="Ducto de la unión (define la contrabrida)" color={C.in} unit=""><select value={est} onChange={x => setEst(x.target.value as 'no' | 'si')} style={field}><option value="no" style={{ color: '#111' }}>No estanco</option><option value="si" style={{ color: '#111' }}>Estanco</option></select></Row>
          <Row label="C exterior · D exterior (ducto con material)" color={C.mid} unit="mm">{ok ? `${fmt(r.cExt!, 1)} × ${fmt(r.dExt!, 1)}` : ''}</Row>
          <Row label="L = máx(mínimo, L introducida)" color={C.mid} unit="mm">{ok ? fmt(r.L, 0) : ''}</Row>
          <Row label="Brida de la penetración · estanca tipo 2 (hoja 7A, det. 6F-2): B×C · D×E · taladros · espesor" color={C.out} unit="mm" bold>{b2 ? `${fmt(b2.B, 0)}×${fmt(b2.C, 0)} · ${fmt(b2.D, 0)}×${fmt(b2.E, 0)} · ${b2.n} · ${fmt(b2.espesor, 0)} mm` : ''}</Row>
          <Row label={`Contrabrida · ${si ? 'estanca tipo 2 (6F-2)' : 'no estanca tipo 1'} (hoja 7A): B×C · D×E · taladros · espesor`} color={C.out} unit="mm" bold>{bc ? `${fmt(bc.B, 0)}×${fmt(bc.C, 0)} · ${fmt(bc.D, 0)}×${fmt(bc.E, 0)} · ${bc.n} · ${fmt(bc.espesor, 0)} mm` : ''}</Row>
          <Row label="Peso de las bridas (penetración: 2 ud + contrabrida: 1 ud)" color={C.out} unit="kg" bold>{kg2 != null && kgc != null ? fmt(2 * kg2 + kgc, 2) : ''}</Row>
          <Row label="① Material · chapa de acero de la compensación, espesor e" color={C.mid} unit="">{ok ? `${fmt(r.e!, 1)} mm` : ''}</Row>
          {filasMat(4, 5)}
          {notaJ('La penetración estanca es rectangular (las penetraciones estancas no son circulares). La brida de la penetración es siempre estanca y va soldada al ducto (det. 6F-2); la contrabrida es estanca o no según el ducto elegido. Junta bridada 2F-1: sellador ④ y cinta ⑤ no evaluables. Para las bridas ver hojas 6A y 7A.')}
          <Fila3D id="cjm" escena={ok && pen && contra ? escenaConjuntoPen({ pen, contra, estancoDucto: si }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
