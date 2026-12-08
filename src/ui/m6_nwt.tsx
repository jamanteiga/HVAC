import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { FotoCotas, COTAS, cotaNum as cn } from './FotoCotas';
import { acoplamientoMacho, ACOP_MACHO_DN, acoplamientoHembra, ACOP_HEMBRA_DN, codoSoldable, CODO_SOLD_DN, espiroAislado, ESPIRO_AIS_DN, ESPIRO_AIS_L_MIN, ESPIRO_AIS_L_MAX, espiroAcustico, ESPIRO_AC_DN, ductoEstanco, DUCTO_ESTANCO_DN, taponMacho, taponHembra, TAPON_MACHO_DN, TAPON_HEMBRA_DN, codo2Radios, derivacion, ACOPLAMIENTO, DERIV90_D1, deriv90D3, derivacion90Comercial, derivacion90Aislada, DERIV90A_D3, codoAislado, CODO_AIS_DN, REDUC_HH_D1, reduccionHHd2, reduccionHH, HELICOIDAL, HELICOIDAL_DN, NWT_DN, reduccionNWT, acoplamientoNWT, codoNWT, derivacion45NWT } from '../engine/components';
import { escenaCodoSoldable, escenaEspiroAis, escenaDuctoEstanco, escenaTaponMacho, escenaTaponHembra, escenaAcopHembra, escenaAcopMacho, escenaCodo2R, escenaNWT, escenaDeriv90, escenaDeriv90Ais, escenaCodoAislado, escenaReduccionHH } from '../engine/escena3d';
import { Ampliable, C, CODOS_DET, COTAS_TR, Fila3D, Row, T, cell, f1, fmt, fotoJ, notaJ, selDN, selJ, useFormTr } from './m6common';
import { useDn } from './dimTrabajo';

export const NWT_NOTA = 'Materiales: ver hoja 4G (acero galvanizado). Diámetros y dimensiones dependen del suministrador de los conductos comerciales (ver Anexo 1-A). Valores e y a según tabla 4G-2 (ØDN 80 a 300).';


export function NwtHelicoidal() {
  const [dn, setDn] = useDn('nwh.dn', '100'), d = Number(dn), h = HELICOIDAL[d];
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CONDUCTO ESPIROTUBO (DET. 4A-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS['nwt-helic']} alt="Conducto helicoidal (det. 4A-1)" style={{ flex: '0 1 100%' }} v={{ Di: cn(d) }} />)}
          <Row label="ØDi · diámetro nominal (tabla 4A-2)" color={C.in} unit="mm">{selDN(dn, setDn, HELICOIDAL_DN)}</Row>
          <Row label="e · espesor del conducto (tabla 4A-2, acero galvanizado)" color={C.out} unit="mm" bold>{fmt(h.e, 1)}</Row>
          <Row label="① COPIC · Spyroduct helicoidal NWT galvanizado" color={C.out} unit="" bold>{h.copic}</Row>
          <Row label="ØDe = ØDi + 2e · diámetro exterior" color={C.mid} unit="mm">{fmt(d + 2 * h.e, 1)}</Row>
          {notaJ('Espesor según tabla 4A-2: 0,5 mm hasta ØDN 200 y 0,8 mm desde ØDN 224. Aplicable a tramos finales de conducto que no atraviesan cubiertas ni mamparos. ' + NWT_NOTA)}
          <Fila3D id="nwh" inv3d={{ kind: 'tube', D: d, L: 3000 }} escena={escenaNWT({ tipo: 'helicoidal', dn: d, e: h.e })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function NwtReduccion() {
  const [d1, setD1] = usePS('nwr.d1', '200'), [d2, setD2] = usePS('nwr.d2', '125'), [exc, setExc] = usePS<'conc' | 'exc'>('nwr.exc', 'conc'), [xs, setXs] = usePS('nwr.x', '');
  const r = reduccionNWT(Number(d1), Number(d2));
  const xMax = r.ok ? (Number(d1) - Number(d2)) / 2 : 0, xv = xs.trim() === '' ? xMax : parseNum(xs), xMal = r.ok && xv != null && (xv < 0 || xv > xMax + 1e-9);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>REDUCCIONES PARA DUCTO CIRCULAR NO ESTANCO (DET. 4B-1, 4B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS['nwt-red']} alt="Reducción concéntrica y excéntrica" style={{ flex: '0 1 62%' }} v={{ DN1: cn(Number(d1)), a: r.a1 != null ? String(r.a1) : null, a2: r.a2 != null ? String(r.a2) : null, L: r.L != null ? fmt(r.L, 0) : null }} />)}
          <Row label="Tipo de reducción" color={C.in} unit=""><select value={exc} onChange={e => setExc(e.target.value as any)} style={selJ}><option value="conc">Concéntrica (2)</option><option value="exc">Excéntrica (3)</option></select></Row>
          <Row label="ØDN1 · diámetro mayor" color={C.in} unit="mm">{selDN(d1, setD1, NWT_DN)}</Row>
          <Row label="ØDN2 · diámetro menor" color={C.in} unit="mm">{selDN(d2, setD2, NWT_DN)}</Row>
          {exc === 'exc' && <Row label={`x · excentricidad: desplazamiento del eje de ØDN2 respecto al de ØDN1 (vacío = máxima, ${fmt(xMax, 1)} mm, con una generatriz recta)`} color={C.in} unit="mm"><input data-testid="nwr-x" value={xs} placeholder={fmt(xMax, 1)} onChange={e => setXs(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right', color: xMal ? '#b00020' : '#111', fontWeight: xMal ? 700 : 400 }} /></Row>}
          {exc === 'exc' && xMal && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ La excentricidad debe estar entre 0 y {fmt(xMax, 1)} mm (más allá, la reducción sobresale por el lado recto).</td></tr>}
          {!r.ok && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ Debe cumplirse ØDN1 &gt; ØDN2.</td></tr>}
          <Row label="L = (ØDN1 − ØDN2) · 2" color={C.out} unit="mm" bold>{r.L != null ? fmt(r.L, 0) : ''}</Row>
          <Row label="e · espesor (tabla 4G-2, ØDN1)" color={C.out} unit="mm" bold>{r.e1 != null ? fmt(r.e1, 1) : ''}</Row>
          <Row label="a · embocadura (tabla 4G-2): extremo ØDN1 / extremo ØDN2" color={C.out} unit="mm" bold>{r.a1 != null ? `${r.a1} / ${r.a2}` : ''}</Row>
          <Row label="Longitud total = a + 10 + L + 10 + a" color={C.mid} unit="mm">{r.total != null ? fmt(r.total, 0) : ''}</Row>
          <Row label={exc === 'conc' ? '② COPIC · reducción de conducto de ventilación, galvanizada' : '③ COPIC · reducción excéntrica de conducto de ventilación, galvanizada'} color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ(NWT_NOTA)}
          <Fila3D id="nwr" inv3d={r.ok ? { kind: exc === 'exc' ? 'reducerNwtEcc' : 'reducerNwt', D: Number(d1), D2: Number(d2) } : null} escena={r.ok ? escenaNWT({ tipo: 'reduccion', dn1: Number(d1), dn2: Number(d2), L: r.L!, a1: r.a1!, a2: r.a2!, excentrica: exc === 'exc', ex: exc === 'exc' && xv != null && !xMal ? xv : undefined }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function NwtAcoplamiento() {
  const [dn, setDn] = useDn('nwa.dn', '100'), d = Number(dn), r = acoplamientoNWT(d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>ACOPLAMIENTO PARA ESPIROTUBO (DET. 4C-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS['nwt-acopl']} alt="Acoplamiento para ducto circular" style={{ flex: '0 1 62%' }} v={{ DN1: cn(d), a: r.a != null ? String(r.a) : null }} />)}
          <Row label="ØDN1" color={C.in} unit="mm">{selDN(dn, setDn, NWT_DN)}</Row>
          <Row label="e · espesor (tabla 4G-2)" color={C.out} unit="mm" bold>{r.e != null ? fmt(r.e, 1) : ''}</Row>
          <Row label="a · tramo recto (embocadura)" color={C.out} unit="mm" bold>{r.a != null ? String(r.a) : ''}</Row>
          <Row label="Longitud total = a + 10 + a" color={C.mid} unit="mm">{r.total != null ? fmt(r.total, 0) : ''}</Row>
          <Row label="④ COPIC · acoplamiento para conducto de ventilación, galvanizado" color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ(NWT_NOTA)}
          <Fila3D id="nwa" inv3d={{ kind: 'nippleNwt', D: d }} escena={r.a != null ? escenaNWT({ tipo: 'acoplamiento', dn: d, a: r.a }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function NwtCodo({ c }: { c: (typeof CODOS_DET)[number] }) {
  const [dn, setDn] = useDn('nwc' + c.det + '.dn', '100'), d = Number(dn), r = codoNWT(d, c.ang, c.largo);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{c.titulo}</th></tr></thead>
        <tbody>
          {fotoJ(<img loading="lazy" decoding="async" src={`./img/${c.img}.png`} alt={`Codo ${c.det}`} style={{ flex: '0 1 70%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="ØDN1" color={C.in} unit="mm">{selDN(dn, setDn, NWT_DN)}</Row>
          <Row label={c.largo ? 'R1 = 1,5 · ØDN1' : 'R = ØDN1'} color={C.out} unit="mm" bold>{r.R != null ? fmt(r.R, 0) : ''}</Row>
          <Row label="e · espesor (tabla 4G-2)" color={C.out} unit="mm" bold>{r.e != null ? fmt(r.e, 1) : ''}</Row>
          <Row label="a · tramo recto (embocadura)" color={C.out} unit="mm" bold>{r.R != null ? '30' : ''}</Row>
          <Row label={`${c.num} COPIC · codo de ${c.ang}°${c.ang === 90 ? (c.largo ? ' de radio largo' : ' de radio corto') : ''}, galvanizado`} color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ((c.ang === 90 && !c.largo ? '(1) El codo de 90° de radio corto se usará solo cuando no sea posible usar el de radio largo. ' : '') + NWT_NOTA)}
          <Fila3D id={'nwc' + c.det} inv3d={{ kind: 'elbowNwt', D: d, angle: c.ang, rd: c.largo ? 1.5 : 1 }} escena={r.R != null ? escenaNWT({ tipo: 'codo', dn: d, ang: c.ang, R: r.R, a: 30 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function NwtDerivacion({ conica }: { conica: boolean }) {
  const k = conica ? 'nwk' : 'nwd';
  const [d1, setD1] = usePS(k + '.d1', '200'), [d3, setD3] = usePS(k + '.d3', '125'), [d2, setD2] = usePS(k + '.d2', '160');
  const r = derivacion45NWT(Number(d1), Number(d3)), okRed = !conica || (Number(d2) <= Number(d1) && Number(d2) >= Number(d3));
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{conica ? 'DERIVACIÓN CÓNICA A 45° PARA ESPIROTUBO (DET. 4E-3)' : 'DERIVACIÓN A 45° PARA ESPIROTUBO (DET. 4E-2)'}</th></tr></thead>
        <tbody>
          {fotoJ(<img loading="lazy" decoding="async" src={`./img/nwt-deriv-${conica ? 'e3' : 'e2'}.png`} alt={conica ? 'Derivación cónica (4E-3)' : 'Derivación a 45° (4E-2)'} style={{ flex: '0 1 85%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="ØDN1 · diámetro del principal (entrada)" color={C.in} unit="mm">{selDN(d1, setD1, NWT_DN)}</Row>
          {conica && <Row label="ØDN2 · diámetro del principal (salida)" color={C.in} unit="mm">{selDN(d2, setD2, NWT_DN)}</Row>}
          <Row label="ØDN3 · diámetro de la derivación" color={C.in} unit="mm">{selDN(d3, setD3, NWT_DN)}</Row>
          {(!r.ok || !okRed) && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ Debe cumplirse ØDN1 ≥ ØDN3{conica ? ' y ØDN1 ≥ ØDN2 ≥ ØDN3' : ''}.</td></tr>}
          <Row label="L3 = 0,7 · ØDN1 + 0,5 · ØDN3 + 30" color={C.out} unit="mm" bold>{r.L3 != null ? fmt(r.L3, 1) : ''}</Row>
          <Row label="L2 = 1,4 · ØDN3 + 60" color={C.out} unit="mm" bold>{r.L2 != null ? fmt(r.L2, 1) : ''}</Row>
          <Row label="e · espesor (tabla 4G-2, ØDN1)" color={C.out} unit="mm" bold>{r.e != null ? fmt(r.e, 1) : ''}</Row>
          <Row label="a · embocadura (tabla 4G-2)" color={C.out} unit="mm" bold>{r.a != null ? String(r.a) : ''}</Row>
          {conica && okRed && r.ok && r.L2 != null && r.a != null && <Row label="Ángulo incluido del cono (referencia) = 2·atan[(ØDN1 − ØDN2)/2 / (L2 + 2a)]" color={C.mid} unit="°">{fmt(2 * Math.atan(((Number(d1) - Number(d2)) / 2) / (r.L2 + 2 * r.a)) * 180 / Math.PI, 1)}</Row>}
          {conica && okRed && r.ok && r.L2 != null && r.a != null && 2 * Math.atan(((Number(d1) - Number(d2)) / 2) / (r.L2 + 2 * r.a)) * 180 / Math.PI > 30 && <tr><td colSpan={3} style={{ background: '#fff3cd', color: '#6b4e00', fontWeight: 600, padding: '6px 8px' }}>ⓘ Cono muy cerrado: la longitud del cono (L2 + 2a) depende solo de ØDN3, así que con ØDN1 − ØDN2 grande el ángulo supera los 30° orientativos. Conviene acercar ØDN2 a ØDN1 o usar una reducción aparte.</td></tr>}
          <Row label={`${conica ? '⑬' : '⑪'} COPIC · ${conica ? 'derivación cónica' : 'derivación'} a 45° NWT, galvanizada`} color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ('Siempre que sea posible usar una derivación a 45° en combinación con la reducción de «Reducciones para ducto circular no estanco», en vez de la «T» reducida a 45°. ' + NWT_NOTA)}
          <Fila3D id={k} inv3d={r.ok && okRed ? (conica ? { kind: 'branchNwtCone', D: Number(d1), D2: Number(d2), D3: Number(d3) } : { kind: 'branchNwt', D: Number(d1), D3: Number(d3) }) : null} escena={r.ok && okRed ? escenaNWT({ tipo: 'derivacion', dn1: Number(d1), dn3: Number(d3), recta: !conica, dn2: conica ? Number(d2) : Number(d1), L2: r.L2!, a: r.a ?? 30, L3: r.L3! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function Deriv90Comercial() {
  const [d1s, setD1] = usePS('d90.d1', '100'), [d3s, setD3] = usePS('d90.d3', '112');
  const d1 = Number(d1s), opciones = deriv90D3(d1), d3 = opciones.includes(Number(d3s)) ? Number(d3s) : opciones[0], r = derivacion90Comercial(d1, d3);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DERIVACIONES COMERCIALES DE 90° PARA DUCTOS CIRCULARES SIN AISLAR (TABLA 4H-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.der90} alt="Derivación comercial de 90°" style={{ flex: '0 1 70%' }} v={{ d1: String(d1), d3: String(d3), L: r ? String(r.L) : null, H: r ? String(r.H) : null }} />)}
          <Row label="Ød1 · diámetro nominal del principal" color={C.in} unit="mm">{selDN(d1s, setD1, DERIV90_D1)}</Row>
          <Row label="Ød3 · diámetro de la derivación" color={C.in} unit="mm">{selDN(String(d3), setD3, opciones)}</Row>
          <Row label="L · distancia entre topes del principal" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="H · altura de la derivación desde el eje" color={C.out} unit="mm" bold>{r ? String(r.H) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Derivación comercial de 90° (T) para ductos circulares sin aislar. Valores según tabla 4H-1. Parte recta tras cada tope: 30 mm.')}
          <Fila3D id="d90" inv3d={r ? { kind: 'tee90Nwt', D: d1, D3: d3 } : null} escena={r ? escenaDeriv90({ d1, d3, L: r.L, H: r.H }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function Deriv90Aislada() {
  const [d1s, setD1] = usePS('d90a.d1', '100'), [d3s, setD3] = usePS('d90a.d3', '80');
  const d1 = Number(d1s), opciones = DERIV90A_D3(d1), d3 = opciones.includes(Number(d3s)) ? Number(d3s) : opciones[0], r = derivacion90Aislada(d1, d3);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DERIVACIONES COMERCIALES DE 90° PARA DUCTOS CIRCULARES AISLADOS (TABLA 4I-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.der90a} alt="Derivación comercial de 90° aislada" style={{ flex: '0 1 70%' }} v={{ d1: String(d1), d3: String(d3), D1: r ? String(r.D1) : null, D3: r ? String(r.D3) : null, L: r ? String(r.L) : null, H: r ? String(r.H) : null }} />)}
          <Row label="Ød1 · diámetro nominal del principal" color={C.in} unit="mm">{selDN(d1s, setD1, DERIV90_D1)}</Row>
          <Row label="Ød3 · diámetro nominal de la derivación" color={C.in} unit="mm">{selDN(String(d3), setD3, opciones)}</Row>
          <Row label="ØD1 · diámetro exterior del principal" color={C.out} unit="mm" bold>{r ? String(r.D1) : ''}</Row>
          <Row label="ØD3 · diámetro exterior de la derivación" color={C.out} unit="mm" bold>{r ? String(r.D3) : ''}</Row>
          <Row label="L · distancia entre topes del principal" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="H · altura de la derivación desde el eje" color={C.out} unit="mm" bold>{r ? String(r.H) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Derivación comercial de 90° (T) para ductos circulares aislados. Valores según tabla 4I-1. Parte recta tras cada tope: 30 mm.')}
          <Fila3D id="d90a" inv3d={r ? { kind: 'tee90NwtIns', D: d1, D3: d3 } : null} escena={r ? escenaDeriv90Ais({ D1: r.D1, D3: r.D3, L: r.L, H: r.H }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export const TABLA_CAIS: Record<number, string> = { 15: '4N-1', 30: '4M-1', 45: '4L-1', 60: '4K-1', 90: '4J-1' };

export function CodoAislado({ ang }: { ang: 15 | 30 | 45 | 60 | 90 }) {
  const [ds, setD] = useDn('cai' + ang + '.d', '100'), d = Number(ds), r = codoAislado(ang, d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{`CODO AISLADO DE ${ang}° (TABLA ${TABLA_CAIS[ang]})`}</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[`codo${ang}a`]} alt={`Codo aislado de ${ang}°`} style={{ flex: '0 1 62%' }} v={{ d: String(d), D: r ? String(r.D) : null, L: r ? String(r.L) : null, rm: r ? String(r.rm) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, CODO_AIS_DN)}</Row>
          <Row label="ØD · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label="rm · radio medio (= Ød)" color={C.mid} unit="mm">{r ? String(r.rm) : ''}</Row>
          <Row label="L · distancia del vértice al tope" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          <Row label="COPIC" color={C.mid} unit="">{r ? r.copic : ''}</Row>
          {notaJ('Codo aislado de ' + ang + '°. Valores según tabla ' + TABLA_CAIS[ang] + '. Aislamiento ØD en toda la pieza, con 30 mm de parte recta hasta el tope.')}
          <Fila3D id={'cai' + ang} inv3d={r ? { kind: 'elbowIns', D: d, angle: ang } : null} escena={r ? escenaCodoAislado({ ang, d, D: r.D }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function CodoSoldable({ ang }: { ang: 45 | 90 }) {
  const [ds, setD] = useDn('csd' + ang + '.d', '100'), d = Number(ds), r = codoSoldable(ang, d), tab = ang === 90 ? '4V-2' : '4W-2';
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{`CODO DE ${ang}° DE RADIO CORTO SOLDABLE (TABLA ${tab})`}</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[ang === 90 ? 'csold90' : 'csold45']} alt={`Codo soldable de ${ang}°`} style={{ flex: '0 1 ' + (ang === 90 ? '36%' : '30%') }} v={{ e: r ? String(r.e) : null, a: r ? String(r.a) : null, D: r ? String(r.D) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, CODO_SOLD_DN)}</Row>
          <Row label="ØD · diámetro exterior" color={C.out} unit="mm" bold>{r ? fmt(r.D, 1) : ''}</Row>
          <Row label="e · espesor del conducto" color={C.out} unit="mm" bold>{r ? fmt(r.e, 1) : ''}</Row>
          <Row label="a · radio a la línea media" color={C.out} unit="mm" bold>{r ? String(r.a) : ''}</Row>
          <Row label={`M · masa (tabla ${tab})`} color={C.out} unit="kg" bold>{r ? fmt(r.M, 2) : ''}</Row>
          <Row label={`M calc. · masa teórica del codo de ${ang}° (acero 7850 kg/m³, R = a)`} color={C.mid} unit="kg">{r ? fmt(r.mCalc, 2) : ''}</Row>
          <Row label="COPIC" color={C.out} unit="" bold>{r ? r.copic : ''}</Row>
          {notaJ('Espesores según tabla 4U-2 y diámetros exteriores según tabla 4A-2 / 4U-2. La masa M es la impresa en la tabla ' + tab + '; la fila «M calc.» permite contrastarla.' + (ang === 90 ? ' Atención: en la tabla 4V-2 las masas de Ød 100 a 175 (8,76 · 9,9 · 13,5 · 18,1) coinciden con las masas por metro de la tabla 4U-2 y no con la masa teórica de un codo; revisar el plano.' : ' Atención: las masas de la tabla 4W-2 coinciden con la masa teórica de un codo de 90° con el mismo radio a, no con la de uno de 45°; revisar el plano.'))}
          <Fila3D id={'csd' + ang} inv3d={r ? { kind: ang === 90 ? 'elbowBW90' : 'elbowBW45', D: d } : null} escena={r ? escenaCodoSoldable({ ang, D: r.D, a: r.a }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function EspiroAislado({ ac = false }: { ac?: boolean }) {
  const [ds, setD] = useDn(ac ? 'esc.d' : 'esa.d', '125'), [ls, setL] = usePS(ac ? 'esc.l' : 'esa.l', '3000');
  const d = Number(ds), Lv = parseNum(ls), r = (ac ? espiroAcustico : espiroAislado)(d, Lv), mal = Lv != null && r != null && !r.ok;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{ac ? 'CONDUCTO ESPIROTUBO CON AISLAMIENTO ACÚSTICO (DET. 4T-1)' : 'CONDUCTO ESPIROTUBO AISLADO (DET. 4S-1)'}</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[ac ? 'espiroac' : 'espiroais']} alt="Conducto espirotubo aislado" style={{ flex: '0 1 100%' }} mal={mal ? ['L'] : []} v={{ d: String(d), D: r ? String(r.D) : null, L: Lv != null ? String(Lv) : null }} />)}
          {mal && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ La longitud debe estar entre {ESPIRO_AIS_L_MIN} y {ESPIRO_AIS_L_MAX} mm.</td></tr>}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, ac ? ESPIRO_AC_DN : ESPIRO_AIS_DN)}</Row>
          <Row label={`L · longitud (de ${ESPIRO_AIS_L_MIN} a ${ESPIRO_AIS_L_MAX} mm)`} color={C.in} unit="mm"><input value={ls} onChange={e => setL(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right', color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400 }} /></Row>
          <Row label="ØD · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label={`M · masa del tramo de 3000 mm (tabla ${ac ? '4T-1' : '4S-1'})`} color={C.mid} unit="kg">{r ? fmt(r.M, 1) : ''}</Row>
          <Row label="m · masa para la longitud L = M · L / 3000" color={C.out} unit="kg" bold>{r && r.m != null ? fmt(r.m, 2) : ''}</Row>
          <Row label="COPIC" color={C.out} unit="" bold>{r ? String(r.copic) : ''}</Row>
          {notaJ((ac ? 'Conducto espirotubo con aislamiento acústico (tabla 4T-1), longitud máxima 3000 mm. ' : 'Conducto espirotubo aislado (tabla 4S-1), longitud máxima 3000 mm. ') + 'La masa de la tabla corresponde al tramo de 3000 mm y se prorratea con la longitud. Diámetros según tabla 4A-2.')}
          <Fila3D id={ac ? 'esc' : 'esa'} inv3d={r && r.ok && Lv ? { kind: ac ? 'tubeAcu' : 'tubeIns', D: d, L: Lv } : null} escena={r && r.ok ? escenaEspiroAis({ d, D: r.D, L: Lv! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function DuctoEstanco() {
  const [ds, setD] = useDn('est.d', '100'), [ls, setL] = usePS('est.l', '1000');
  const d = Number(ds), Lv = parseNum(ls), r = ductoEstanco(d, Lv);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DUCTO ESTANCO AL AGUA (TABLAS 4U-1 Y 4U-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.estanco} alt="Ducto estanco al agua: ØD y espesor e" style={{ flex: '0 1 30%' }} v={{ D: r ? String(r.D) : null, e: r ? String(r.e) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, DUCTO_ESTANCO_DN)}</Row>
          <Row label="L · longitud (para la masa total)" color={C.in} unit="mm"><input value={ls} onChange={e => setL(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} /></Row>
          <Row label="ØD · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label="e · espesor del conducto" color={C.out} unit="mm" bold>{r ? fmt(r.e, 1) : ''}</Row>
          <Row label="M · masa por metro (tabla 4U-2)" color={C.mid} unit="kg/m">{r ? fmt(r.M, 2) : ''}</Row>
          <Row label="m · masa para la longitud L = M · L / 1000" color={C.out} unit="kg" bold>{r && r.m != null ? fmt(r.m, 2) : ''}</Row>
          <Row label="COPIC" color={C.out} unit="" bold>{r ? String(r.copic) : ''}</Row>
          {notaJ('Ducto estanco al agua de acero. Diámetros, espesores y masas según tabla 4U-2 (la masa M se da por metro de ducto).')}
          <Fila3D id="est" inv3d={r && Lv != null && Lv > 0 ? { kind: 'tubeTight', D: d, L: Lv } : null} escena={r && Lv != null && Lv > 0 ? escenaDuctoEstanco({ D: r.D, e: r.e, L: Lv }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function TaponMacho() {
  const [ds, setD] = useDn('tpm.d', '125');
  const d = Number(ds), r = taponMacho(d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TAPÓN MACHO AISLADO (TABLA 4Q-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.taponq} alt="Tapón macho aislado" style={{ flex: '0 1 34%' }} v={{ d: String(d), D: r ? String(r.D) : null, L: r ? String(r.L) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, TAPON_MACHO_DN)}</Row>
          <Row label="ØD · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label="L · longitud" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Tapón macho para ductos aislados. Valores según tabla 4Q-1.')}
          <Fila3D id="tpm" inv3d={r ? { kind: 'capInsM', D: d } : null} escena={r ? escenaTaponMacho({ d, D: r.D, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function TaponHembra() {
  const [ds, setD] = useDn('tph.d', '125');
  const d = Number(ds), r = taponHembra(d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TAPÓN HEMBRA AISLADO (TABLA 4R-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.taponr} alt="Tapón hembra aislado" style={{ flex: '0 1 34%' }} v={{ d: String(d), D: r ? String(r.D) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, TAPON_HEMBRA_DN)}</Row>
          <Row label="ØD · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Tapón hembra para ductos aislados. Valores según tabla 4R-1. Parte recta: 30 mm.')}
          <Fila3D id="tph" inv3d={r ? { kind: 'capIns', D: d } : null} escena={r ? escenaTaponHembra({ d, D: r.D }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function AcoplamientoHembra() {
  const [ds, setD] = useDn('ach.d', '125');
  const d = Number(ds), r = acoplamientoHembra(d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>ACOPLAMIENTO HEMBRA CON AISLAMIENTO (TABLA 4P-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.acophembra} alt="Acoplamiento hembra con aislamiento" style={{ flex: '0 1 40%' }} v={{ d1: String(d), D1: r ? String(r.D1) : null, L: r ? String(r.L) : null }} />)}
          <Row label="Ød1 · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, ACOP_HEMBRA_DN)}</Row>
          <Row label="ØD1 · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D1) : ''}</Row>
          <Row label="L · longitud" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Acoplamiento hembra para ductos aislados. Valores según tabla 4P-1.')}
          <Fila3D id="ach" inv3d={r ? { kind: 'couplingInsF', D: d } : null} escena={r ? escenaAcopHembra({ d, D1: r.D1, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function AcoplamientoMacho() {
  const [ds, setD] = useDn('acm.d', '125');
  const d = Number(ds), r = acoplamientoMacho(d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>ACOPLAMIENTO MACHO AISLADO (TABLA 4O-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.acopmacho} alt="Acoplamiento macho aislado" style={{ flex: '0 1 46%' }} v={{ d1: String(d), D1: r ? String(r.D1) : null }} />)}
          <Row label="Ød1 · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, ACOP_MACHO_DN)}</Row>
          <Row label="ØD1 · diámetro exterior" color={C.out} unit="mm" bold>{r ? String(r.D1) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Acoplamiento macho para ductos aislados. Valores según tabla 4O-1.')}
          <Fila3D id="acm" inv3d={r ? { kind: 'couplingInsM', D: d } : null} escena={r ? escenaAcopMacho({ d, D1: r.D1 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function ReduccionHH() {
  const [d1s, setD1] = usePS('rhh.d1', '125'), [d2s, setD2] = usePS('rhh.d2', '80');
  const d1 = Number(d1s), opciones = reduccionHHd2(d1), d2 = opciones.includes(Number(d2s)) ? Number(d2s) : opciones[0], r = reduccionHH(d1, d2);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>REDUCCIONES HEMBRA-HEMBRA AISLADAS (TABLA 4Ñ-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS.redhh} alt="Reducción hembra-hembra aislada" style={{ flex: '0 1 52%' }} v={{ d1: String(d1), d2: String(d2), D1: r ? String(r.D1) : null, D2: r ? String(r.D2) : null, L: r ? String(r.L) : null }} />)}
          <Row label="Ød1 · diámetro nominal mayor" color={C.in} unit="mm">{selDN(d1s, setD1, REDUC_HH_D1)}</Row>
          <Row label="Ød2 · diámetro nominal menor" color={C.in} unit="mm">{selDN(String(d2), setD2, opciones)}</Row>
          <Row label="ØD1 · diámetro exterior mayor" color={C.out} unit="mm" bold>{r ? String(r.D1) : ''}</Row>
          <Row label="ØD2 · diámetro exterior menor" color={C.out} unit="mm" bold>{r ? String(r.D2) : ''}</Row>
          <Row label="L · distancia entre topes" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          {notaJ('Reducción hembra-hembra para ductos aislados. Valores según tabla 4Ñ-1. Parte recta tras cada tope: 30 mm.')}
          <Fila3D id="rhh" inv3d={r ? { kind: 'reducerIns', D: d1, D2: d2 } : null} escena={r ? escenaReduccionHH({ d1, d2, D1: r.D1, D2: r.D2, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function CodoDosRadios() {
  const { g, f1, inp, pos, avisos } = useFormTr();
  const [a, setA] = usePS('c2r.a', ''), [b, setB] = usePS('c2r.b', ''), [a1, setA1] = usePS('c2r.a1', ''), [r1, setR1] = usePS('c2r.r1', '');
  const r = codo2Radios({ A: pos(a), B: pos(b), A1: pos(a1), R1: r1 === '' ? null : parseNum(r1) });
  const v: Record<string, string | null> = { R2h: r.R2 != null ? `A+R1=${f1(r.R2)}` : null, R2b: r.R2 != null ? `A+R1=${f1(r.R2)}` : null, AB: pos(a) && pos(b) ? `A=${f1(pos(a))}\nB=${f1(pos(b))}` : null, R1: r.R1 != null ? `R1=${f1(r.R1)}` : null, R2: r.R2 != null ? `R2=${f1(r.R2)}` : null, A1B: pos(a1) && pos(b) ? `A1=${f1(pos(a1))}  B=${f1(pos(b))}` : null };
  const escena = r.ok ? escenaCodo2R({ A: pos(a)!, B: pos(b)!, A1: pos(a1)!, R1: r.R1! }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODO REDUCCIÓN DE DOS RADIOS (DOBLE RADIO)</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_TR.c2r} v={v} alt="Codo de dos radios: A×B, A1×B, R1, R2" maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
          {avisos(r.errores, r.avisos)}
          <Row label="A · alto nominal de entrada, en el plano del codo (sin material)" color={C.in} unit="mm">{inp(a, setA)}</Row>
          <Row label="B · ancho nominal (constante, perpendicular al plano)" color={C.in} unit="mm">{inp(b, setB)}</Row>
          <Row label="A1 · alto nominal de salida" color={C.in} unit="mm">{inp(a1, setA1)}</Row>
          <Row label="R1 · radio interior (por defecto A/2)" color={C.in} unit="mm">{inp(r1, setR1, false, r.R1 != null ? f1(r.R1) : '')}</Row>
          <Row label="R2 = A + R1 · radio exterior" color={C.mid} unit="mm">{f1(r.R2)}</Row>
          <Row label="Desplazamiento del centro de R2 respecto al de R1 (A1 − A)" color={C.mid} unit="mm">{f1(r.xc2)}</Row>
          <Row label="Sección de entrada A × B" color={C.mid} unit="mm²">{r.areaIni != null ? fmt(r.areaIni, 0) : ''}</Row>
          <Row label="Sección de salida A1 × B" color={C.mid} unit="mm²">{r.areaFin != null ? fmt(r.areaFin, 0) : ''}</Row>
          <Row label="Dimensión total vertical = A + R1" color={C.out} bold unit="mm">{f1(r.altoTotal)}</Row>
          <Row label="Dimensión total horizontal = A1 + R1" color={C.out} bold unit="mm">{f1(r.anchoTotal)}</Row>
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>Codo de 90°: radio interior R1 y radio exterior R2 = A + R1, con centros distintos cuando A1 ≠ A. Medidas nominales, sin material.</td></tr>
          <Fila3D id="c2r" escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

