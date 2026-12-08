import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { FotoCotas, COTAS } from './FotoCotas';
import { PLENUM_MBB, PLENUM_DN1, plenumDn2, plenumMBB, DIF_PKA_DN, difusorPKA, pkaRango, REJ_GS23_TAM, rejillaGS23, UNION_22D2 } from '../engine/components';
import { escenaPKA, escenaGS23, escenaPlenumMBB } from '../engine/escena3d';
import { useRemache } from './m6_juntas';
import { FilasVelTerminal, CRIT_DIF, CRIT_EXT, Ampliable, C, Fila3D, Row, cell, fotoImg, fotoJ, notaJ, selDN, selJ, tablaMat } from './m6common';
import { useDn } from './dimTrabajo';

export function PlenumMBB() {
  const [d1s, setD1] = usePS('mbb.d1', '125'), [d2s, setD2] = usePS('mbb.d2', '125');
  const d1 = Number(d1s), op2 = plenumDn2(d1), d2 = op2.includes(Number(d2s)) ? Number(d2s) : op2[0], r = plenumMBB(d1, d2);
  const [hs, setH] = usePS('mbb.h', ''), [pos, setPos] = usePS<'ext' | 'int'>('mbb.pos', 'ext');
  const hNum = hs.trim() === '' ? (r ? r.Hmin : NaN) : Number(hs.replace(',', '.')), hMax = r ? r.Hmax + r.ext : 0, hMal = !!r && (!(hNum >= r.Hmin) || hNum > hMax);
  const pka = difusorPKA(d2);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>PLENUM «MBB» PARA DIFUSOR TIPO «PKA» (DET. 22A-1 A 22A-3, TABLAS 22A-1 Y 22A-2)</th></tr></thead>
        <tbody>
          {fotoJ(<><FotoCotas cfg={COTAS.dif22a1} alt="Det. 22A-1" style={{ flex: '0 1 46%' }} v={{ DN1: String(d1), DN2: String(d2), H: r ? `${r.Hmin}–${r.Hmax}` : null }} /><FotoCotas cfg={COTAS.dif22a2} alt="Det. 22A-2" style={{ flex: '0 1 46%' }} v={r ? { D: String(r.D), F: String(r.F), A: String(r.A), E: String(r.E), L: String(r.L), B: String(r.B) } : {}} />{fotoImg('dif22a3', 'Det. 22A-3', '40%')}</>)}
          <Row label="ØDN1 · diámetro del conducto de entrada" color={C.in} unit="mm">{selDN(d1s, setD1, PLENUM_DN1)}</Row>
          <Row label="ØDN2 · diámetro del cuello de salida" color={C.in} unit="mm">{selDN(String(d2), setD2, op2)}</Row>
          <Row label="F" color={C.out} unit="mm" bold>{r ? String(r.F) : ''}</Row>
          <Row label="D" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label="E" color={C.out} unit="mm" bold>{r ? String(r.E) : ''}</Row>
          <Row label="A" color={C.out} unit="mm" bold>{r ? String(r.A) : ''}</Row>
          <Row label="L" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="B" color={C.out} unit="mm" bold>{r ? String(r.B) : ''}</Row>
          <Row label="H · altura (2)" color={C.out} unit="mm" bold>{r ? `${r.Hmin}–${r.Hmax}` : ''}</Row>
          <Row label="(2) Prolongación «MBZ» para aumentar H" color={C.mid} unit="mm">{r ? `+${r.ext}` : ''}</Row>
          <Row label="① COPIC · plenum de acero galvanizado" color={C.out} unit="" bold>{r ? r.copic : ''}</Row>
          <Row label={`H elegida (vacío = ${r ? r.Hmin : ''}; hasta ${hMax} con la prolongación MBZ)`} color={C.in} unit="mm"><input data-testid="mbb-h" value={hs} placeholder={r ? String(r.Hmin) : ''} onChange={e => setH(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right', color: hMal ? '#b00020' : '#111', fontWeight: hMal ? 700 : 400 }} /></Row>
          {hMal && r && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ H debe estar entre {r.Hmin} y {hMax} mm (de {r.Hmax} a {hMax} mm hace falta la prolongación «MBZ»).</td></tr>}
          <Row label="Posición del cuello de salida ØDN2 (1)" color={C.in} unit=""><select data-testid="mbb-pos" value={pos} onChange={e => setPos(e.target.value as 'ext' | 'int')} style={selJ}><option value="ext">Externa (sobresale por debajo)</option><option value="int">Interna (dentro de la caja)</option></select></Row>
          <Row label="Difusor «PKA» para este plenum (ØDN1 del PKA = ØDN2 del plenum)" color={C.mid} unit="">{pka ? `PKA Ø${d2}: marco ${pka.A} × ${pka.A}, cuerpo ${pka.U} × ${pka.U} · COPIC ${pka.copic}` : `No existe PKA de Ø${d2} (solo ${DIF_PKA_DN.join(', ')})`}</Row>
          <FilasVelTerminal k="mbb.vel" def={CRIT_DIF} area={Math.PI * ((d1) / 1000) ** 2 / 4} etiqueta="conducto de entrada ØDN1" />
          {notaJ('Plenum de acero para difusor, tipo «MBB» de Lindab (tabla 22A-1). Para el difusor «PKA» ver hoja 22B; para el montaje, det. 22D-1. (1) El cuello se montará en posición externa o interna según la medida «H» del modelo 3D; «H» depende de la altura libre o de la distancia al falso techo. (2) Puede disponerse una pieza de prolongación «MBZ» para aumentar la distancia H; su valor depende del diámetro ØDN2.')}
          <Fila3D id="mbb" escena={r && !hMal && Number.isFinite(hNum) ? escenaPlenumMBB({ dn1: d1, dn2: d2, D: r.D, E: r.E, A: r.A, L: r.L, B: r.B, H: hNum, externo: pos === 'ext' }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function DifusorPKA() {
  const [ds, setD] = useDn('pka.d', '200'), d = Number(ds), r = difusorPKA(d), g = pkaRango(d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DIFUSOR TIPO «PKA» (DET. 22B-1 Y 22B-2, TABLAS 22B-1 Y 22B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.dif22b} alt="Det. 22B-1 y 22B-2" style={{ flex: '0 1 70%' }} v={r ? { U: String(r.U), dn: String(d), A: String(r.A) } : {}} />)}
          <Row label="ØDN1 · diámetro nominal del cuello" color={C.in} unit="mm">{selDN(ds, setD, DIF_PKA_DN)}</Row>
          <Row label="A · lado del marco (A × A)" color={C.out} unit="mm" bold>{r ? String(r.A) : ''}</Row>
          <Row label="U · lado del cuerpo (U × U)" color={C.out} unit="mm" bold>{r ? String(r.U) : ''}</Row>
          <Row label="① COPIC · difusor de acero tipo «PKA» de Lindab" color={C.out} unit="" bold>{r ? r.copic : ''}</Row>
          <Row label="Plenums «MBB» para este difusor (ØDN2 = ØDN1 del PKA)" color={C.mid} unit="">{(() => { const l = PLENUM_MBB.filter(x => x[1] === d); return l.length ? l.map(x => `ØDN1 ${x[0]} (${x[11]})`).join(' · ') : '—'; })()}</Row>
          <Row label="Plenum «MBB» asociado (ØDN1 / ØDN2)" color={C.out} unit="" bold>{g ? `${g.dn1} / ${d}` : ''}</Row>
          <Row label="Caudal máximo con 2 salidas" color={C.out} unit="m³/h" bold>{g ? String(g.q2) : ''}</Row>
          <Row label="Caudal máximo con 4 salidas" color={C.out} unit="m³/h" bold>{g ? String(g.q4) : ''}</Row>
          <Row label="Posición respecto a la lama" color={C.out} unit="" bold>{g ? g.pos : ''}</Row>
          <FilasVelTerminal k="pka.vel" def={CRIT_DIF} area={Math.PI * ((d) / 1000) ** 2 / 4} etiqueta="cuello ØDN1" />
          {notaJ('Notas: 1.– Todos los difusores «PKA» se suministran con: amortiguador de equilibrado tipo «DRZ», perfiles de mezcla «DAZ» y soportes de montaje «DKZ» para falso techo. 2.– Los perfiles de mezcla se instalarán como indica el plano de disposición. 3.– Los amortiguadores «DRZ» solo se instalarán en los difusores previstos. 4.– Para el plenum tipo «MBB» ver hoja 22A. 5.– Para el montaje ver det. 22D-1. Cotas del detalle 22B-2: 70, 22 y 38 mm.')}
          <Fila3D id="pka" escena={r ? escenaPKA({ dn: d, A: r.A, U: r.U }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function RejillaGS23() {
  const [ts, setT] = usePS('gs23.t', '400'), t = Number(ts), r = rejillaGS23(t);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>REJILLA DE RETORNO TIPO «GS23-V» (DET. 22C-1 Y 22C-2, TABLAS 22C-1 Y 22C-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.dif22c} alt="Det. 22C-1 y 22C-2" style={{ flex: '0 1 48%' }} v={r ? { B: String(r.B), dn: String(r.dn1), A: String(r.A) } : {}} />)}
          <Row label="Tamaño de la rejilla" color={C.in} unit="">{selDN(ts, setT, REJ_GS23_TAM)}</Row>
          <Row label="ØDN1 · diámetro del conducto" color={C.out} unit="mm" bold>{r ? String(r.dn1) : ''}</Row>
          <Row label="A · lado del marco (A × A)" color={C.out} unit="mm" bold>{r ? String(r.A) : ''}</Row>
          <Row label="B · lado de la caja (B × B)" color={C.out} unit="mm" bold>{r ? String(r.B) : ''}</Row>
          <Row label="① COPIC · rejilla de retorno de acero «GS23-V» de Lindab" color={C.out} unit="" bold>{r ? r.copic : ''}</Row>
          <FilasVelTerminal k="gs23.vel" def={CRIT_EXT} area={r ? Math.PI * ((r.dn1) / 1000) ** 2 / 4 : null} etiqueta="conducto ØDN1" />
          {notaJ('Rejilla de retorno de acero tipo «GS23-V» de Lindab (tabla 22C-1). Cotas del detalle 22C-2: altura de la caja 95 mm y 10 mm sobre el falso techo. Para el montaje ver det. 22D-2.')}
          <Fila3D id="gs23" escena={r ? escenaGS23({ dn: r.dn1, A: r.A, B: r.B }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function MontajePlenums() {
  const rm = useRemache('m22d.rem');
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MONTAJE DE PLENUMS, DIFUSORES Y REJILLAS COMERCIALES (DET. 22D-1 Y 22D-2, TABLA 22D-1)</th></tr></thead>
        <tbody>
          <Fila3D id="m22d" escena={(() => { const d1 = PLENUM_DN1[0], d2 = plenumDn2(d1)[0], r = plenumMBB(d1, d2); return r ? escenaPlenumMBB({ dn1: d1, dn2: d2, D: r.D, E: r.E, A: r.A, L: r.L, B: r.B, H: r.Hmin, externo: true }) : null; })()} />
          {fotoJ(<>{fotoImg('dif22d1', 'Det. 22D-1: plenum MBB con difusor PKA', '52%')}{fotoImg('dif22d2', 'Det. 22D-2: rejilla de retorno GS23-V', '40%')}</>)}
          {tablaMat(['ØDN', 'B × C (mm)', 'M × N (mm)', 'D × E (mm)', 'Taladros M', 'Taladros N', 'Taladros T', 'COPIC'], UNION_22D2.map(r => [r[0], `${r[1]} × ${r[2]}`, `${r[1] + 40} × ${r[2] + 40}`, `${r[1] + 70} × ${r[2] + 70}`, r[3], r[4], r[5], r[6]]))}
          {rm.filas(null)}
          {tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN'], [[1, rm.cop ?? 'Indica materiales y espesor (tabla 2D-2)', 'Remache pop cerrado Ø4,8 (1)'], [2, '18452205', 'Sellador EC-750 de «3M»'], [3, '18173132', 'Cinta adhesiva Tesaband-655, 38 mm']])}
          {notaJ('Notas: 1.– El valor «H» será de 80 mm salvo indicación en contrario; puede estar entre 60 y 110 mm según la altura final requerida para el difusor, ajustándola moviendo el cuello hacia el interior o el exterior (ver det. 22A-1). 3.– En espacios con falso techo, los difusores y rejillas se colocarán según la disposición de los paneles. 4.– En espacios sin falso techo, la altura de la rejilla o del difusor será la requerida en el local. 5.– Plenum «MBB»: hoja 22A. 6.– Difusor «PKA»: hoja 22B. 7.– Rejilla «GS23-V»: hoja 22C. (1) Remaches a 40 mm como máximo entre centros.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

