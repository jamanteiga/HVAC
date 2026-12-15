import React from 'react';
import { useContext, useState } from 'react';
import { usePS } from '../calcState';
import { Button, Card, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle } from '@fluentui/react-components';
import { bridaCircularNoEstanca, bridaCircularTipo4, bridaRectangularTipo4, bridaRectangularTipo6, bridaRectangularTipo1, bridaRectangularTipo2, bridaRectangularRadio, pesoBridaRectangularRadio, bridaCircularTipo2, ESPIRO_COPIC, ESPIRO_DIAMETROS, espesorEspiro, F_MIN, F_MIN_RECT, pesoBridaCircular, pesoBridaRectangular, remache } from '../engine/components';
import { parseNum } from './DataGrid';
import { FigBridaRadio, FigBridaRadioDet } from './FigBrida6';
import { FotoCotas, COTAS, cotaNum as cn } from './FotoCotas';
import { escenaBridaCircular, escenaBridaRect } from '../engine/escena3d';
import { Ampliable, C, Fila3D, Grande, Row, cell, f1, field, fmt, imgBasis2, imgBasis3 } from './m6common';
import { useDn } from './dimTrabajo';
import { useNav } from '../nav';
import { SECCIONES } from './seccionesM6';

/** Enlace de vuelta a la ficha de penetraciones tipo 2 (6.14.3), que usa esta brida. */
function FilaPenetracion() {
  const ir = useNav(x => x.setModule); const num = SECCIONES.find(x => x.sub === 'pT2')?.num;
  return <Row label={`Se usa en penetraciones tipo 2 · ${num ?? ''}`} color={C.out} unit="" bold><Button size="small" appearance="primary" data-testid="abrir-penetracion" onClick={() => num && ir(num)}>Abrir la ficha de la penetración</Button></Row>;
}

export function BridaCircularNoEstanca({ t4 = false }: { t4?: boolean }) {
  const g = useContext(Grande);
  const [d, setD] = useDn(`bcne${t4?4:1}.` + 'd', ''), [tipo, setTipo] = usePS<'circular' | 'espiro'>(`bcne${t4?4:1}.` + 'tipo', 'circular'), [f, setF] = usePS(`bcne${t4?4:1}.` + 'f', '35');
  const dd = parseNum(d), ff = parseNum(f);
  const esp = tipo === 'espiro';
  const r = dd != null && dd > 0 && ff != null ? (t4 ? bridaCircularTipo4 : bridaCircularNoEstanca)({ dDucto: dd, espiro: tipo === 'espiro', f: ff }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{t4 ? 'BRIDA CIRCULAR TIPO 4 PARA MALLAS Y ESPIROTUBO' : 'BRIDA CIRCULAR TIPO 1 PARA DUCTO NO ESTANCO'}</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS[t4 ? 'brida4' : 'brida-circular']} alt="Brida circular: Di, Db, De y taladros" style={{ flex: `0 1 ${imgBasis2(g)}` }} v={{ Di: cn(r?.Di), Db: cn(r?.Db), De: cn(r?.De), n: r ? String(r.n) : null }} />{t4 ? <FotoCotas cfg={COTAS['brida4-detalle']} alt="Detalle de la brida" style={{ flex: `0 1 ${imgBasis3(g)}` }} mal={['esp']} v={{ esp: r ? cn(esp ? espesorEspiro(dd!) : 3) : esp ? null : '3' }} /> : <img loading="lazy" decoding="async" src='./img/brida-detalle.png' alt="Detalle de la brida" style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />}</div></td></tr>
          <Row label="Tipo de ducto" color={C.in} unit=""><select value={tipo} onChange={e => { const t = e.target.value as any; setTipo(t); if (t === 'espiro' && !ESPIRO_DIAMETROS.includes(parseNum(d) ?? -1)) setD(''); }} style={field}><option value="circular" style={{ color: '#111' }}>Circular</option><option value="espiro" style={{ color: '#111' }}>Espirotubo</option></select></Row>
          <Row label={esp ? 'ØDe ducto (espirotubo, diámetros disponibles)' : 'ØDe ducto'} color={C.in} unit="mm">{esp
            ? <select value={d} onChange={e => setD(e.target.value)} style={field}><option value="" style={{ color: '#111' }}>—</option>{ESPIRO_DIAMETROS.map(v => <option key={v} value={String(v)} style={{ color: '#111' }}>{v}</option>)}</select>
            : <input value={d} onChange={e => setD(e.target.value)} inputMode="decimal" style={field} />}</Row>
          <Row label={`F (mínimo ${F_MIN} mm)`} color={C.in} unit="mm"><input value={f} onChange={e => setF(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label={tipo === 'espiro' ? 'Holgura ØDi = ØDe ducto + 5' : 'Holgura ØDi = ØDe ducto + 2'} color={C.mid} unit="mm">{r ? fmt(r.holgura, 0) : ''}</Row>
          <Row label="F aplicado" color={C.mid} unit="mm"><span style={{ color: r?.fCorregido ? '#b00020' : undefined }}>{r ? fmt(r.fAplicado, 2) : ''}</span></Row>
          <Row label={t4 ? 'n calculado = ØDb · 3,14 / 150 (mín. 3)' : 'n calculado = ØDb · 3,14 / 60'} color={C.mid} unit="">{r ? fmt(r.nCalc, 2) : ''}</Row>
          {t4 && <Row label="Fijación al ducto: remache POP cerrado Ø4,8" color={C.mid} unit="">{null}</Row>}
          {esp
            ? <Row label="Espesor de la brida (espirotubo)" color={C.mid} unit="mm">{r ? fmt(espesorEspiro(dd!), 1) : ''}</Row>
            : <Row label="Espesor de la brida" color={C.mid} unit="mm">3</Row>}
          {esp
            ? <Row label="Material · espirotubo" color={C.mid} unit="">{null}</Row>
            : <Row label="Material · chapa de acero galvanizada, 3 mm de espesor" color={C.mid} unit="">{null}</Row>}
          <Row label="ØDi" color={C.out} unit="mm" bold>{r ? fmt(r.Di) : ''}</Row>
          <Row label="ØDb" color={C.out} unit="mm" bold>{r ? fmt(r.Db) : ''}</Row>
          <Row label="ØDe" color={C.out} unit="mm" bold>{r ? fmt(r.De) : ''}</Row>
          <Row label="n (nº de taladros)" color={C.out} unit="" bold>{r ? r.n : ''}</Row>
          <Row label="Peso de la brida" color={C.out} unit="kg" bold>{r ? fmt(pesoBridaCircular(r.De, r.Di, r.n, esp ? espesorEspiro(dd!) : 3, t4 ? 7 : 12), 3) : ''}</Row>
          {r?.fCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>F inferior al mínimo: se aplica {F_MIN} mm.</td></tr>}
          <Fila3D id={`bcne${t4?4:1}`} escena={r && dd ? escenaBridaCircular({ De: r.De, Di: r.Di, Db: r.Db, n: r.n, t: esp ? espesorEspiro(dd) : 3, dTal: t4 ? 7 : 12, dDucto: dd, paredDucto: esp ? espesorEspiro(dd) : 1, collar: t4 ? 30 : 35 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function BridaRectangular({ tipo }: { tipo: 1 | 2 | 3 }) {
  const g = useContext(Grande);
  const [a, setA] = usePS(`br${tipo}.` + 'a', ''), [w, setW] = usePS(`br${tipo}.` + 'w', ''), [f1, setF1] = usePS(`br${tipo}.` + 'f1', '35'), [f2, setF2] = usePS(`br${tipo}.` + 'f2', '35');
  const rr = 14; // radio de esquina R = 15 mm en todas las bridas rectangulares (R = radio ext. + 1)
  const aa = parseNum(a), ww = parseNum(w), p1 = parseNum(f1), p2 = parseNum(f2);
  const r = aa != null && aa > 0 && ww != null && ww > 0 && p1 != null && p2 != null && true ? (tipo === 1 ? bridaRectangularTipo1({ alto: aa, ancho: ww, f1: p1, f2: p2 }) : tipo === 2 ? bridaRectangularTipo2({ alto: aa, ancho: ww, f1: p1, f2: p2 }) : bridaRectangularRadio({ alto: aa, ancho: ww, f1: p1, f2: p2, rExt: rr })) : null;
  const R = tipo === 3 ? 15 : null;
  const rMal = r != null && R != null && 2 * R > Math.min(r.B, r.C);
  const bc = r != null && r.B < r.C;
  const [popup, setPopup] = useState(false);
  const alBlur = () => { if (bc) setPopup(true); };
  const inp = (v: string, set: (s: string) => void, mal = false) => <input value={v} onChange={e => set(e.target.value)} onBlur={alBlur} inputMode="decimal" style={{ ...field, color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400, borderBottom: mal ? '2px solid #b00020' : field.borderBottom }} />;
  const rojo = (c?: boolean) => ({ color: c ? '#b00020' : undefined });
  return (
    <>
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{tipo === 1 ? 'BRIDA RECTANGULAR TIPO 1 PARA UNIÓN ENTRE DUCTO NO ESTANCO-DUCTO ESTANCO' : tipo === 2 ? 'BRIDA RECTANGULAR TIPO 2 PARA DUCTO ESTANCO-ESTANCO' : 'BRIDA RECTANGULAR CON RADIO DE CURVATURA INTERIOR PARA DUCTO ESTANCO-ESTANCO'}</th></tr></thead>
        <tbody>
          {tipo === 3 && <FilaPenetracion />}
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>{tipo === 3 ? <><div style={{ flex: `0 1 ${imgBasis2(g)}`, minWidth: 0 }}><FigBridaRadio mal={bc ? ['B', 'C'] : []} v={{ D: cn(r?.D), M: cn(r?.M), B: cn(r?.B), E: cn(r?.E), N: cn(r?.N), C: cn(r?.C), n: r ? String(r.n) : null, F1: cn(r?.F1), F2: cn(r?.F2), R: cn(R) }} /></div><div style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0 }}><FigBridaRadioDet v={{ F: cn(r?.F1) === cn(r?.F2) ? cn(r?.F1) : null, esp: String(r?.espesor ?? 6) }} /></div></> : <><FotoCotas cfg={COTAS[tipo === 1 ? 'brida-rect' : tipo === 2 ? 'brida-rect2' : 'brida-radio']} alt="Brida rectangular: D, E, M, N, B, C, F1, F2" style={{ flex: `0 1 ${imgBasis2(g)}` }} mal={bc ? ['B', 'C'] : []} v={{ D: cn(r?.D), M: cn(r?.M), B: cn(r?.B), E: cn(r?.E), N: cn(r?.N), C: cn(r?.C), n: r ? String(r.n) : null, F1: cn(r?.F1), F2: cn(r?.F2), R: cn(R) }} />{tipo === 1 ? <FotoCotas cfg={COTAS['brida-rect-detalle']} alt="Detalle 6C-2: perfil, F, taladro Ø12" style={{ flex: `0 1 ${imgBasis3(g)}` }} mal={['esp']} v={{ esp: String(r?.espesor ?? 4) }} /> : <img loading="lazy" decoding="async" src={tipo === 2 ? './img/brida-rect2-detalle.png' : './img/brida-radio-detalle.png'} alt={tipo === 2 ? 'Detalle 6F-2: chapa, F, taladro Ø12' : 'Detalle 6H-2: chapa, F, taladro Ø12'} style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />}</>}</div></td></tr>
          {bc && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: B debe ser ≥ C (ancho W ≥ alto A). Valores incorrectos en rojo: corrige A y W.</td></tr>}
          <Row label="Alto del conducto (A)" color={C.in} unit="mm">{inp(a, setA, bc)}</Row>
          <Row label="Ancho del conducto (W)" color={C.in} unit="mm">{inp(w, setW, bc)}</Row>
          <Row label={`F1 (mínimo ${F_MIN_RECT} mm)`} color={C.in} unit="mm">{inp(f1, setF1)}</Row>
          <Row label={`F2 (mínimo ${F_MIN_RECT} mm)`} color={C.in} unit="mm">{inp(f2, setF2)}</Row>
          <Row label="Ancho interior brida (B) = W + 2  (B ≥ C)" color={C.mid} unit="mm"><span style={rojo(bc)}>{r ? fmt(r.B) : ''}</span></Row>
          <Row label="Alto interior brida (C) = A + 2" color={C.mid} unit="mm"><span style={rojo(bc)}>{r ? fmt(r.C) : ''}</span></Row>
          <Row label="Ancho patrón taladros (M) = D − 30" color={C.mid} unit="mm">{r ? fmt(r.M) : ''}</Row>
          <Row label="Alto patrón taladros (N) = E − 30" color={C.mid} unit="mm">{r ? fmt(r.N) : ''}</Row>
          <Row label="F1 aplicado" color={C.mid} unit="mm"><span style={rojo(r?.f1Corregido)}>{r ? fmt(r.F1) : ''}</span></Row>
          <Row label="F2 aplicado" color={C.mid} unit="mm"><span style={rojo(r?.f2Corregido)}>{r ? fmt(r.F2) : ''}</span></Row>
          {tipo === 1 && <Row label="Espesor de la brida" color={C.mid} unit="mm">4</Row>}
          {tipo === 1 && <Row label="Material · chapa de acero galvanizada, 4 mm de espesor" color={C.mid} unit="">{null}</Row>}
          {tipo !== 1 && <Row label="Espesor de la brida" color={C.mid} unit="mm">6</Row>}
          {tipo === 3 && <Row label="R (radio de esquina)" color={C.mid} unit="mm">15</Row>}
          <Row label={tipo === 3 ? 'Material · chapa de 6 mm' : r ? `Material · ${r.material}` : tipo === 1 ? 'Material · chapa de 6 mm (F > 35) / perfil 35x6 (F = 35)' : 'Material · chapa de 6 mm (F > 35) / pletina 35x6 (F = 35)'} color={C.mid} unit="">{null}</Row>
          <Row label="Ancho total exterior brida (D) = B + 2·F2" color={C.out} unit="mm" bold>{r ? fmt(r.D) : ''}</Row>
          <Row label="Alto total brida (E) = C + 2·F1" color={C.out} unit="mm" bold>{r ? fmt(r.E) : ''}</Row>
          <Row label="n (nº de taladros Ø12)" color={C.out} unit="" bold>{r ? r.n : ''}</Row>
          <Row label="Peso de la brida" color={C.out} unit="kg" bold>{r ? fmt((tipo === 3 ? pesoBridaRectangularRadio(r.D, r.E, r.B, r.C, R!, r.n, r.espesor) : pesoBridaRectangular(r.D, r.E, r.B, r.C, r.n, r.espesor)), 3) : ''}</Row>
          {r && <tr><td colSpan={3} style={{ ...cell, fontSize: 13 }}>Taladros por lado: {r.nM} en M · {r.nN} en N (esquinas compartidas).</td></tr>}
          {rMal && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>El radio R es demasiado grande para el hueco interior (2·R &gt; menor lado interior).</td></tr>}
          {(r?.f1Corregido || r?.f2Corregido) && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>F inferior al mínimo: se aplica {F_MIN_RECT} mm.</td></tr>}
          <Fila3D id={`br${tipo}`} escena={r && aa && ww ? escenaBridaRect({ D: r.D, E: r.E, B: r.B, C: r.C, M: r.M, N: r.N, t: r.espesor, dTal: 12, alto: aa, ancho: ww, R: tipo === 3 ? R : null, collar: tipo === 1 ? 35 : 0 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
    <Dialog open={popup} onOpenChange={(_, d) => setPopup(d.open)}>
        <DialogSurface><DialogBody>
          <DialogTitle>Aviso · brida rectangular</DialogTitle>
          <DialogContent>Se exige B ≥ C: el ancho del conducto (W) debe ser mayor o igual que el alto (A). Ahora B = {r ? fmt(r.B) : ''} mm y C = {r ? fmt(r.C) : ''} mm. Corrige los valores marcados en rojo.</DialogContent>
          <DialogActions><Button appearance="primary" onClick={() => setPopup(false)}>Aceptar</Button></DialogActions>
        </DialogBody></DialogSurface>
      </Dialog>
    </>
  );
}


export function BridaRectangularMallas({ t6 = false }: { t6?: boolean }) {
  const g = useContext(Grande);
  const [a, setA] = usePS(`brm${t6?6:4}.` + 'a', ''), [w, setW] = usePS(`brm${t6?6:4}.` + 'w', ''), [e, setE] = usePS(`brm${t6?6:4}.` + 'e', ''), [rx, setRx] = usePS(`brm${t6?6:4}.` + 'rx', '');
  const aa = parseNum(a), ww = parseNum(w), rr = parseNum(rx), ee = t6 ? 4 : parseNum(e);
  const r = aa != null && aa > 0 && ww != null && ww > 0 && (!t6 || (rr != null && rr >= 0)) ? (t6 ? bridaRectangularTipo6({ alto: aa, ancho: ww, rExt: rr! }) : bridaRectangularTipo4({ alto: aa, ancho: ww })) : null;
  const R = t6 && rr != null ? rr + 1 : null;
  const rMal = r != null && R != null && 2 * R > Math.min(r.B, r.C);
  const bc = r != null && r.B < r.C;
  const [popup, setPopup] = useState(false);
  const alBlur = () => { if (bc) setPopup(true); };
  const inp = (v: string, set: (s: string) => void, mal = false) => <input value={v} onChange={x => set(x.target.value)} onBlur={alBlur} inputMode="decimal" style={{ ...field, color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400, borderBottom: mal ? '2px solid #b00020' : field.borderBottom }} />;
  const rojo = (c?: boolean) => ({ color: c ? '#b00020' : undefined });
  return (
    <>
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{t6 ? 'BRIDA RECTANGULAR TIPO 6 PARA MONTAJE EN MALLAS Y PENETRACIONES' : 'BRIDA RECTANGULAR TIPO 4 PARA MALLAS'}</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS[t6 ? 'brida-rect6' : 'brida-rect4']} alt="Brida rectangular: D, E, M, N, B, C, taladros Ø7" style={{ flex: `0 1 ${imgBasis2(g)}` }} mal={bc ? ['B', 'C'] : []} v={{ D: cn(r?.D), M: cn(r?.M), B: cn(r?.B), E: cn(r?.E), N: cn(r?.N), C: cn(r?.C), n: r ? String(r.n) : null, R: cn(R) }} />{t6 ? <img loading="lazy" decoding="async" src='./img/brida-rect6-detalle.png' alt="Detalle: chapa, F = 30, taladro Ø7" style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} /> : <FotoCotas cfg={COTAS['brida-rect4-detalle']} alt="Detalle brida tipo 4" style={{ flex: `0 1 ${imgBasis3(g)}` }} mal={['esp']} v={{ esp: ee != null && ee > 0 ? cn(ee) : null }} />}</div></td></tr>
          {bc && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: B debe ser ≥ C (ancho W ≥ alto A). Valores incorrectos en rojo: corrige A y W.</td></tr>}
          <Row label="Alto del conducto (A)" color={C.in} unit="mm">{inp(a, setA, bc)}</Row>
          <Row label="Ancho del conducto (W)" color={C.in} unit="mm">{inp(w, setW, bc)}</Row>
          {t6 ? <Row label="Radio exterior ducto" color={C.in} unit="mm">{inp(rx, setRx)}</Row> : <Row label="Espesor del conducto" color={C.in} unit="mm">{inp(e, setE)}</Row>}
          <Row label="Ancho interior brida (B) = W + 2  (B ≥ C)" color={C.mid} unit="mm"><span style={rojo(bc)}>{r ? fmt(r.B) : ''}</span></Row>
          <Row label="Alto interior brida (C) = A + 2" color={C.mid} unit="mm"><span style={rojo(bc)}>{r ? fmt(r.C) : ''}</span></Row>
          <Row label="Ancho patrón taladros (M) = D − 30" color={C.mid} unit="mm">{r ? fmt(r.M) : ''}</Row>
          <Row label="Alto patrón taladros (N) = E − 30" color={C.mid} unit="mm">{r ? fmt(r.N) : ''}</Row>
          {t6 && <Row label="R = radio exterior ducto + 1" color={C.mid} unit="mm">{R != null ? fmt(R) : ''}</Row>}
          {t6 ? <Row label="Espesor de la brida" color={C.mid} unit="mm">4</Row> : <Row label="Espesor de la brida (= espesor del conducto)" color={C.mid} unit="mm">{ee != null && ee > 0 ? fmt(ee, 1) : ''}</Row>}
          {t6 ? <Row label="Chapa de acero de 4 mm" color={C.mid} unit="">{null}</Row> : <Row label="Chapa de acero galvanizada del mismo espesor que el conducto" color={C.mid} unit="">{null}</Row>}
          {!t6 && <Row label="Remache POP cerrado Ø4,8 · separación máx. 40 mm" color={C.mid} unit="">{null}</Row>}
          <Row label="Ancho total exterior brida (D) = B + 60" color={C.out} unit="mm" bold>{r ? fmt(r.D) : ''}</Row>
          <Row label="Alto total brida (E) = C + 60" color={C.out} unit="mm" bold>{r ? fmt(r.E) : ''}</Row>
          <Row label="n (nº de taladros Ø7)" color={C.out} unit="" bold>{r ? r.n : ''}</Row>
          <Row label="Peso de la brida" color={C.out} unit="kg" bold>{r && ee != null && ee > 0 ? fmt(t6 ? pesoBridaRectangularRadio(r.D, r.E, r.B, r.C, R!, r.n, ee, 7) : pesoBridaRectangular(r.D, r.E, r.B, r.C, r.n, ee, 7), 3) : ''}</Row>
          {r && <tr><td colSpan={3} style={{ ...cell, fontSize: 13 }}>Taladros por lado: {r.nM} en M · {r.nN} en N (esquinas compartidas). {t6 ? 'Brida para montaje en mallas y penetraciones.' : 'Brida para montaje de mallas según hoja 8C.'}</td></tr>}
          {rMal && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>El radio R es demasiado grande para el hueco interior (2·R &gt; menor lado interior).</td></tr>}
          <Fila3D id={`brm${t6?6:4}`} escena={r && aa && ww ? escenaBridaRect({ D: r.D, E: r.E, B: r.B, C: r.C, M: r.M, N: r.N, t: t6 ? 4 : 4, dTal: 7, alto: aa, ancho: ww, R: t6 ? R : null, malla: true, collar: t6 ? 0 : 30 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
    <Dialog open={popup} onOpenChange={(_, d) => setPopup(d.open)}>
        <DialogSurface><DialogBody>
          <DialogTitle>Aviso · brida rectangular</DialogTitle>
          <DialogContent>Se exige B ≥ C: el ancho del conducto (W) debe ser mayor o igual que el alto (A). Ahora B = {r ? fmt(r.B) : ''} mm y C = {r ? fmt(r.C) : ''} mm. Corrige los valores marcados en rojo.</DialogContent>
          <DialogActions><Button appearance="primary" onClick={() => setPopup(false)}>Aceptar</Button></DialogActions>
        </DialogBody></DialogSurface>
      </Dialog>
    </>
  );
}


export function BridaCircularTipo2() {
  const g = useContext(Grande);
  const [d, setD] = useDn('bc2.' + 'd', ''), [f, setF] = usePS('bc2.' + 'f', '35');
  const dd = parseNum(d), ff = parseNum(f);
  const r = dd != null && dd > 0 && ff != null ? bridaCircularTipo2({ dDucto: dd, f: ff }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>BRIDA CIRCULAR TIPO 2 PARA DUCTO ESTANCO-ESTANCO</th></tr></thead>
        <tbody>
          <FilaPenetracion />
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS.brida2} alt="Brida circular tipo 2: D1, Db, De y taladros" style={{ flex: `0 1 ${imgBasis2(g)}` }} v={{ D1: cn(r?.D1), Db: cn(r?.Db), De: cn(r?.De), n: r ? String(r.n) : null }} /><img loading="lazy" decoding="async" src="./img/brida2-detalle.png" alt="Detalle 6E-2: espesor 6, F, taladro Ø12" style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} /></div></td></tr>
          <Row label="ØDe ducto" color={C.in} unit="mm"><input value={d} onChange={e => setD(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label={`F (mínimo ${F_MIN} mm)`} color={C.in} unit="mm"><input value={f} onChange={e => setF(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Holgura ØD1 = ØDe ducto + 2" color={C.mid} unit="mm">{r ? fmt(2, 0) : ''}</Row>
          <Row label="F aplicado" color={C.mid} unit="mm"><span style={{ color: r?.fCorregido ? '#b00020' : undefined }}>{r ? fmt(r.fAplicado, 2) : ''}</span></Row>
          <Row label="n calculado = ØDb · 3,14 / 60" color={C.mid} unit="">{r ? fmt(r.nCalc, 2) : ''}</Row>
          <Row label="Espesor de la brida" color={C.mid} unit="mm">6</Row>
          <Row label="Material · chapa de 6 mm" color={C.mid} unit="">{null}</Row>
          <Row label="ØD1" color={C.out} unit="mm" bold>{r ? fmt(r.D1) : ''}</Row>
          <Row label="ØDb" color={C.out} unit="mm" bold>{r ? fmt(r.Db) : ''}</Row>
          <Row label="ØDe" color={C.out} unit="mm" bold>{r ? fmt(r.De) : ''}</Row>
          <Row label="n (nº de taladros)" color={C.out} unit="" bold>{r ? r.n : ''}</Row>
          <Row label="Peso de la brida" color={C.out} unit="kg" bold>{r ? fmt(pesoBridaCircular(r.De, r.D1, r.n, 6), 3) : ''}</Row>
          {r?.fCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>F inferior al mínimo: se aplica {F_MIN} mm.</td></tr>}
          <Fila3D id="bc2" escena={r && dd ? escenaBridaCircular({ De: r.De, Di: r.D1, Db: r.Db, n: r.n, t: 6, dTal: 12, dDucto: dd }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


