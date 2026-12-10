import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { FotoCotas, COTAS } from './FotoCotas';
import { REJ_AVR_MODELOS, rejillaAVR, velocidadCirc, avrParaCaudal, KOOLAIR_21SVC, koolairSeleccion, difusorNoComercial, DIFUSOR_NOM, MAT_12D, terminalRejilla, cajaSuministro, MAT_15J, REJ_SUM_NOM, REJ_EXT_NOM, bellmouthCircular, bellmouthRectangular, chapa1A1, terminalCircular, terminalRectangular, terminalComercial, type TermCom, mallaRectangular, mallaCircular, MALLA_MAT_INT, MALLA_MAT_EXT } from '../engine/components';
import { escenaKoolair, escenaDifusor, escenaRejilla, escenaBellCirc, escenaBellRect, escenaTerminalCircular, escenaTerminalRect, escenaTermILKNF, escenaTermILRNU, escenaTermESNU, escenaMallaRect, escenaMallaCircular, escenaGS23 } from '../engine/escena3d';
import { FilasVelTerminal, CRIT_DIF, CRIT_EXT, Ampliable, C, Fila3D, Row, cell, fmt, fotoJ, notaJ, selDN, selJ } from './m6common';
import { useDn } from './dimTrabajo';

export function MallaCircular() {
  const [As, setA] = usePS('mlc.a', '300'), [amb, setAmb] = usePS<'int' | 'ext'>('mlc.amb', 'int');
  const A = parseNum(As), r = A != null ? mallaCircular(A) : null, mat = amb === 'int' ? MALLA_MAT_INT : MALLA_MAT_EXT;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MALLA METÁLICA CIRCULAR NO COMERCIAL (DET. 8A-1 Y 8A-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.mallacirc} alt="Malla metálica circular no comercial (det. 8A-1 y 8A-2)" style={{ flex: '0 1 36%' }} v={{ A: A != null ? String(A) : null, n: r ? String(r.n) : null }} />)}
          <Row label="ØA · diámetro del hueco (según hojas 8C y 9A, plano de disposición)" color={C.in} unit="mm"><input value={As} onChange={e => setA(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="Ambiente" color={C.in} unit=""><select value={amb} onChange={e => setAmb(e.target.value as 'int' | 'ext')} style={selJ}><option value="int">Espacios interiores (tabla 8A-1)</option><option value="ext">Exterior o húmedo (tabla 8A-2)</option></select></Row>
          <Row label="ØA + 30 · círculo de taladros" color={C.mid} unit="mm">{r ? fmt(r.Dp, 1) : ''}</Row>
          <Row label="n · nº de taladros Ø7 = (ØA + 30)·π / 150, por exceso (mín. 3)" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          <Row label="Paso real entre taladros" color={C.mid} unit="mm">{r ? fmt(r.paso, 1) : ''}</Row>
          <Row label="Diámetro exterior del marco (ØA + 2·30)" color={C.mid} unit="mm">{r ? fmt(r.De, 1) : ''}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', amb === 'int' ? 'MATERIAL PARA ESPACIOS INTERIORES (TABLA 8A-1)' : 'MATERIAL PARA EXTERIOR O ESPACIOS HÚMEDOS (TABLA 8A-2)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{mat.map(m => <tr key={m.id}><td style={cell}>{m.id}</td><td style={cell}>{m.desc}{m.nota ? ` (${m.nota})` : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          {notaJ('Notas: 1.– Para el montaje, ver hojas 8C y 8E. (1) Relación de área libre = 0,88. (2) Donde se requiera, «n» y el diámetro de los taladros serán conformes a la plantilla del equipo. (3) Solo en el caso de aluminio. El recorte de la malla admite un ángulo máximo de 120° (según el detalle 8A-1). Marco en U de 30 mm de ala, chapa de 1,5 mm y malla de 4 mm.')}
          <Fila3D id="mlc" escena={r && A != null ? escenaMallaCircular({ A, n: r.n }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export const MAT_TERMINAL = <tr><td colSpan={3} style={{ padding: 0 }}>
  <table style={{ borderCollapse: 'collapse', width: '100%' }}>
    <thead><tr>{['ID', 'MATERIAL (TABLA 9B-1)'].map(h => <th key={h} style={{ border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: C.head, color: '#111', fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
    <tbody><tr>{['1', 'Ver tabla 1A-1', 'Chapa de acero galvanizado'].map(t => <td key={t} style={{ border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' }}>{t}</td>)}</tr></tbody>
  </table>
</td></tr>;


export function TerminalCircular() {
  const [dns, setDn] = useDn('tmc.dn', '200'), [ds, setD] = usePS('tmc.d', ''), [est, setEst] = usePS<boolean>('tmc.est', false);
  const DN = parseNum(dns), D = parseNum(ds), r = DN != null ? terminalCircular(DN, D ?? undefined) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TERMINAL CIRCULAR TIPO «JA» (DET. 9A-1, TABLA 9A-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.termcirc} alt="Terminal circular tipo JA (det. 9A-1)" style={{ flex: '0 1 72%' }} v={{ D: r ? String(r.D) : null, A: r ? String(r.A) : null, L: r ? String(r.L) : null, n: r ? String(r.n) : null, x: r ? fmt(r.x, 1) : null }} />)}
          <Row label="ØDN · diámetro nominal del conducto" color={C.in} unit="mm"><input value={dns} onChange={e => setDn(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="ØD · diámetro del ducto (boca del terminal); vacío = ØDN" color={C.in} unit="mm"><input value={ds} placeholder={dns} onChange={e => setD(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="ØA · diámetro de la base = 1,5·ØDN (por exceso)" color={C.out} unit="mm" bold>{r ? String(r.A) : ''}</Row>
          <Row label="L · altura = 1,5·ØDN (por exceso)" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="n · nº de taladros Ø7 = (ØA + 30)·π / 150, por exceso y par (tabla 9A-1)" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          <Row label="x° · semiángulo del cono = atan((ØA − ØD) / 2L)" color={C.mid} unit="°">{r ? fmt(r.x, 1) : ''}</Row>
          <Row label="Diámetro exterior de la brida (ØA + 2·30)" color={C.mid} unit="mm">{r ? fmt(r.De, 1) : ''}</Row>
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          {MAT_BELL(DN, est, setEst)}
          <FilasVelTerminal k="tmc.vel" def={CRIT_DIF} area={DN != null ? Math.PI * ((DN) / 1000) ** 2 / 4 : null} etiqueta="conducto ØDN" />
          {notaJ('Notas: ØA se calculará según la velocidad del aire; los valores usuales son los de la tabla 9A-1. Terminal alternativo al tipo «ILKNF 100» (det. 21A-1). Malla circular comercial: hoja 8A; montaje de la malla: det. 8E-1. Brida con taladros Ø7 a 15 mm del borde. Número de taladros «n»: la fórmula de la tabla 9A-1 no figura en la imagen; se aplica la de la malla 8A, por exceso y llevada al par.')}
          <Fila3D id="tmc" escena={r ? escenaTerminalCircular({ A: r.A, D: r.D, L: r.L, n: r.n }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function TerminalRectangular() {
  const [as, setA] = usePS('tmr.a', '400'), [bs, setB] = usePS('tmr.b', '300'), [estR, setEstR] = usePS<boolean>('tmr.est', false);
  const A = parseNum(as), B = parseNum(bs), r = A != null && B != null ? terminalRectangular(A, B) : null;
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  const v = { A: A != null ? String(A) : null, B: B != null ? String(B) : null, C: r ? String(r.C) : null, D: r ? String(r.D) : null, L: r ? String(r.L) : null, n: r ? String(r.n) : null, x: r ? fmt(r.xa, 1) : null, AB: A != null && B != null ? `${A} × ${B}` : null, CD: r ? `${r.C} × ${r.D}` : null };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TERMINAL RECTANGULAR TIPO «JA» (DET. 9B-1 Y 9B-2, TABLA 9B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.termrect1} alt="Terminal rectangular tipo JA (det. 9B-1)" style={{ flex: '0 1 44%' }} v={v} />)}
          {fotoJ(<FotoCotas cfg={COTAS.termrect2} alt="Terminal rectangular tipo JA (det. 9B-2)" style={{ flex: '0 1 30%' }} v={v} />)}
          <Row label="A · dimensión interior del conducto (A ≥ B)" color={C.in} unit="mm">{inp(as, setA)}</Row>
          <Row label="B · dimensión interior del conducto" color={C.in} unit="mm">{inp(bs, setB)}</Row>
          <Row label="C = 1,23·A (por exceso)" color={C.out} unit="mm" bold>{r ? String(r.C) : ''}</Row>
          <Row label="D = 1,23·B (por exceso)" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label="ØDN equivalente (Huebscher) = 1,3·(A·B)^0,625 / (A + B)^0,25" color={C.mid} unit="mm">{r ? fmt(r.DNeq, 1) : ''}</Row>
          <Row label="L · altura = 1,5·ØDN equivalente (por exceso)" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="x° · semiángulo del cono en A y en B" color={C.mid} unit="°">{r ? `${fmt(r.xa, 1)} · ${fmt(r.xb, 1)}` : ''}</Row>
          <Row label="Exterior de la brida (C + 60) × (D + 60)" color={C.mid} unit="mm">{r ? `${r.E} × ${r.F}` : ''}</Row>
          <Row label="Taladros por lado (horizontal · vertical), hoja 6P" color={C.mid} unit="">{r ? `${r.nM} · ${r.nN}` : ''}</Row>
          <Row label="n · nº total de taladros Ø7 = 2·(nM + nN) − 4" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          {MAT_BELL(A != null && B != null ? Math.max(A, B) : null, estR, setEstR)}
          <FilasVelTerminal k="tmr.vel" def={CRIT_DIF} area={A != null && B != null ? (A / 1000) * (B / 1000) : null} etiqueta="conducto A × B" />
          {notaJ('Notas: A y B se calcularán según la hoja 2C; los valores usuales son los de la tabla 9B-2. Malla rectangular comercial: hoja 8B; montaje de la malla: det. 8E-1. Brida de 30 mm con esquinas R15 y taladros Ø7 a 15 mm del borde. El «DN equivalente» se calcula con la fórmula de Huebscher de la aplicación (el plano no indica el método).')}
          <Fila3D id="tmr" escena={r && A != null && B != null ? escenaTerminalRect({ A, B, C: r.C, D: r.D, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function TerminalComercial({ id, tab, nombre, foto, tabla, desc }: { id: string; tab: TermCom[]; nombre: string; foto: string; tabla: string; desc: string }) {
  const [dns, setDn] = useDn(id + '.dn', String(tab[0].DN)), dn = tab.some(r => String(r.DN) === dns) ? Number(dns) : tab[0].DN, r = terminalComercial(tab, dn)!, conL = r.L > 0;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111', textAlign: 'right' };
  const escena = id === 'tik' ? escenaTermILKNF(r) : id === 'tir' ? escenaTermILRNU(r) : escenaTermESNU(r);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{nombre}</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[foto]} alt={desc} style={{ flex: '0 1 52%' }} v={{ DN: String(r.DN), A: String(r.A), L: conL ? String(r.L) : null, a: String(r.a), e: fmt(r.e, 1) }} />)}
          <Row label="ØDN1 · diámetro nominal del conducto" color={C.in} unit="mm">{selDN(String(dn), setDn, tab.map(x => x.DN))}</Row>
          <Row label="ØA · diámetro exterior del terminal" color={C.out} unit="mm" bold>{String(r.A)}</Row>
          {conL && <Row label="L · altura total" color={C.out} unit="mm" bold>{String(r.L)}</Row>}
          <Row label="a · altura del cuello" color={C.out} unit="mm" bold>{String(r.a)}</Row>
          <Row label="e · espesor de la chapa de acero galvanizado" color={C.out} unit="mm" bold>{fmt(r.e, 1)}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ØDN1', 'ØA', ...(conL ? ['L'] : []), 'a', 'e'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'center' }}>{h}</th>)}</tr></thead>
              <tbody>{tab.map(x => <tr key={x.DN} style={x.DN === dn ? { outline: '2px solid #0b3d91' } : undefined}>{[x.DN, x.A, ...(conL ? [x.L] : []), x.a, fmt(x.e, 1)].map((t, i) => <td key={i} style={{ ...cell, fontWeight: x.DN === dn ? 700 : 400, textAlign: 'center' }}>{t}</td>)}</tr>)}</tbody>
            </table>
          </td></tr>
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'DESCRIPCIÓN (TABLA 21B-4)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody><tr>{['1', 'Ver tabla ' + tabla, desc].map(t => <td key={t} style={{ ...cell, textAlign: 'left' }}>{t}</td>)}</tr></tbody>
            </table>
          </td></tr>
          <FilasVelTerminal k={id + '.vel'} def={id === 'tir' ? CRIT_EXT : CRIT_DIF} area={Math.PI * ((dn) / 1000) ** 2 / 4} etiqueta="conducto ØDN1" />
          {notaJ('Terminal comercial con pantalla de malla metálica. Montaje de la malla según det. 8E-1: tornillo M6×20 (3), tuerca M6 (4) y arandela M6 (7) de la tabla 8A-1.')}
          <Fila3D id={id} escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export const MAT_BELL = (dim: number | null, estanco: boolean, setEst: (b: boolean) => void) => {
  const c = dim != null ? chapa1A1(dim, estanco) : null;
  return (<>
    <Row label="Conducto estanco al agua (tabla 1A-1)" color={C.in} unit=""><select value={estanco ? 's' : 'n'} onChange={e => setEst(e.target.value === 's')} style={selJ}><option value="n">No estanco</option><option value="s">Estanco</option></select></Row>
    <Row label="① Material · chapa de acero galvanizado (tabla 1A-1, según el diámetro o la dimensión mayor)" color={C.out} unit="" bold>{null}</Row>
    <Row label="e · espesor de chapa según tabla 1A-1" color={C.out} unit="mm" bold>{c ? fmt(c.e, 1) : ''}</Row>
  </>);
};


export function BellmouthCircular() {
  const [dns, setDn] = useDn('blc.dn', '200'), [est, setEst] = usePS<boolean>('blc.est', false);
  const DN = parseNum(dns), r = DN != null ? bellmouthCircular(DN) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TERMINAL BELLMOUTH CIRCULAR (DET. 10A-1, TABLA 10A-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.bellcirc} alt="Terminal bellmouth circular (hoja 10A)" style={{ flex: '0 1 78%' }} v={{ D: DN != null ? String(DN) : null, A: r ? fmt(r.A, 1) : null, R: r ? fmt(r.R, 1) : null, n: r ? String(r.n) : null }} />)}
          <Row label="ØDN · diámetro nominal del conducto (= ØD del dibujo)" color={C.in} unit="mm"><input value={dns} onChange={e => setDn(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="R · radio de la embocadura (R / D = 0,125)" color={C.mid} unit="mm">{r ? fmt(r.R, 2) : ''}</Row>
          <Row label="ØA · diámetro del terminal = ØDN + 2R" color={C.out} unit="mm" bold>{r ? fmt(r.A, 2) : ''}</Row>
          <Row label="n · nº de taladros Ø7 = ((ØA + 20)·3,14 / 60) / 2, por exceso" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          <Row label="Diámetro exterior de la pestaña (ØA + 2·30)" color={C.mid} unit="mm">{r ? fmt(r.De, 1) : ''}</Row>
          {MAT_BELL(DN, est, setEst)}
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          <FilasVelTerminal k="blc.vel" def={CRIT_EXT} area={DN != null ? Math.PI * ((DN) / 1000) ** 2 / 4 : null} etiqueta="conducto ØDN" />
          {notaJ('Notas: terminal alternativo al tipo «ILRNU» (det. 21A-2) cuando no hay alternativa comercial. Malla circular comercial: hoja 8A; montaje de la malla: det. 8E-1. Material: chapa de acero galvanizado (tabla 10B-1). Prevalece el espesor de la tabla 1A-1 (según el diámetro) sobre la cota de 1,5 mm del dibujo; en el 3D la chapa se dibuja sin espesor. Fórmula de «n» según la tabla 10A-2 (rotulada por error 10A-1 en el plano); los taladros se dibujan a 15 mm del borde (círculo ØA + 30).')}
          <Fila3D id="blc" escena={r && DN != null ? escenaBellCirc({ D: DN, R: r.R, A: r.A, n: r.n }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function BellmouthRectangular() {
  const [as, setA] = usePS('blr.a', '400'), [bs, setB] = usePS('blr.b', '300'), [est, setEst] = usePS<boolean>('blr.est', false);
  const A = parseNum(as), B = parseNum(bs), r = A != null && B != null ? bellmouthRectangular(A, B) : null;
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  const v = { A: A != null ? String(A) : null, B: B != null ? String(B) : null, C: r ? fmt(r.C, 1) : null, D: r ? fmt(r.D, 1) : null, R: r ? fmt(r.R, 1) : null, n: r ? String(r.n) : null, AB: A != null && B != null ? `${A} × ${B}` : null, CD: r ? `${fmt(r.C, 1)} × ${fmt(r.D, 1)}` : null };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TERMINAL BELLMOUTH RECTANGULAR (DET. 10B-1 Y 10B-2, TABLAS 10A-2 Y 10B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.bellrect1} alt="Terminal bellmouth rectangular (det. 10B-1)" style={{ flex: '0 1 78%' }} v={v} />)}
          {fotoJ(<FotoCotas cfg={COTAS.bellrect2} alt="Terminal bellmouth rectangular (det. 10B-2)" style={{ flex: '0 1 36%' }} v={v} />)}
          <Row label="A · dimensión interior del conducto (A ≥ B)" color={C.in} unit="mm">{inp(as, setA)}</Row>
          <Row label="B · dimensión interior del conducto" color={C.in} unit="mm">{inp(bs, setB)}</Row>
          <Row label="ØDN equivalente (Huebscher)" color={C.mid} unit="mm">{r ? fmt(r.DNeq, 1) : ''}</Row>
          <Row label="R · radio de la embocadura = 0,125·ØDN equivalente (tabla 10A-2)" color={C.mid} unit="mm">{r ? fmt(r.R, 2) : ''}</Row>
          <Row label="C × D = (A + 2R) × (B + 2R)" color={C.out} unit="mm" bold>{r ? `${fmt(r.C, 1)} × ${fmt(r.D, 1)}` : ''}</Row>
          <Row label="Exterior de la pestaña (C + 60) × (D + 60)" color={C.mid} unit="mm">{r ? `${fmt(r.E, 1)} × ${fmt(r.F, 1)}` : ''}</Row>
          <Row label="Taladros por lado (horizontal · vertical), hoja 6P" color={C.mid} unit="">{r ? `${r.nM} · ${r.nN}` : ''}</Row>
          <Row label="n · nº total de taladros Ø7 = 2·(nM + nN) − 4" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          {MAT_BELL(A, est, setEst)}
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          <FilasVelTerminal k="blr.vel" def={CRIT_EXT} area={A != null && B != null ? (A / 1000) * (B / 1000) : null} etiqueta="conducto A × B" />
          {notaJ('Notas: usar solo si no hay alternativa comercial. A y B son las dimensiones interiores del conducto. Malla rectangular comercial: hoja 8B; montaje de la malla: det. 8E-1. Material: chapa de acero galvanizado (tabla 10B-1). El radio R se toma de la tabla 10A-2 (R/D = 0,125, con ØDN = diámetro equivalente). Prevalece el espesor de la tabla 1A-1; en el 3D la chapa se dibuja sin espesor.')}
          <Fila3D id="blr" escena={r && A != null && B != null ? escenaBellRect({ A, B, C: r.C, D: r.D, R: r.R }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function Difusor234() {
  const [nom, setNom] = usePS('d234.n', '300'), [as, setA] = usePS('d234.a', '600'), [bs, setB] = usePS('d234.b', '250'), [qs, setQ] = usePS('d234.q', '');
  const A = parseNum(as), B = parseNum(bs), Q = parseNum(qs), N = DIFUSOR_NOM.includes(Number(nom)) ? Number(nom) : DIFUSOR_NOM[0];
  const r = A != null && B != null ? difusorNoComercial(N, A, B, Q) : null;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  const ok = (b: boolean | null) => b == null ? '' : b ? 'Cumple' : 'NO CUMPLE';
  const v = { A: A != null ? String(A) : null, D: String(N), C: String(N), F: r ? String(r.EF) : null, E: r ? String(r.EF) : null, H: r ? String(r.GH) : null, G: r ? String(r.GH) : null };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DIFUSORES NO COMERCIALES DE 2, 3 Y 4 SALIDAS (DET. 12A-1 Y 12A-2, TABLA 12A-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.dif12a1} alt="Difusor de 2, 3 y 4 salidas (det. 12A-1)" style={{ flex: '0 1 56%' }} v={v} />)}
          {fotoJ(<FotoCotas cfg={COTAS.dif12a2} alt="Difusor de 2, 3 y 4 salidas (det. 12A-2)" style={{ flex: '0 1 50%' }} v={v} />)}
          <Row label="Dimensión nominal (tabla 12A-1)" color={C.in} unit="mm"><select value={String(N)} onChange={e => setNom(e.target.value)} style={selJ}>{DIFUSOR_NOM.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="A · anchura del conducto NWT" color={C.in} unit="mm">{inp(as, setA)}</Row>
          <Row label="B · altura del conducto NWT" color={C.in} unit="mm">{inp(bs, setB)}</Row>
          <Row label="Q · caudal (opcional, para la velocidad)" color={C.in} unit="m³/h">{inp(qs, setQ)}</Row>
          <Row label="C – D · cuello (= dimensión nominal)" color={C.out} unit="mm" bold>{r ? `${r.CD} × ${r.CD}` : ''}</Row>
          <Row label="E – F · tronco de pirámide (= nominal + 75)" color={C.out} unit="mm" bold>{r ? `${r.EF} × ${r.EF}` : ''}</Row>
          <Row label="G – H · marco exterior (= nominal + 144)" color={C.out} unit="mm" bold>{r ? `${r.GH} × ${r.GH}` : ''}</Row>
          <Row label="A / B · relación de aspecto del conducto (A ≤ 3,5·B)" color={C.mid} unit="">{r ? `${fmt(r.rel, 2)} · ${ok(r.okRel)}` : ''}</Row>
          <Row label="Holgura mínima de 25 mm a cada lado del cuello (A ≥ D + 50)" color={C.mid} unit="">{r ? ok(r.okHolg) : ''}</Row>
          <Row label="v · velocidad en el cuello C × D = Q / (C·D) (< 2 m/s)" color={C.out} unit="m/s" bold>{r && r.vCuello != null ? `${fmt(r.vCuello, 2)} · ${ok(r.okVel)}` : ''}</Row>
          <Row label="Velocidad en el conducto A × B (informativa)" color={C.mid} unit="m/s">{r && r.v != null ? fmt(r.v, 2) : ''}</Row>
          <Row label="Longitud mínima del conducto en el tramo del difusor (C + 2·100)" color={C.mid} unit="mm">{r ? String(r.largoMin) : ''}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.filter(m => m.id <= 5).map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.desc}{m.nota === '1' ? ' (1)' : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          <FilasVelTerminal k="d234.vel" def={CRIT_DIF} v={r && r.v != null ? r.v : null} />
          {notaJ('Notas: 1.– Se usarán difusores comerciales LINDAB (hojas 21) siempre que sea posible; si no, estos terminales. 2.– Salvo indicación expresa, se fabricarán acústicos según la hoja 15G. Relación A ≤ 3,5·B y velocidad < 2 m/s (calculada en el cuello). Materiales y montaje: hoja 12D. (1) Material según la hoja 1A. (2) Los remaches serán del material del terminal. Estos elementos no se usarán para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Sin falso techo, la altura de la rejilla o del difusor la fija la altura deseada en ese lugar.')}
          <Fila3D id="d234" escena={r && A != null && B != null ? escenaDifusor({ N, EF: r.EF, GH: r.GH, A, B }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


/** Hoja 12B (impulsión): caja rectangular aislada con rejilla. Solo cuentan los C–D de la tabla 12B-1 (D = lado mayor, C = lado menor); E–F son para conducto circular. */
export function CajaSuministro() {
  const noms = REJ_SUM_NOM, tab = '12B-1';
  const [nom, setNom] = usePS('rjs.n', '300'), [nom2s, setNom2] = usePS('rjs.n2', ''), [bs, setB] = usePS('rjs.b2', ''), [es, setE] = usePS('rjs.e', '1.5'), [qs, setQ] = usePS('rjs.q', '');
  const E = parseNum(es), Q = parseNum(qs), N = noms.includes(Number(nom)) ? Number(nom) : noms[0], N2 = noms.includes(Number(nom2s)) ? Number(nom2s) : N;
  // B vacío = automática: la B mínima (A ≤ 3,5·B y v < 2 m/s), que se recalcula al cambiar la rejilla o el caudal.
  const auto = bs.trim() === '', Bauto = E != null ? cajaSuministro(N, N2, 1, E, Q)?.BminTotal ?? null : null, B = auto ? Bauto : parseNum(bs);
  const cj = B != null && E != null ? cajaSuministro(N, N2, B, E, Q) : null;
  const r = cj && B != null ? terminalRejilla('sum', N, cj.A, B, Q, N2) : null;
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  const ok = (b: boolean | null) => b == null ? '' : b ? 'Cumple' : 'NO CUMPLE';
  const v = { A: cj ? String(cj.A) : null, B: B != null ? String(B) : null, D: cj ? String(cj.mayor) : null, C: cj ? String(cj.menor) : null };
  const cAncho = '#ffd966', cLargo = '#9dc3e6', mismo = N === N2;
  const tc: React.CSSProperties = { border: '1px solid #c9ced3', padding: '3px 2px', fontSize: 13, textAlign: 'center', background: '#fff', color: '#111', whiteSpace: 'nowrap' };
  const fondoCol = (d: number): React.CSSProperties => d === N ? { background: cAncho, fontWeight: 700 } : d === N2 ? { background: cLargo, fontWeight: 700 } : {};
  const tenue: React.CSSProperties = { color: '#888' };
  const imgs: { src: string; w: number; alt: string }[] = [{ src: './img/cajaais-1.png', w: 523, alt: 'Aislamiento de la caja (det. 15G-1)' }, { src: './img/cajaais-2.png', w: 570, alt: 'Aislamiento de la caja (det. 15G-2)' }, { src: './img/cajaais-3.png', w: 349, alt: 'Aislamiento de la caja (det. 15G-3)' }];
  const num = (x: number) => String(Math.round(x * 100) / 100);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TERMINAL DE SUMINISTRO CON REJILLA, NO COMERCIAL (DET. 12B-1 Y 12B-2, TABLA 12B-1)</th></tr></thead>
        <tbody>
          {fotoJ(<div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', width: '100%' }}>
            <FotoCotas cfg={COTAS.rej12b1} alt="Terminal con rejilla (det. 12B-1)" style={{ flex: '1 1 0', minWidth: 0 }} v={{ ...v, T: cj && B != null ? `A = ${cj.A} mm\nB = ${B} mm\nC = ${cj.menor} mm\nFondo = ${cj.fondo} mm` : null }} mal={['T']} />
            <FotoCotas cfg={COTAS.rej12b2} alt="Terminal con rejilla (det. 12B-2)" style={{ flex: '1 1 0', minWidth: 0 }} v={v} />
          </div>)}
          <tr className="una-ancho"><td colSpan={3} style={{ padding: 8, background: '#fff' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr><th colSpan={noms.length + 1} style={{ ...tc, textAlign: 'left', fontWeight: 700, background: C.head }}>{`TABLA ${tab}.– DIMENSIONES`}</th></tr>
                <tr><th style={tc} /><th colSpan={noms.length} style={{ ...tc, fontWeight: 700 }}>DIMENSIÓN NOMINAL (mm)</th></tr>
                <tr><th style={tc} />{noms.map(d => <th key={d} style={{ ...tc, ...fondoCol(d) }}>{d}</th>)}</tr>
              </thead>
              <tbody>
                <tr><th style={{ ...tc, fontWeight: 700 }}>C – D</th>{noms.map(d => <td key={d} style={{ ...tc, ...fondoCol(d) }}>{d - 8}</td>)}</tr>
                <tr><th style={{ ...tc, ...tenue }}>E – F</th>{noms.map(d => <td key={d} style={{ ...tc, ...tenue }}>{d + 28}</td>)}</tr>
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, marginTop: 6, color: '#111' }}>
              <span><span style={{ display: 'inline-block', width: 12, height: 12, background: cAncho, border: '1px solid #888', verticalAlign: 'middle', marginRight: 4 }} />{mismo ? 'Columna del ancho y del largo' : 'Columna del ancho'}{` · ${N}`}</span>
              {!mismo && <span><span style={{ display: 'inline-block', width: 12, height: 12, background: cLargo, border: '1px solid #888', verticalAlign: 'middle', marginRight: 4 }} />Columna del largo{` · ${N2}`}</span>}
              <span style={tenue}>E–F: solo para conducto circular; no se usan en la caja</span>
            </div>
          </td></tr>
          <Row label={`Ancho de la rejilla (tabla ${tab})`} color={C.in} unit="mm"><select value={String(N)} onChange={e => setNom(e.target.value)} style={selJ}>{noms.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label={`Largo de la rejilla (tabla ${tab}; vacío = igual: rejilla cuadrada)`} color={C.in} unit="mm"><select value={nom2s === '' ? '' : String(N2)} onChange={e => setNom2(e.target.value)} style={selJ}><option value="">= igual (cuadrada)</option>{noms.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="B · altura de la caja (nominal; vacío = la mínima, automática)" color={C.in} unit="mm"><input value={bs} onChange={e => setB(e.target.value)} inputMode="decimal" placeholder={Bauto != null ? String(Bauto) : 'auto'} style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="e · espesor de la chapa de la caja" color={C.in} unit="mm">{inp(es, setE)}</Row>
          <Row label="Q · caudal (opcional, para la velocidad)" color={C.in} unit="m³/h">{inp(qs, setQ)}</Row>
          <Row label="C – D · valores de la tabla (= nominal − 8)" color={C.mid} unit="mm">{cj ? (cj.CD === cj.C ? String(cj.CD) : `${cj.CD} y ${cj.C}`) : ''}</Row>
          <Row label="D · lado mayor de la rejilla, C–D de la tabla (para A)" color={C.out} unit="mm" bold>{cj ? String(cj.mayor) : ''}</Row>
          <Row label="C · lado menor de la rejilla, C–D de la tabla (para el fondo)" color={C.out} unit="mm" bold>{cj ? String(cj.menor) : ''}</Row>
          <Row label="A · lado de la caja = 25 + D + 25 (nominal)" color={C.out} unit="mm" bold>{cj ? String(cj.A) : ''}</Row>
          <Row label="Fondo de la caja = 100 + C + 100 (nominal)" color={C.out} unit="mm" bold>{cj ? String(cj.fondo) : ''}</Row>
          <Row label="B mínima por relación de aspecto = A / 3,5 (redondeada hacia arriba)" color={C.out} unit="mm" bold>{cj ? `${cj.Bmin} · ${ok(cj.okB)}` : ''}</Row>
          <Row label="B mínima por velocidad = Q / (2·A) (v < 2 m/s)" color={C.mid} unit="mm">{cj && cj.BminVel != null ? String(cj.BminVel) : ''}</Row>
          <Row label="B mínima de la caja (A ≤ 3,5·B y v < 2 m/s; múltiplo de 5 hacia arriba)" color={C.out} unit="mm" bold>{cj ? `${cj.BminTotal} · ${ok(cj.okTotal)}` : ''}</Row>
          <Row label="B · adoptada para la caja (comprueba A/B y v)" color={C.out} unit="mm" bold>{cj && B != null ? `${B} · ${ok(cj.okTotal)}` : ''}</Row>
          <Row label="A / B · relación de aspecto del conducto (A ≤ 3,5·B)" color={C.mid} unit="">{r ? `${fmt(r.rel, 2)} · ${ok(r.okRel)}` : ''}</Row>
          <Row label="v · velocidad en la caja A × B = Q / (A·B) (< 2 m/s)" color={C.out} unit="m/s" bold>{cj && cj.vCaja != null ? `${fmt(cj.vCaja, 3)} · ${ok(cj.okVelCaja)}` : ''}</Row>
          <Row label="v · velocidad en el cuello C × D = Q / (C·D) (< 2 m/s)" color={C.out} unit="m/s" bold>{r && r.vCuello != null ? `${fmt(r.vCuello, 2)} · ${ok(r.okVel)}` : ''}</Row>
          <Row label="Medidas exteriores de la caja A × B × fondo (nominal + 2·e)" color={C.out} unit="mm" bold>{cj ? `${num(cj.Aext)} × ${num(cj.Bext)} × ${num(cj.fondoExt)}` : ''}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.filter(m => (m.id >= 2 && m.id <= 5) || m.id === 6).map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.desc}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ('Notas: relación A ≤ 3,5·B y velocidad < 2 m/s (se comprueba en la caja A × B y en el cuello C × D de la rejilla). Materiales y montaje: hoja 12D. (2) Los remaches serán del material del terminal. Rejilla de deflexión simple o doble (ítem 6). (1) Estos elementos no se usarán para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Sin falso techo, la altura de la rejilla la fija la altura deseada en ese lugar.')}
          {notaJ('Hoja 12D, tabla 12D-1: (1) el material será el indicado en la hoja 1A.')}
          {notaJ('Caja: A = 25 + D + 25 y fondo = 100 + C + 100 son medidas nominales, con D = lado mayor y C = lado menor de la rejilla (valores C–D de la tabla 12B-1); a ellas se suma el espesor de la chapa por cada lado (e = 1,5 mm en las cajas). Las cajas van siempre aisladas según los detalles 15G-1, 15G-2 y 15G-3.')}
          <tr className="una-ancho"><td colSpan={3} style={{ background: C.head, color: '#111', padding: 6, textAlign: 'center', fontWeight: 700 }}>AISLAMIENTO DE LA CAJA (HOJA 15G: DET. 15G-1, 15G-2 Y 15G-3; TABLA 15J-1)</td></tr>
          {fotoJ(<div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', width: '100%' }}>
            {imgs.map(m => <img key={m.src} loading="lazy" decoding="async" src={m.src} alt={m.alt} style={{ flex: `${m.w} 1 0`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          </div>)}
          <tr className="una-ancho"><td colSpan={3} style={{ padding: 8, background: '#fff' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr><th colSpan={3} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{`TABLA 15J-1.– MATERIALES`}</th></tr>
                <tr>{['ID', 'DESCRIPCIÓN (TABLA 15J-1)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}<th style={{ ...cell, background: C.head, width: 36 }} /></tr>
              </thead>
              <tbody>{MAT_15J.map((m, i, a) => <tr key={i}>{i > 0 && a[i - 1].id === m.id ? null : <td rowSpan={a.filter(x => x.id === m.id).length} style={{ ...cell, textAlign: 'center' }}>{m.id}</td>}<td style={cell}>{m.desc}</td><td style={{ ...cell, textAlign: 'center' }}>{m.nota ? `(${m.nota})` : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ('Notas: para los materiales, ver la tabla 15J-1. Para la fabricación de los terminales, ver las hojas 12A, 12B y 12C. Para el aislamiento acústico de conductos fabricados, ver la hoja 15C.')}
          {notaJ('(1) El adhesivo se aplicará así: ID 1 – para pegar el ID 4 a la chapa de acero del conducto o tronco. (2) Para usar con el aislamiento de la hoja 15H.')}
          <Fila3D id="rjs" escena={r && cj && B != null ? escenaRejilla({ N: cj.mayor, EF: Math.max(N, N2), C: cj.menor, E: Math.min(N, N2), A: cj.Aext, B: cj.Bext, extremo: 100, L: cj.fondoExt }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function TerminalRejilla({ tipo }: { tipo: 'sum' | 'ext' }) {
  const sum = tipo === 'sum', pre = sum ? 'rjs' : 'rje', noms = sum ? REJ_SUM_NOM : REJ_EXT_NOM, hoja = sum ? '12B' : '12C', tab = sum ? '12B-1' : '12C-1', item = sum ? 6 : 7;
  const [nom, setNom] = usePS(pre + '.n', '300'), [nom2s, setNom2] = usePS(pre + '.n2', ''), [as, setA] = usePS(pre + '.a', '600'), [bs, setB] = usePS(pre + '.b', '250'), [qs, setQ] = usePS(pre + '.q', '');
  const A = parseNum(as), B = parseNum(bs), Q = parseNum(qs), N = noms.includes(Number(nom)) ? Number(nom) : noms[0], N2 = noms.includes(Number(nom2s)) ? Number(nom2s) : N;
  const r = A != null && B != null ? terminalRejilla(tipo, N, A, B, Q, N2) : null;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  const ok = (b: boolean | null) => b == null ? '' : b ? 'Cumple' : 'NO CUMPLE';
  const v = { A: A != null ? String(A) : null, B: B != null ? String(B) : null, D: r ? String(r.CD) : null, C: r ? String(r.C) : null, F: r ? String(r.EF) : null, E: r ? String(r.E) : null };
  const cAncho = '#ffd966', cLargo = '#9dc3e6', mismo = N === N2;
  const tc: React.CSSProperties = { border: '1px solid #c9ced3', padding: '3px 2px', fontSize: noms.length > 16 ? 11.5 : 13, textAlign: 'center', background: '#fff', color: '#111', whiteSpace: 'nowrap' };
  const fondoCol = (d: number): React.CSSProperties => d === N ? { background: cAncho, fontWeight: 700 } : d === N2 ? { background: cLargo, fontWeight: 700 } : {};
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{sum ? 'TERMINAL DE SUMINISTRO CON REJILLA, NO COMERCIAL' : 'TERMINAL DE EXTRACCIÓN CON REJILLA, NO COMERCIAL'} (DET. {hoja}-1 Y {hoja}-2, TABLA {tab})</th></tr></thead>
        <tbody>
          {sum
            ? fotoJ(<div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                <FotoCotas cfg={COTAS.rej12b1} alt={`Terminal con rejilla (det. ${hoja}-1)`} style={{ flex: '1 1 0', minWidth: 0 }} v={v} />
                <FotoCotas cfg={COTAS.rej12b2} alt={`Terminal con rejilla (det. ${hoja}-2)`} style={{ flex: '1 1 0', minWidth: 0 }} v={v} />
              </div>)
            : <>
              {fotoJ(<FotoCotas cfg={COTAS.rej12c1} alt={`Terminal con rejilla (det. ${hoja}-1)`} style={{ flex: '0 1 50%' }} v={v} />)}
              {fotoJ(<FotoCotas cfg={COTAS.rej12c2} alt={`Terminal con rejilla (det. ${hoja}-2)`} style={{ flex: '0 1 50%' }} v={v} />)}
            </>}
          <tr className="una-ancho"><td colSpan={3} style={{ padding: 8, background: '#fff' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr><th colSpan={noms.length + 1} style={{ ...tc, textAlign: 'left', fontWeight: 700, background: C.head }}>{`TABLA ${tab}.– DIMENSIONES`}</th></tr>
                <tr><th style={tc} /><th colSpan={noms.length} style={{ ...tc, fontWeight: 700 }}>DIMENSIÓN NOMINAL (mm)</th></tr>
                <tr><th style={tc} />{noms.map(d => <th key={d} style={{ ...tc, ...fondoCol(d) }}>{d}</th>)}</tr>
              </thead>
              <tbody>
                <tr><th style={{ ...tc, fontWeight: 700 }}>C – D</th>{noms.map(d => <td key={d} style={{ ...tc, ...fondoCol(d) }}>{d - 8}</td>)}</tr>
                <tr><th style={{ ...tc, fontWeight: 700 }}>E – F</th>{noms.map(d => <td key={d} style={{ ...tc, ...fondoCol(d) }}>{d + 28}</td>)}</tr>
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, marginTop: 6, color: '#111' }}>
              <span><span style={{ display: 'inline-block', width: 12, height: 12, background: cAncho, border: '1px solid #888', verticalAlign: 'middle', marginRight: 4 }} />{mismo ? 'Columna del ancho y del largo (D, F, C y E)' : 'Columna del ancho (D y F)'}{` · ${N}`}</span>
              {!mismo && <span><span style={{ display: 'inline-block', width: 12, height: 12, background: cLargo, border: '1px solid #888', verticalAlign: 'middle', marginRight: 4 }} />Columna del largo (C y E){` · ${N2}`}</span>}
            </div>
          </td></tr>
          <Row label={`Ancho de la rejilla (lado D y F, tabla ${tab})`} color={C.in} unit="mm"><select value={String(N)} onChange={e => setNom(e.target.value)} style={selJ}>{noms.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label={`Largo de la rejilla (lado C y E, tabla ${tab}; vacío = igual: rejilla cuadrada)`} color={C.in} unit="mm"><select value={nom2s === '' ? '' : String(N2)} onChange={e => setNom2(e.target.value)} style={selJ}><option value="">= igual (cuadrada)</option>{noms.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="A · anchura del conducto NWT" color={C.in} unit="mm">{inp(as, setA)}</Row>
          <Row label="B · altura del conducto NWT" color={C.in} unit="mm">{inp(bs, setB)}</Row>
          <Row label="Q · caudal (opcional, para la velocidad)" color={C.in} unit="m³/h">{inp(qs, setQ)}</Row>
          <Row label="C – D · cuello (= nominal − 8)" color={C.out} unit="mm" bold>{r ? `${r.C} × ${r.CD}` : ''}</Row>
          <Row label="E – F · marco de la rejilla (= nominal + 28)" color={C.out} unit="mm" bold>{r ? `${r.E} × ${r.EF}` : ''}</Row>
          <Row label="A mínima del conducto NWT = mayor de C y D + 2·25" color={C.out} unit="mm" bold>{r ? String(r.Amin) : ''}</Row>
          <Row label="B mínima del conducto NWT = A / 3,5 (redondeada hacia arriba)" color={C.out} unit="mm" bold>{r ? String(r.Bmin) : ''}</Row>
          <Row label="A / B · relación de aspecto del conducto (A ≤ 3,5·B)" color={C.mid} unit="">{r ? `${fmt(r.rel, 2)} · ${ok(r.okRel)}` : ''}</Row>
          <Row label="Holgura mínima de 25 mm a cada lado del cuello mayor (A ≥ mayor de C y D + 50)" color={C.mid} unit="">{r ? ok(r.okHolg) : ''}</Row>
          <Row label="v · velocidad en el cuello C × D = Q / (C·D) (< 2 m/s)" color={C.out} unit="m/s" bold>{r && r.vCuello != null ? `${fmt(r.vCuello, 2)} · ${ok(r.okVel)}` : ''}</Row>
          <Row label="Velocidad en el conducto A × B (informativa)" color={C.mid} unit="m/s">{r && r.v != null ? fmt(r.v, 2) : ''}</Row>
          <Row label={`Longitud mínima del conducto en el tramo del terminal (mayor de C y D + 2·${sum ? 100 : 25})`} color={C.mid} unit="mm">{r ? String(r.largoMin) : ''}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.filter(m => (m.id >= 2 && m.id <= 5) || m.id === item).map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.desc}</td></tr>)}</tbody>
            </table>
          </td></tr>
          <FilasVelTerminal k={pre + '.vel'} def={sum ? CRIT_DIF : CRIT_EXT} v={r && r.v != null ? r.v : null} sinMin />
          {notaJ(`Notas: relación A ≤ 3,5·B y velocidad < 2 m/s (calculada en el cuello). Materiales y montaje: hoja 12D. (2) Los remaches serán del material del terminal. ${sum ? 'Rejilla de deflexión simple o doble (ítem 6). ' : 'Rejilla de deflexión simple (ítem 7). Salvo indicación expresa, se fabricarán acústicos según la hoja 15G. '}(1) Estos elementos no se usarán para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Sin falso techo, la altura de la rejilla la fija la altura deseada en ese lugar. La tabla da C–D y E–F con un único valor por dimensión nominal: en una rejilla rectangular (p. ej. 600×400) cada lado entra en su columna (ancho → D y F; largo → C y E); la caja se dimensiona con el mayor de C y D.`)}
          {sum && notaJ('Hoja 12D, tabla 12D-1: (1) el material será el indicado en la hoja 1A.')}
          <Fila3D id={pre} escena={r && A != null && B != null ? escenaRejilla({ N: r.CD, EF: r.EF, C: r.C, E: r.E, A, B, extremo: sum ? 100 : 25, L: r.largoMin }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function MaterialesNoComerciales() {
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MATERIALES DE LOS TERMINALES NO COMERCIALES (TABLA 12D-1)</th></tr></thead>
        <tbody>
          <Fila3D id="mnc" escena={escenaTerminalCircular({ A: 300, D: 200, L: 300, n: 8 })} />
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'DESCRIPCIÓN'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.desc}{m.nota === '1' ? ' (1)' : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ('Notas de montaje: (1) El material será el indicado en la hoja 1A. (2) Los remaches serán del material del terminal. Sin falso techo, la altura de la rejilla o del difusor la fija la altura deseada en ese lugar. Estos elementos no se usan para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Aluminio 5754-H111: ver tabla 1A-2. Los difusores y rejillas comerciales LINDAB (hojas 21) se usarán siempre que sea posible. Los terminales no comerciales se fabricarán acústicos según la hoja 15G salvo indicación expresa.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function Koolair21() {
  const [sel, setSel] = usePS('koo.sel', '425x125'), [ds, setD] = usePS('koo.d', '500'), [pos, setPos] = usePS('koo.pos', '2');
  const k0 = KOOLAIR_21SVC.find(k => `${k.L}x${k.H}` === sel) ?? KOOLAIR_21SVC[0], D = parseNum(ds), r = koolairSeleccion(k0.L, k0.H, D)!, p = Math.min(3, Math.max(1, Number(pos))) - 1;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '3px 6px', fontSize: 13, background: '#fff', color: '#111', textAlign: 'center' };
  const ok = (b: boolean | null) => b == null ? '' : b ? 'Cumple' : 'NO CUMPLE';
  const mat = MAT_12D.filter(m => m.id === 2 || m.id === 3);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>REJILLA DE EXTRACCIÓN KOOLAIR 21-SVC-RFS-06 PARA CONDUCTO CIRCULAR (DET. 12E-1 A 12E-3, TABLA 12E-1)</th></tr></thead>
        <tbody>
          {fotoJ(<><FotoCotas cfg={COTAS.koo12e1} alt="Rejilla Koolair 21SVC sobre conducto helicoidal (det. 12E-1)" style={{ flex: '0 1 30%' }} v={{}} /><FotoCotas cfg={COTAS.koo12e2} alt="Sección de montaje (det. 12E-2)" style={{ flex: '0 1 25%' }} v={{ A: String(r.A), B: String(r.B) }} /><FotoCotas cfg={COTAS.koo12e3} alt="Recorte del conducto (det. 12E-3)" style={{ flex: '0 1 40%' }} v={{ L: String(r.corteL), H: String(r.corteH) }} /></>)}
          <Row label="L × H · tamaño nominal de la rejilla (tabla 12E-1)" color={C.in} unit="mm"><select value={`${k0.L}x${k0.H}`} onChange={e => setSel(e.target.value)} style={selJ}>{KOOLAIR_21SVC.map(k => <option key={`${k.L}x${k.H}`} value={`${k.L}x${k.H}`}>{k.L} × {k.H}</option>)}</select></Row>
          <Row label="Ø · diámetro del conducto circular" color={C.in} unit="mm"><input value={ds} onChange={e => setD(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="Posición de regulación (1, 2 o 3)" color={C.in} unit=""><select value={String(p + 1)} onChange={e => setPos(e.target.value)} style={selJ}>{[1, 2, 3].map(n => <option key={n} value={n}>{n}</option>)}</select></Row>
          <Row label="Recorte del conducto (L − 5) × (H − 5)" color={C.out} unit="mm" bold>{`${r.corteL} × ${r.corteH}`}</Row>
          <Row label={`Rango de diámetros del conducto: ${r.dMin} – ${r.dMax} mm`} color={C.mid} unit="">{ok(r.okD)}</Row>
          <Row label={`Q · caudal en la posición ${p + 1}`} color={C.out} unit="m³/h" bold>{String(r.Q[p])}</Row>
          <Row label={`v · velocidad en la posición ${p + 1}`} color={C.out} unit="m/s" bold>{fmt(r.v[p], 1)}</Row>
          <Row label={`Lwa · nivel sonoro en la posición ${p + 1}`} color={C.out} unit="dB(A)" bold>{String(r.Lwa[p])}</Row>
          <Row label="Espesor de la unidad A · B" color={C.mid} unit="mm">{`${r.A} · ${r.B}`}</Row>
          <Row label="Área libre sin compuerta" color={C.mid} unit="m²">{fmt(r.area, 4)}</Row>
          <tr><td colSpan={3} style={{ padding: 0, overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>{['Nominal L × H', 'Recorte', 'Ø conducto', 'Caudal m³/h (1·2·3)', 'Velocidad m/s (1·2·3)', 'Lwa dB(A)', 'A / B', 'Área libre m²'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700 }}>{h}</th>)}</tr>
              </thead>
              <tbody>{KOOLAIR_21SVC.map(k => { const on = k.L === r.L && k.H === r.H; return <tr key={`${k.L}x${k.H}`} style={on ? { outline: '2px solid #0b3d91' } : undefined}>{[`${k.L} × ${k.H}`, `${k.L - 5} × ${k.H - 5}`, `${k.dMin}–${k.dMax}`, k.Q.join(' · '), k.v.map(x => fmt(x, 1)).join(' · '), k.Lwa.join(' · '), `${k.A} / ${k.B}`, fmt(k.area, 4)].map((t, i) => <td key={i} style={{ ...cell, fontWeight: on ? 700 : 400 }}>{t}</td>)}</tr>; })}</tbody>
            </table>
          </td></tr>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, textAlign: 'left', background: C.head, fontWeight: 700 }}>{h}</th>)}</tr></thead>
              <tbody>{mat.map((m, i) => <tr key={i}><td style={{ ...cell, textAlign: 'left' }}>{m.id}</td><td style={{ ...cell, textAlign: 'left' }}>{m.desc}</td></tr>)}</tbody>
            </table>
          </td></tr>
          <FilasVelTerminal k="koo" def={CRIT_EXT} v={r.v[p]} />
          {notaJ('Notas: rejilla comercial Koolair 21-SVC-RFS-06 para conducto circular (la unidad se elige por tamaño nominal y por el rango de diámetros del conducto). El conducto se corta (L − 5) × (H − 5) (det. 12E-3). Las posiciones 1, 2 y 3 son las de la tabla 12E-1; el área libre es sin compuerta. A y B son los espesores de la unidad de la tabla: corresponden a las cotas A y B del det. 12E-2. Remaches (2) y sellador (3) según la tabla 12D-1.')}
          <Fila3D id="koo" escena={escenaKoolair({ D: D ?? r.dMin, L: r.L, H: r.H, A: r.A })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function MallaRectangular() {
  const [modo, setModo] = usePS<'cd' | 'ef'>('mlr.modo', 'cd'), [xs, setX] = usePS('mlr.x', '300'), [ys, setY] = usePS('mlr.y', '200'), [amb, setAmb] = usePS<'int' | 'ext'>('mlr.amb', 'int');
  const x = parseNum(xs), y = parseNum(ys);
  const cd = modo === 'cd' && x != null && y != null ? { C: x, D: y } : modo === 'ef' && x != null && y != null && x > 60 && y > 60 ? { C: x - 60, D: y - 60 } : null;
  const r = cd ? mallaRectangular(cd.C, cd.D) : null, mat = amb === 'int' ? MALLA_MAT_INT : MALLA_MAT_EXT;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MALLA METÁLICA RECTANGULAR NO COMERCIAL (DET. 8B Y 8C-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.mallarect} alt="Malla metálica rectangular no comercial (det. 8B)" style={{ flex: '0 1 36%' }} v={{ C: cd ? String(cd.C) : null, D: cd ? String(cd.D) : null, n: r ? String(r.n) : null }} />)}
          <Row label="Dato de entrada" color={C.in} unit=""><select value={modo} onChange={e => setModo(e.target.value as 'cd' | 'ef')} style={selJ}><option value="cd">C × D (hueco), según hojas 8C, 8D y 9B</option><option value="ef">E × F (exterior de brida y malla, det. 8B-1)</option></select></Row>
          <Row label={modo === 'cd' ? 'C · dimensión horizontal del hueco' : 'E · dimensión exterior horizontal'} color={C.in} unit="mm">{inp(xs, setX)}</Row>
          <Row label={modo === 'cd' ? 'D · dimensión vertical del hueco' : 'F · dimensión exterior vertical'} color={C.in} unit="mm">{inp(ys, setY)}</Row>
          <Row label="Ambiente" color={C.in} unit=""><select value={amb} onChange={e => setAmb(e.target.value as 'int' | 'ext')} style={selJ}><option value="int">Espacios interiores (tabla 8A-1)</option><option value="ext">Exterior o húmedo (tabla 8A-2)</option></select></Row>
          <Row label="C × D · hueco (C×D = (E − 60) × (F − 60))" color={C.mid} unit="mm">{cd ? `${fmt(cd.C, 1)} × ${fmt(cd.D, 1)}` : ''}</Row>
          <Row label="E × F · exterior del marco y la malla (= (C + 60) × (D + 60))" color={C.out} unit="mm" bold>{r ? `${fmt(r.E, 1)} × ${fmt(r.F, 1)}` : ''}</Row>
          <Row label="Rectángulo de taladros (C + 30) × (D + 30)" color={C.mid} unit="mm">{r ? `${fmt(r.M, 1)} × ${fmt(r.N, 1)}` : ''}</Row>
          <Row label="Taladros por lado (horizontal · vertical)" color={C.mid} unit="">{r ? `${r.nM} · ${r.nN}` : ''}</Row>
          <Row label="n · nº total de taladros Ø7 = 2·(nM + nN) − 4" color={C.out} unit="" bold>{r ? String(r.n) : ''}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', amb === 'int' ? 'MATERIAL PARA ESPACIOS INTERIORES (TABLA 8A-1)' : 'MATERIAL PARA EXTERIOR O ESPACIOS HÚMEDOS (TABLA 8A-2)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{mat.map(m => <tr key={m.id}><td style={cell}>{m.id}</td><td style={cell}>{m.desc}{m.nota ? ` (${m.nota})` : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          {notaJ('Notas: 1.– Para el montaje, ver hojas 8C, 8D y 8E. 2.– Para los materiales, ver tablas 8A-1 u 8A-2. (1) Donde se requiera, «n» y el diámetro de los taladros serán conformes a la plantilla del equipo. Marco en U de 30 mm de ala, chapa de 1,5 mm y malla de 4 mm; esquinas R15. El taladrado remite a la hoja 6Q; aquí se aplica la regla de la hoja 6P (taladros extremos a 15 mm del borde y cada 120 mm).')}
          <Fila3D id="mlr" escena={r && cd ? escenaMallaRect(cd) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function RejillaAVR() {
  const [m, setM] = usePS('avr.m', 'AVR-R 400'), [qs, setQ] = usePS('avr.q', '300'), r = rejillaAVR(m) ?? rejillaAVR(REJ_AVR_MODELOS[0])!;
  const q = parseNum(qs), v = q != null ? velocidadCirc(q, r.dn) : null, rec = q != null ? avrParaCaudal(q) : null, VMAX = 5;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>REJILLAS DE EXTRACCIÓN AVR (TAMAÑO GSV)</th></tr></thead>
        <tbody>
          <Fila3D id="avr" escena={escenaGS23({ dn: r.dn, A: r.A, B: r.A })} />
          <Row label="Q · caudal de extracción de la rejilla" color={C.in} unit="m³/h"><input value={qs} onChange={e => setQ(e.target.value)} style={{ ...selJ, width: 90, textAlign: 'right' }} /></Row>
          <Row label="Modelo recomendado (el menor cuyo rango cubre Q)" color={C.mid} unit="">{q == null ? '' : rec ?? 'Q supera el rango: usar varias rejillas'}</Row>
          <Row label="Modelo de rejilla" color={C.in} unit=""><select value={m} onChange={e => setM(e.target.value)} style={selJ}>{REJ_AVR_MODELOS.map(x => <option key={x} value={x}>{x}</option>)}</select></Row>
          <Row label="Tamaño GSV" color={C.out} unit="" bold>{`GSV ${r.gsv}`}</Row>
          <Row label="Caudal máximo del rango" color={C.out} unit="m³/h" bold>{String(r.qMax)}</Row>
          <Row label="ØDN · diámetro del conducto" color={C.out} unit="mm" bold>{String(r.dn)}</Row>
          <Row label="A · lado del marco (A × A)" color={C.out} unit="mm" bold>{String(r.A)}</Row>
          <Row label="Dimensión de corte en el conducto" color={C.out} unit="mm" bold>{`${r.corte} × ${r.corte}`}</Row>
          <Row label="Posición del corte" color={C.out} unit="" bold>{r.pos}</Row>
          <Row label="v · velocidad en el conducto ØDN de la rejilla" color={C.mid} unit="m/s">{v == null ? '' : fmt(v, 2)}</Row>
          <Row label="Comprobación v ≤ 5 m/s (cerca de la boquilla de extracción, 5.4.0.1)" color={C.out} unit="" bold>{v == null ? '' : v <= VMAX ? 'Cumple' : 'NO CUMPLE'}</Row>
          <Row label="Comprobación Q ≤ caudal máximo del modelo" color={C.out} unit="" bold>{q == null ? '' : q <= r.qMax ? 'Cumple' : 'NO CUMPLE'}</Row>
          {notaJ('Tabla de rejillas de extracción AVR facilitada por el usuario (sin plano asociado). Rango de caudal: hasta el valor indicado. La velocidad se calcula en el conducto circular de ØDN al que se conecta la rejilla.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
