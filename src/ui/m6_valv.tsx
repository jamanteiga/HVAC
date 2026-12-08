import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { FotoCotas, COTAS } from './FotoCotas';
import { VALVULA_MAR, VALVULA_ND, valvulaMariposa, CODO_VALVULA, PERNO_24D, TUERCA_24D, ARANDELA_24D, TORNILLO_APOYO_24D, PLACA_AC_24D, PLACA_AL_24D } from '../engine/components';
import { escenaValvula, escenaCodoValvula } from '../engine/escena3d';
import { Ampliable, C, Fila3D, Row, fmt, fotoImg, fotoJ, nd, notaJ, selDN, selJ, tablaMat } from './m6common';
import { useDn } from './dimTrabajo';

// ---- Válvulas de mariposa (hojas 24A–24D) ----
export function ValvulaMariposa() {
  const [ns, setN] = useDn('vmr.nd', '150'), nd = Number(ns), r = valvulaMariposa(nd);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>VÁLVULA DE MARIPOSA: MONTAJE Y VALORES (DET. 24A-1 Y 24A-3, TABLAS 24B-1 Y 24B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<><FotoCotas cfg={COTAS.vm24a1} alt="Det. 24A-1: montaje de la válvula" style={{ flex: '0 1 58%' }} v={r ? { e: `${r.eAc}/${r.eAl}`, e2: `${r.eAc}/${r.eAl}`, C: String(r.C), X: String(r.X), Da: String(r.Da), Db: String(r.Db) } : {}} /><FotoCotas cfg={COTAS.vm24a3} alt="Det. 24A-3: brida" style={{ flex: '0 1 36%' }} v={r ? { S: fmt(r.S, 1), d: String(r.d), n: String(r.n), D1: String(r.D1), D2: String(r.D2) } : {}} /></>)}
          <Row label="ND · diámetro nominal de la válvula" color={C.in} unit="mm">{selDN(ns, setN, VALVULA_ND)}</Row>
          <Row label="ØD1 · circunferencia de taladros" color={C.out} unit="mm" bold>{r ? String(r.D1) : ''}</Row>
          <Row label="ØD2 · diámetro exterior de la brida" color={C.out} unit="mm" bold>{r ? String(r.D2) : ''}</Row>
          <Row label="Ød · diámetro de los taladros" color={C.out} unit="mm" bold>{r ? String(r.d) : ''}</Row>
          <Row label="n · nº de taladros" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          <Row label="S° · paso angular (= 360° / n)" color={C.out} unit="°" bold>{r ? fmt(r.S, 1) : ''}</Row>
          <Row label="e · espesor de brida y contrabrida, acero (ST/AC)" color={C.out} unit="mm" bold>{r ? String(r.eAc) : ''}</Row>
          <Row label="e · espesor de brida y contrabrida, aluminio (AL) (2)" color={C.out} unit="mm" bold>{r ? String(r.eAl) : ''}</Row>
          <Row label="C" color={C.out} unit="mm" bold>{r ? String(r.C) : ''}</Row>
          <Row label="X" color={C.out} unit="mm" bold>{r ? String(r.X) : ''}</Row>
          <Row label="Da · dimensión interior mínima del conducto (3)" color={C.out} unit="mm" bold>{r ? String(r.Da) : ''}</Row>
          <Row label="Db · dimensión exterior máxima admisible del conducto (3)" color={C.out} unit="mm" bold>{r ? String(r.Db) : ''}</Row>
          <Row label="② Tornillos, columna «acero–acero» (24B-2)" color={C.mid} unit="">{r ? `${r.n} × ${r.tornAcAcMed} · ${r.tornAcAc}` : ''}</Row>
          <Row label="② Tornillos, columna «acero» (24B-2)" color={C.mid} unit="">{r ? `${r.n} × ${r.tornAcMed} · ${r.tornAc}` : ''}</Row>
          <Row label="② Tuercas hexagonales galvanizadas" color={C.mid} unit="">{r ? `${r.nTuercas} × ${r.rosca} · ${r.tuerca}` : ''}</Row>
          <Row label="③ Arandela plana (DIN 125 A)" color={C.mid} unit="">{r ? `${r.rosca} · ${r.arandela}` : ''}</Row>
          <Row label="⑤ Placa de brida: acero / aluminio" color={C.mid} unit="">{r ? `${r.eAc} mm · ${r.placaAc}  /  ${r.eAl} mm · ${r.placaAl}` : ''}</Row>
          {notaJ('Notas: 1.– Para detalles de penetración ver hoja 3A. 2.– Valores: tablas 24B-1. 3.– Materiales: tabla 24D-1. 4.– Cuando sea necesario, el actuador de la válvula tendrá transmisión remota. 5.– El detalle 24A-2 se usará como alternativa al 24A-1 para válvulas hasta ND150. (1) Materiales de brida y contrabrida. (2) Solo para aluminio. (3) Da y Db son la dimensión interior mínima y la exterior máxima admisible del conducto. Selección de materiales: tabla 24B-2 (la columna de tornillos «acero–acero» y la de «acero» se transcriben como en el plano). Cantidad de tuercas = 2·n.')}
          <Fila3D id="vmr" escena={r ? escenaValvula({ nd, D1: r.D1, D2: r.D2, d: r.d, n: r.n, e: r.eAc, C: r.C }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function CodoValvula() {
  const [ks, setK] = usePS('vmc.k', '0'), k = CODO_VALVULA[Math.min(Number(ks) || 0, CODO_VALVULA.length - 1)];
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>VÁLVULA DE MARIPOSA CON CODO SOLDADO (DET. 24A-2, TABLAS 24C-1 Y 24C-2)</th></tr></thead>
        <tbody>
          {fotoJ(fotoImg('vm24a2', 'Det. 24A-2', '48%'))}
          <Row label="Diámetro nominal del spool" color={C.in} unit="mm"><select value={String(Math.min(Number(ks) || 0, CODO_VALVULA.length - 1))} onChange={e => setK(e.target.value)} style={selJ}>{CODO_VALVULA.map((x, i) => <option key={i} value={i}>{x[0]}</option>)}</select></Row>
          <Row label="ØExt · diámetro exterior" color={C.out} unit="mm" bold>{fmt(k[1], 1)}</Row>
          <Row label="Espesor" color={C.out} unit="mm" bold>{fmt(k[2], 2)}</Row>
          <Row label="R · radio" color={C.out} unit="mm" bold>{fmt(k[3], 1)}</Row>
          <Row label="④ Material · codo de 90° de radio corto (ANSI B16.28, ASTM A234)" color={C.out} unit="" bold>{null}</Row>
          {notaJ('El detalle 24A-2 se usa como alternativa al 24A-1 para válvulas de hasta ND150. (1) El codo será de chapa de acero de 6 mm fabricada cuando el diámetro exterior no figure en la tabla (en el plano se cita «tabla 24D-2»; se entiende la 24C-2). Penetración de acero y cubierta o mamparo según hoja 3A.')}
          <Fila3D id="vmc" escena={escenaCodoValvula({ ext: k[1], e: k[2], R: k[3] })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function MaterialesValvulas() {
  const metr = (o: Record<string, string>) => Object.entries(o).map(([c, m]) => [c, m]);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MATERIALES DE LAS VÁLVULAS DE MARIPOSA (TABLAS 24C-1 Y 24D-1)</th></tr></thead>
        <tbody>
          <Fila3D id="vmm" escena={escenaValvula({ nd: VALVULA_MAR[0][0], D1: VALVULA_MAR[0][1], D2: VALVULA_MAR[0][2], d: VALVULA_MAR[0][3], n: VALVULA_MAR[0][11], e: VALVULA_MAR[0][5], C: VALVULA_MAR[0][7] })} />
          {tablaMat(['ID', 'DESCRIPCIÓN'], [[1, 'Tornillo roscado de acero galvanizado, DIN 976 forma B, DIN 267-5.6'], [2, 'Tuerca hexagonal de acero galvanizado, DIN 934, DIN 267-5'], [3, 'Arandela plana de acero galvanizado, DIN 125 forma A'], [4, 'Codo de 90° de radio corto soldable, ANSI B16.28, ASTM A234 / chapa de acero de 6 mm (1)'], [5, 'Placa de acero / placa de aluminio'], [6, 'Tornillo en el soporte del cojinete, acero galvanizado']])}
          {tablaMat(['① TORNILLO ROSCADO · COPIC', 'MEDIDA'], metr(PERNO_24D))}
          {tablaMat(['② TUERCA HEXAGONAL · COPIC', 'ROSCA'], metr(TUERCA_24D))}
          {tablaMat(['③ ARANDELA PLANA · COPIC', 'ROSCA'], Object.entries(ARANDELA_24D).map(([m, c]) => [c, m]))}
          {tablaMat(['⑥ TORNILLO EN EL SOPORTE DEL COJINETE · COPIC', 'MEDIDA'], TORNILLO_APOYO_24D)}
          {tablaMat(['⑤ PLACA DE ACERO · COPIC', 'ESPESOR (mm)'], PLACA_AC_24D)}
          {tablaMat(['⑤ PLACA DE ALUMINIO · COPIC', 'ESPESOR (mm)'], PLACA_AL_24D)}
          {notaJ('(1) El codo será de chapa de acero cuando el diámetro exterior no figure en la tabla de codos (24C-2). Para la selección de materiales según el diámetro de la válvula, ver tabla 24B-2 (apartado «Válvula de mariposa: montaje y valores»).')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

