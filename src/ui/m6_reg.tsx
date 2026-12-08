import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { MAT_13E, MAT_14C2, MAT_14C3, MAT_14E1, TAPA_RAPIDA_ND, tapaRapida, TAPA_INSP, TAPA_IRRD, tapaIRRD, radioTapaEstanca, TAPA_SEP_TALADROS, remachesPorFila, REMACHE_SEP_MAX } from '../engine/components';
import { parseNum } from './DataGrid';
import { FilasBrida } from './m6_rel';
import { Ampliable, C, Fila3D, Row, field, fmt, fotoImg, fotoJ, notaJ, selJ, tablaMat } from './m6common';
import { escenaJuntaFlex, escenaTapaEstanca, escenaTapaRapida, escenaTapaInspeccion } from '../engine/escena3d_b';
import { useDa, useDb, useDn } from './dimTrabajo';

// ---- Juntas flexibles (hojas 13A–13E) y tapas de acceso e inspección (hojas 14A–14K y 27A–27C) ----
export const Hoja = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{titulo}</th></tr></thead>
        <tbody>{children}</tbody>
      </table>
    </Card>
  </Ampliable>
);
export const aviso = (t: string) => <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ {t}</td></tr>;
export const num = (v: string) => { const x = parseNum(v); return x != null && x > 0 ? x : null; };
export const matRows = (m: { id: number; copic: string; desc: string; nota?: string }[]) => m.map(x => [x.id, x.copic, x.desc, x.nota ? `(${x.nota})` : '']);
const cabMat = ['ID', 'COPIC', 'DESCRIPCIÓN', 'NOTA'];

const NOTAS_13 = 'Notas: (1) Longitud de instalación 150 mm, salvo indicación en contrario. Los valores (ØDi, ØDb, A×B, M×N, F, Ød, n) se toman del equipo: ver tabla 13E-2. Contrabrida montada sobre el conducto: ver hoja 7A. Para la información no mostrada, ver el plano del proveedor. Materiales: tabla 13E-1.';

// ---- Juntas flexibles ----
export function JuntaFlexCirc() {
  const [di, setDi] = usePS('jfc.di', ''), [db, setDb] = usePS('jfc.db', ''), [n, setN] = usePS('jfc.n', '');
  const Di = num(di), Db = num(db), nn = num(n);
  return (
    <Hoja titulo="JUNTA FLEXIBLE CIRCULAR NO ESTANCA (DET. 13A-1 A 13A-4)">
      {fotoJ(<>{fotoImg('jf-13a1', 'Det. 13A-1', '62%')}{fotoImg('jf-13a2', 'Det. 13A-2', '34%')}</>)}
      {fotoJ(<>{fotoImg('jf-13a3', 'Det. 13A-3: detalle tipo', '32%')}{fotoImg('jf-13a4', 'Det. 13A-4', '32%')}</>)}
      <Row label="ØDi · diámetro interior (según equipo)" color={C.in} unit="mm"><input value={di} onChange={e => setDi(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="ØDb · diámetro de la circunferencia de taladros (según equipo)" color={C.in} unit="mm"><input value={db} onChange={e => setDb(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="n · nº de taladros (según equipo)" color={C.in} unit="ud"><input value={n} onChange={e => setN(e.target.value)} inputMode="numeric" style={field} /></Row>
      <Row label="Longitud de instalación (1)" color={C.mid} unit="mm">150</Row>
      <Row label="Paso entre taladros = π·ØDb / n" color={C.out} unit="mm" bold>{Db != null && nn != null ? fmt(Math.PI * Db / nn, 1) : ''}</Row>
      <Row label={`⑧ Nº mínimo de remaches por fila en ØDi (separación ≤ ${REMACHE_SEP_MAX} mm)`} color={C.out} unit="ud" bold>{Di != null ? String(remachesPorFila(Math.PI * Di)) : ''}</Row>
      <Row label="⑧ COPIC · remache pop cerrado de aluminio Ø4,8" color={C.mid} unit="">{MAT_13E[7].copic}</Row>
      {notaJ(NOTAS_13 + ' (2) Los remaches se separan 40 mm como máximo, asegurando la fijación de la fibra de vidrio a la brida para evitar fugas de aire. Detalles: junta cosida de 4 capas con anillo de acero inoxidable de 5 mm (13A-4).')}
          <Fila3D id="jfc" escena={escenaJuntaFlex({ kind: 'circ', Di: Di ?? 0, Db: Db ?? undefined, n: nn ?? undefined })} />
          <FilasBrida pre="jfcb" pedirDucto est0="no" tipo0="circular" />
    </Hoja>
  );
}
export function JuntaFlexRect() {
  const [a, setA] = usePS('jfr.a', ''), [b, setB] = usePS('jfr.b', ''), [m, setM] = usePS('jfr.m', ''), [nn, setNn] = usePS('jfr.n', '');
  const A = num(a), B = num(b), M = num(m), N = num(nn);
  const mal = A != null && B != null && M != null && N != null && (M <= A || N <= B);
  return (
    <Hoja titulo="JUNTA FLEXIBLE RECTANGULAR NO ESTANCA (DET. 13B-1 Y 13B-2)">
      {fotoJ(<>{fotoImg('jf-13b1', 'Det. 13B-1', '50%')}{fotoImg('jf-13b2', 'Det. 13B-2', '44%')}</>)}
      <Row label="A · ancho del hueco (según equipo)" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="B · alto del hueco (según equipo)" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="M · ancho de la brida (según equipo)" color={C.in} unit="mm"><input value={m} onChange={e => setM(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="N · alto de la brida (según equipo)" color={C.in} unit="mm"><input value={nn} onChange={e => setNn(e.target.value)} inputMode="decimal" style={field} /></Row>
      {mal && aviso('La brida (M×N) debe ser mayor que el hueco (A×B).')}
      <Row label="Longitud de instalación (1)" color={C.mid} unit="mm">150</Row>
      <Row label="Perímetro del hueco = 2·(A + B)" color={C.mid} unit="mm">{A != null && B != null ? fmt(2 * (A + B), 0) : ''}</Row>
      <Row label={`⑧ Nº mínimo de remaches por fila (separación ≤ ${REMACHE_SEP_MAX} mm)`} color={C.out} unit="ud" bold>{A != null && B != null ? String(remachesPorFila(2 * (A + B))) : ''}</Row>
      <Row label="⑧ COPIC · remache pop cerrado de aluminio Ø4,8" color={C.mid} unit="">{MAT_13E[7].copic}</Row>
      {notaJ(NOTAS_13 + ' (2) Los remaches se separan 40 mm como máximo. Radios del detalle 13B-2: R25 en el hueco y R15 en las esquinas de la brida.')}
          <Fila3D id="jfr" escena={escenaJuntaFlex({ kind: 'rect', A: A ?? 0, B: B ?? 0, M: M ?? undefined, N: N ?? undefined })} />
          <FilasBrida pre="jfrb" pedirDucto est0="no" tipo0="rectangular" />
    </Hoja>
  );
}
export function JuntaFlexEstCirc() {
  const [di, setDi] = usePS('jfc.di', ''), [db, setDb] = usePS('jfc.db', ''), [n, setN] = usePS('jfc.n', '');
  return (
    <Hoja titulo="JUNTA FLEXIBLE CIRCULAR ESTANCA (DET. 13C-1 A 13C-3)">
      {fotoJ(fotoImg('jf-13c', 'Det. 13C-1, 13C-2 y 13C-3', '96%'))}
      <Row label="ØDi · diámetro interior (según equipo)" color={C.in} unit="mm"><input value={di} onChange={e => setDi(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="ØDb · circunferencia de taladros (según equipo)" color={C.in} unit="mm"><input value={db} onChange={e => setDb(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="n · nº de taladros (según equipo)" color={C.in} unit="ud"><input value={n} onChange={e => setN(e.target.value)} inputMode="numeric" style={field} /></Row>
      <Fila3D id="jfec" escena={escenaJuntaFlex({ kind: 'circ', Di: num(di) ?? 0, Db: num(db) ?? undefined, n: num(n) ?? undefined }, true)} />
      <FilasBrida pre="jfecb" pedirDucto est0="si" tipo0="circular" />
      {tablaMat(cabMat, matRows(MAT_13E.filter(x => x.id === 10)))}
      {notaJ('Notas: ver el plano del proveedor para la información no mostrada. Valores: tabla 13E-2 (según equipo). Contrabrida montada sobre el conducto: hoja 7A. Materiales: tabla 13E-1. (1) Longitud de instalación 150 mm, salvo indicación en contrario. Los tornillos se suministran con el equipo; no hace falta junta (gasket). Atornillada al equipo con policloropreno (detalle 13C-3).')}
    </Hoja>
  );
}
export function JuntaFlexEstRect() {
  const [a, setA] = usePS('jfr.a', ''), [b, setB] = usePS('jfr.b', ''), [m, setM] = usePS('jfr.m', ''), [nn, setNn] = usePS('jfr.n', '');
  return (
    <Hoja titulo="JUNTA FLEXIBLE RECTANGULAR ESTANCA (DET. 13D-1 A 13D-3)">
      {fotoJ(fotoImg('jf-13d', 'Det. 13D-1, 13D-2 y 13D-3', '90%'))}
      <Row label="A · ancho del hueco (según equipo)" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="B · alto del hueco (según equipo)" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="M · ancho de la brida (según equipo)" color={C.in} unit="mm"><input value={m} onChange={e => setM(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="N · alto de la brida (según equipo)" color={C.in} unit="mm"><input value={nn} onChange={e => setNn(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Fila3D id="jfer" escena={escenaJuntaFlex({ kind: 'rect', A: num(a) ?? 0, B: num(b) ?? 0, M: num(m) ?? undefined, N: num(nn) ?? undefined }, true)} />
      <FilasBrida pre="jferb" pedirDucto est0="si" tipo0="rectangular" />
      {tablaMat(cabMat, matRows(MAT_13E.filter(x => x.id === 10)))}
      {notaJ('Notas: ver el plano del proveedor para la información no mostrada. Valores: tabla 13E-2 (según equipo). Contrabrida montada sobre el conducto: hoja 7A. Materiales: tabla 13E-1. (1) Longitud de instalación 150 mm, salvo indicación en contrario. Los tornillos se suministran con el equipo; no hace falta junta (gasket).')}
    </Hoja>
  );
}
export function MaterialesJuntasFlex() {
  const [di] = usePS('jfc.di', ''), [db] = usePS('jfc.db', ''), [n] = usePS('jfc.n', '');
  const vals: [string, string][] = [['ØDi', 'Según equipo'], ['ØDb', 'Según equipo'], ['A × B', 'Según equipo'], ['M × N', 'Según equipo'], ['F', 'Según equipo'], ['Ød', 'Según equipo'], ['n', 'Según equipo'], ['G', 'Valor mínimo: ver tabla 7A-1']];
  return (
    <Hoja titulo="JUNTAS FLEXIBLES: MATERIALES Y VALORES (TABLAS 13E-1 Y 13E-2)">
      <Fila3D id="jfm" escena={escenaJuntaFlex({ kind: 'circ', Di: num(di) ?? 200, Db: num(db) ?? undefined, n: num(n) ?? undefined })} />
      {tablaMat(cabMat, matRows(MAT_13E))}
      {tablaMat(['VALOR (TABLA 13E-2)', 'DATO'], vals)}
      {notaJ('Notas: (1) Solo en zonas de aluminio. (2) Los remaches se separan 40 mm como máximo, asegurando la fijación de la fibra de vidrio a la brida para evitar fugas de aire. (3) En zonas a la intemperie se usará acero inoxidable AISI 316. En la tabla 13E-1 los COPIC marcados «Según equipo» dependen del equipo al que se conecta la junta.')}
    </Hoja>
  );
}

// ---- Tapas de acceso ----
export function TapaEstancaAcero() {
  const [a, setA] = useDa('tpe.a', ''), [b, setB] = useDb('tpe.b', '');
  return (
    <Hoja titulo="TAPAS DE ACCESO ESTANCAS PARA CONDUCTOS DE ACERO (DET. 14A-1 Y 14A-2, TABLA 14C-2)">
      {fotoJ(fotoImg('tapa-14a', 'Det. 14A-1 y 14A-2', '96%'))}
      <Row label="A · dimensión de corte" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Row label="B · dimensión de corte" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
      <Fila3D id="tpa" escena={escenaTapaEstanca({ forma: 'rect', A: num(a) ?? 0, B: num(b) ?? 0, esp: 3 })} />
      {tablaMat(cabMat, matRows(MAT_14C2))}
      {notaJ('Se usan solo en conductos de acero de hasta 3 mm de espesor. Materiales: tabla 14C-2; los materiales serán los del conducto donde se instala la tapa. Para el aislamiento térmico, ver hoja 16C. (2) Solo para productos con protección contra incendios y tapas de acceso a sobrecalentadores y precalentadores. Los bordes se rebajan para eliminar cantos vivos. Agujeros M10 roscados.')}
    </Hoja>
  );
}
export function TapaEstancaEstructural() {
  const [tipo, setTipo] = usePS<'rect' | 'circ'>('tpe.tipo', 'rect'), [a, setA] = useDa('tpe.a', ''), [b, setB] = useDb('tpe.b', ''), [d, setD] = useDn('tpe.d', '');
  const A = num(a), B = num(b), R = radioTapaEstanca(A ?? 0, B ?? 0);
  return (
    <Hoja titulo="TAPAS DE ACCESO ESTANCAS PARA CONDUCTOS ESTRUCTURALES Y PLENUMS (DET. 14B-1 A 14B-3, TABLAS 14C-1 Y 14C-3)">
      {fotoJ(fotoImg('tapa-14b', 'Det. 14B-1, 14B-2 y 14B-3', '96%'))}
      <Row label="Tipo de tapa" color={C.in} unit=""><select value={tipo} onChange={e => setTipo(e.target.value as 'rect' | 'circ')} style={selJ}><option value="rect">Rectangular (14B-1)</option><option value="circ">Circular (14B-2)</option></select></Row>
      {tipo === 'rect' ? <>
        <Row label="A · dimensión de corte" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
        <Row label="B · dimensión de corte" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
        <Row label="R = 1/8 de la dimensión menor (mínimo 50 mm)" color={C.out} unit="mm" bold>{R != null ? fmt(R, 1) : ''}</Row>
      </> : <Row label="ØD1 · dimensión de corte" color={C.in} unit="mm"><input value={d} onChange={e => setD(e.target.value)} inputMode="decimal" style={field} /></Row>}
      <Row label="Taladros Ø12: separación máxima" color={C.mid} unit="mm">{TAPA_SEP_TALADROS}</Row>
      <Row label="n · nº de taladros" color={C.mid} unit="">Según la tabla de taladros de bridas (hoja 6)</Row>
      <Fila3D id="tpb" escena={escenaTapaEstanca({ forma: tipo, A: A ?? 0, B: B ?? 0, D: num(d) ?? 0, esp: 8 })} />
      {tablaMat(cabMat, matRows(MAT_14C3))}
      {notaJ('Para las tapas rectangulares habrá un taladro en cada intersección de la línea de posición recta y radial; los taladros intermedios se colocan simétricos, separados 50 mm iguales, compensando el resto reduciendo el hueco o huecos de la línea media (como en las bridas rectangulares, hoja 6F). Valores: tabla 14C-1; aislamiento: tabla 16C. (1) La tapa tendrá el mismo espesor y material que el plenum o conducto estructural. (2) Solo para productos con protección contra incendios y tapas de acceso a sobrecalentadores y precalentadores.')}
    </Hoja>
  );
}
export function TapaRapida() {
  const [nds, setNd] = useDn('tpr.nd', String(TAPA_RAPIDA_ND[0])), r = tapaRapida(Number(nds));
  return (
    <Hoja titulo="TAPAS DE ACCESO RÁPIDO NO ESTANCAS PARA CONDUCTOS (DET. 14D-1 A 14D-5, TABLAS 14E-1 Y 14E-2)">
      {fotoJ(fotoImg('tapa-14d', 'Det. 14D-1 a 14D-5', '90%'))}
      <Row label="Dimensión nominal de la tapa (ØDN)" color={C.in} unit="mm"><select value={nds} onChange={e => setNd(e.target.value)} style={selJ}>{TAPA_RAPIDA_ND.map(x => <option key={x} value={x}>{x}</option>)}</select></Row>
      <Row label="A · dimensión de la tapa (det. 14D-4)" color={C.out} unit="mm" bold>{r ? String(r.A) : ''}</Row>
      <Row label="B · dimensión de la tapa (det. 14D-4)" color={C.out} unit="mm" bold>{r ? String(r.B) : ''}</Row>
      <Row label="C · ØC, círculo de pernos (det. 14D-5)" color={C.out} unit="mm" bold>{r ? String(r.C) : ''}</Row>
      <Row label="N · nº de pernos × paso angular" color={C.out} unit="" bold>{r ? `${r.N} × ${r.ang}°` : ''}</Row>
      <Fila3D id="tpr" escena={r ? escenaTapaRapida({ A: r.A, B: r.B, C: r.C, N: r.N }) : null} />
      {tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN'], MAT_14E1.map(x => [x.id, x.copic, x.desc]))}
      {notaJ('Los ID 1 y 6 serán del material del conducto donde se instala la tapa. Valores: tabla 14E-2; el valor «X» del detalle 14D-2 se toma de la misma tabla. El extremo del perno se remacha (martillado) y el borde del brocal se rectifica en la zona de la junta de la tapa.')}
    </Hoja>
  );
}

// ---- Tapas de inspección ----
export function InspeccionRD21() {
  return (
    <Hoja titulo="TAPA DE INSPECCIÓN «RD 21 CON SKK» (DET. 27A-1 Y 27A-2, TABLA 27A-1)">
      {fotoJ(fotoImg('ins-27a', 'Det. 27A-1 y 27A-2', '44%'))}
      <Row label="Corte oval necesario (1): ancho × largo" color={C.out} unit="mm" bold>106 × 206</Row>
      <Row label="Dimensiones exteriores de la tapa: ancho × largo" color={C.out} unit="mm" bold>120 × 220</Row>
      <Row label="① COPIC · tapa de inspección «RD 21 con SKK», acero galvanizado (200×100)" color={C.out} unit="" bold>{TAPA_INSP.rd21.copic}</Row>
      <Fila3D id="i27a" escena={escenaTapaInspeccion({ cutW: 206, cutH: 106, extW: 220, extH: 120, nombre: 'Tapa RD 21 con SKK' })} />
      {notaJ('Notas: 1.– La tapa de inspección será del mismo material que el conducto en el que se monta. 2.– Para la instalación y los detalles no mostrados, ver la información del fabricante (sistema «METU»). (1) Dimensión del corte oval necesario para montar la tapa. 3.– El elemento comercial se aplica como se indica en el documento VFI. Uso en conductos no estancos y sin aislar (ver 14F y 14J).')}
    </Hoja>
  );
}
export function InspeccionIRD() {
  return (
    <Hoja titulo="TAPA DE INSPECCIÓN AISLADA «IRD 21-2» (DET. 27B-1 Y 27B-2, TABLA 27B-1)">
      {fotoJ(fotoImg('ins-27b', 'Det. 27B-1 y 27B-2', '44%'))}
      <Row label="Corte oval necesario (1): ancho × largo" color={C.out} unit="mm" bold>100 × 200</Row>
      <Row label="Dimensión intermedia: ancho × largo" color={C.mid} unit="mm">120 × 220</Row>
      <Row label="Dimensiones exteriores de la tapa: ancho × largo" color={C.out} unit="mm" bold>280 × 380</Row>
      <Row label="① COPIC · tapa de inspección aislada «IRD 21-2», acero galvanizado (200×100)" color={C.out} unit="" bold>{TAPA_INSP.ird21.copic}</Row>
      <Fila3D id="i27b" escena={escenaTapaInspeccion({ cutW: 200, cutH: 100, extW: 380, extH: 280, aislada: true, nombre: 'Tapa aislada IRD 21-2' })} />
      {notaJ('Notas: 1.– La tapa «IRD 21-2» se usa en conductos con aislamiento térmico de 20–30 mm de espesor. 2.– Será del mismo material que el conducto. 3.– Para la instalación y los detalles no mostrados, ver la información del fabricante. 4.– Para el aislamiento térmico, ver hoja 16A. (1) Dimensión del corte oval necesario para montar la tapa. 5.– El elemento comercial se aplica como se indica en el documento VFI. El espacio necesario para el montaje en el conducto corresponde a la dimensión de la bandeja (ver 14J).')}
    </Hoja>
  );
}
export function InspeccionIRRD() {
  const [nd, setNd] = usePS('irr.nd', TAPA_IRRD[0][0]), r = tapaIRRD(nd);
  return (
    <Hoja titulo="TAPA DE INSPECCIÓN AISLADA «IRRD-3PL» PARA CONDUCTOS CIRCULARES (DET. 27C-1 Y 27C-2, TABLAS 27C-1 Y 27C-2)">
      {fotoJ(fotoImg('ins-27c', 'Det. 27C-1 y 27C-2', '44%'))}
      <Row label="ØND · diámetro nominal del conducto" color={C.in} unit="mm"><select value={nd} onChange={e => setNd(e.target.value)} style={selJ}>{TAPA_IRRD.map(x => <option key={x[0]} value={x[0]}>{x[0]}</option>)}</select></Row>
      <Row label="A · dimensión de corte (1)" color={C.out} unit="mm" bold>{r ? String(r.A) : ''}</Row>
      <Row label="B · dimensión de corte (1)" color={C.out} unit="mm" bold>{r ? String(r.B) : ''}</Row>
      <Row label="C" color={C.out} unit="mm" bold>{r ? String(r.C) : ''}</Row>
      <Row label="D" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
      <Row label="① COPIC · tapa «IRRD-3PL», acero galvanizado (tabla 27C-2)" color={C.out} unit="" bold>{r?.copic ?? ''}</Row>
      <Fila3D id="i27c" escena={r ? escenaTapaInspeccion({ cutW: r.A, cutH: r.B, extW: r.C, extH: r.D, aislada: true, nombre: 'Tapa aislada IRRD-3PL' }) : null} />
      {notaJ('Notas: 1.– La tapa será del mismo material que el conducto. 2.– Para la instalación y los detalles no mostrados de las tapas «IRRD-3PL con SKK», ver la información del fabricante (sistema «METU»). 3.– Se usa en conductos circulares con aislamiento térmico y también sin aislar. 4.– Cuando se monta en un conducto con aislamiento térmico, el aislamiento se corta según los detalles de la hoja 16B. (1) Dimensión del corte oval necesario para montar la tapa. 5.– El elemento comercial se aplica como se indica en el documento VFI. En la tabla 27C-1 de la hoja figura el COPIC 22759A33, que coincide con el de la fila 315/350 de la tabla 27C-2.')}
    </Hoja>
  );
}
export function InspeccionMontaje() {
  return (
    <Hoja titulo="MONTAJE DE LAS TAPAS DE INSPECCIÓN Y LIMPIEZA (HOJAS 14J Y 14K)">
      <Fila3D id="i14j" escena={escenaTapaInspeccion({ cutW: 206, cutH: 106, extW: 220, extH: 120, nombre: 'Tapa de inspección RD 21 con SKK' })} />
      {fotoJ(<>{fotoImg('ins-14j1', 'Fig. 14J-1', '58%')}{fotoImg('ins-14j2', 'Fig. 14J-2', '36%')}</>)}
      {notaJ('Hoja 14J. Tapas de inspección para conductos rectangulares y ovalados no estancos. La tapa «RD 21 con SKK» (hoja 14F) se usa en conductos sin aislar; para su montaje se tendrá en cuenta la distancia de montaje de la fig. 14J-1 (hueco de anchura mínima, con 15 mm y 35 mm mínimos). La tapa aislada «IRD 21-2» (hoja 14G) se usa en conductos con aislamiento térmico; el espacio necesario para el montaje en el conducto corresponde a la dimensión de la bandeja (fig. 14J-2).')}
      {fotoJ(fotoImg('ins-14k', 'Fig. 14K-2', '60%'))}
      {notaJ('Hoja 14K. Tapas de inspección para conductos circulares no estancos. La tapa aislada «IRRD-3PL con SKK» (hoja 14H) se usa en conductos circulares con aislamiento térmico y también sin aislar (ambos casos).')}
    </Hoja>
  );
}
