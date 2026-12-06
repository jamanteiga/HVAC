import { createContext, useContext, useEffect, useRef } from 'react';
import { usePS } from '../calcState';
import { Button, Card, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger, Text, Title3 } from '@fluentui/react-components';
import { penetracionTipo2, PEN_THK, PEN_E1, PEN_L_MIN, PenTipo, bridaCircularNoEstanca, bridaCircularTipo4, bridaRectangularTipo4, bridaRectangularTipo6, bridaRectangularTipo1, bridaRectangularTipo2, bridaRectangularRadio, pesoBridaRectangularRadio, bridaCircularTipo2, ESPIRO_COPIC, ESPIRO_DIAMETROS, JUNTA_DN, JUNTA_ESPIRO, ABRAZADERA, juntaCircular, juntaRectangular, espesorEspiro, F_MIN, F_MIN_RECT, pesoBridaCircular, pesoBridaRectangular } from '../engine/components';
import { parseNum } from './DataGrid';
import { FotoCotas, COTAS, cotaNum as cn } from './FotoCotas';
import type { CotasCfg } from './FotoCotas';
import { lazyRetry } from './lazyRetry';
import { useFavM6 } from './favM6';
import { useConj } from './conjM6';
import { Suspense, useMemo, useState } from 'react';
import { escenaBridaCircular, escenaBridaRect, escenaPenetracion, escenaJuntaCirc, escenaJuntaRect, escenaCodoRect, escenaGajos } from '../engine/escena3d';
import type { Escena } from '../engine/escena3d';
import { PLENUM_DN1, plenumDn2, plenumMBB, DIF_PKA_DN, difusorPKA, REJ_GS23_TAM, rejillaGS23, VALVULA_ND, valvulaMariposa, CODO_VALVULA, PERNO_24D, TUERCA_24D, ARANDELA_24D, TORNILLO_APOYO_24D, PLACA_AC_24D, PLACA_AL_24D } from '../engine/components';
import { escenaPKA, escenaGS23, escenaValvula } from '../engine/escena3d';
import { notasConducto, AREA_ACERO_M2 } from '../engine/components';
import * as ENG from '../engine/components';
import { DAMPER, DAMPER_DN, damper, distanciasPRA, DIAFRAGMA_MAT, diafragmaRect } from '../engine/components';
import type { DamperTipo } from '../engine/components';
import { escenaDamper } from '../engine/escena3d';
import { acoplamientoMacho, ACOP_MACHO_DN, acoplamientoHembra, ACOP_HEMBRA_DN } from '../engine/components';
import { KOOLAIR_21SVC, koolairSeleccion } from '../engine/components';
import { escenaKoolair } from '../engine/escena3d';
import { difusorNoComercial, DIFUSOR_NOM, MAT_12D, terminalRejilla, REJ_SUM_NOM, REJ_EXT_NOM } from '../engine/components';
import { escenaDifusor, escenaRejilla } from '../engine/escena3d';
import { bellmouthCircular, bellmouthRectangular, chapa1A1 } from '../engine/components';
import { escenaBellCirc, escenaBellRect } from '../engine/escena3d';
import { terminalCircular, terminalRectangular, TERM_ILKNF, TERM_ILRNU, TERM_ESNU, terminalComercial } from '../engine/components';
import type { TermCom } from '../engine/components';
import { escenaTerminalCircular, escenaTerminalRect, escenaTermILKNF, escenaTermILRNU, escenaTermESNU } from '../engine/escena3d';
import { mallaRectangular, mallaRectangularDesdeEF, codoSoldable, CODO_SOLD_DN, mallaCircular, MALLA_MAT_INT, MALLA_MAT_EXT } from '../engine/components';
import { escenaMallaRect, escenaCodoSoldable, escenaMallaCircular } from '../engine/escena3d';
import { espiroAislado, ESPIRO_AIS_DN, ESPIRO_AIS_L_MIN, ESPIRO_AIS_L_MAX, espiroAcustico, ESPIRO_AC_DN, ductoEstanco, DUCTO_ESTANCO_DN } from '../engine/components';
import { escenaEspiroAis, escenaDuctoEstanco } from '../engine/escena3d';
import { taponMacho, taponHembra, TAPON_MACHO_DN, TAPON_HEMBRA_DN } from '../engine/components';
import { escenaTaponMacho, escenaTaponHembra, escenaAcopHembra, escenaAcopMacho } from '../engine/escena3d';
import { transicionCircular, transicionRectangular, transicionCircRect, codo2Radios, TRANS_L_STD } from '../engine/components';
import { escenaTransicion, escenaCodo2R } from '../engine/escena3d';
import { derivacion, DERIV_X_DEFECTO, type TipoDeriv } from '../engine/components';
import { escenaDerivacion, escenaJuntaCircNoAc, escenaJuntaRectNoAc } from '../engine/escena3d';
import { remache, juntaCircularNoAcustica, juntaRectNoAcustica, remachesPorFila, perfilMetu, metuIntermedias, JUNTA_COPIC, REMACHE_SEP_MAX, MANGUITO, ACOPLAMIENTO, BRIDADA, METU_ALTURA, METU_COPIC, METU_SEP_MAX, METU_PRESION } from '../engine/components';
import type { MatRemache, SerieMetu } from '../engine/components';
import { penetracionTipo1, penetracionTipo3, penetracionTipo45, tuboCompensacion, CODOS_ACERO, CODOS_ACERO_DN, TUBO_DN, DERIV90_D1, deriv90D3, derivacion90Comercial, derivacion90Aislada, DERIV90A_D3, codoAislado, CODO_AIS_DN, REDUC_HH_D1, reduccionHHd2, reduccionHH, aEmbocadura, nwtValores, HELICOIDAL, HELICOIDAL_DN, NWT_DN, reduccionNWT, acoplamientoNWT, codoNWT, derivacion45NWT, CODO_NWT_ANGULOS, PEN1_L } from '../engine/components';
import { escenaPenTipo1, escenaPenTipo3, escenaPenTipo45, escenaTuboAcero, escenaCodoAcero, escenaNWT, escenaDeriv90, escenaDeriv90Ais, escenaCodoAislado, escenaReduccionHH } from '../engine/escena3d';
import { codoRectangular, codoGajos, TABLA_1E1, CODO_MAX_ASPECTO, CODO_X_DEFLECTORES } from '../engine/components';

// Colores de la hoja: verde = dato manual · violeta = cálculo intermedio · amarillo = medidas finales.
const C = { in: '#b9e6a5', mid: '#d9c4f0', out: '#fff3a6', head: '#00b0f0' };
const cell: React.CSSProperties = { padding: '4px 8px', color: '#111', borderBottom: '1px solid rgba(0,0,0,.12)' };
const fmt = (v: number, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const TituloCtx = createContext('');
const pn = (x: string) => { const v = parseNum(x); return v == null ? NaN : v; };
const BtnConj = ({ masa }: { masa: number }) => {
  const tit = useContext(TituloCtx); const add = useConj(x => x.add); const [ok, setOk] = useState(false);
  return <button className="no-print" title="Añadir esta masa al conjunto (apartado «Conjunto de componentes»)" data-testid="add-conj" onClick={() => { add(tit, masa); setOk(true); setTimeout(() => setOk(false), 1200); }} style={{ marginRight: 8, fontSize: 12, cursor: 'pointer', border: '1px solid #555', borderRadius: 4, background: '#fff', color: '#111', padding: '0 5px' }}>{ok ? '✓' : '＋ conjunto'}</button>;
};
const Row = ({ label, color, children, unit, bold }: any) => {
  const m = typeof label === 'string' && /^[mM] · masa/.test(label) && unit === 'kg' && color === C.out && typeof children === 'string' ? pn(children) : NaN;
  return (<tr style={{ background: color, fontWeight: bold ? 700 : 400 }}><td style={cell}>{label}</td><td style={{ ...cell, textAlign: 'right', width: 160 }}>{Number.isFinite(m) && m > 0 && <BtnConj masa={m} />}{children}</td><td style={{ ...cell, textAlign: 'center', width: 60 }}>{unit}</td></tr>);
};
const field: React.CSSProperties = { width: 140, background: 'transparent', color: '#111', border: 'none', borderBottom: '1px solid #555', textAlign: 'right', fontSize: 16, padding: '2px 0' };

// Vista ampliada: doble clic sobre una tabla la abre en una ventana grande (X o Esc para cerrar).
// El contenido ampliado es el mismo elemento (mismo estado), así que los datos se sincronizan con la tabla origen.
const Grande = createContext(false);
const ZOOM = 1.3, BASE_W = 880; // ancho base (px) de la tabla ampliada antes del zoom
const imgBasis = (g: boolean) => (g ? 'calc(48% - 4px)' : 'calc(31.25% - 4px)');
const imgBasis2 = (g: boolean) => (g ? 'calc(58% - 4px)' : 'calc(52% - 4px)'); // imagen principal (con cotas) algo mayor
const imgBasis3 = (g: boolean) => (g ? 'calc(38% - 4px)' : 'calc(44% - 4px)');
const Visor3D = lazyRetry(() => import('./Visor3D').then(m => ({ default: m.Visor3D })));
/** Fila con checkbox «Ver 3D» al final de cada tabla; el visor three.js se carga solo al activarlo. */
function Fila3D({ escena, id }: { escena: Escena | null; id: string }) {
  const [abierto, setAbierto] = useState(false);
  const clave = escena ? JSON.stringify(escena) : '';
  const esc = useMemo(() => (escena ? (JSON.parse(clave) as Escena) : null), [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <tr><td colSpan={3} style={{ background: '#fff', padding: '6px 8px' }}>
      <Button appearance="primary" data-testid={'ver3d-' + id} onClick={() => setAbierto(true)}>Ver 3D</Button>
      <Dialog open={abierto} onOpenChange={(_, d) => setAbierto(d.open)}>
        <DialogSurface style={{ maxWidth: '92vw', width: 1000 }}>
          <DialogBody>
            <DialogTitle action={<Button appearance="subtle" aria-label="Cerrar" onClick={() => setAbierto(false)}>✕</Button>}>Vista 3D</DialogTitle>
            <DialogContent>
              {abierto && (esc
                ? <Suspense fallback={<div style={{ padding: 12 }}>Cargando vista 3D…</div>}><Visor3D escena={esc} alto={560} /></Suspense>
                : <div style={{ padding: 8, opacity: 0.7 }}>Introduce los datos del componente para ver el modelo 3D.</div>)}
            </DialogContent>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </td></tr>
  );
}

function Ampliable({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const surf = useRef<HTMLDivElement | null>(null), inner = useRef<HTMLDivElement | null>(null);
  // Ajusta el zoom para que la tabla ocupe toda la ventana disponible del monitor.
  useEffect(() => {
    if (!open) return;
    const fit = () => {
      const el = inner.current; if (!el) return;
      const H = window.innerHeight * 0.87, Wmax = window.innerWidth * 0.98;
      el.style.zoom = '1';
      const h1 = el.getBoundingClientRect().height; if (!h1) return;
      const z = Math.max(0.6, Math.min(Wmax / (BASE_W + 60), H / h1, 3));
      el.style.zoom = String(z);
      if (surf.current) surf.current.style.width = `${Math.round((BASE_W + 60) * z)}px`;
    };
    const t = setTimeout(fit, 60); window.addEventListener('resize', fit);
    return () => { clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [open]);
  return (
    <>
      <div title="Doble clic para ampliar" style={{ minWidth: 0 }} onDoubleClick={e => { if ((e.target as HTMLElement).closest('input,select,button')) return; setOpen(true); }}>{children}</div>
      <Dialog open={open} onOpenChange={(_, d) => setOpen(d.open)}>
        <DialogSurface ref={surf} style={{ width: 'min(1100px, 98vw)', maxWidth: '98vw', height: '96vh', maxHeight: '96vh', padding: 0, overflow: 'auto', background: '#f3f3f3' }}>
          <DialogBody style={{ display: 'block', position: 'relative' }}>
            <DialogTrigger disableButtonEnhancement><Button appearance="subtle" aria-label="Cerrar" style={{ position: 'absolute', top: 2, right: 6, zIndex: 5, color: '#111', fontSize: 22, minWidth: 40 }}>✕</Button></DialogTrigger>
            <Grande.Provider value={true}><div ref={inner} style={{ zoom: ZOOM, width: BASE_W, margin: '0 auto' }}>{children}</div></Grande.Provider>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
}

function BridaCircularNoEstanca({ t4 = false }: { t4?: boolean }) {
  const g = useContext(Grande);
  const [d, setD] = usePS(`bcne${t4?4:1}.` + 'd', ''), [tipo, setTipo] = usePS<'circular' | 'espiro'>(`bcne${t4?4:1}.` + 'tipo', 'circular'), [f, setF] = usePS(`bcne${t4?4:1}.` + 'f', '35');
  const dd = parseNum(d), ff = parseNum(f);
  const esp = tipo === 'espiro';
  const r = dd != null && dd > 0 && ff != null ? (t4 ? bridaCircularTipo4 : bridaCircularNoEstanca)({ dDucto: dd, espiro: tipo === 'espiro', f: ff }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{t4 ? 'BRIDA CIRCULAR TIPO 4 PARA MALLAS Y ESPIROTUBO' : 'BRIDA CIRCULAR TIPO 1 PARA DUCTO NO ESTANCO'}</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS[t4 ? 'brida4' : 'brida-circular']} alt="Brida circular: Di, Db, De y taladros" style={{ flex: `0 1 ${imgBasis2(g)}` }} v={{ Di: cn(r?.Di), Db: cn(r?.Db), De: cn(r?.De), n: r ? String(r.n) : null }} />{t4 ? <FotoCotas cfg={COTAS['brida4-detalle']} alt="Detalle de la brida" style={{ flex: `0 1 ${imgBasis3(g)}` }} mal={['esp']} v={{ esp: r ? cn(esp ? espesorEspiro(dd!) : 3) : esp ? null : '3' }} /> : <img src='./img/brida-detalle.png' alt="Detalle de la brida" style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />}</div></td></tr>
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
            ? <Row label="COPIC · espirotubo" color={C.mid} unit="">{r ? ESPIRO_COPIC[dd!] ?? '' : ''}</Row>
            : <Row label="COPIC · chapa de acero galvanizada, 3 mm de espesor" color={C.mid} unit="">11614801</Row>}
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

function BridaRectangular({ tipo }: { tipo: 1 | 2 | 3 }) {
  const g = useContext(Grande);
  const [a, setA] = usePS(`br${tipo}.` + 'a', ''), [w, setW] = usePS(`br${tipo}.` + 'w', ''), [f1, setF1] = usePS(`br${tipo}.` + 'f1', '35'), [f2, setF2] = usePS(`br${tipo}.` + 'f2', '35'), [rx, setRx] = usePS(`br${tipo}.` + 'rx', '');
  const rr = parseNum(rx);
  const aa = parseNum(a), ww = parseNum(w), p1 = parseNum(f1), p2 = parseNum(f2);
  const r = aa != null && aa > 0 && ww != null && ww > 0 && p1 != null && p2 != null && (tipo !== 3 || (rr != null && rr >= 0) ) ? (tipo === 1 ? bridaRectangularTipo1({ alto: aa, ancho: ww, f1: p1, f2: p2 }) : tipo === 2 ? bridaRectangularTipo2({ alto: aa, ancho: ww, f1: p1, f2: p2 }) : bridaRectangularRadio({ alto: aa, ancho: ww, f1: p1, f2: p2, rExt: rr! })) : null;
  const R = tipo === 3 && rr != null ? rr + 1 : null;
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
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS[tipo === 1 ? 'brida-rect' : tipo === 2 ? 'brida-rect2' : 'brida-radio']} alt="Brida rectangular: D, E, M, N, B, C, F1, F2" style={{ flex: `0 1 ${imgBasis2(g)}` }} mal={bc ? ['B', 'C'] : []} v={{ D: cn(r?.D), M: cn(r?.M), B: cn(r?.B), E: cn(r?.E), N: cn(r?.N), C: cn(r?.C), n: r ? String(r.n) : null, F1: cn(r?.F1), F2: cn(r?.F2), R: cn(R) }} />{tipo === 1 ? <FotoCotas cfg={COTAS['brida-rect-detalle']} alt="Detalle 6C-2: perfil, F, taladro Ø12" style={{ flex: `0 1 ${imgBasis3(g)}` }} mal={['esp']} v={{ esp: String(r?.espesor ?? 4) }} /> : <img src={tipo === 2 ? './img/brida-rect2-detalle.png' : './img/brida-radio-detalle.png'} alt={tipo === 2 ? 'Detalle 6F-2: chapa, F, taladro Ø12' : 'Detalle 6H-2: chapa, F, taladro Ø12'} style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />}</div></td></tr>
          {bc && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: B debe ser ≥ C (ancho W ≥ alto A). Valores incorrectos en rojo: corrige A y W.</td></tr>}
          <Row label="Alto del conducto (A)" color={C.in} unit="mm">{inp(a, setA, bc)}</Row>
          <Row label="Ancho del conducto (W)" color={C.in} unit="mm">{inp(w, setW, bc)}</Row>
          <Row label={`F1 (mínimo ${F_MIN_RECT} mm)`} color={C.in} unit="mm">{inp(f1, setF1)}</Row>
          <Row label={`F2 (mínimo ${F_MIN_RECT} mm)`} color={C.in} unit="mm">{inp(f2, setF2)}</Row>
          {tipo === 3 && <Row label="Radio exterior ducto" color={C.in} unit="mm">{inp(rx, setRx)}</Row>}
          <Row label="Ancho interior brida (B) = W + 2  (B ≥ C)" color={C.mid} unit="mm"><span style={rojo(bc)}>{r ? fmt(r.B) : ''}</span></Row>
          <Row label="Alto interior brida (C) = A + 2" color={C.mid} unit="mm"><span style={rojo(bc)}>{r ? fmt(r.C) : ''}</span></Row>
          <Row label="Ancho patrón taladros (M) = D − 30" color={C.mid} unit="mm">{r ? fmt(r.M) : ''}</Row>
          <Row label="Alto patrón taladros (N) = E − 30" color={C.mid} unit="mm">{r ? fmt(r.N) : ''}</Row>
          <Row label="F1 aplicado" color={C.mid} unit="mm"><span style={rojo(r?.f1Corregido)}>{r ? fmt(r.F1) : ''}</span></Row>
          <Row label="F2 aplicado" color={C.mid} unit="mm"><span style={rojo(r?.f2Corregido)}>{r ? fmt(r.F2) : ''}</span></Row>
          {tipo === 1 && <Row label="Espesor de la brida" color={C.mid} unit="mm">4</Row>}
          {tipo === 1 && <Row label="COPIC · chapa de acero galvanizada, 4 mm de espesor" color={C.mid} unit="">11614926</Row>}
          {tipo !== 1 && <Row label="Espesor de la brida" color={C.mid} unit="mm">6</Row>}
          {tipo === 3 && <Row label="R = radio exterior ducto + 1" color={C.mid} unit="mm">{R != null ? fmt(R) : ''}</Row>}
          <Row label={tipo === 3 ? 'COPIC · chapa de 6 mm' : r ? `COPIC · ${r.material}` : tipo === 1 ? 'COPIC · chapa de 6 mm (F > 35) / perfil 35x6 (F = 35)' : 'COPIC · chapa de 6 mm (F > 35) / pletina 35x6 (F = 35)'} color={C.mid} unit="">{r ? r.copic : ''}</Row>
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

function BridaRectangularMallas({ t6 = false }: { t6?: boolean }) {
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
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS[t6 ? 'brida-rect6' : 'brida-rect4']} alt="Brida rectangular: D, E, M, N, B, C, taladros Ø7" style={{ flex: `0 1 ${imgBasis2(g)}` }} mal={bc ? ['B', 'C'] : []} v={{ D: cn(r?.D), M: cn(r?.M), B: cn(r?.B), E: cn(r?.E), N: cn(r?.N), C: cn(r?.C), n: r ? String(r.n) : null, R: cn(R) }} />{t6 ? <img src='./img/brida-rect6-detalle.png' alt="Detalle: chapa, F = 30, taladro Ø7" style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} /> : <FotoCotas cfg={COTAS['brida-rect4-detalle']} alt="Detalle brida tipo 4" style={{ flex: `0 1 ${imgBasis3(g)}` }} mal={['esp']} v={{ esp: ee != null && ee > 0 ? cn(ee) : null }} />}</div></td></tr>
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

function BridaCircularTipo2() {
  const g = useContext(Grande);
  const [d, setD] = usePS('bc2.' + 'd', ''), [f, setF] = usePS('bc2.' + 'f', '35');
  const dd = parseNum(d), ff = parseNum(f);
  const r = dd != null && dd > 0 && ff != null ? bridaCircularTipo2({ dDucto: dd, f: ff }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>BRIDA CIRCULAR TIPO 2 PARA DUCTO ESTANCO-ESTANCO</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><FotoCotas cfg={COTAS.brida2} alt="Brida circular tipo 2: D1, Db, De y taladros" style={{ flex: `0 1 ${imgBasis2(g)}` }} v={{ D1: cn(r?.D1), Db: cn(r?.Db), De: cn(r?.De), n: r ? String(r.n) : null }} /><img src="./img/brida2-detalle.png" alt="Detalle 6E-2: espesor 6, F, taladro Ø12" style={{ flex: `0 1 ${imgBasis3(g)}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} /></div></td></tr>
          <Row label="ØDe ducto" color={C.in} unit="mm"><input value={d} onChange={e => setD(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label={`F (mínimo ${F_MIN} mm)`} color={C.in} unit="mm"><input value={f} onChange={e => setF(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Holgura ØD1 = ØDe ducto + 2" color={C.mid} unit="mm">{r ? fmt(2, 0) : ''}</Row>
          <Row label="F aplicado" color={C.mid} unit="mm"><span style={{ color: r?.fCorregido ? '#b00020' : undefined }}>{r ? fmt(r.fAplicado, 2) : ''}</span></Row>
          <Row label="n calculado = ØDb · 3,14 / 60" color={C.mid} unit="">{r ? fmt(r.nCalc, 2) : ''}</Row>
          <Row label="Espesor de la brida" color={C.mid} unit="mm">6</Row>
          <Row label="COPIC · chapa de 6 mm" color={C.mid} unit="">11614926</Row>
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


// Foto del conducto elegido con los valores calculados superpuestos (posiciones en px sobre la imagen original).
const FOTOS: Record<PenTipo, { src: string; w: number; h: number; fs: number; etq: { k: string; x: number; y: number; rot?: boolean }[] }> = {
  rectangular: { src: './img/penetracion-rect.png', w: 465, h: 459, fs: 4.6, etq: [{ k: 'E', x: 246, y: 12 }, { k: 'C', x: 246, y: 47 }, { k: 'D', x: 205, y: 255, rot: true }, { k: 'F', x: 256, y: 255, rot: true }, { k: 'R', x: 335, y: 283 }, { k: 'R1', x: 30, y: 428 }] },
  oval: { src: './img/penetracion-oval.png', w: 506, h: 412, fs: 4.3, etq: [{ k: 'E', x: 232, y: 15 }, { k: 'C', x: 232, y: 75 }, { k: 'D', x: 218, y: 238, rot: true }, { k: 'F', x: 470, y: 255, rot: true }] },
  circular: { src: './img/penetracion-circ.png', w: 345, h: 473, fs: 7, etq: [{ k: 'ØD3', x: 180, y: 12 }, { k: 'ØD2', x: 180, y: 55 }] },
};
function FotoPen({ tipo, v, mal }: { tipo: PenTipo; v: Record<string, string | null>; mal: boolean }) {
  const f = FOTOS[tipo];
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: tipo === 'circular' ? 300 : 460, containerType: 'inline-size' }}>
        <img src={f.src} alt={`Penetración ${tipo}`} style={{ width: '100%', height: 'auto', display: 'block' }} />
        {f.etq.map(e => { const val = v[e.k]; return (
          <span key={e.k} style={{ position: 'absolute', left: `${(e.x / f.w) * 100}%`, top: `${(e.y / f.h) * 100}%`, transform: `translate(-50%,-58%)${e.rot ? ' rotate(-90deg)' : ''}`, background: '#fff', padding: '0 1.2cqw 1.4cqw', fontSize: `${f.fs}cqw`, lineHeight: 1.15, fontWeight: 700, whiteSpace: 'nowrap', color: val ? ((mal && (e.k === 'C' || e.k === 'D' || e.k === 'E' || e.k === 'F')) ? '#b00020' : '#0b3d91') : '#111' }}>{e.k}{val ? ` = ${val}` : ''}</span>); })}
      </div>
    </div>
  );
}

function PenetracionTipo2() {
  const g = useContext(Grande);
  const [tipo, setTipo] = usePS<PenTipo>('pen2.' + 'tipo', 'rectangular'), [c, setC] = usePS('pen2.' + 'c', ''), [d, setD] = usePS('pen2.' + 'd', ''), [thk, setThk] = usePS('pen2.' + 'thk', ''), [e1, setE1] = usePS('pen2.' + 'e1', ''), [ee, setEe] = usePS('pen2.' + 'ee', ''), [l, setL] = usePS('pen2.' + 'l', '');
  const circ = tipo === 'circular';
  const cc = parseNum(c), dd = parseNum(d), tt = thk ? Number(thk) : null, e1v = e1 ? Number(e1) : null, eev = parseNum(ee), lv = parseNum(l);
  const r = penetracionTipo2({ tipo, c: cc != null && cc > 0 ? cc : null, d: circ || dd == null || dd <= 0 ? null : dd, thk: tt, e1: e1v, e: eev, l: lv });
  const cd = r.cMenorD;
  const v = (x: number | null) => (x == null ? null : fmt(x, Number.isInteger(x) ? 0 : 1));
  const inp = (v: string, set: (s: string) => void, mal = false, dis = false) => <input value={v} disabled={dis} onChange={x => set(x.target.value)} inputMode="decimal" style={{ ...field, color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400, borderBottom: mal ? '2px solid #b00020' : field.borderBottom, opacity: dis ? 0.4 : 1 }} />;
  const sel = (v: string, set: (s: string) => void, vals: number[], vacio = '—') => <select value={v} onChange={x => set(x.target.value)} style={field}><option value="" style={{ color: '#111' }}>{vacio}</option>{vals.map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{fmt(n, Number.isInteger(n) ? 0 : 1)}</option>)}</select>;
  const rojo = (x?: boolean) => ({ color: x ? '#b00020' : undefined });
  const na = <span style={{ opacity: 0.5 }}>—</span>;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>PENETRACIONES TIPO 2</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><img src="./img/penetracion-tipo2.png" alt="Penetración tipo 2 (Det. 3D-1): C, D, E, F, R1, ØD2, ØD3, e, e1, L" style={{ flex: '0 1 62%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /><div style={{ flex: '0 1 250px', minWidth: 0 }}><FotoPen tipo={tipo} v={{ E: v(r.E), C: v(r.cExt), D: v(r.dExt), F: v(r.F), R: v(r.R), R1: v(r.R1), 'ØD2': v(r.D2), 'ØD3': v(r.D3) }} mal={cd} /></div></div></td></tr>
          {cd && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: debe cumplirse C ≥ D (ancho ≥ alto). Valores incorrectos en rojo: corrige C y D.</td></tr>}
          <Row label="Tipo de conducto" color={C.in} unit=""><select value={tipo} onChange={x => setTipo(x.target.value as PenTipo)} style={field}><option value="rectangular" style={{ color: '#111' }}>Rectangular</option><option value="oval" style={{ color: '#111' }}>Oval</option><option value="circular" style={{ color: '#111' }}>Circular</option></select></Row>
          <Row label={circ ? 'Diámetro del conducto C (interior, sin material)' : 'Ancho del conducto C (interior, sin material)'} color={C.in} unit="mm">{inp(c, setC, cd)}</Row>
          <Row label="Alto del conducto D (interior, sin material)" color={C.in} unit="mm">{circ ? inp('', () => {}, false, true) : inp(d, setD, cd)}</Row>
          <Row label="Espesor de material Thk" color={C.in} unit="mm">{sel(thk, setThk, PEN_THK)}</Row>
          <Row label="e1 · espesor de la estructura" color={C.in} unit="mm">{sel(e1, x => { setE1(x); setEe(x); }, PEN_E1)}</Row>
          <Row label="e · espesor de la compensación (por defecto = e1; mínimo e1)" color={C.in} unit="mm">{sel(ee, setEe, PEN_E1.filter(n => e1v == null || n >= e1v), e1v == null ? '—' : String(e1v))}</Row>
          <Row label={`L · longitud de penetración (opcional, mínimo ${PEN_L_MIN})`} color={C.in} unit="mm">{inp(l, setL)}</Row>
          <Row label="C exterior = C + 2·Thk" color={C.mid} unit="mm"><span style={rojo(cd)}>{r.cExt != null ? fmt(r.cExt, 1) : ''}</span></Row>
          <Row label={circ ? 'D exterior = C exterior (circular)' : 'D exterior = D + 2·Thk'} color={C.mid} unit="mm"><span style={rojo(cd)}>{r.dExt != null ? fmt(r.dExt, 1) : ''}</span></Row>
          <Row label="E = C exterior + 5" color={C.mid} unit="mm">{circ ? na : r.E != null ? fmt(r.E, 1) : ''}</Row>
          <Row label="F = D exterior + 5" color={C.mid} unit="mm">{circ ? na : r.F != null ? fmt(r.F, 1) : ''}</Row>
          <Row label="R · radio interior, solo rectangular (25 si D ≤ 200 · 50 si D > 200 · D/8 si D > 400; múltiplo de 5)" color={C.mid} unit="mm">{tipo !== 'rectangular' ? na : r.R != null ? fmt(r.R, 0) : ''}</Row>
          <Row label="e = máx(e1, e introducido)" color={C.mid} unit="mm"><span style={rojo(r.eCorregido)}>{r.e != null ? fmt(r.e, 1) : ''}</span></Row>
          <Row label="R1 = R + e + 2,5 · radio de corte, solo rectangular" color={C.mid} unit="mm">{tipo !== 'rectangular' ? na : r.R1 != null ? fmt(r.R1, 1) : ''}</Row>
          <Row label="ØD2 = ØD nominal + 2·Thk · diámetro exterior del ducto, solo circular" color={C.mid} unit="mm">{!circ ? na : r.D2 != null ? fmt(r.D2, 1) : ''}</Row>
          <Row label="ØD3 = ØD2 + 5" color={C.mid} unit="mm">{!circ ? na : r.D3 != null ? fmt(r.D3, 1) : ''}</Row>
          <Row label={`L = máx(${PEN_L_MIN}, L introducida)`} color={C.mid} unit="mm"><span style={rojo(r.lCorregido)}>{fmt(r.L, 0)}</span></Row>
          <Row label="Reparto de L a partes iguales: (L − e1) / 2 a cada lado de la estructura" color={C.out} unit="mm" bold>{r.lado != null ? fmt(r.lado, 1) : ''}</Row>
          <Row label="ID 1 · chapa de acero de la compensación, espesor e" color={C.mid} unit="">{r.e != null ? `${fmt(r.e, 1)} mm` : ''}</Row>
          <Row label="ID 2 · bridas: ver hojas 6A y 7A" color={C.mid} unit="">{null}</Row>
          <Row label="COPIC · tubo (circular): ASTM A-106 Gr.B · ANSI B36.10" color={C.mid} unit="">{null}</Row>
          {r.eCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>e inferior a e1: se aplica e = e1 (nota 1: el espesor de compensación y el de la estructura serán, como mínimo, iguales).</td></tr>}
          {r.lCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>L inferior al mínimo: se aplica L = {PEN_L_MIN} mm.</td></tr>}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12, lineHeight: 1.5 }}>
            <b>Notas del plano</b><br />
            (4) Salvo indicación en el Penetration Control Plan, R será múltiplo de 5.<br />
            (3) Si el spool atraviesa un componente estructural fuerte, el valor lo fija el plano «Penetration Control Plan» (E, F, ØD3, R).<br />
            (1) El espesor de compensación «e» y el de la estructura serán, como mínimo, iguales; en anillos de refuerzo que atraviesan un componente fuerte, espesor y calidad según el Penetration Control Plan.<br />
            (8)(6)(3) Longitud mínima de compensación 80 mm; spool con bridas en ambos extremos, mínimo 200 mm; una brida irá suelta para fijar a la estructura. Se adopta L ≥ {PEN_L_MIN} mm.<br />
            (2) Para bridas ver hojas 6A y 7A.
          </td></tr>
          <Fila3D id="pen2" escena={r.cExt != null && r.dExt != null && tt != null && r.e != null ? escenaPenetracion({ tipo, cExt: r.cExt, dExt: r.dExt, thk: tt, E: r.E, F: r.F, R: r.R, R1: r.R1, D3: r.D3, e: r.e, e1: e1v, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ---- 6.4 Juntas (conductos no estancos, no acústicas) ----
const MAT_REM: Record<MatRemache, string> = { 'al-al': 'Aluminio – aluminio', 'ac-ac': 'Acero – acero', 'ac-al': 'Acero – aluminio' };
const selJ: React.CSSProperties = { ...field, width: 230 };
const fotoJ = (children: React.ReactNode) => <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>{children}</div></td></tr>;
const notaJ = (t: string) => <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>{t}</td></tr>;
/** Filas de remache pop (tabla 2D-2): materiales + espesor de la unión → COPIC; perímetro → nº mínimo por fila. */
function useRemache(k: string) {
  const [mat, setMat] = usePS<MatRemache>(k + '.mat', 'ac-ac'), [esp, setEsp] = usePS(k + '.esp', '');
  const ev = parseNum(esp), cop = remache(mat, ev);
  const filas = (perim: number | null) => (<>
    <Row label="Materiales a unir (remache)" color={C.in} unit=""><select value={mat} onChange={e => setMat(e.target.value as MatRemache)} style={selJ}>{(Object.keys(MAT_REM) as MatRemache[]).map(m => <option key={m} value={m}>{MAT_REM[m]}</option>)}</select></Row>
    <Row label="Espesor de la unión" color={C.in} unit="mm"><input value={esp} onChange={e => setEsp(e.target.value)} inputMode="decimal" style={field} /></Row>
    <Row label="① COPIC · remache pop cerrado Ø4,8 (tabla 2D-2)" color={C.mid} unit="">{ev == null ? '' : cop ?? 'Fuera de tabla 2D-2'}</Row>
    <Row label={`Nº mínimo de remaches por fila (separación ≤ ${REMACHE_SEP_MAX} mm)`} color={C.mid} unit="ud">{perim != null ? String(remachesPorFila(perim)) : ''}</Row>
  </>);
  return { filas, cop };
}
const filasMat = (...ids: (3 | 4 | 5)[]) => (<>
  {ids.includes(3) && <Row label="③ COPIC · chapa galvanizada 3 mm" color={C.mid} unit="">{JUNTA_COPIC.chapa}</Row>}
  {ids.includes(4) && <Row label="④ COPIC · sellador EC-750 «3M»" color={C.mid} unit="">{JUNTA_COPIC.sellador}</Row>}
  {ids.includes(5) && <Row label="⑤ COPIC · cinta adhesiva Tesaband-655 38 mm" color={C.mid} unit="">{JUNTA_COPIC.cinta}</Row>}
</>);

function JuntaCircularNoAcustica() {
  const [tipo, setTipo] = usePS<'flex' | 'macho' | 'hembra'>('jnc.tipo', 'flex'), [dn, setDn] = usePS('jnc.dn', String(JUNTA_DN[0]));
  const dnv = Number(dn), r = juntaCircularNoAcustica(dnv), rem = useRemache('jnc');
  const img = tipo === 'flex' ? <FotoCotas cfg={COTAS['jn-flex']} alt="Junta entre espirotubo y conducto no estanco (det. 2A-2)" style={{ flex: '0 1 85%' }} v={{ DN: cn(dnv) }} />
    : tipo === 'macho' ? <FotoCotas cfg={COTAS['jn-male']} alt="Male socket (det. 2A-1)" style={{ flex: '0 1 55%' }} v={{ DN: cn(dnv), De: cn(r.De) }} />
    : <FotoCotas cfg={COTAS['jn-female']} alt="Female socket (det. 2A-3)" style={{ flex: '0 1 58%' }} v={{ DN: cn(dnv), Di: cn(r.Di) }} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>JUNTAS CIRCULARES NO ACÚSTICAS</th></tr></thead>
        <tbody>
          {fotoJ(img)}
          <Row label="Tipo de junta" color={C.in} unit=""><select value={tipo} onChange={e => setTipo(e.target.value as any)} style={selJ}><option value="flex">Flexible + abrazadera (2A-2)</option><option value="macho">Male socket (2A-1)</option><option value="hembra">Female socket (2A-3)</option></select></Row>
          <Row label="ØDN · diámetro nominal" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{JUNTA_DN.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="ØDe = ØDN − 2 (extremo macho)" color={C.out} unit="mm" bold>{fmt(r.De, 0)}</Row>
          <Row label="ØDi = ØDN + 2 (manguito hembra)" color={C.out} unit="mm" bold>{fmt(r.Di, 0)}</Row>
          <Row label={tipo === 'hembra' ? 'a · longitud mínima de inserción (tabla 4G-2)' : 'Longitud de solape / inserción'} color={C.mid} unit="mm">{tipo === 'hembra' ? String(aEmbocadura(dnv)) : '50'}</Row>
          {tipo === 'flex'
            ? <>
              <Row label="⑥ COPIC · espirotubo flexible (tabla 2D-5)" color={C.mid} unit="">{r.flexible ?? ''}</Row>
              <Row label="② Abrazadera · espesor de unión (tabla 2D-3)" color={C.mid} unit="mm">{r.abrazadera?.espesor ?? ''}</Row>
              <Row label="② COPIC · abrazadera (acero, zincada)" color={C.mid} unit="">{r.abrazadera?.copic ?? ''}</Row>
            </>
            : <>
              {rem.filas(Math.PI * (tipo === 'macho' ? r.De : r.Di))}
              {filasMat(4, 5, ...(tipo === 'hembra' ? [3 as const] : []))}
            </>}
          {notaJ(tipo === 'flex' ? 'Para soldaduras ver hoja 1B. Para materiales tabla 2D-1; valores tabla 2D-4.' : 'Para soldaduras ver hoja 1B. (1) Valor mínimo «a» según tabla 4G-2 (30 mm hasta ØDN 125, 40 mm para ØDN 160 o más). Usar cuando no se requiere desmontaje. Medidas ØDe/ØDi según tabla 2D-4; para el female socket se toma ØD = ØDi.')}
          <Fila3D id="jnc" escena={escenaJuntaCircNoAc({ dn: dnv, tipo, a: tipo === 'hembra' ? aEmbocadura(dnv) : undefined })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function JuntaRectNoAcustica() {
  const [tipo, setTipo] = usePS<'bridada' | 'acoplamiento' | 'soldada'>('jnr.tipo', 'bridada'), [a, setA] = usePS('jnr.a', ''), [b, setB] = usePS('jnr.b', '');
  const av = parseNum(a), bv = parseNum(b), ok = av != null && bv != null && av > 0 && bv > 0, r = ok ? juntaRectNoAcustica(av, bv) : null, rem = useRemache('jnr');
  const v = { AxB: ok ? `${cn(av)} × ${cn(bv)}` : null, GxH: r ? `${cn(r.G)} × ${cn(r.H)}` : null, JxK: r ? `${cn(r.J)} × ${cn(r.K)}` : null };
  const img = tipo === 'bridada' ? <FotoCotas cfg={COTAS['jn-brida']} alt="Unión bridada (det. 2F-1)" style={{ flex: '0 1 90%' }} v={v} />
    : tipo === 'acoplamiento' ? <FotoCotas cfg={COTAS['jn-acopl']} alt="Acoplamiento entre conductos no estancos (det. 2F-2)" style={{ flex: '0 1 70%' }} v={v} />
    : <FotoCotas cfg={COTAS['jn-sold']} alt="Unión soldada (det. 2F-3)" style={{ flex: '0 1 75%' }} v={v} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>JUNTAS RECTANGULARES NO ACÚSTICAS</th></tr></thead>
        <tbody>
          {fotoJ(img)}
          <Row label="Tipo de junta" color={C.in} unit=""><select value={tipo} onChange={e => setTipo(e.target.value as any)} style={selJ}><option value="bridada">Bridada (2F-1)</option><option value="acoplamiento">Acoplamiento (2F-2)</option><option value="soldada">Soldada (2F-3)</option></select></Row>
          <Row label="A · alto nominal del conducto" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="B · ancho nominal del conducto" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="E × F = (A+2) × (B+2) · dimensión interior" color={C.mid} unit="mm">{r ? `${fmt(r.E, 0)} × ${fmt(r.F, 0)}` : ''}</Row>
          {tipo === 'acoplamiento' && <>
            <Row label="G × H · dimensión exterior = A × B" color={C.out} unit="mm" bold>{r ? `${fmt(r.G, 0)} × ${fmt(r.H, 0)}` : ''}</Row>
            <Row label="J × K = (G+2) × (H+2) · dimensión interior del manguito" color={C.out} unit="mm" bold>{r ? `${fmt(r.J, 0)} × ${fmt(r.K, 0)}` : ''}</Row>
            <Row label="Ancho del acoplamiento / solape mínimo" color={C.mid} unit="mm">{`${ACOPLAMIENTO.ancho} / ${ACOPLAMIENTO.solape}`}</Row>
            {rem.filas(r ? 2 * (r.G + r.H) : null)}
            {filasMat(3, 4, 5)}
          </>}
          {tipo === 'bridada' && <>
            <Row label="Distancias mínimas desde la brida (conducto ensamblado / fabricado)" color={C.mid} unit="mm">{`${BRIDADA.minBrida} / ${BRIDADA.minManguito}`}</Row>
            {filasMat(4, 5)}
          </>}
          {tipo === 'soldada' && <Row label="Unión soldada a tope de conductos fabricados A × B" color={C.mid} unit="">sin elementos adicionales</Row>}
          {notaJ(tipo === 'acoplamiento' ? 'Coupling joint, hasta ND 250 equivalente. J × K = (G+2) × (H+2) según tabla 2D-4. Remaches ≤ 40 mm entre centros.' : tipo === 'bridada' ? 'Unión bridada entre conducto/equipamiento estanco o no estanco y conducto fabricado o ensamblado. Para las bridas ver hojas 6A y 7A (apartado ' + SECCIONES.find(x => x.sub === 'bridas')!.num + ').' : 'Para detalles de soldadura ver hoja 1B.')}
          <Fila3D id="jnr" escena={ok ? escenaJuntaRectNoAc({ tipo, A: av!, B: bv! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function JuntaManguito() {
  const [circ, setCirc] = usePS<'circular' | 'rectangular'>('jnm.tipo', 'circular'), [dn, setDn] = usePS('jnm.dn', ''), [a, setA] = usePS('jnm.a', ''), [b, setB] = usePS('jnm.b', '');
  const dnv = parseNum(dn), av = parseNum(a), bv = parseNum(b), rem = useRemache('jnm');
  const c = circ === 'circular', ok = c ? dnv != null && dnv > 0 : av != null && bv != null && av > 0 && bv > 0;
  const Di = c && ok ? dnv! + 2 : null, E = !c && ok ? av! + 2 : null, F = !c && ok ? bv! + 2 : null;
  const dim = c ? (ok ? `ØDN = ${cn(dnv)}\nØDi = ${cn(Di)}` : null) : ok ? `A × B = ${cn(av)} × ${cn(bv)}\nE × F = ${cn(E)} × ${cn(F)}` : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>JUNTA CON MANGUITO (BUSHED JOINT, DET. 2E-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS['jn-bushed']} alt="Junta con manguito (det. 2E-2)" style={{ flex: '0 1 90%' }} v={{ dim }} />)}
          <Row label="Tipo de conducto" color={C.in} unit=""><select value={circ} onChange={e => setCirc(e.target.value as any)} style={selJ}><option value="circular">Circular</option><option value="rectangular">Rectangular</option></select></Row>
          {c
            ? <Row label="ØDN · diámetro nominal" color={C.in} unit="mm"><input value={dn} onChange={e => setDn(e.target.value)} inputMode="decimal" style={field} /></Row>
            : <>
              <Row label="A · alto nominal" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
              <Row label="B · ancho nominal" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
            </>}
          {c
            ? <Row label="ØDi = ØDN + 2 · diámetro interior del manguito" color={C.out} unit="mm" bold>{Di != null ? fmt(Di, 0) : ''}</Row>
            : <Row label="E × F = (A+2) × (B+2) · dimensión interior del manguito" color={C.out} unit="mm" bold>{E != null ? `${fmt(E, 0)} × ${fmt(F!, 0)}` : ''}</Row>}
          <Row label="Ancho del manguito / distancia mínima al borde del conducto" color={C.mid} unit="mm">{`${MANGUITO.ancho} / ${MANGUITO.minimoBorde}`}</Row>
          {rem.filas(ok ? (c ? Math.PI * (dnv! + 2) : 2 * (av! + bv!)) : null)}
          {filasMat(4, 5)}
          {notaJ('Usar solo en conductos no estancos y cuando la unión bridada no sea factible. Material y espesor del manguito como los conductos (tablas 2D-1 y 2E-1).')}
          <Fila3D id="jnm" escena={ok ? escenaJuntaRectNoAc({ tipo: 'manguito', A: c ? 0 : av!, B: c ? 0 : bv!, circ: c, dn: c ? dnv! : undefined }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function UnionMetu() {
  const [serie, setSerie] = usePS<SerieMetu>('jnx.serie', 'M3'), [a, setA] = usePS('jnx.a', ''), [b, setB] = usePS('jnx.b', '');
  const av = parseNum(a), bv = parseNum(b), ok = av != null && bv != null && av > 0 && bv > 0, lado = ok ? Math.max(av!, bv!) : null;
  const perf = perfilMetu(serie, lado), ia = ok ? metuIntermedias(av!) : null, ib = ok ? metuIntermedias(bv!) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>UNIÓN BRIDA METU M2 / M3 (DET. 2F-4)</th></tr></thead>
        <tbody>
          {fotoJ(<><FotoCotas cfg={COTAS['jn-metu']} alt="Unión con brida METU (det. 2F-4)" style={{ flex: '0 1 52%' }} v={{ AxB: ok ? `${cn(av)} × ${cn(bv)}` : null }} /><img src="./img/jn-metu-tabla.png" alt="Tabla 2G-1a: perfiles METU" style={{ flex: '0 1 45%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /></>)}
          <Row label="Serie de perfil" color={C.in} unit=""><select value={serie} onChange={e => setSerie(e.target.value as SerieMetu)} style={selJ}><option value="M2">METU M2 (perfil 20 mm)</option><option value="M3">METU M3 (perfil 30 mm)</option></select></Row>
          <Row label="A · alto nominal del conducto" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="B · ancho nominal del conducto" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Mayor dimensión del conducto" color={C.mid} unit="mm">{lado != null ? fmt(lado, 0) : ''}</Row>
          <Row label="⑦ COPIC · juego de brida rectangular METU" color={C.mid} unit="">{`${METU_COPIC[serie]} (${METU_ALTURA[serie]} mm)`}</Row>
          <Row label="Altura del perfil" color={C.out} unit="mm" bold>{String(METU_ALTURA[serie])}</Row>
          <Row label="Perfil (espesor de chapa) recomendado" color={C.out} unit="" bold>{!ok ? '' : perf ? perf.join(' / ') : 'sin requisito en tabla (< ' + (serie === 'M2' ? '1000' : '1200') + ' mm)'}</Row>
          <Row label={`Juntas intermedias en el lado A (separación ≤ ${METU_SEP_MAX} mm)`} color={C.out} unit="ud" bold>{ia ? `${ia.n}  (paso ${fmt(ia.paso, 0)} mm)` : ''}</Row>
          <Row label={`Juntas intermedias en el lado B (separación ≤ ${METU_SEP_MAX} mm)`} color={C.out} unit="ud" bold>{ib ? `${ib.n}  (paso ${fmt(ib.paso, 0)} mm)` : ''}</Row>
          <Row label="Presión de trabajo máxima" color={C.mid} unit="Pa">{String(METU_PRESION)}</Row>
          {notaJ('Tabla 2G-1a: el perfil se elige según la mayor dimensión del conducto («desde X mm»). Se disponen tantas juntas intermedias como sean necesarias con separación máxima de 330 mm. Detalle de montaje 2G-1a; para materiales tabla 2G-1.')}
          <Fila3D id="jnx" escena={ok ? escenaJuntaRectNoAc({ tipo: 'metu', A: av!, B: bv!, h: METU_ALTURA[serie] }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ---- 6.7 Penetraciones: tipos 1, 3, 4/5, tubos y codos de acero ----
const pInp = (v: string, set: (s: string) => void, mal = false, dis = false) => <input value={v} disabled={dis} onChange={x => set(x.target.value)} inputMode="decimal" style={{ ...field, color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400, borderBottom: mal ? '2px solid #b00020' : field.borderBottom, opacity: dis ? 0.4 : 1 }} />;
const pSel = (v: string, set: (s: string) => void, vals: number[], vacio = '—') => <select value={v} onChange={x => set(x.target.value)} style={field}><option value="" style={{ color: '#111' }}>{vacio}</option>{vals.map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{fmt(n, Number.isInteger(n) ? 0 : 1)}</option>)}</select>;
const nd = <span style={{ opacity: 0.5 }}>—</span>;
const f1 = (x: number | null | undefined, d = 1) => (x == null ? '' : fmt(x, Number.isInteger(x) ? 0 : d));
const avisoC = <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: debe cumplirse C ≥ D (ancho ≥ alto). Corrige C y D.</td></tr>;
/** Filas comunes: tipo de conducto, C y D interiores y espesor Thk. */
function useDuctoPen(k: string, ovalOk = true) {
  const [tipo, setTipo] = usePS<PenTipo>(k + '.tipo', 'rectangular'), [c, setC] = usePS(k + '.c', ''), [d, setD] = usePS(k + '.d', ''), [thk, setThk] = usePS(k + '.thk', '');
  const circ = tipo === 'circular', cc = parseNum(c), dd = parseNum(d), tt = thk ? Number(thk) : null;
  const cOk = cc != null && cc > 0 ? cc : null, dOk = circ || dd == null || dd <= 0 ? null : dd, mal = !circ && cOk != null && dOk != null && cOk < dOk;
  const filas = (<>
    <Row label="Tipo de conducto" color={C.in} unit=""><select value={tipo} onChange={x => setTipo(x.target.value as PenTipo)} style={field}><option value="rectangular" style={{ color: '#111' }}>Rectangular</option>{ovalOk && <option value="oval" style={{ color: '#111' }}>Oval</option>}<option value="circular" style={{ color: '#111' }}>Circular</option></select></Row>
    <Row label={circ ? 'Diámetro del conducto C (interior, sin material)' : 'Ancho del conducto C (interior, sin material)'} color={C.in} unit="mm">{pInp(c, setC, mal)}</Row>
    <Row label="Alto del conducto D (interior, sin material)" color={C.in} unit="mm">{circ ? pInp('', () => {}, false, true) : pInp(d, setD, mal)}</Row>
    <Row label="Espesor de material Thk" color={C.in} unit="mm">{pSel(thk, setThk, PEN_THK)}</Row>
  </>);
  return { tipo, circ, c: cOk, d: dOk, thk: tt, mal, filas };
}
const NOTA_PEN = (t: React.ReactNode) => <tr><td colSpan={3} style={{ ...cell, fontSize: 12, lineHeight: 1.5 }}>{t}</td></tr>;

function PenetracionTipo1() {
  const du = useDuctoPen('pen1'), [gap, setGap] = usePS('pen1.gap', ''), [e1, setE1] = usePS('pen1.e1', ''), [ee, setEe] = usePS('pen1.ee', '');
  const gv = parseNum(gap), e1v = e1 ? Number(e1) : null, eev = parseNum(ee);
  const r = penetracionTipo1({ tipo: du.tipo, c: du.c, d: du.d, thk: du.thk, gap: gv != null && gv >= 0 ? gv : null, e1: e1v, e: eev });
  const rect = du.tipo === 'rectangular', circ = du.circ;
  const v = { E: f1(r.E) || null, C: f1(r.C) || null, A: f1(r.A) || null, B: f1(r.B) || null, D: f1(r.D) || null, F: f1(r.F) || null, D1: f1(r.D1) || null, D2: f1(r.D2) || null, D3: f1(r.D3) || null };
  const ok = r.A != null && r.B != null && gv != null && r.e != null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>PENETRACIONES TIPO 1 · ARO DE REFUERZO (DET. 3B-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[circ ? 'pen1-circ' : rect ? 'pen1-rect' : 'pen1-oval']} alt="Penetración tipo 1: aro de refuerzo" style={{ flex: '0 1 100%' }} mal={du.mal ? ['C', 'D', 'A', 'B'] : []} v={v} />)}
          {du.mal && avisoC}
          {du.filas}
          <Row label="GAP · holgura (según instalación)" color={C.in} unit="mm">{pInp(gap, setGap)}</Row>
          <Row label="e1 · espesor de la estructura" color={C.in} unit="mm">{pSel(e1, x => { setE1(x); setEe(x); }, PEN_E1)}</Row>
          <Row label="e · espesor del aro (por defecto = e1; mínimo e1)" color={C.in} unit="mm">{pSel(ee, setEe, PEN_E1.filter(n => e1v == null || n >= e1v), e1v == null ? '—' : String(e1v))}</Row>
          <Row label={circ ? 'ØD1 = diámetro exterior del conducto = C + 2·Thk' : 'A × B = dimensión exterior del conducto = (C+2·Thk) × (D+2·Thk)'} color={C.mid} unit="mm">{circ ? f1(r.D1) : r.A != null ? `${f1(r.A)} × ${f1(r.B)}` : ''}</Row>
          {!circ && <Row label="C × D = (A + GAP) × (B + GAP)" color={C.mid} unit="mm">{r.C != null ? `${f1(r.C)} × ${f1(r.D)}` : ''}</Row>}
          <Row label="e = máx(e1, e introducido)" color={C.mid} unit="mm"><span style={{ color: r.eCorregido ? '#b00020' : undefined }}>{f1(r.e)}</span></Row>
          <Row label="R · radio interior, solo rectangular (25 si D ≤ 200 · 50 si D > 200 · D/8 si D > 400; múltiplo de 5)" color={C.mid} unit="mm">{rect ? f1(r.R, 0) : nd}</Row>
          <Row label="E × F = (C + 2e + 5) × (D + 2e + 5) · dimensiones de corte" color={C.out} unit="mm" bold>{circ ? nd : r.E != null ? `${f1(r.E)} × ${f1(r.F)}` : ''}</Row>
          <Row label="R1 = R + e + 2,5 · radio de corte, solo rectangular" color={C.out} unit="mm" bold>{rect ? f1(r.R1) : nd}</Row>
          <Row label="ØD2 = ØD1 + GAP" color={C.mid} unit="mm">{circ ? f1(r.D2) : nd}</Row>
          <Row label="ØD3 = ØD2 + 2e + 5 · diámetro de corte" color={C.out} unit="mm" bold>{circ ? f1(r.D3) : nd}</Row>
          <Row label={`L · longitud del aro (mínimo)`} color={C.mid} unit="mm">{String(PEN1_L)}</Row>
          <Row label="ID 1 · chapa de acero del aro, espesor e" color={C.mid} unit="">{r.e != null ? `${f1(r.e)} mm` : ''}</Row>
          <Row label="ID 2 · chapa de acero o tubo de acero (circular: ver tubos de acero, tabla 3S-2)" color={C.mid} unit="">{null}</Row>
          {r.eCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>e inferior a e1: se aplica e = e1 (nota 1).</td></tr>}
          {NOTA_PEN(<><b>Notas del plano</b><br />(1) Espesor del aro «e» y de la estructura serán, como mínimo, iguales; en componentes estructurales fuertes, según el Penetration Control Plan. (2) Puede usarse tubo de acero (3S-2) si lo permite la estructura. (3) En componentes estructurales fuertes, el valor lo fija el Penetration Control Plan. (4)(5) R puede variar si lo exige la unidad de montaje; será múltiplo de 5. (6) Si hay que soldar un codo a la compensación, pueden usarse codos de acero (3U-2). (7) GAP según instalación. No se coloca brida si la instalación lo permite.</>)}
          <Fila3D id="pen1" escena={ok ? escenaPenTipo1({ tipo: du.tipo, A: r.A!, B: r.B!, thk: du.thk!, gap: gv!, e: r.e!, e1: e1v!, R: r.R, E: r.E, F: r.F, R1: r.R1, D3: r.D3, L: PEN1_L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function PenetracionTipo3() {
  const du = useDuctoPen('pen3'), [ch, setCh] = usePS('pen3.ch', '1');
  const r = penetracionTipo3({ tipo: du.tipo, c: du.c, d: du.d, thk: du.thk }), rect = du.tipo === 'rectangular', circ = du.circ;
  const v = { C: f1(r.C) || null, D: f1(r.D) || null, E: f1(r.E) || null, F: f1(r.F) || null, D2: f1(r.C) || null, D3: f1(r.E) || null };
  const ok = r.A != null && r.B != null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>PENETRACIONES TIPO 3 · CHAPAS DE COLLARÍN (DET. 3F-1)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[circ ? 'pen3-circ' : rect ? 'pen3-rect' : 'pen3-oval']} alt="Penetración tipo 3: chapas de collarín" style={{ flex: '0 1 100%' }} mal={du.mal ? ['C', 'D'] : []} v={v} />)}
          {du.mal && avisoC}
          {du.filas}
          <Row label="Espesor de la chapa de collarín" color={C.in} unit="mm"><select value={ch} onChange={e => setCh(e.target.value)} style={field}><option value="1" style={{ color: '#111' }}>1 mm</option><option value="3" style={{ color: '#111' }}>3 mm (retardo al fuego)</option></select></Row>
          <Row label={circ ? 'Ø exterior del conducto = C + 2·Thk' : 'Dimensión exterior del conducto = (C+2·Thk) × (D+2·Thk)'} color={C.mid} unit="mm">{circ ? f1(r.A) : r.A != null ? `${f1(r.A)} × ${f1(r.B)}` : ''}</Row>
          <Row label={circ ? 'ØD2 = Ø exterior + 150 · chapa de collarín' : 'C × D = exterior + 150 · chapa de collarín'} color={C.out} unit="mm" bold>{circ ? f1(r.C) : r.C != null ? `${f1(r.C)} × ${f1(r.D)}` : ''}</Row>
          <Row label={circ ? 'ØD3 = Ø exterior + 90 · corte en la estructura' : 'E × F = exterior + 90 · corte en la estructura'} color={C.out} unit="mm" bold>{circ ? f1(r.E) : r.E != null ? `${f1(r.E)} × ${f1(r.F)}` : ''}</Row>
          <Row label="R · radio, solo rectangular (25 si F ≤ 200 · 50 si F > 200 · F/8 si F > 400; múltiplo de 5)" color={C.out} unit="mm" bold>{rect ? f1(r.R, 0) : nd}</Row>
          <Row label="① COPIC · chapa de acero galvanizado" color={C.mid} unit="">{ch === '1' ? '11613201 (1 mm)' : '11613205 (3 mm)'}</Row>
          <Row label="② COPIC · remache pop cerrado galvanizado Ø4,8" color={C.mid} unit="">21151302</Row>
          <Row label="Taladros Ø5 separados ≈ 75 mm · nº aprox. por chapa (perímetro del corte / 75)" color={C.mid} unit="ud">{r.remaches != null ? String(r.remaches) : ''}</Row>
          {NOTA_PEN(<><b>Notas del plano</b><br />(1) La chapa se ajusta al conducto sin holgura; se aplica sellante tipo fuego. (2) Se coloca en la cara del mamparo sin aislamiento o la más accesible. (3) Si no es factible cortar según el Penetration Control Plan, se usa la penetración de la hoja 3D (tipo 2). (4) La chapa de 3 mm se usa para retardo al fuego, donde se requiera. Las formas de chapa son orientativas. Aplicable a mamparos metálicos de unión.</>)}
          <Fila3D id="pen3" escena={ok ? escenaPenTipo3({ tipo: du.tipo, A: r.A!, B: r.B!, thk: du.thk!, C: r.C!, D: r.D!, E: r.E!, F: r.F!, R: r.R, chapa: Number(ch) }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function PenetracionTipo45() {
  const du = useDuctoPen('pen45', false), [sub, setSub] = usePS<'4' | '5'>('pen45.sub', '5'), [e1, setE1] = usePS('pen45.e1', '');
  const r = penetracionTipo45({ tipo: du.tipo === 'circular' ? 'circular' : 'rectangular', c: du.c, d: du.d, thk: du.thk }), circ = du.circ;
  const v = { AxB: r.A != null ? `${f1(r.A)} × ${f1(r.B)}` : null, CxD: r.C != null ? `${f1(r.C)} × ${f1(r.D)}` : null, D1: f1(r.D1) || null, D2: f1(r.D2) || null };
  const ok = r.A != null && r.C != null && du.thk != null && du.c != null;
  const eVis = e1 ? Number(e1) : 8;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>PENETRACIONES TIPO 4 Y 5 · SPOOL SOLDADO / PASANTE (DET. 3Q-1, 3Q-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[circ ? 'pen45-circ' : 'pen45-rect']} alt="Penetraciones tipo 4 y 5" style={{ flex: '0 1 100%' }} mal={du.mal ? ['AxB', 'CxD'] : []} v={v} />)}
          {du.mal && avisoC}
          {du.filas}
          <Row label="Tipo a visualizar en 3D" color={C.in} unit=""><select value={sub} onChange={e => setSub(e.target.value as '4' | '5')} style={field}><option value="4" style={{ color: '#111' }}>Tipo 4</option><option value="5" style={{ color: '#111' }}>Tipo 5</option></select></Row>
          <Row label="e1 · espesor de la estructura (solo para el dibujo 3D)" color={C.in} unit="mm">{pSel(e1, setE1, PEN_E1, '8')}</Row>
          <Row label={circ ? 'Tipo 4 · ØD1 = Ø interior − 10' : 'Tipo 4 · A × B = dimensión interior − 10'} color={C.out} unit="mm" bold>{circ ? f1(r.D1) : r.A != null ? `${f1(r.A)} × ${f1(r.B)}` : ''}</Row>
          <Row label={circ ? 'Tipo 5 · ØD2 = Ø exterior + 5' : 'Tipo 5 · C × D = dimensión exterior + 5'} color={C.out} unit="mm" bold>{circ ? f1(r.D2) : r.C != null ? `${f1(r.C)} × ${f1(r.D)}` : ''}</Row>
          <Row label="e · espesor del spool (mínimo)" color={C.mid} unit="mm">{String(r.e)}</Row>
          <Row label="Reducción de sección del tipo 4 respecto al tipo 5" color={r.tipo4Valido === false ? '#f4b6b6' : C.mid} unit="%">{r.reduccion != null ? fmt(r.reduccion, 1) : ''}</Row>
          <Row label="Tipo 4 admisible como alternativa al tipo 5 (reducción ≤ 5 %)" color={C.mid} unit="">{r.tipo4Valido == null ? '' : r.tipo4Valido ? 'Sí' : 'No: usar tipo 5'}</Row>
          {NOTA_PEN(<><b>Notas del plano</b><br />(1) El tipo 4 puede usarse como alternativa al tipo 5; si se usa, la sección no puede reducirse más de un 5 % respecto al tipo 5. (2) El tipo 5 puede usarse en componentes estructurales fuertes donde se requiere refuerzo. (3) Para radios interiores en penetraciones rectangulares, ver la hoja 3F. (4) Si se perfora un componente estructural fuerte, la longitud del anillo de refuerzo (tipo 5) será la del Penetration Control Plan. (5) Si afecta a elementos estructurales principales, los valores serán los del Penetration Control Plan. (6) Si hay que soldar un codo a la compensación, pueden usarse codos de acero (3U-2). Materiales del spool: tabla 3T-1.</>)}
          <Fila3D id="pen45" escena={ok ? escenaPenTipo45({ sub: Number(sub) as 4 | 5, tipo: du.tipo === 'circular' ? 'circular' : 'rectangular', cInt: du.c!, dInt: circ ? du.c! : du.d ?? du.c!, thk: du.thk!, e: r.e, e1: eVis, A: r.A!, B: r.B ?? r.A!, C: r.C!, D: r.D ?? r.C! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TuboAceroCompensacion() {
  const [dn, setDn] = usePS('tub.dn', '100'), [e1, setE1] = usePS('tub.e1', '');
  const e1v = parseNum(e1), res = tuboCompensacion(Number(dn), e1v);
  const t = res && res !== 'fuera' ? res.tubo : null, vacio = res && res !== 'fuera' && !res.copic;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TUBO DE ACERO PARA COMPENSACIONES (TABLAS 3S-1 Y 3T-1)</th></tr></thead>
        <tbody>
          {fotoJ(<><img src="./img/tubo-tabla.png" alt="Tabla 3S-1: selección de tubos" style={{ flex: '0 1 68%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /><img src="./img/tubo-det.png" alt="Detalle 3T-1" style={{ flex: '0 1 28%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /></>)}
          <Row label="Diámetro nominal del conducto (tubo de unión)" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{TUBO_DN.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="e1 · espesor de la estructura (valores intermedios: se elige el superior)" color={C.in} unit="mm">{pInp(e1, setE1)}</Row>
          <Row label="e1 de la tabla (valor superior)" color={C.mid} unit="mm">{res && res !== 'fuera' ? f1(res.e1Tabla) : ''}</Row>
          <Row label="COPIC del tubo" color={C.out} unit="" bold>{res === 'fuera' ? 'e1 fuera de tabla (máx. 14,5)' : vacio ? 'Sin tubo en la tabla 3S-1' : res ? res.copic : ''}</Row>
          <Row label="ØDe · diámetro exterior" color={C.out} unit="mm" bold>{t ? fmt(t.De, 2) : ''}</Row>
          <Row label="ØDi · diámetro interior" color={C.out} unit="mm" bold>{t ? fmt(t.Di, 2) : ''}</Row>
          <Row label="e · espesor de pared" color={C.out} unit="mm" bold>{t ? fmt(t.e, 2) : ''}</Row>
          <Row label="Tipo · Schedule" color={C.mid} unit="">{t ? (t.tipo === 'tubo' ? `Tubo ASTM A-106 Gr.B ANSI B36.10 · Sch ${t.sch}` : 'Barra hueca ST-52 SIS 1-2-3') : ''}</Row>
          {NOTA_PEN('Para valores intermedios de e1 se elige el valor superior. Las casillas vacías de la tabla 3S-1 no tienen tubo definido.')}
          <Fila3D id="tub" escena={t ? escenaTuboAcero({ De: t.De, e: t.e }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function CodoAcero() {
  const [dn, setDn] = usePS('cac.dn', '100'), [rad, setRad] = usePS<'largo' | 'corto'>('cac.rad', 'largo');
  const d = CODOS_ACERO[Number(dn)], sel = d?.[rad];
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODOS DE ACERO PARA COMPENSACIONES · 90° (TABLA 3U-2)</th></tr></thead>
        <tbody>
          {fotoJ(<img src="./img/codo-acero.png" alt="Detalle 3U-1: codo de 90° para soldar a tope" style={{ flex: '0 1 55%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="ØDN" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{CODOS_ACERO_DN.map(x => <option key={x} value={x}>{x}</option>)}</select></Row>
          <Row label="Radio del codo (se prefiere el largo)" color={C.in} unit=""><select value={rad} onChange={e => setRad(e.target.value as any)} style={selJ}><option value="largo">Radio largo (1,5 · ØDN)</option><option value="corto">Radio corto</option></select></Row>
          <Row label="ØDe · diámetro exterior" color={C.out} unit="mm" bold>{fmt(d.De, 1)}</Row>
          <Row label="ØDi · diámetro interior" color={C.out} unit="mm" bold>{fmt(d.Di, 2)}</Row>
          <Row label="e · espesor" color={C.out} unit="mm" bold>{fmt(d.e, 2)}</Row>
          <Row label="R · radio" color={C.out} unit="mm" bold>{fmt(sel.R, 1)}</Row>
          <Row label="COPIC del codo" color={C.out} unit="" bold>{sel.copic}</Row>
          <Row label="COPIC alternativo (otro radio)" color={C.mid} unit="">{`${rad === 'largo' ? 'corto' : 'largo'}: ${d[rad === 'largo' ? 'corto' : 'largo'].copic} (R = ${fmt(d[rad === 'largo' ? 'corto' : 'largo'].R, 1)})`}</Row>
          {NOTA_PEN('Codo de 90° para soldar a tope, acero serie DIN. Se usará preferentemente el de radio largo.')}
          <Fila3D id="cac" escena={escenaCodoAcero({ De: d.De, e: d.e, R: sel.R })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ---- Dampers (hojas 20F, 20G, 20H, 20I) ----
const DMP_CFG: Record<DamperTipo, { id: string; foto: string; desc: string }> = {
  reg: { id: 'dmr', foto: 'dmp20f', desc: 'Damper regulador de caudal para conducto helicoidal.' },
  est: { id: 'dme', foto: 'dmp20g', desc: 'Damper estanco para conducto helicoidal.' },
  anti: { id: 'dma', foto: 'dmp20h', desc: 'Damper antirretorno: la lámina solo permite el paso del aire en un sentido.' },
  estAis: { id: 'dmj', foto: 'dmp20j', desc: 'Damper estanco para conducto aislado; ØD es el diámetro exterior del aislamiento. Junta de goma de seguridad en la dimensión interior.' },
  antiAis: { id: 'dmk', foto: 'dmp20k', desc: 'Damper antirretorno para conducto aislado; ØD es el diámetro exterior del aislamiento. Detalles de instalación y datos no mostrados: ver catálogo del fabricante.' },
  regAis: { id: 'dmi', foto: 'dmp20i', desc: 'Damper regulador de caudal para conducto aislado; ØD es el diámetro exterior del aislamiento.' },
};
function DamperPag({ tipo }: { tipo: DamperTipo }) {
  const cfg = DMP_CFG[tipo], dat = DAMPER[tipo];
  const [ds, setD] = usePS(`${cfg.id}.d`, '125');
  const d = Number(ds), r = damper(tipo, d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{`${dat.nombre.toUpperCase()} (DET. ${dat.hoja}-1)`}</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[cfg.foto]} alt={`${dat.nombre} (det. ${dat.hoja}-1)`} style={{ flex: '0 1 52%' }} v={{ d: String(d), L: r ? String(r.L) : null, D: r?.D ? String(r.D) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, DAMPER_DN)}</Row>
          {r?.D != null && <Row label="ØD · diámetro exterior (con aislamiento)" color={C.out} unit="mm" bold>{r?.D ? String(r.D) : ''}</Row>}
          <Row label="L · longitud" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          <Row label="① COPIC" color={C.out} unit="" bold>{r ? r.copic : ''}</Row>
          {notaJ(`${cfg.desc} Valores de la tabla de la hoja ${dat.hoja}${tipo === 'anti' || tipo === 'antiAis' ? '' : ' (rotulada «4N-1» en el plano)'}${dat.aviso ? ' ' + dat.aviso : ''}.${(tipo === 'reg' || tipo === 'regAis') ? ' Para regular el caudal puede instalarse, como alternativa, el diafragma de la hoja 20B.' : ''}`)}
          <Fila3D id={cfg.id} escena={r ? escenaDamper({ d, L: r.L, D: r.D, tipo }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function MontajeDampers() {
  const [ds, setD] = usePS('dmm.d', '125');
  const d = Number(ds), r = distanciasPRA(d);
  const fila = (fig: string, txt: string, v: number, k: string) => <Row key={fig} label={`${fig} · ${txt}`} color={C.out} unit="mm" bold>{`${k} = ${fmt(v, 0)}`}</Row>;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>RECOMENDACIONES DE MONTAJE DEL EQUIPO PRA (DET. 20L-1 A 20L-8, TABLA 20L-1)</th></tr></thead>
        <tbody>
          {fotoJ(<img src="./img/dmp20l.png" alt="Hoja 20L: recomendaciones de montaje" style={{ flex: '0 1 100%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="D · diámetro del conducto (Ød)" color={C.in} unit="mm">{selDN(ds, setD, DAMPER_DN)}</Row>
          {fila('20L-1', 'tramo recto aguas arriba del PRA (sin perturbaciones)', r.arriba4D, '4·D')}
          {fila('20L-2', 'distancia entre la derivación y el PRA', r.d1, '1·D')}
          {fila('20L-3', 'distancia entre la derivación y el PRA', r.d1, '1·D')}
          {fila('20L-5', 'distancia aguas abajo del PRA', r.d1, '1·D')}
          {fila('20L-6', 'distancia entre el PRA y el codo', r.d1, '1·D')}
          {fila('20L-7', 'distancia entre el PRA y la boca terminal', r.d3, '3·D')}
          {fila('20L-8', 'distancia entre el PRA y la derivación', r.d3, '3·D')}
          {notaJ('Se recomiendan distancias de seguridad para obtener lecturas de medición precisas: 4·D aguas arriba y 1·D aguas abajo del equipo PRA (flujo sin perturbaciones). Si no pueden respetarse, se aplicarán los factores de corrección de la tabla 20L-1 para determinar el caudal; observar la posición de las tomas de medida marcadas en las figuras. Factor K legible en el plano para la derivación (suministro y extracción a más de 2 m/s): 0,95 a 1·D y 1,00 a 4·D. La tabla 20L-1 está incompleta en la imagen (textos superpuestos): el resto de factores queda sin cargar. En la figura 20L-4 la cota aparece rotulada «OD» (¿0·D?).')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function DiafragmaPag() {
  const [a, setA] = usePS('dfg.a', ''), [b, setB] = usePS('dfg.b', ''), [dd, setDd] = usePS('dfg.d', '');
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={field} />;
  const n = (s: string) => { const v = parseNum(s); return v != null && v > 0 ? v : null; };
  const r = diafragmaRect(n(a), n(b), n(dd));
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DIAFRAGMA REGULADOR DE CAUDAL (DET. 20B-1, 20B-2 Y 20B-4, TABLAS 20B-1 Y 20B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<img src="./img/dmp20b.png" alt="Hoja 20B: diafragma para conducto circular y rectangular" style={{ flex: '0 1 100%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          {r.errores.map((m, i) => <tr key={i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
          <Row label="A · ancho de la brida del conducto rectangular" color={C.in} unit="mm">{inp(a, setA)}</Row>
          <Row label="B · alto de la brida del conducto rectangular" color={C.in} unit="mm">{inp(b, setB)}</Row>
          <Row label="D · alto de la abertura (se fija en las pruebas del sistema)" color={C.in} unit="mm">{inp(dd, setDd)}</Row>
          <Row label="C = A · D / B · ancho de la abertura (A/B = C/D)" color={C.out} unit="mm" bold>{r.C != null ? fmt(r.C, 1) : ''}</Row>
          <Row label="F = (A − C) / 2 · margen lateral" color={C.out} unit="mm" bold>{r.F != null ? fmt(r.F, 1) : ''}</Row>
          {DIAFRAGMA_MAT.map(x => <Row key={x.id} label={`${x.id} · ${x.desc}`} color={C.mid} unit="COPIC">{x.copic}</Row>)}
          {notaJ('Las dimensiones D1, C y D se determinarán durante las pruebas del sistema; las del plano son orientativas. Para tipos de brida, materiales y detalles ver hoja 6A. Diafragma circular: diámetro interior Di del conducto (det. 20B-1).')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ---- Plenum MBB, difusor PKA, rejilla GS23-V y uniones (hojas 22A–22D) ----
const fotoImg = (src: string, alt: string, w = '48%') => <img src={`./img/${src}.png`} alt={alt} style={{ flex: `0 1 ${w}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />;
const cellT: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
const tablaMat = (cab: string[], filas: (string | number)[][]) => (
  <tr><td colSpan={3} style={{ padding: 0 }}>
    <table style={{ borderCollapse: 'collapse', width: '100%' }}>
      <thead><tr>{cab.map(h => <th key={h} style={{ ...cellT, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
      <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={cellT}>{c}</td>)}</tr>)}</tbody>
    </table>
  </td></tr>
);
function PlenumMBB() {
  const [d1s, setD1] = usePS('mbb.d1', '125'), [d2s, setD2] = usePS('mbb.d2', '125');
  const d1 = Number(d1s), op2 = plenumDn2(d1), d2 = op2.includes(Number(d2s)) ? Number(d2s) : op2[0], r = plenumMBB(d1, d2);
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
          {notaJ('Plenum de acero para difusor, tipo «MBB» de Lindab (tabla 22A-1). Para el difusor «PKA» ver hoja 22B; para el montaje, det. 22D-1. (1) El cuello se montará en posición externa o interna según la medida «H» del modelo 3D; «H» depende de la altura libre o de la distancia al falso techo. (2) Puede disponerse una pieza de prolongación «MBZ» para aumentar la distancia H; su valor depende del diámetro ØDN2.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
function DifusorPKA() {
  const [ds, setD] = usePS('pka.d', '200'), d = Number(ds), r = difusorPKA(d);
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
          {notaJ('Notas: 1.– Todos los difusores «PKA» se suministran con: amortiguador de equilibrado tipo «DRZ», perfiles de mezcla «DAZ» y soportes de montaje «DKZ» para falso techo. 2.– Los perfiles de mezcla se instalarán como indica el plano de disposición. 3.– Los amortiguadores «DRZ» solo se instalarán en los difusores previstos. 4.– Para el plenum tipo «MBB» ver hoja 22A. 5.– Para el montaje ver det. 22D-1. Cotas del detalle 22B-2: 70, 22 y 38 mm.')}
          <Fila3D id="pka" escena={r ? escenaPKA({ dn: d, A: r.A, U: r.U }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
function RejillaGS23() {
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
          {notaJ('Rejilla de retorno de acero tipo «GS23-V» de Lindab (tabla 22C-1). Cotas del detalle 22C-2: altura de la caja 95 mm y 10 mm sobre el falso techo. Para el montaje ver det. 22D-2.')}
          <Fila3D id="gs23" escena={r ? escenaGS23({ dn: r.dn1, A: r.A, B: r.B }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
function MontajePlenums() {
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MONTAJE DE PLENUMS, DIFUSORES Y REJILLAS COMERCIALES (DET. 22D-1 Y 22D-2, TABLA 22D-1)</th></tr></thead>
        <tbody>
          {fotoJ(<>{fotoImg('dif22d1', 'Det. 22D-1: plenum MBB con difusor PKA', '52%')}{fotoImg('dif22d2', 'Det. 22D-2: rejilla de retorno GS23-V', '40%')}</>)}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 13, background: '#fff3cd', color: '#6b4e00', fontWeight: 600 }}>Tabla 22D-2 (unión rectangular B×C, M×N, D×E y nº de taladros según ØDN): pendiente de datos.</td></tr>
          {tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN'], [[1, 'ver tabla 2D-2', 'Remache pop cerrado Ø4,8 (1)'], [2, '18452205', 'Sellador EC-750 de «3M»'], [3, '18173132', 'Cinta adhesiva Tesaband-655, 38 mm']])}
          {notaJ('Notas: 1.– El valor «H» será de 80 mm salvo indicación en contrario; puede estar entre 60 y 110 mm según la altura final requerida para el difusor, ajustándola moviendo el cuello hacia el interior o el exterior (ver det. 22A-1). 3.– En espacios con falso techo, los difusores y rejillas se colocarán según la disposición de los paneles. 4.– En espacios sin falso techo, la altura de la rejilla o del difusor será la requerida en el local. 5.– Plenum «MBB»: hoja 22A. 6.– Difusor «PKA»: hoja 22B. 7.– Rejilla «GS23-V»: hoja 22C. (1) Remaches a 40 mm como máximo entre centros.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ---- Válvulas de mariposa (hojas 24A–24D) ----
function ValvulaMariposa() {
  const [ns, setN] = usePS('vmr.nd', '150'), nd = Number(ns), r = valvulaMariposa(nd);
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
function CodoValvula() {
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
          <Row label="④ COPIC del codo de 90° de radio corto (ANSI B16.28, ASTM A234)" color={C.out} unit="" bold>{k[4]}</Row>
          {notaJ('El detalle 24A-2 se usa como alternativa al 24A-1 para válvulas de hasta ND150. (1) El codo será de chapa de acero de 6 mm fabricada cuando el diámetro exterior no figure en la tabla (en el plano se cita «tabla 24D-2»; se entiende la 24C-2). Penetración de acero y cubierta o mamparo según hoja 3A.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
function MaterialesValvulas() {
  const metr = (o: Record<string, string>) => Object.entries(o).map(([c, m]) => [c, m]);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MATERIALES DE LAS VÁLVULAS DE MARIPOSA (TABLAS 24C-1 Y 24D-1)</th></tr></thead>
        <tbody>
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

// ---- Notas generales (tablas 41A-1 y 41B-1) ----
const NOTAS_GEN: { n: number; txt: string; est: string }[] = [
  { n: 1, txt: 'Este plano se desarrolló según los diagramas D&ID de HVAC 589B-0510500002K, 589B-0512500001K, 589B-0513500002K, 589B-0510500003K, 589B-0512500002K, 589B-0510500004K y 589B-0513500001K, y según el documento n.º 589B-0510500016R (política HVAC).', est: 'Informativa' },
  { n: 2, txt: 'Se usarán elementos normalizados según el plano 589B-0510500016R-Anexo A (práctica estándar de HVAC), que prevalece en cuanto a las soluciones aportadas. Donde no puedan usarse elementos normalizados, se aplicarán los detalles de fabricación y montaje de este plano, salvo indicación en contrario en los planos de disposición.', est: 'Criterio de aplicación de todo el módulo 6' },
  { n: 3, txt: 'Materiales: serán de acero (a) los conductos estancos (al agua y al gas); (b) los sistemas que sirven a espacios de máquinas; (c) los conductos de ventilación; (d) los sistemas de suministro, extracción o recirculación de la cocina; (e) los conductos de sección interior superior a 0,075 m²; (f) los conductos soldados a la estructura del buque; (g) los sistemas que sirven o atraviesan varias cubiertas; (h) los conductos sujetos a restricciones contra incendios.', est: 'Parcial: el criterio (e) se comprueba por sección (comprobador de abajo y aviso en el módulo 2); el resto depende del uso del conducto' },
  { n: 4, txt: 'Los conductos y accesorios de acero galvanizado de fabricación comercial (enrollados en espiral) pueden usarse en conductos circulares no estancos.', est: 'Implementada: conductos, codos, derivaciones, reducciones, acoplamientos y tapones para espirotubo; comprobador de Ø en serie' },
  { n: 5, txt: 'Salvo indicación en contrario en los planos de disposición, los conductos y troncales se consideran estancos al aire.', est: 'Informativa' },
  { n: 7, txt: 'Donde pueda producirse condensación en el interior, y en todos los conductos de suministro y extracción situados sobre equipos eléctricos, el conducto será estanco al agua o al goteo, de construcción soldada. El conducto antigoteo se prolongará al menos 305 mm respecto al equipo.', est: 'Informativa (ver «Conducto estanco al agua»)' },
  { n: 8, txt: 'Las derivaciones saldrán del conducto principal formando un ángulo de 45° con la dirección del flujo de aire, salvo indicación en contrario en el plano de disposición.', est: 'Implementada: derivaciones con X = 45° por defecto' },
  { n: 9, txt: 'Para la pintura de equipos y conductos, ver el documento n.º 589B-0510500016R (política HVAC).', est: 'Informativa' },
  { n: 10, txt: 'Los ventiladores axiales de montaje horizontal se instalarán, si es posible, con la caja de conexión eléctrica sobre la línea de centro del ventilador.', est: 'Informativa' },
  { n: 11, txt: 'La malla metálica, las tuercas, los tornillos y las arandelas serán de acero inoxidable cuando se instalen en el exterior.', est: 'Implementada: materiales de exterior en las mallas metálicas' },
  { n: 12, txt: 'La soldadura será conforme al documento n.º 589B-0510500016R (política HVAC).', est: 'Informativa' },
  { n: 13, txt: 'Los ventiladores se unirán a los conductos mediante conexiones flexibles.', est: 'Informativa' },
  { n: 14, txt: 'Pueden emplearse conductos rectangulares en sustitución de los circulares. Sus dimensiones se calcularán con De = 1,3·(A·B)^0,625 / (A+B)^0,25, donde De es el diámetro equivalente y A y B son las dimensiones del conducto rectangular.', est: 'Implementada: ØDh de Huebscher en los módulos 2, 5 y 6' },
];
function ComprobadorNotas() {
  const [forma, setF] = usePS<'circ' | 'rect'>('ng.forma', 'circ'), [ds, setD] = usePS('ng.d', '315'), [as, setA] = usePS('ng.a', '300'), [bs, setB] = usePS('ng.b', '250');
  const r = notasConducto(forma === 'circ' ? { d: pn(ds) } : { a: pn(as), b: pn(bs) });
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0, marginTop: 12 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>COMPROBADOR DE CONDUCTO (NOTAS 3e, 4 Y 14)</th></tr></thead>
        <tbody>
          <Row label="Forma del conducto" color={C.in} unit=""><select value={forma} onChange={e => setF(e.target.value as 'circ' | 'rect')} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular</option></select></Row>
          {forma === 'circ' ? <Row label="Ø · diámetro interior" color={C.in} unit="mm">{inp(ds, setD)}</Row> : <>
            <Row label="A · lado" color={C.in} unit="mm">{inp(as, setA)}</Row><Row label="B · lado" color={C.in} unit="mm">{inp(bs, setB)}</Row></>}
          <Row label="S · sección interior" color={C.mid} unit="m²">{r ? fmt(r.area, 4) : ''}</Row>
          <Row label="De · diámetro equivalente (nota 14)" color={C.mid} unit="mm">{r ? fmt(r.dEq, 1) : ''}</Row>
          <Row label={`Nota 3e · material (límite ${fmt(AREA_ACERO_M2, 3)} m²)`} color={C.out} unit="" bold>{r ? (r.acero ? 'ACERO (S > 0,075 m²)' : 'Sin exigencia por sección') : ''}</Row>
          <Row label="Nota 4 · espirotubo galvanizado comercial" color={C.out} unit="" bold>{r ? (forma === 'rect' ? 'No (solo circulares)' : r.espiroComercial ? 'Sí: Ø en serie, si el conducto no es estanco' : 'Ø fuera de la serie 4A-2') : ''}</Row>
          {notaJ('La nota 3 contiene otros criterios de acero (estanco, espacios de máquinas, cocina, estructura, varias cubiertas, fuego) que dependen del uso del conducto y no pueden deducirse de sus dimensiones.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
function NotasGenerales() {
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>NOTAS GENERALES (TABLAS 41A-1 Y 41B-1)</th></tr></thead>
        <tbody>
          {tablaMat(['Nº', 'DESCRIPCIÓN', 'ESTADO EN LA APLICACIÓN'], NOTAS_GEN.map(x => [x.n, x.txt, x.est]))}
          {notaJ('La numeración de las notas es la del plano (no existe la nota 6). Las notas marcadas como informativas son criterios de proyecto que la aplicación no comprueba automáticamente.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

import { SECCIONES } from './seccionesM6';
import type { SubM6 } from './seccionesM6';
export { SECCIONES };
export type { SubM6 };
// ---- Conductos circulares no estancos (NWT): hojas 4A–4G ----
const selDN = (v: string, set: (s: string) => void, vals: number[]) => <select value={v} onChange={e => set(e.target.value)} style={selJ}>{vals.map(d => <option key={d} value={d}>{d}</option>)}</select>;
const NWT_NOTA = 'Materiales: ver hoja 4G (acero galvanizado). Diámetros y dimensiones dependen del suministrador de los conductos comerciales (ver Anexo 1-A). Valores e y a según tabla 4G-2 (ØDN 80 a 300).';

function NwtHelicoidal() {
  const [dn, setDn] = usePS('nwh.dn', '100'), d = Number(dn), h = HELICOIDAL[d];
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
          <Fila3D id="nwh" escena={escenaNWT({ tipo: 'helicoidal', dn: d, e: h.e })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function NwtReduccion() {
  const [d1, setD1] = usePS('nwr.d1', '200'), [d2, setD2] = usePS('nwr.d2', '125'), [exc, setExc] = usePS<'conc' | 'exc'>('nwr.exc', 'conc');
  const r = reduccionNWT(Number(d1), Number(d2));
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
          {!r.ok && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ Debe cumplirse ØDN1 &gt; ØDN2.</td></tr>}
          <Row label="L = (ØDN1 − ØDN2) · 2" color={C.out} unit="mm" bold>{r.L != null ? fmt(r.L, 0) : ''}</Row>
          <Row label="e · espesor (tabla 4G-2, ØDN1)" color={C.out} unit="mm" bold>{r.e1 != null ? fmt(r.e1, 1) : ''}</Row>
          <Row label="a · embocadura (tabla 4G-2): extremo ØDN1 / extremo ØDN2" color={C.out} unit="mm" bold>{r.a1 != null ? `${r.a1} / ${r.a2}` : ''}</Row>
          <Row label="Longitud total = a + 10 + L + 10 + a" color={C.mid} unit="mm">{r.total != null ? fmt(r.total, 0) : ''}</Row>
          <Row label={exc === 'conc' ? '② COPIC · reducción de conducto de ventilación, galvanizada' : '③ COPIC · reducción excéntrica de conducto de ventilación, galvanizada'} color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ(NWT_NOTA)}
          <Fila3D id="nwr" escena={r.ok ? escenaNWT({ tipo: 'reduccion', dn1: Number(d1), dn2: Number(d2), L: r.L!, a1: r.a1!, a2: r.a2!, excentrica: exc === 'exc' }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function NwtAcoplamiento() {
  const [dn, setDn] = usePS('nwa.dn', '100'), d = Number(dn), r = acoplamientoNWT(d);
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
          <Fila3D id="nwa" escena={r.a != null ? escenaNWT({ tipo: 'acoplamiento', dn: d, a: r.a }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

const CODOS_DET: { ang: number; largo: boolean; det: string; num: string; img: string; titulo: string }[] = [
  { ang: 15, largo: false, det: '4D-1', num: '⑤', img: 'nwt-codo-15', titulo: 'CODO DE 15° PARA ESPIROTUBO (DET. 4D-1)' },
  { ang: 30, largo: false, det: '4D-2', num: '⑥', img: 'nwt-codo-30', titulo: 'CODO DE 30° PARA ESPIROTUBO (DET. 4D-2)' },
  { ang: 45, largo: false, det: '4D-3', num: '⑦', img: 'nwt-codo-45', titulo: 'CODO DE 45° PARA ESPIROTUBO (DET. 4D-3)' },
  { ang: 60, largo: false, det: '4D-4', num: '⑧', img: 'nwt-codo-60', titulo: 'CODO DE 60° PARA ESPIROTUBO (DET. 4D-4)' },
  { ang: 90, largo: false, det: '4D-5', num: '⑨', img: 'nwt-codo-90c', titulo: 'CODO DE 90° RADIO CORTO PARA ESPIROTUBO (DET. 4D-5)' },
  { ang: 90, largo: true, det: '4D-6', num: '⑩', img: 'nwt-codo-90l', titulo: 'CODO DE 90° RADIO LARGO PARA ESPIROTUBO (DET. 4D-6)' },
];
function NwtCodo({ c }: { c: (typeof CODOS_DET)[number] }) {
  const [dn, setDn] = usePS('nwc' + c.det + '.dn', '100'), d = Number(dn), r = codoNWT(d, c.ang, c.largo);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{c.titulo}</th></tr></thead>
        <tbody>
          {fotoJ(<img src={`./img/${c.img}.png`} alt={`Codo ${c.det}`} style={{ flex: '0 1 70%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="ØDN1" color={C.in} unit="mm">{selDN(dn, setDn, NWT_DN)}</Row>
          <Row label={c.largo ? 'R1 = 1,5 · ØDN1' : 'R = ØDN1'} color={C.out} unit="mm" bold>{r.R != null ? fmt(r.R, 0) : ''}</Row>
          <Row label="e · espesor (tabla 4G-2)" color={C.out} unit="mm" bold>{r.e != null ? fmt(r.e, 1) : ''}</Row>
          <Row label="a · tramo recto (embocadura)" color={C.out} unit="mm" bold>{r.R != null ? '30' : ''}</Row>
          <Row label={`${c.num} COPIC · codo de ${c.ang}°${c.ang === 90 ? (c.largo ? ' de radio largo' : ' de radio corto') : ''}, galvanizado`} color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ((c.ang === 90 && !c.largo ? '(1) El codo de 90° de radio corto se usará solo cuando no sea posible usar el de radio largo. ' : '') + NWT_NOTA)}
          <Fila3D id={'nwc' + c.det} escena={r.R != null ? escenaNWT({ tipo: 'codo', dn: d, ang: c.ang, R: r.R, a: 30 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function NwtDerivacion({ conica }: { conica: boolean }) {
  const k = conica ? 'nwk' : 'nwd';
  const [d1, setD1] = usePS(k + '.d1', '200'), [d3, setD3] = usePS(k + '.d3', '125'), [d2, setD2] = usePS(k + '.d2', '160');
  const r = derivacion45NWT(Number(d1), Number(d3)), okRed = !conica || (Number(d2) <= Number(d1) && Number(d2) >= Number(d3));
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{conica ? 'DERIVACIÓN CÓNICA A 45° PARA ESPIROTUBO (DET. 4E-3)' : 'DERIVACIÓN A 45° PARA ESPIROTUBO (DET. 4E-2)'}</th></tr></thead>
        <tbody>
          {fotoJ(<img src={`./img/nwt-deriv-${conica ? 'e3' : 'e2'}.png`} alt={conica ? 'Derivación cónica (4E-3)' : 'Derivación a 45° (4E-2)'} style={{ flex: '0 1 85%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="ØDN1 · diámetro del principal (entrada)" color={C.in} unit="mm">{selDN(d1, setD1, NWT_DN)}</Row>
          {conica && <Row label="ØDN2 · diámetro del principal (salida)" color={C.in} unit="mm">{selDN(d2, setD2, NWT_DN)}</Row>}
          <Row label="ØDN3 · diámetro de la derivación" color={C.in} unit="mm">{selDN(d3, setD3, NWT_DN)}</Row>
          {(!r.ok || !okRed) && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ Debe cumplirse ØDN1 ≥ ØDN3{conica ? ' y ØDN1 ≥ ØDN2 ≥ ØDN3' : ''}.</td></tr>}
          <Row label="L3 = 0,7 · ØDN1 + 0,5 · ØDN3 + 30" color={C.out} unit="mm" bold>{r.L3 != null ? fmt(r.L3, 1) : ''}</Row>
          <Row label="L2 = 1,4 · ØDN3 + 60" color={C.out} unit="mm" bold>{r.L2 != null ? fmt(r.L2, 1) : ''}</Row>
          <Row label="e · espesor (tabla 4G-2, ØDN1)" color={C.out} unit="mm" bold>{r.e != null ? fmt(r.e, 1) : ''}</Row>
          <Row label="a · embocadura (tabla 4G-2)" color={C.out} unit="mm" bold>{r.a != null ? String(r.a) : ''}</Row>
          <Row label={`${conica ? '⑬' : '⑪'} COPIC · ${conica ? 'derivación cónica' : 'derivación'} a 45° NWT, galvanizada`} color={C.mid} unit="">Catálogo COPIC</Row>
          {notaJ('Siempre que sea posible usar una derivación a 45° en combinación con la reducción de «Reducciones para ducto circular no estanco», en vez de la «T» reducida a 45°. ' + NWT_NOTA)}
          <Fila3D id={k} escena={r.ok && okRed ? escenaNWT({ tipo: 'derivacion', dn1: Number(d1), dn3: Number(d3), recta: !conica, dn2: conica ? Number(d2) : Number(d1), L2: r.L2!, a: 30 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function JuntaPasamuros() {
  const [tipo, setTipo] = usePS<'circular' | 'rectangular' | 'espirotubo'>('jpm.' + 'tipo', 'circular');
  const esp = tipo === 'espirotubo';
  const [dn, setDn] = usePS('jpm.' + 'dn', ''), [dnEsp, setDnEsp] = usePS('jpm.' + 'dnEsp', String(JUNTA_DN[0]));
  const [a, setA] = usePS('jpm.' + 'a', ''), [b, setB] = usePS('jpm.' + 'b', '');
  const dnv = esp ? Number(dnEsp) : parseNum(dn);
  const rc = tipo !== 'rectangular' && dnv != null && dnv > 0 ? juntaCircular(dnv) : null;
  const av = parseNum(a), bv = parseNum(b);
  const rr = tipo === 'rectangular' && av != null && bv != null && av > 0 && bv > 0 ? juntaRectangular(av, bv) : null;
  const sel: React.CSSProperties = { ...field, width: 160 };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{tipo === 'rectangular' ? 'JUNTAS PARA BRIDA RECTANGULAR' : 'JUNTAS PARA BRIDA CIRCULAR'}</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>{tipo === 'rectangular' ? <><FotoCotas cfg={COTAS.junta1} alt="Junta pasamuros: sección A x B" style={{ flex: `0 1 calc(58.8% - 4px)` }} v={{ AxB: av != null && bv != null ? `${cn(av)} × ${cn(bv)}` : null }} /><FotoCotas cfg={COTAS.junta2} alt="Junta pasamuros: G x H, J x K" style={{ flex: `0 1 calc(41.2% - 4px)` }} v={{ GxH: rr ? `${cn(rr.G)} × ${cn(rr.H)}` : null, JxK: rr ? `${cn(rr.J)} × ${cn(rr.K)}` : null }} /></> : <FotoCotas cfg={COTAS['junta-circ']} alt="Junta pasamuros circular: DN" style={{ flex: `0 1 85%` }} v={{ DN: dnv != null && dnv > 0 ? cn(dnv) : null }} />}</div></td></tr>
          <Row label="Tipo de conducto" color={C.in} unit=""><select value={tipo} onChange={e => setTipo(e.target.value as any)} style={sel}><option value="circular">Circular</option><option value="rectangular">Rectangular</option><option value="espirotubo">Espirotubo</option></select></Row>
          {tipo !== 'rectangular' && <>
            <Row label="ØDN" color={C.in} unit="mm">{esp
              ? <select value={dnEsp} onChange={e => setDnEsp(e.target.value)} style={sel}>{JUNTA_DN.map(d => <option key={d} value={d}>{d}</option>)}</select>
              : <input value={dn} onChange={e => setDn(e.target.value)} inputMode="decimal" style={field} />}</Row>
            <Row label="ØDe = ØDN − 2" color={C.out} unit="mm" bold>{rc ? fmt(rc.De, 0) : ''}</Row>
            <Row label="ØDi = ØDN + 2" color={C.out} unit="mm" bold>{rc ? fmt(rc.Di, 0) : ''}</Row>
            {esp && rc && <>
              <Row label="COPIC · junta espirotubo" color={C.mid} unit="">{JUNTA_ESPIRO[dnv as number]}</Row>
              <Row label="Abrazadera · espesor de unión" color={C.mid} unit="mm">{ABRAZADERA[dnv as number].espesor}</Row>
              <Row label="COPIC · abrazadera" color={C.mid} unit="">{ABRAZADERA[dnv as number].copic}</Row>
            </>}
          </>}
          {tipo === 'rectangular' && <>
            <Row label="Alto del conducto (A)" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
            <Row label="Ancho del conducto (B)" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
            <Row label="Alto interior junta (E) = A + 2" color={C.mid} unit="mm">{rr ? fmt(rr.E, 0) : ''}</Row>
            <Row label="Ancho interior junta (F) = B + 2" color={C.mid} unit="mm">{rr ? fmt(rr.F, 0) : ''}</Row>
            <Row label="G = A" color={C.mid} unit="mm">{rr ? fmt(rr.G, 0) : ''}</Row>
            <Row label="H = B" color={C.mid} unit="mm">{rr ? fmt(rr.H, 0) : ''}</Row>
            <Row label="J = G + 2" color={C.out} unit="mm" bold>{rr ? fmt(rr.J, 0) : ''}</Row>
            <Row label="K = J + 2" color={C.out} unit="mm" bold>{rr ? fmt(rr.K, 0) : ''}</Row>
          </>}
          <Fila3D id="jpm" escena={rc && dnv ? escenaJuntaCirc(dnv) : rr ? escenaJuntaRect(rr.G, rr.H, rr.J, rr.K) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


// ───────────────────────── 6.2 · Codos ─────────────────────────
const T = (def: string) => (val: string | null) => val ?? def;
const COTAS_CODO: Record<string, CotasCfg> = {
  gajos: { src: './img/codo-gajos.png', w: 603, h: 476, fs: 3.3, etq: [{ k: 'D', x: 418, y: 72, t: T('D') }, { k: 'Z', x: 58, y: 157, rot: true, t: T('Z°') }, { k: 'a', x: 113, y: 184, rot: true, t: T('a') }, { k: 'a2', x: 134, y: 384, ang: 70, t: T('a/2') }] },
  a: { src: './img/codo-rect-a.png', w: 547, h: 489, fs: 3.3, etq: [{ k: 'X', x: 42, y: 214, rot: true, t: T('X°') }, { k: 'AB', x: 393, y: 118, ang: 50, t: T('A×B') }, { k: 'R', x: 515, y: 378, t: T('R') }, { k: 'W', x: 440, y: 442, t: T('W') }] },
  b: { src: './img/codo-rect-b.png', w: 546, h: 453, fs: 3.3, etq: [{ k: 'X', x: 43, y: 177, rot: true, t: T('X°') }, { k: 'AB', x: 373, y: 82, ang: 50, t: T('B×A') }, { k: 'R', x: 508, y: 330, t: T('R') }, { k: 'W', x: 440, y: 402, t: T('W') }] },
  det: { src: './img/codo-splitter-detalle.png', w: 980, h: 607, fs: 2.6, etq: [{ k: 'W', x: 95, y: 165, rot: true, t: T('W') }, { k: 'R1', x: 222, y: 382, t: T('R1') }, { k: 'R', x: 428, y: 348, t: T('R') }, { k: 'R2', x: 415, y: 458, t: T('R2') }, { k: 'R3', x: 520, y: 458, t: T('R3') }] },
};

function CodosRectangulares() {
  const g = useContext(Grande);
  const [a, setA] = usePS('cod.a', ''), [b, setB] = usePS('cod.b', ''), [x, setX] = usePS('cod.x', '90'), [rr, setRr] = usePS('cod.r', ''), [thk, setThk] = usePS('cod.thk', ''), [nal, setNal] = usePS('cod.nal', '');
  const [plano, setPlano] = usePS<'A' | 'B'>('cod.plano', 'B'); const [mat, setMat] = usePS<'acero' | 'otro'>('cod.mat', 'acero');
  const av = parseNum(a), bv = parseNum(b), xv = parseNum(x), rv = parseNum(rr);
  const r = codoRectangular({ A: av != null && av > 0 ? av : null, B: bv != null && bv > 0 ? bv : null, X: xv, R: rv, plano, thk: thk ? Number(thk) : null, nAlabes: nal ? Number(nal) : null, acero: mat === 'acero' });
  const f1 = (n: number | null, d = 1) => (n == null ? '' : fmt(n, Number.isInteger(n) ? 0 : d));
  const ratio = (n: number | null) => (n == null ? '' : fmt(n, 2));
  const mal = r.errores.length > 0; const malBA = (bv != null && av != null && (bv < av || bv / av >= CODO_MAX_ASPECTO));
  const inp = (v: string, set: (s: string) => void, rojo = false, ph = '') => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...field, color: rojo ? '#b00020' : '#111', fontWeight: rojo ? 700 : 400, borderBottom: rojo ? '2px solid #b00020' : field.borderBottom }} />;
  const na = <span style={{ opacity: 0.5 }}>—</span>;
  const vals = { A: f1(av), B: f1(bv) };
  const foto = plano === 'A' ? COTAS_CODO.a : COTAS_CODO.b;
  const vFoto = { X: xv != null ? `X=${f1(xv)}°` : null, AB: av && bv ? (plano === 'A' ? `A=${vals.A}\nB=${vals.B}` : `B=${vals.B}\nA=${vals.A}`) : null, R: r.R != null ? `R=${f1(r.R)}` : null, W: r.W != null ? `W=${plano === 'A' ? 'A' : 'B'}=${f1(r.W)}` : null };
  const vDet = { W: r.W != null ? `W=${f1(r.W)}` : null, R1: r.Ri != null ? `R1=${f1(r.Ri)}` : null, R: r.radios[0] != null ? `R=${f1(r.radios[0])}` : null, R2: r.sep[0] != null ? `R2=${f1(r.sep[0])}` : null, R3: r.sep[1] != null ? `R3=${f1(r.sep[1])}` : null };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODOS RECTANGULARES</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={foto} v={vFoto} alt={`Codo rectangular, curvatura sobre el lado ${plano}`} maxWidth={g ? 520 : 470} style={{ margin: '0 auto' }} /></td></tr>
          {r.errores.map((m, i) => <tr key={i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
          {r.avisos.map((m, i) => <tr key={'a' + i}><td colSpan={3} style={{ background: '#ffe8b3', color: '#7a4b00', fontWeight: 600, padding: '6px 8px' }}>⚠ {m}</td></tr>)}
          <Row label="Plano de curvatura: lado W del conducto contenido en el plano del codo" color={C.in} unit=""><select value={plano} onChange={e => setPlano(e.target.value as 'A' | 'B')} style={field}><option value="B" style={{ color: '#111' }}>Lado B (foto 3 · B×A)</option><option value="A" style={{ color: '#111' }}>Lado A (foto 2 · A×B)</option></select></Row>
          <Row label="A · alto nominal del conducto (sin material)" color={C.in} unit="mm">{inp(a, setA, malBA)}</Row>
          <Row label={`B · ancho nominal del conducto (sin material), B ≥ A y B/A < ${CODO_MAX_ASPECTO}`} color={C.in} unit="mm">{inp(b, setB, malBA)}</Row>
          <Row label="X° · ángulo del codo (0° < X ≤ 90°)" color={C.in} unit="°">{inp(x, setX, xv != null && (xv <= 0 || xv > 90))}</Row>
          <Row label="R · radio del codo, a eje (por defecto R = W)" color={C.in} unit="mm">{inp(rr, setRr, false, r.R != null ? f1(r.R) : '')}</Row>
          <Row label="Material del codo" color={C.in} unit=""><select value={mat} onChange={e => setMat(e.target.value as 'acero' | 'otro')} style={field}><option value="acero" style={{ color: '#111' }}>Acero</option><option value="otro" style={{ color: '#111' }}>Otro (galvanizado, inox, aluminio…)</option></select></Row>
          <Row label="Thk · espesor de chapa del codo" color={C.in} unit="mm"><select value={thk} onChange={e => setThk(e.target.value)} style={field}><option value="" style={{ color: '#111' }}>—</option>{[0.5, 0.8, 1, 1.5, 2, 3, 4, 5].map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{fmt(n, n % 1 ? 1 : 0)}</option>)}</select></Row>
          <Row label="B/A · relación de aspecto" color={C.mid} unit=""><span style={{ color: malBA ? '#b00020' : undefined }}>{ratio(r.aspecto)}</span></Row>
          <Row label="W · dimensión en el plano de curvatura" color={C.mid} unit="mm">{f1(r.W)}</Row>
          <Row label="R/B" color={C.mid} unit="">{ratio(r.RB)}</Row>
          <Row label="R/A" color={C.mid} unit="">{ratio(r.RA)}</Row>
          <Row label={`R/W (por defecto 1; si ≠ 1, entre 0,5 y 1)`} color={C.mid} unit=""><span style={{ color: r.RW != null && Math.abs(r.RW - 1) > 1e-9 && (r.RW < 0.5 || r.RW > 1) ? '#b00020' : undefined }}>{ratio(r.RW)}</span></Row>
          <Row label="R interior = R − W/2 (R1 en el detalle)" color={C.mid} unit="mm">{f1(r.Ri)}</Row>
          <Row label="R exterior = R + W/2" color={C.mid} unit="mm">{f1(r.Ro)}</Row>
          <Row label={`Deflectores (splitters): X > ${CODO_X_DEFLECTORES}° y R/A o R/B < 1,5`} color={C.out} bold unit="">{xv == null || av == null || bv == null ? '' : r.requiere ? 'SÍ' : 'No'}</Row>
          {!mal && r.requiere && (<>
            <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><img src="./img/codo-splitters-nota.png" alt="Nota: codos rectangulares con splitters si R/A o R/B < 1,5 y X > 44°, ver hoja 1E" style={{ width: '100%', maxWidth: 640, display: 'block', margin: '0 auto' }} /><img src="./img/codo-splitters-notas2.png" alt="Notas: splitters en curvas de más de 44°, mismo material y espesor que el codo (acero > 3 mm: chapa galvanizada de 3 mm), necesidad según tabla 1E-1" style={{ width: '100%', maxWidth: 640, display: 'block', margin: '8px auto 0' }} /></td></tr>
            <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_CODO.det} v={vDet} alt="Detalle 1E: W, R1, R, R2, R3" maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
            <Row label={`Tabla 1E-1 · código (${r.fila?.txt ?? 'sin fila'})`} color={C.mid} unit="">{r.fila?.cod ?? ''}</Row>
            <Row label="Nº de álabes (según tabla 1E-1)" color={C.in} unit=""><select value={String(r.N ?? '')} onChange={e => setNal(e.target.value)} style={field}>{r.opciones.map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{n}</option>)}</select></Row>
            {r.radios.map((q, k) => <Row key={k} label={`Radio del álabe ${k + 1} (a eje del conducto; nomograma 1E-2: reparto geométrico entre R interior y R exterior)`} color={C.out} unit="mm">{f1(q, 1)}</Row>)}
            {r.sep.map((q, k) => <Row key={'s' + k} label={k === 0 ? 'R2 · separación pared interior – álabe 1' : k === r.sep.length - 1 ? `R${k + 2} · separación álabe ${k} – pared exterior` : `R${k + 2} · separación álabe ${k} – álabe ${k + 1}`} color={C.mid} unit="mm">{f1(q, 1)}</Row>)}
            <Row label="Material y espesor de los álabes (mismo que el codo; acero > 3 mm → chapa galvanizada de 3 mm)" color={C.out} unit="mm">{r.eAlabe == null ? na : `${r.aceroGrueso ? 'Galv. ' : mat === 'acero' ? 'Acero ' : 'Igual '}${f1(r.eAlabe)}`}</Row>
            <Row label="Soldadura de los álabes: 3e (máx. 10 mm) – 25e · longitud de cordón / paso" color={C.out} unit="mm">{r.cordon != null ? `${f1(r.cordon)} / ${f1(r.paso)}` : na}</Row>
            <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>Para R/W ≤ 1 y A &gt; 300 ver tabla 1E-1. Los radios se leen en el nomograma 1E-2 uniendo el radio interior (izquierda) con el exterior (derecha) y cortando en la columna de cada álabe (1º de 3, 1º de 2, 2º de 3…); aquí se calcula en escala logarítmica.</td></tr>
            <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <img src="./img/codo-splitter-tabla.png" alt="Tabla 1E-1 splitters" style={{ flex: '1 1 220px', maxWidth: 360, height: 'auto' }} />
              <img src="./img/codo-splitter-grafico.png" alt="Tabla 1E-2 nomograma de radios" style={{ flex: '1 1 220px', maxWidth: 380, height: 'auto' }} />
            </div></td></tr>
          </>)}
          <Fila3D id="cod" escena={r.W != null && r.R != null && xv != null && !mal && av && bv ? escenaCodoRect({ W: r.W, H: plano === 'A' ? bv : av, R: r.R, X: xv, radios: r.radios, e: thk ? Number(thk) : 1 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function CodoGajos() {
  const g = useContext(Grande);
  const [d, setD] = usePS('cog.d', ''), [z, setZ] = usePS('cog.z', '30'), [rr, setRr] = usePS('cog.r', ''), [nn, setNn] = usePS('cog.n', '');
  const dv = parseNum(d), zv = parseNum(z), rv = parseNum(rr);
  const r = codoGajos({ D: dv != null && dv > 0 ? dv : null, Z: zv, R: rv, n: nn ? Number(nn) : null });
  const f1 = (n: number | null, d = 1) => (n == null ? '' : fmt(n, Number.isInteger(n) ? 0 : d));
  const inp = (v: string, set: (s: string) => void, rojo = false, ph = '') => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...field, color: rojo ? '#b00020' : '#111', fontWeight: rojo ? 700 : 400, borderBottom: rojo ? '2px solid #b00020' : field.borderBottom }} />;
  const vFoto = { D: dv ? `D=${f1(dv)}` : null, Z: zv ? `Z=${f1(zv)}°` : null, a: r.a != null && zv ? `a=${f1(r.a, 2)}°` : null, a2: r.a != null && zv ? `a/2=${f1(r.a / 2, 2)}°` : null };
  const th: React.CSSProperties = { ...cell, background: '#e6e6e6', fontWeight: 700, textAlign: 'right' };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODO CIRCULAR POR SEGMENTOS (GAJOS)</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_CODO.gajos} v={vFoto} alt="Codo circular por segmentos: D, Z°, a, a/2" maxWidth={g ? 560 : 500} style={{ margin: '0 auto' }} /></td></tr>
          {r.errores.map((m, i) => <tr key={i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
          <Row label="D · diámetro nominal del conducto (sin material)" color={C.in} unit="mm">{inp(d, setD)}</Row>
          <Row label="Z° · ángulo total del codo (0° < Z ≤ 90°)" color={C.in} unit="°">{inp(z, setZ, zv != null && (zv <= 0 || zv > 90))}</Row>
          <Row label="R · radio del codo, a eje (por defecto R = D)" color={C.in} unit="mm">{inp(rr, setRr, false, r.R != null ? f1(r.R) : '')}</Row>
          <Row label={`Nº de piezas (por defecto ${r.nDef}: hasta 30° → 3 = a/2 – a – a/2 · hasta 60° → 4 · hasta 90° → 5)`} color={C.in} unit=""><select value={String(r.n)} onChange={e => setNn(e.target.value)} style={field}>{[3, 4, 5, 6, 7, 8, 9].map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{n}</option>)}</select></Row>
          <Row label="a = Z / (nº de piezas − 1) · ángulo de cada unión" color={C.mid} unit="°">{f1(r.a, 2)}</Row>
          <Row label="a/2 · ángulo de las piezas de los extremos" color={C.mid} unit="°">{r.a != null ? f1(r.a / 2, 2) : ''}</Row>
          <Row label="R/D" color={C.mid} unit="">{r.RD != null ? fmt(r.RD, 2) : ''}</Row>
          {r.piezas.length > 0 && <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', background: C.out, fontSize: 15 }}>
              <thead><tr><th style={{ ...th, textAlign: 'left' }}>Pieza</th><th style={th}>Ángulo (°)</th><th style={th}>Long. a eje (mm)</th><th style={th}>Exterior (mm)</th><th style={th}>Interior (mm)</th></tr></thead>
              <tbody>{r.piezas.map(p => <tr key={p.n}><td style={cell}>{p.n} · {p.tipo}</td><td style={{ ...cell, textAlign: 'right' }}>{f1(p.ang, 2)}</td><td style={{ ...cell, textAlign: 'right' }}>{fmt(p.Lc, 1)}</td><td style={{ ...cell, textAlign: 'right' }}>{fmt(p.Lext, 1)}</td><td style={{ ...cell, textAlign: 'right' }}>{fmt(p.Lint, 1)}</td></tr>)}</tbody>
            </table></td></tr>}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>Longitud a eje de una pieza intermedia = 2·R·tan(a/2); las de los extremos, la mitad. Exterior = a eje·(1 + D/2R); interior = a eje·(1 − D/2R). Longitudes de cálculo, sin tomar sobrelongitudes de unión.</td></tr>
          <Fila3D id="cog" escena={dv && r.n != null && r.R != null && zv && r.errores.length === 0 ? escenaGajos({ D: dv, R: r.R, Z: zv, n: r.n }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ───────────────────────── 6.3 · Derivaciones ─────────────────────────
const COTAS_DERIV: Record<TipoDeriv, CotasCfg> = {
  rr: { src: './img/deriv-rr.png', w: 484, h: 377, fs: 3.3, etq: [{ k: 'A1B1', x: 385, y: 100, ang: 35, t: T('A1×B1') }, { k: 'AB', x: 27, y: 215, rot: true, t: T('A×B') }, { k: 'X', x: 211, y: 178, t: T('X°') }] },
  rc: { src: './img/deriv-rc.png', w: 453, h: 337, fs: 3.3, etq: [{ k: 'D', x: 322, y: 62, t: T('D') }, { k: 'X', x: 170, y: 172, t: T('X°') }] },
  cc: { src: './img/deriv-cc.png', w: 528, h: 317, fs: 3.3, etq: [{ k: 'D1', x: 35, y: 215, rot: true, t: T('D1') }, { k: 'D3', x: 405, y: 68, ang: 90, t: T('D3') }, { k: 'X', x: 322, y: 145, t: T('X°') }] },
  ccr: { src: './img/deriv-ccr.png', w: 599, h: 435, fs: 3.0, etq: [{ k: 'D1', x: 28, y: 262, rot: true, t: T('D1') }, { k: 'D2', x: 453, y: 265, rot: true, t: T('D2') }, { k: 'D3', x: 378, y: 63, ang: 35, t: T('D3') }, { k: 'X', x: 318, y: 160, t: T('X°') }, { k: 'L2', x: 200, y: 357, t: T('L/2') }, { k: 'L2', x: 308, y: 357, t: T('L/2') }, { k: 'L', x: 255, y: 412, t: T('L') }] },
};
const NOMBRE_DERIV: Record<TipoDeriv, string> = { rr: 'Conducto rectangular con derivación rectangular (DET. 1F-1)', rc: 'Conducto rectangular con derivación circular', cc: 'Conducto circular con derivación circular', ccr: 'Conducto circular con reducción y derivación circular' };

function Derivaciones() {
  const g = useContext(Grande);
  const [tipo, setTipo] = usePS<TipoDeriv>('der.tipo', 'rr');
  const [x, setX] = usePS('der.x', String(DERIV_X_DEFECTO)), [a, setA] = usePS('der.a', ''), [b, setB] = usePS('der.b', ''), [a1, setA1] = usePS('der.a1', ''), [b1, setB1] = usePS('der.b1', '');
  const [d1, setD1] = usePS('der.d1', ''), [d2, setD2] = usePS('der.d2', ''), [l, setL] = usePS('der.l', ''), [d3, setD3] = usePS('der.d3', '');
  const n = (s: string) => { const v = parseNum(s); return v != null && v > 0 ? v : null; };
  const xv = parseNum(x);
  const r = derivacion({ tipo, X: xv, A: n(a), B: n(b), A1: n(a1), B1: n(b1), D1: n(d1), D2: n(d2), L: n(l), D3: n(d3) });
  const f1 = (v: number | null, d = 1) => (v == null ? '' : fmt(v, Number.isInteger(v) ? 0 : d));
  const inp = (v: string, set: (s: string) => void, rojo = false, ph = '') => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...field, color: rojo ? '#b00020' : '#111', fontWeight: rojo ? 700 : 400, borderBottom: rojo ? '2px solid #b00020' : field.borderBottom }} />;
  const vFoto: Record<string, string | null> = {
    X: xv ? `X=${f1(xv)}°` : null, A1B1: n(a1) && n(b1) ? `A1=${f1(n(a1))}\nB1=${f1(n(b1))}` : null, AB: n(a) && n(b) ? `A=${f1(n(a))}\nB=${f1(n(b))}` : null,
    D: n(d3) ? `D=${f1(n(d3))}` : null, D1: n(d1) ? `D1=${f1(n(d1))}` : null, D2: n(d2) ? `D2=${f1(n(d2))}` : null, D3: n(d3) ? `D3=${f1(n(d3))}` : null,
    L: n(l) ? `L=${f1(n(l))}` : null, L2: n(l) ? `L/2=${f1(n(l)! / 2, 2)}` : null,
  };
  const xMal = xv != null && (xv <= 0 || xv > 90);
  const listo = r.ok && (tipo !== 'ccr' || n(l) != null);
  const escena = listo ? escenaDerivacion({ tipo, X: xv!, A: n(a), B: n(b), D1: n(d1), D2: n(d2), L: n(l) ?? r.Lmin, A1: n(a1), B1: n(b1), D3: n(d3) }) : null;
  const rect = tipo === 'rr' || tipo === 'rc';
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DERIVACIONES</th></tr></thead>
        <tbody>
          <tr style={{ background: C.in }}><td colSpan={3} style={{ ...cell, display: 'table-cell' }}><span style={{ marginRight: 12 }}>Tipo de derivación</span><select value={tipo} onChange={e => setTipo(e.target.value as TipoDeriv)} style={{ ...field, width: 'auto', minWidth: 360, textAlign: 'left' }}>{(Object.keys(NOMBRE_DERIV) as TipoDeriv[]).map(k => <option key={k} value={k} style={{ color: '#111' }}>{NOMBRE_DERIV[k]}</option>)}</select></td></tr>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_DERIV[tipo]} v={vFoto} alt={NOMBRE_DERIV[tipo]} maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
          {r.errores.map((m, i) => <tr key={'e' + i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
          {r.avisos.map((m, i) => <tr key={'a' + i}><td colSpan={3} style={{ background: '#fff3cd', color: '#6b4e00', fontWeight: 600, padding: '6px 8px' }}>ⓘ {m}</td></tr>)}
          {rect && <Row label="A · alto nominal del conducto principal, en el plano de la derivación (sin material)" color={C.in} unit="mm">{inp(a, setA)}</Row>}
          {rect && <Row label="B · ancho nominal del conducto principal (sin material)" color={C.in} unit="mm">{inp(b, setB)}</Row>}
          {!rect && <Row label="D1 · diámetro nominal del conducto principal (sin material)" color={C.in} unit="mm">{inp(d1, setD1)}</Row>}
          {tipo === 'ccr' && <Row label="D2 · diámetro nominal del conducto principal tras la reducción" color={C.in} unit="mm">{inp(d2, setD2)}</Row>}
          {tipo === 'ccr' && <Row label="L · longitud de la reducción" color={C.in} unit="mm">{inp(l, setL, false, r.Lmin != null ? `≥ ${r.Lmin}` : '')}</Row>}
          {tipo === 'rr' && <Row label="A1 · alto nominal de la derivación, en el plano del dibujo" color={C.in} unit="mm">{inp(a1, setA1)}</Row>}
          {tipo === 'rr' && <Row label="B1 · ancho nominal de la derivación" color={C.in} unit="mm">{inp(b1, setB1)}</Row>}
          {tipo !== 'rr' && <Row label={tipo === 'rc' ? 'D · diámetro nominal de la derivación' : 'D3 · diámetro nominal de la derivación'} color={C.in} unit="mm">{inp(d3, setD3)}</Row>}
          <Row label={`X° · ángulo de la derivación (0° < X ≤ 90°; por defecto ${DERIV_X_DEFECTO}°)`} color={C.in} unit="°">{inp(x, setX, xMal)}</Row>
          <Row label="Longitud de la abertura en el eje del principal = (alto de la derivación en el plano) / sen X" color={C.mid} unit="mm">{f1(r.largo)}</Row>
          <Row label="Ancho de la abertura (perpendicular al plano)" color={C.mid} unit="mm">{f1(r.ancho)}</Row>
          <Row label="Distancia del cruce de ejes al corte del eje de la derivación con la pared del principal" color={C.mid} unit="mm">{f1(r.x0)}</Row>
          {tipo === 'ccr' && <Row label="Diámetro medio del tramo reducido (D1 + D2) / 2" color={C.mid} unit="mm">{f1(r.Dm)}</Row>}
          {tipo === 'ccr' && <Row label="Semiángulo de la reducción" color={C.mid} unit="°">{f1(r.alfa, 2)}</Row>}
          <Row label="Sección de la derivación" color={C.mid} unit="mm²">{r.areaDeriv != null ? fmt(r.areaDeriv, 0) : ''}</Row>
          <Row label="Sección del conducto principal" color={C.mid} unit="mm²">{r.areaPrinc != null ? fmt(r.areaPrinc, 0) : ''}</Row>
          <Row label="Relación de secciones derivación / principal" color={C.mid} unit="">{r.relArea != null ? fmt(r.relArea, 2) : ''}</Row>
          {tipo === 'ccr' && <Row label="L mínima para que quepa la abertura" color={C.out} bold unit="mm">{f1(r.Lmin)}</Row>}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>X° = 45° salvo que otro ángulo lo permita el cálculo. El eje de la derivación corta al del principal; los diámetros y dimensiones son nominales, sin material. La longitud de abertura de una derivación circular sobre un principal circular es aproximada (línea de intersección real elíptica alabeada).</td></tr>
          <Fila3D id={'der' + tipo} escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

// ───────────────────────── 6.7 · Transiciones fabricadas · codo de dos radios ─────────────────────────
const COTAS_TR: Record<string, CotasCfg> = {
  circ: { src: './img/trans-circ.png', w: 691, h: 318, fs: 3.2, etq: [{ k: 'D1', x: 40, y: 162, rot: true, t: T('D1') }, { k: 'D2', x: 605, y: 148, rot: true, t: T('D2') }, { k: 'X', x: 512, y: 150, rot: true, t: T('X') }, { k: 'L', x: 298, y: 248, t: T('L') }] },
  rect: { src: './img/trans-rect.png', w: 486, h: 316, fs: 3.0, etq: [{ k: 'A1B1', x: 42, y: 132, rot: true, t: T('A1×B1') }, { k: 'A2B2', x: 434, y: 118, rot: true, t: T('A2×B2') }, { k: 'X', x: 435, y: 195, rot: true, t: T('X') }, { k: 'L', x: 272, y: 257, t: T('L') }] },
  cr: { src: './img/trans-circrect.png', w: 593, h: 275, fs: 3.0, etq: [{ k: 'D1', x: 44, y: 140, rot: true, t: T('D1') }, { k: 'X', x: 452, y: 92, rot: true, t: T('X') }, { k: 'A1B1', x: 530, y: 112, rot: true, t: T('A1×B1') }, { k: 'L', x: 268, y: 231, t: T('L') }] },
  c2r: { src: './img/codo-2r.png', w: 662, h: 424, fs: 3.0, etq: [{ k: 'R2h', x: 27, y: 185, rot: true, t: T('A+R1') }, { k: 'AB', x: 78, y: 115, rot: true, t: T('A×B') }, { k: 'R1', x: 234, y: 277, ang: -28, t: T('R1') }, { k: 'R2', x: 458, y: 237, ang: -22, t: T('R2') }, { k: 'R2b', x: 495, y: 325, t: T('A+R1') }, { k: 'A1B', x: 455, y: 368, t: T('A1×B') }] },
};
function useFormTr() {
  const g = useContext(Grande);
  const f1 = (n: number | null | undefined, d = 1) => (n == null ? '' : fmt(n, Number.isInteger(n) ? 0 : d));
  const inp = (v: string, set: (s: string) => void, rojo = false, ph = '') => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...field, color: rojo ? '#b00020' : '#111', fontWeight: rojo ? 700 : 400, borderBottom: rojo ? '2px solid #b00020' : field.borderBottom }} />;
  const pos = (s: string) => { const v = parseNum(s); return v != null && v > 0 ? v : null; };
  const avisos = (errores: string[], av: string[]) => <>
    {errores.map((m, i) => <tr key={'e' + i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
    {av.map((m, i) => <tr key={'a' + i}><td colSpan={3} style={{ background: '#fff3cd', color: '#6b4e00', fontWeight: 600, padding: '6px 8px' }}>ⓘ {m}</td></tr>)}
  </>;
  const resTrans = (r: ReturnType<typeof transicionCircular>) => <>
    {r.gen.map(x => <Row key={x.nombre} label={`${x.nombre} · longitud (pendiente ${fmt(x.pend, 1)}°)`} color={C.mid} unit="mm">{fmt(x.largo, 1)}</Row>)}
    <Row label="Sección inicial" color={C.mid} unit="mm²">{r.areaIni != null ? fmt(r.areaIni, 0) : ''}</Row>
    <Row label="Sección final" color={C.mid} unit="mm²">{r.areaFin != null ? fmt(r.areaFin, 0) : ''}</Row>
    <Row label="Relación de secciones final / inicial" color={C.mid} unit="">{r.relArea != null ? fmt(r.relArea, 2) : ''}</Row>
    <Row label="L aplicada (por defecto 150 mm)" color={C.out} bold unit="mm">{f1(r.L)}</Row>
    <Row label="Longitud de la generatriz más larga" color={C.out} bold unit="mm">{f1(r.lGenMax)}</Row>
  </>;
  return { g, f1, inp, pos, avisos, resTrans };
}
const NOTA_TRANS = 'Donde sea posible, L ≥ 150 mm (valor estándar); el diseñador puede reducir esa distancia por razones de diseño.';

function TransicionCircular() {
  const { g, f1, inp, pos, avisos, resTrans } = useFormTr();
  const [d1, setD1] = usePS('tr1.d1', ''), [d2, setD2] = usePS('tr1.d2', ''), [l, setL] = usePS('tr1.l', ''), [x, setX] = usePS('tr1.x', '');
  const r = transicionCircular({ D1: pos(d1), D2: pos(d2), L: pos(l), X: x === '' ? null : parseNum(x) });
  const v: Record<string, string | null> = { D1: pos(d1) ? `D1=${f1(pos(d1))}` : null, D2: pos(d2) ? `D2=${f1(pos(d2))}` : null, X: x !== '' ? `X=${f1(parseNum(x))}` : null, L: pos(d1) && pos(d2) ? `L=${f1(r.L)}` : null };
  const cy = parseNum(x) ?? 0;
  const escena = r.ok ? escenaTransicion({ s1: { t: 'circ', d: pos(d1)!, cy: 0 }, s2: { t: 'circ', d: pos(d2)!, cy }, L: r.L }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TRANSICIÓN CIRCULAR</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_TR.circ} v={v} alt="Transición circular: D1, D2, L, X" maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
          {avisos(r.errores, r.avisos)}
          <Row label="D1 · diámetro nominal de entrada (sin material)" color={C.in} unit="mm">{inp(d1, setD1)}</Row>
          <Row label="D2 · diámetro nominal de salida (sin material)" color={C.in} unit="mm">{inp(d2, setD2)}</Row>
          <Row label="L · longitud de la transición (por defecto 150 mm)" color={C.in} unit="mm">{inp(l, setL, false, String(TRANS_L_STD))}</Row>
          <Row label="X · desplazamiento entre ejes (0 = concéntrica; D2 por encima de D1)" color={C.in} unit="mm">{inp(x, setX, false, '0')}</Row>
          {resTrans(r)}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>{NOTA_TRANS} La pendiente máxima de generatriz superior a 15° solo avisa (valor orientativo).</td></tr>
          <Fila3D id="tr1" escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TransicionRectangular() {
  const { g, f1, inp, pos, avisos, resTrans } = useFormTr();
  const [a1, setA1] = usePS('tr2.a1', ''), [b1, setB1] = usePS('tr2.b1', ''), [a2, setA2] = usePS('tr2.a2', ''), [b2, setB2] = usePS('tr2.b2', ''), [l, setL] = usePS('tr2.l', ''), [x, setX] = usePS('tr2.x', '');
  const r = transicionRectangular({ A1: pos(a1), B1: pos(b1), A2: pos(a2), B2: pos(b2), L: pos(l), X: x === '' ? null : parseNum(x) });
  const v: Record<string, string | null> = { A1B1: pos(a1) && pos(b1) ? `A1=${f1(pos(a1))}\nB1=${f1(pos(b1))}` : null, A2B2: pos(a2) && pos(b2) ? `A2=${f1(pos(a2))}\nB2=${f1(pos(b2))}` : null, X: x !== '' ? `X=${f1(parseNum(x))}` : null, L: pos(a1) && pos(a2) ? `L=${f1(r.L)}` : null };
  const X = parseNum(x) ?? 0;
  const escena = r.ok ? escenaTransicion({ s1: { t: 'rect', h: pos(a1)!, w: pos(b1)!, cy: pos(a1)! / 2 }, s2: { t: 'rect', h: pos(a2)!, w: pos(b2)!, cy: X + pos(a2)! / 2 }, L: r.L }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TRANSICIÓN RECTANGULAR</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_TR.rect} v={v} alt="Transición rectangular: A1×B1, A2×B2, L, X" maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
          {avisos(r.errores, r.avisos)}
          <Row label="A1 · alto nominal de entrada (en el plano del dibujo)" color={C.in} unit="mm">{inp(a1, setA1)}</Row>
          <Row label="B1 · ancho nominal de entrada" color={C.in} unit="mm">{inp(b1, setB1)}</Row>
          <Row label="A2 · alto nominal de salida" color={C.in} unit="mm">{inp(a2, setA2)}</Row>
          <Row label="B2 · ancho nominal de salida" color={C.in} unit="mm">{inp(b2, setB2)}</Row>
          <Row label="L · longitud de la transición (por defecto 150 mm)" color={C.in} unit="mm">{inp(l, setL, false, String(TRANS_L_STD))}</Row>
          <Row label="X · desplazamiento del lado inferior de A2 respecto al de A1 (0 = enrasados)" color={C.in} unit="mm">{inp(x, setX, false, '0')}</Row>
          {resTrans(r)}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>{NOTA_TRANS} La pendiente máxima de generatriz superior a 15° solo avisa (valor orientativo).</td></tr>
          <Fila3D id="tr2" escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TransicionCircRect() {
  const { g, f1, inp, pos, avisos, resTrans } = useFormTr();
  const [d1, setD1] = usePS('tr3.d1', ''), [a1, setA1] = usePS('tr3.a1', ''), [b1, setB1] = usePS('tr3.b1', ''), [l, setL] = usePS('tr3.l', ''), [x, setX] = usePS('tr3.x', '');
  const r = transicionCircRect({ D1: pos(d1), A1: pos(a1), B1: pos(b1), L: pos(l), X: x === '' ? null : parseNum(x) });
  const Xv = r.extra.X;
  const v: Record<string, string | null> = { D1: pos(d1) ? `D1=${f1(pos(d1))}` : null, A1B1: pos(a1) && pos(b1) ? `A1=${f1(pos(a1))}\nB1=${f1(pos(b1))}` : null, X: Xv != null ? `X=${f1(Xv)}` : null, L: pos(d1) && pos(a1) ? `L=${f1(r.L)}` : null };
  const escena = r.ok ? escenaTransicion({ s1: { t: 'circ', d: pos(d1)!, cy: 0 }, s2: { t: 'rect', h: pos(a1)!, w: pos(b1)!, cy: r.extra.yc ?? 0 }, L: r.L }) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TRANSICIÓN CIRCULAR A RECTANGULAR</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_TR.cr} v={v} alt="Transición circular a rectangular: D1, A1×B1, L, X" maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
          {avisos(r.errores, r.avisos)}
          <Row label="D1 · diámetro nominal del conducto circular (sin material)" color={C.in} unit="mm">{inp(d1, setD1)}</Row>
          <Row label="A1 · alto nominal del conducto rectangular (en el plano del dibujo)" color={C.in} unit="mm">{inp(a1, setA1)}</Row>
          <Row label="B1 · ancho nominal del conducto rectangular" color={C.in} unit="mm">{inp(b1, setB1)}</Row>
          <Row label="L · longitud de la transición (por defecto 150 mm)" color={C.in} unit="mm">{inp(l, setL, false, String(TRANS_L_STD))}</Row>
          <Row label="X · distancia del eje del círculo al lado superior del rectángulo (por defecto A1/2 = centrado)" color={C.in} unit="mm">{inp(x, setX, false, pos(a1) ? f1(pos(a1)! / 2) : '')}</Row>
          <Row label="Diámetro de igual sección que el rectángulo" color={C.mid} unit="mm">{f1(r.extra.Deq)}</Row>
          <Row label="Excentricidad del centro del rectángulo respecto al eje del círculo" color={C.mid} unit="mm">{f1(r.extra.yc)}</Row>
          {resTrans(r)}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>{NOTA_TRANS} La pendiente máxima de generatriz superior a 15° solo avisa (valor orientativo).</td></tr>
          <Fila3D id="tr3" escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function Deriv90Comercial() {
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
          <Fila3D id="d90" escena={r ? escenaDeriv90({ d1, d3, L: r.L, H: r.H }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function Deriv90Aislada() {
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
          <Fila3D id="d90a" escena={r ? escenaDeriv90Ais({ D1: r.D1, D3: r.D3, L: r.L, H: r.H }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

const TABLA_CAIS: Record<number, string> = { 15: '4N-1', 30: '4M-1', 45: '4L-1', 60: '4K-1', 90: '4J-1' };
function CodoAislado({ ang }: { ang: 15 | 30 | 45 | 60 | 90 }) {
  const [ds, setD] = usePS('cai' + ang + '.d', '100'), d = Number(ds), r = codoAislado(ang, d);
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
          <Fila3D id={'cai' + ang} escena={r ? escenaCodoAislado({ ang, d, D: r.D }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function MallaCircular() {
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
              <thead><tr>{['ID', 'COPIC', amb === 'int' ? 'MATERIAL PARA ESPACIOS INTERIORES (TABLA 8A-1)' : 'MATERIAL PARA EXTERIOR O ESPACIOS HÚMEDOS (TABLA 8A-2)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{mat.map(m => <tr key={m.id}><td style={cell}>{m.id}</td><td style={cell}>{m.copic}</td><td style={cell}>{m.desc}{m.nota ? ` (${m.nota})` : ''}</td></tr>)}</tbody>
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

const MAT_TERMINAL = <tr><td colSpan={3} style={{ padding: 0 }}>
  <table style={{ borderCollapse: 'collapse', width: '100%' }}>
    <thead><tr>{['ID', 'COPIC', 'MATERIAL (TABLA 9B-1)'].map(h => <th key={h} style={{ border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: C.head, color: '#111', fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
    <tbody><tr>{['1', 'Ver tabla 1A-1', 'Chapa de acero galvanizado'].map(t => <td key={t} style={{ border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' }}>{t}</td>)}</tr></tbody>
  </table>
</td></tr>;

function TerminalCircular() {
  const [dns, setDn] = usePS('tmc.dn', '200'), [ds, setD] = usePS('tmc.d', '');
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
          {MAT_TERMINAL}
          {notaJ('Notas: ØA se calculará según la velocidad del aire; los valores usuales son los de la tabla 9A-1. Terminal alternativo al tipo «ILKNF 100» (det. 21A-1). Malla circular comercial: hoja 8A; montaje de la malla: det. 8E-1. Brida con taladros Ø7 a 15 mm del borde. Número de taladros «n»: la fórmula de la tabla 9A-1 no figura en la imagen; se aplica la de la malla 8A, por exceso y llevada al par.')}
          <Fila3D id="tmc" escena={r ? escenaTerminalCircular({ A: r.A, D: r.D, L: r.L, n: r.n }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TerminalRectangular() {
  const [as, setA] = usePS('tmr.a', '400'), [bs, setB] = usePS('tmr.b', '300');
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
          {MAT_TERMINAL}
          {notaJ('Notas: A y B se calcularán según la hoja 2C; los valores usuales son los de la tabla 9B-2. Malla rectangular comercial: hoja 8B; montaje de la malla: det. 8E-1. Brida de 30 mm con esquinas R15 y taladros Ø7 a 15 mm del borde. El «DN equivalente» se calcula con la fórmula de Huebscher de la aplicación (el plano no indica el método).')}
          <Fila3D id="tmr" escena={r && A != null && B != null ? escenaTerminalRect({ A, B, C: r.C, D: r.D, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TerminalComercial({ id, tab, nombre, foto, tabla, desc }: { id: string; tab: TermCom[]; nombre: string; foto: string; tabla: string; desc: string }) {
  const [dns, setDn] = usePS(id + '.dn', String(tab[0].DN)), dn = tab.some(r => String(r.DN) === dns) ? Number(dns) : tab[0].DN, r = terminalComercial(tab, dn)!, conL = r.L > 0;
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
          <Row label="COPIC" color={C.out} unit="" bold>{r.copic}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ØDN1', 'ØA', ...(conL ? ['L'] : []), 'a', 'e', 'COPIC'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'center' }}>{h}</th>)}</tr></thead>
              <tbody>{tab.map(x => <tr key={x.DN} style={x.DN === dn ? { outline: '2px solid #0b3d91' } : undefined}>{[x.DN, x.A, ...(conL ? [x.L] : []), x.a, fmt(x.e, 1), x.copic].map((t, i) => <td key={i} style={{ ...cell, fontWeight: x.DN === dn ? 700 : 400, textAlign: 'center' }}>{t}</td>)}</tr>)}</tbody>
            </table>
          </td></tr>
          {fotoJ(<FotoCotas cfg={COTAS.term8e1} alt="Montaje de la malla (det. 8E-1)" style={{ flex: '0 1 60%' }} v={{}} />)}
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'COPIC', 'DESCRIPCIÓN (TABLA 21B-4)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody><tr>{['1', 'Ver tabla ' + tabla, desc].map(t => <td key={t} style={{ ...cell, textAlign: 'left' }}>{t}</td>)}</tr></tbody>
            </table>
          </td></tr>
          {notaJ('Terminal comercial con pantalla de malla metálica. Montaje de la malla según det. 8E-1: tornillo M6×20 (3), tuerca M6 (4) y arandela M6 (7) de la tabla 8A-1. El plano 21B-2 asigna el COPIC 22759629 a ØDN1 300 (el 22759628 no aparece, tal como figura en el plano).'.replace(/ El plano 21B-2.*$/, tabla === '21B-2' ? ' En la tabla 21B-2 el COPIC de ØDN1 300 es 22759629 (se salta el 22759628, tal como figura en el plano).' : ''))}
          <Fila3D id={id} escena={escena} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

const MAT_BELL = (dim: number | null, estanco: boolean, setEst: (b: boolean) => void) => {
  const c = dim != null ? chapa1A1(dim, estanco) : null;
  return (<>
    <Row label="Conducto estanco al agua (tabla 1A-1)" color={C.in} unit=""><select value={estanco ? 's' : 'n'} onChange={e => setEst(e.target.value === 's')} style={selJ}><option value="n">No estanco</option><option value="s">Estanco</option></select></Row>
    <Row label="① COPIC · chapa de acero galvanizado (tabla 1A-1, según el diámetro o la dimensión mayor)" color={C.out} unit="" bold>{c ? c.copic : ''}</Row>
    <Row label="e · espesor de chapa según tabla 1A-1" color={C.out} unit="mm" bold>{c ? fmt(c.e, 1) : ''}</Row>
  </>);
};

function BellmouthCircular() {
  const [dns, setDn] = usePS('blc.dn', '200'), [est, setEst] = usePS<boolean>('blc.est', false);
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
          {notaJ('Notas: terminal alternativo al tipo «ILRNU» (det. 21A-2) cuando no hay alternativa comercial. Malla circular comercial: hoja 8A; montaje de la malla: det. 8E-1. Material: chapa de acero galvanizado (tabla 10B-1). Prevalece el espesor y el COPIC de la tabla 1A-1 (según el diámetro) sobre la cota de 1,5 mm del dibujo; en el 3D la chapa se dibuja sin espesor. Fórmula de «n» según la tabla 10A-2 (rotulada por error 10A-1 en el plano); los taladros se dibujan a 15 mm del borde (círculo ØA + 30).')}
          <Fila3D id="blc" escena={r && DN != null ? escenaBellCirc({ D: DN, R: r.R, A: r.A, n: r.n }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function BellmouthRectangular() {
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
          {notaJ('Notas: usar solo si no hay alternativa comercial. A y B son las dimensiones interiores del conducto. Malla rectangular comercial: hoja 8B; montaje de la malla: det. 8E-1. Material: chapa de acero galvanizado (tabla 10B-1). El radio R se toma de la tabla 10A-2 (R/D = 0,125, con ØDN = diámetro equivalente). Prevalece el espesor y el COPIC de la tabla 1A-1; en el 3D la chapa se dibuja sin espesor.')}
          <Fila3D id="blr" escena={r && A != null && B != null ? escenaBellRect({ A, B, C: r.C, D: r.D, R: r.R }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function Difusor234() {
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
              <thead><tr>{['ID', 'COPIC', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.filter(m => m.id <= 5).map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.copic}{m.nota === '2' ? ' (2)' : ''}</td><td style={cell}>{m.desc}{m.nota === '1' ? ' (1)' : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ('Notas: 1.– Se usarán difusores comerciales LINDAB (hojas 21) siempre que sea posible; si no, estos terminales. 2.– Salvo indicación expresa, se fabricarán acústicos según la hoja 15G. Relación A ≤ 3,5·B y velocidad < 2 m/s (calculada en el cuello). Materiales y montaje: hoja 12D. (1) Material según la hoja 1A. (2) Los remaches serán del material del terminal. Estos elementos no se usarán para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Sin falso techo, la altura de la rejilla o del difusor la fija la altura deseada en ese lugar.')}
          <Fila3D id="d234" escena={r && A != null && B != null ? escenaDifusor({ N, EF: r.EF, GH: r.GH, A, B }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TerminalRejilla({ tipo }: { tipo: 'sum' | 'ext' }) {
  const sum = tipo === 'sum', pre = sum ? 'rjs' : 'rje', noms = sum ? REJ_SUM_NOM : REJ_EXT_NOM, hoja = sum ? '12B' : '12C', tab = sum ? '12B-1' : '12C-1', item = sum ? 6 : 7;
  const [nom, setNom] = usePS(pre + '.n', '300'), [as, setA] = usePS(pre + '.a', '600'), [bs, setB] = usePS(pre + '.b', '250'), [qs, setQ] = usePS(pre + '.q', '');
  const A = parseNum(as), B = parseNum(bs), Q = parseNum(qs), N = noms.includes(Number(nom)) ? Number(nom) : noms[0];
  const r = A != null && B != null ? terminalRejilla(tipo, N, A, B, Q) : null;
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  const ok = (b: boolean | null) => b == null ? '' : b ? 'Cumple' : 'NO CUMPLE';
  const v = { A: A != null ? String(A) : null, D: r ? String(r.CD) : null, C: r ? String(r.CD) : null, F: r ? String(r.EF) : null, E: r ? String(r.EF) : null };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{sum ? 'TERMINAL DE SUMINISTRO CON REJILLA, NO COMERCIAL' : 'TERMINAL DE EXTRACCIÓN CON REJILLA, NO COMERCIAL'} (DET. {hoja}-1 Y {hoja}-2, TABLA {tab})</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[sum ? 'rej12b1' : 'rej12c1']} alt={`Terminal con rejilla (det. ${hoja}-1)`} style={{ flex: '0 1 50%' }} v={v} />)}
          {fotoJ(<FotoCotas cfg={COTAS[sum ? 'rej12b2' : 'rej12c2']} alt={`Terminal con rejilla (det. ${hoja}-2)`} style={{ flex: '0 1 50%' }} v={v} />)}
          <Row label={`Dimensión nominal (tabla ${tab})`} color={C.in} unit="mm"><select value={String(N)} onChange={e => setNom(e.target.value)} style={selJ}>{noms.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="A · anchura del conducto NWT" color={C.in} unit="mm">{inp(as, setA)}</Row>
          <Row label="B · altura del conducto NWT" color={C.in} unit="mm">{inp(bs, setB)}</Row>
          <Row label="Q · caudal (opcional, para la velocidad)" color={C.in} unit="m³/h">{inp(qs, setQ)}</Row>
          <Row label="C – D · cuello (= nominal − 8)" color={C.out} unit="mm" bold>{r ? `${r.CD} × ${r.CD}` : ''}</Row>
          <Row label="E – F · marco de la rejilla (= nominal + 28)" color={C.out} unit="mm" bold>{r ? `${r.EF} × ${r.EF}` : ''}</Row>
          <Row label="A / B · relación de aspecto del conducto (A ≤ 3,5·B)" color={C.mid} unit="">{r ? `${fmt(r.rel, 2)} · ${ok(r.okRel)}` : ''}</Row>
          <Row label="Holgura mínima de 25 mm a cada lado del cuello (A ≥ D + 50)" color={C.mid} unit="">{r ? ok(r.okHolg) : ''}</Row>
          <Row label="v · velocidad en el cuello C × D = Q / (C·D) (< 2 m/s)" color={C.out} unit="m/s" bold>{r && r.vCuello != null ? `${fmt(r.vCuello, 2)} · ${ok(r.okVel)}` : ''}</Row>
          <Row label="Velocidad en el conducto A × B (informativa)" color={C.mid} unit="m/s">{r && r.v != null ? fmt(r.v, 2) : ''}</Row>
          <Row label={`Longitud mínima del conducto en el tramo del terminal (C + 2·${sum ? 100 : 25})`} color={C.mid} unit="mm">{r ? String(r.largoMin) : ''}</Row>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'COPIC', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.filter(m => (m.id >= 2 && m.id <= 5) || m.id === item).map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.copic}{m.nota === '2' ? ' (2)' : ''}</td><td style={cell}>{m.desc}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ(`Notas: relación A ≤ 3,5·B y velocidad < 2 m/s (calculada en el cuello). Materiales y montaje: hoja 12D. (2) Los remaches serán del material del terminal. ${sum ? 'Rejilla de deflexión simple o doble (ítem 6). ' : 'Rejilla de deflexión simple (ítem 7). Salvo indicación expresa, se fabricarán acústicos según la hoja 15G. '}(1) Estos elementos no se usarán para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Sin falso techo, la altura de la rejilla la fija la altura deseada en ese lugar. La tabla da C–D y E–F con un único valor por dimensión nominal: se han tomado cuadrados.`)}
          <Fila3D id={pre} escena={r && A != null && B != null ? escenaRejilla({ N: r.CD, EF: r.EF, A, B, extremo: sum ? 100 : 25 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function MaterialesNoComerciales() {
  const cell: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>MATERIALES DE LOS TERMINALES NO COMERCIALES (TABLA 12D-1)</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'COPIC', 'DESCRIPCIÓN'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{MAT_12D.map((m, i) => <tr key={i}><td style={cell}>{m.id}</td><td style={cell}>{m.copic}{m.nota === '2' ? ' (2)' : ''}</td><td style={cell}>{m.desc}{m.nota === '1' ? ' (1)' : ''}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ('Notas de montaje: (1) El material será el indicado en la hoja 1A. (2) Los remaches serán del material del terminal. Sin falso techo, la altura de la rejilla o del difusor la fija la altura deseada en ese lugar. Estos elementos no se usan para regular el caudal: la regulación se hace con el PRA del ramal correspondiente. Aluminio 5754-H111: ver tabla 1A-2. Los difusores y rejillas comerciales LINDAB (hojas 21) se usarán siempre que sea posible. Los terminales no comerciales se fabricarán acústicos según la hoja 15G salvo indicación expresa.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function Koolair21() {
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
          <Row label="COPIC" color={C.out} unit="" bold>{r.copic}</Row>
          <tr><td colSpan={3} style={{ padding: 0, overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>{['Nominal L × H', 'Recorte', 'Ø conducto', 'Caudal m³/h (1·2·3)', 'Velocidad m/s (1·2·3)', 'Lwa dB(A)', 'A / B', 'Área libre m²', 'COPIC'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700 }}>{h}</th>)}</tr>
              </thead>
              <tbody>{KOOLAIR_21SVC.map(k => { const on = k.L === r.L && k.H === r.H; return <tr key={`${k.L}x${k.H}`} style={on ? { outline: '2px solid #0b3d91' } : undefined}>{[`${k.L} × ${k.H}`, `${k.L - 5} × ${k.H - 5}`, `${k.dMin}–${k.dMax}`, k.Q.join(' · '), k.v.map(x => fmt(x, 1)).join(' · '), k.Lwa.join(' · '), `${k.A} / ${k.B}`, fmt(k.area, 4), k.copic].map((t, i) => <td key={i} style={{ ...cell, fontWeight: on ? 700 : 400 }}>{t}</td>)}</tr>; })}</tbody>
            </table>
          </td></tr>
          <tr><td colSpan={3} style={{ padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead><tr>{['ID', 'COPIC', 'DESCRIPCIÓN (TABLA 12D-1)'].map(h => <th key={h} style={{ ...cell, textAlign: 'left', background: C.head, fontWeight: 700 }}>{h}</th>)}</tr></thead>
              <tbody>{mat.map((m, i) => <tr key={i}><td style={{ ...cell, textAlign: 'left' }}>{m.id}</td><td style={{ ...cell, textAlign: 'left' }}>{m.copic}{m.nota === '2' ? ' (2)' : ''}</td><td style={{ ...cell, textAlign: 'left' }}>{m.desc}</td></tr>)}</tbody>
            </table>
          </td></tr>
          {notaJ('Notas: rejilla comercial Koolair 21-SVC-RFS-06 para conducto circular (la unidad se elige por tamaño nominal y por el rango de diámetros del conducto). El conducto se corta (L − 5) × (H − 5) (det. 12E-3). Las posiciones 1, 2 y 3 son las de la tabla 12E-1; el área libre es sin compuerta. A y B son los espesores de la unidad de la tabla: corresponden a las cotas A y B del det. 12E-2. Remaches (2) y sellador (3) según la tabla 12D-1.')}
          <Fila3D id="koo" escena={escenaKoolair({ D: D ?? r.dMin, L: r.L, H: r.H, A: r.A })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function MallaRectangular() {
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
              <thead><tr>{['ID', 'COPIC', amb === 'int' ? 'MATERIAL PARA ESPACIOS INTERIORES (TABLA 8A-1)' : 'MATERIAL PARA EXTERIOR O ESPACIOS HÚMEDOS (TABLA 8A-2)'].map(h => <th key={h} style={{ ...cell, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
              <tbody>{mat.map(m => <tr key={m.id}><td style={cell}>{m.id}</td><td style={cell}>{m.copic}</td><td style={cell}>{m.desc}{m.nota ? ` (${m.nota})` : ''}</td></tr>)}</tbody>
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

function CodoSoldable({ ang }: { ang: 45 | 90 }) {
  const [ds, setD] = usePS('csd' + ang + '.d', '100'), d = Number(ds), r = codoSoldable(ang, d), tab = ang === 90 ? '4V-2' : '4W-2';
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
          <Fila3D id={'csd' + ang} escena={r ? escenaCodoSoldable({ ang, D: r.D, a: r.a }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function EspiroAislado({ ac = false }: { ac?: boolean }) {
  const [ds, setD] = usePS(ac ? 'esc.d' : 'esa.d', '125'), [ls, setL] = usePS(ac ? 'esc.l' : 'esa.l', '3000');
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
          <Fila3D id={ac ? 'esc' : 'esa'} escena={r && r.ok ? escenaEspiroAis({ D: r.D, L: Lv! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function DuctoEstanco() {
  const [ds, setD] = usePS('est.d', '100'), [ls, setL] = usePS('est.l', '1000');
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
          <Fila3D id="est" escena={r && Lv != null && Lv > 0 ? escenaDuctoEstanco({ D: r.D, e: r.e, L: Lv }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TaponMacho() {
  const [ds, setD] = usePS('tpm.d', '125');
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
          <Fila3D id="tpm" escena={r ? escenaTaponMacho({ D: r.D, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function TaponHembra() {
  const [ds, setD] = usePS('tph.d', '125');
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
          <Fila3D id="tph" escena={r ? escenaTaponHembra({ D: r.D }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function AcoplamientoHembra() {
  const [ds, setD] = usePS('ach.d', '125');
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
          <Fila3D id="ach" escena={r ? escenaAcopHembra({ D1: r.D1, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function AcoplamientoMacho() {
  const [ds, setD] = usePS('acm.d', '125');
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
          <Fila3D id="acm" escena={r ? escenaAcopMacho({ D1: r.D1 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function ReduccionHH() {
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
          <Fila3D id="rhh" escena={r ? escenaReduccionHH({ D1: r.D1, D2: r.D2, L: r.L }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

function CodoDosRadios() {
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

/** Imagen representativa de cada apartado de primer nivel (portada de «6 · Componentes»). */
const IMG_PORTADA: Record<string, string> = {
  acoplamientos: 'nwt-acopl', bridas: 'brida-circular', codos: 'codo90a', conductos: 'nwt-helic', dampers: 'dmp20f', derivaciones: 'nwt-deriv', difusores: 'dif12a1',
  juntas: 'jn-bushed', pasamuros: 'junta-pasamuros1', mallas: 'mallacirc', penetraciones: 'pen1', reduccionesP: 'nwt-red', tapones: 'taponq',
  terminales: 'termcirc', transiciones: 'trans-circ', valvulas: 'vm24a1',
};
function ConjuntoMasas() {
  const { items, set, del, clear } = useConj();
  const tot = items.reduce((a, x) => a + x.masa * x.cant, 0), uds = items.reduce((a, x) => a + x.cant, 0);
  const inp: React.CSSProperties = { ...field, width: '100%', textAlign: 'left' };
  return (
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={5} style={{ background: C.head, color: '#111', padding: 6 }}>CONJUNTO DE COMPONENTES · SUMA DE MASAS</th></tr>
          <tr style={{ background: C.head, color: '#111' }}><th style={cell}>Descripción (editable)</th><th style={cell}>m · masa unitaria (kg)</th><th style={cell}>Cantidad</th><th style={cell}>Subtotal (kg)</th><th style={cell} /></tr></thead>
        <tbody>
          {items.length === 0 && <tr><td colSpan={5} style={{ ...cell, background: C.in }}>Vacío. En cualquier ficha con una fila «m · masa» pulsa «＋ conjunto» para añadirla aquí.</td></tr>}
          {items.map(x => (
            <tr key={x.id} data-testid="conj-fila">
              <td style={{ ...cell, background: C.in }}><input style={inp} value={x.nombre} onChange={e => set(x.id, { nombre: e.target.value })} /></td>
              <td style={{ ...cell, background: C.in, textAlign: 'right' }}><input style={{ ...field, width: 90 }} inputMode="decimal" defaultValue={fmt(x.masa, 2)} onBlur={e => { const v = pn(e.target.value); if (Number.isFinite(v) && v >= 0) set(x.id, { masa: v }); else e.target.value = fmt(x.masa, 2); }} /></td>
              <td style={{ ...cell, background: C.in, textAlign: 'right' }}><input style={{ ...field, width: 60 }} inputMode="numeric" defaultValue={String(x.cant)} onBlur={e => { const v = Math.round(pn(e.target.value)); if (Number.isFinite(v) && v >= 1) set(x.id, { cant: v }); else e.target.value = String(x.cant); }} /></td>
              <td style={{ ...cell, background: C.out, textAlign: 'right', fontWeight: 700 }}>{fmt(x.masa * x.cant, 2)}</td>
              <td style={{ ...cell, textAlign: 'center' }}><button title="Quitar" onClick={() => del(x.id)} style={{ cursor: 'pointer' }}>✕</button></td>
            </tr>
          ))}
          <tr style={{ background: C.out, fontWeight: 700 }}><td style={cell}>M total del conjunto ({uds} ud.)</td><td style={cell} /><td style={cell} /><td style={{ ...cell, textAlign: 'right' }} data-testid="conj-total">{fmt(tot, 2)}</td><td style={{ ...cell, textAlign: 'center' }}>kg</td></tr>
          <tr><td colSpan={5} style={{ ...cell, background: '#fff' }}><div className="no-print" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Button size="small" disabled={!items.length} onClick={() => { if (window.confirm('¿Vaciar el conjunto?')) clear(); }}>Vaciar conjunto</Button><Text size={200} style={{ color: '#444' }}>Se guarda en este navegador. La masa de cada componente es la de su ficha (sin juntas, tornillería ni aislamiento adicional, salvo que la ficha los incluya).</Text></div></td></tr>
        </tbody>
      </table>
    </Card>
  );
}
/** Series de ØDN de cada componente (se leen de las tablas del motor, así que siempre coinciden con las fichas). */
const SERIES_DN: { sub: SubM6; nom: string; dn: number[] }[] = [
  { sub: 'espirotubo', nom: 'Espirotubo comercial (4A-2)', dn: ENG.ESPIRO_DIAMETROS }, { sub: 'espiroAis', nom: 'Espirotubo aislado (4S-1)', dn: ENG.ESPIRO_AIS_DN }, { sub: 'espiroAc', nom: 'Espirotubo con aislamiento acústico (4T-1)', dn: ENG.ESPIRO_AC_DN },
  { sub: 'estanco', nom: 'Conducto estanco al agua (4U-2)', dn: ENG.DUCTO_ESTANCO_DN }, { sub: 'ce0', nom: 'Codos y derivaciones espirotubo (NWT 4G-2)', dn: ENG.NWT_DN }, { sub: 'cAis45', nom: 'Codos aislados', dn: ENG.CODO_AIS_DN },
  { sub: 'cSold90', nom: 'Codos de radio corto soldables', dn: ENG.CODO_SOLD_DN }, { sub: 'acopMacho', nom: 'Acoplamiento macho aislado', dn: ENG.ACOP_MACHO_DN }, { sub: 'acopHembra', nom: 'Acoplamiento hembra aislado', dn: ENG.ACOP_HEMBRA_DN },
  { sub: 'taponM', nom: 'Tapón macho aislado', dn: ENG.TAPON_MACHO_DN }, { sub: 'taponH', nom: 'Tapón hembra aislado', dn: ENG.TAPON_HEMBRA_DN }, { sub: 'juntas', nom: 'Juntas circulares', dn: ENG.JUNTA_DN },
  { sub: 'dmpReg', nom: 'Dampers (hojas 20)', dn: ENG.DAMPER_DN }, { sub: 'difPKA', nom: 'Difusor PKA (22B)', dn: ENG.DIF_PKA_DN }, { sub: 'plenumMBB', nom: 'Plenum MBB, ØDN1 (22A)', dn: ENG.PLENUM_DN1 },
  { sub: 'vmValvula', nom: 'Válvula de mariposa, ND (24B)', dn: ENG.VALVULA_ND }, { sub: 'pTub', nom: 'Tubo de acero para compensaciones', dn: ENG.TUBO_DN }, { sub: 'pCod', nom: 'Codos de acero para compensaciones', dn: ENG.CODOS_ACERO_DN },
];
function SeriesDN({ ir }: { ir?: (num: string) => void }) {
  const cols = [...new Set(SERIES_DN.flatMap(x => x.dn))].sort((a, b) => a - b);
  const th: React.CSSProperties = { ...cellT, background: C.head, textAlign: 'center', padding: '2px 4px', fontSize: 12 };
  return (
    <Card style={{ padding: 0, overflow: 'auto', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr><th style={{ ...th, textAlign: 'left', position: 'sticky', left: 0, minWidth: 280 }}>Componente (clic: abrir ficha)</th>{cols.map(c => <th key={c} style={th}>{c}</th>)}</tr></thead>
        <tbody>{SERIES_DN.map(x => { const sec = SECCIONES.find(y => y.sub === x.sub)!; return (
          <tr key={x.sub}><td style={{ ...cellT, position: 'sticky', left: 0, cursor: 'pointer', fontWeight: 600 }} onClick={() => ir?.(sec.num)}>{`${sec.num} · ${x.nom}`}</td>{cols.map(c => <td key={c} style={{ ...cellT, textAlign: 'center', padding: '2px 4px', background: x.dn.includes(c) ? C.out : '#fff' }}>{x.dn.includes(c) ? '●' : ''}</td>)}</tr>); })}</tbody>
      </table>
      <div style={{ padding: 8, fontSize: 13, color: '#333', background: '#fff' }}>Las series se leen de las mismas tablas que usan las fichas. Las diferencias (p. ej. 90 y 150 en el ducto estanco, 150 y 175 en los codos soldables, 355 y 400 en el acero) proceden de las hojas del plano, no de la aplicación. Un diámetro sin punto en una fila no existe en la tabla de ese componente.</div>
    </Card>
  );
}
function AccesosRapidos({ ir }: { ir?: (num: string) => void }) {
  const { fav, rec } = useFavM6();
  const lista = (t: string, ids: string[]) => { const it = ids.map(i => SECCIONES.find(x => x.sub === i)).filter(Boolean) as typeof SECCIONES; return it.length ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}><Text weight="semibold" size={300}>{t}</Text>{it.map(x => <Button key={x.sub} size="small" data-testid={`acc-${x.num}`} onClick={() => ir?.(x.num)}>{`${x.num} · ${x.titulo}`}</Button>)}</div> : null; };
  if (!fav.length && !rec.length) return null;
  return <Card style={{ flexShrink: 0, gap: 8 }}>{lista('★ Favoritos', fav)}{lista('Recientes', rec.filter(r => !fav.includes(r)))}</Card>;
}
function Portada6({ ir }: { ir?: (num: string) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14, alignItems: 'stretch' }}>
      {SECCIONES.filter(x => x.nivel === 0).map(x => {
        const n = SECCIONES.filter(y => y.padre === x.num).length;
        return (
          <Card key={x.sub} role="button" tabIndex={0} data-testid={`portada-${x.num}`} onClick={() => ir?.(x.num)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') ir?.(x.num); }}
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8, padding: 10 }}>
            <div style={{ background: '#fff', borderRadius: 6, height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {IMG_PORTADA[x.sub] ? <img src={`./img/${IMG_PORTADA[x.sub]}.png`} alt={x.titulo} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <Text size={600} weight="bold" style={{ color: '#555' }}>{x.sub === 'conjunto' ? 'Σ kg' : x.sub === 'seriesDN' ? 'Ø DN' : '41A · 41B'}</Text>}
            </div>
            <Text weight="semibold" size={400}>{`${x.num} · ${x.titulo}`}</Text>
            <Text size={200} style={{ color: 'var(--subtle)' }}>{n ? `${n} subapartado${n > 1 ? 's' : ''}` : 'Ficha de cálculo'}</Text>
          </Card>
        );
      })}
    </div>
  );
}

export function Module6({ sub, ir }: { sub: SubM6; ir?: (num: string) => void }) {
  const favs = useFavM6(); const esFav = favs.fav.includes(sub);
  useEffect(() => { if (sub !== 'portada') favs.visto(sub); }, [sub]); // eslint-disable-line react-hooks/exhaustive-deps
  if (sub === 'portada') return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Card style={{ flexShrink: 0 }}><Title3>6 · Componentes</Title3><Text size={200} style={{ color: 'var(--subtle)' }}>Elige un apartado (clic en la imagen o en el menú de la izquierda).</Text></Card>
      <AccesosRapidos ir={ir} />
      <Portada6 ir={ir} />
    </div>
  );
  const tituloPag = (() => { const i = SECCIONES.findIndex(x => x.sub === sub); return `${SECCIONES[i].num} · ${SECCIONES[i].titulo}`; })();
  const esPen = sub === 'penetraciones' || /^p(T|Cod|Tub)/.test(sub);
  return (
    <TituloCtx.Provider value={tituloPag}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Card style={{ flexShrink: 0 }}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Title3>{(() => { const i = SECCIONES.findIndex(x => x.sub === sub); return `${SECCIONES[i].num} · ${SECCIONES[i].titulo}`; })()}</Title3>
        <div className="no-print" style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}><Button size="small" data-testid="fav-btn" title="Añadir o quitar de favoritos (aparecen en la portada del apartado 6)" onClick={() => favs.toggle(sub)}>{esFav ? '★ Favorito' : '☆ Favorito'}</Button><Button size="small" data-testid="imprimir-btn" title="Imprime esta ficha (o guárdala como PDF) con foto, tablas y valores" onClick={() => window.print()}>Imprimir ficha</Button></div></div>
        {(sub === 'bridas' || esPen) && <Text weight="bold" size={400} style={{ color: '#d00000', textTransform: 'uppercase' }}>Usar bajo su responsabilidad</Text>}
        {<Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo{esPen ? '' : ' intermedio · amarillo: medidas finales'}. Decimales con punto o coma. Doble clic sobre una tabla para ampliarla.</Text>}
      </Card>
      {SECCIONES.some(x => x.sub === sub && x.conHijos) && <Text size={300} style={{ color: 'var(--subtle)' }}>Despliega el apartado en el menú y elige un subapartado.</Text>}
      {sub === 'cRect' && <div style={{ maxWidth: 1000 }}><CodosRectangulares /></div>}
      {sub === 'cGajos' && <div style={{ maxWidth: 1000 }}><CodoGajos /></div>}
      {sub === 'cDoble' && <div style={{ maxWidth: 1000 }}><CodoDosRadios /></div>}
      {sub === 'espirotubo' && <div style={{ maxWidth: 1000 }}><NwtHelicoidal /></div>}
      {sub === 'mallaRect' && <div style={{ maxWidth: 1000 }}><MallaRectangular /></div>}
      {sub === 'termCirc' && <div style={{ maxWidth: 1000 }}><TerminalCircular /></div>}
      {sub === 'termIlknf' && <div style={{ maxWidth: 1000 }}><TerminalComercial id="tik" tab={TERM_ILKNF} nombre="TERMINAL DE SUMINISTRO «ILKNF 100» (LINDAB, DET. 21A-1, TABLA 21B-1)" foto="term21a1" tabla="21B-1" desc="Terminal de suministro «ILKNF 100» de LINDAB" /></div>}
      {sub === 'termIlrnu' && <div style={{ maxWidth: 1000 }}><TerminalComercial id="tir" tab={TERM_ILRNU} nombre="TERMINAL DE EXTRACCIÓN «ILRNU» (LINDAB, DET. 21A-2, TABLA 21B-2)" foto="term21a2" tabla="21B-2" desc="Terminal de extracción «ILRNU» de LINDAB" /></div>}
      {sub === 'termEsnu' && <div style={{ maxWidth: 1000 }}><TerminalComercial id="tie" tab={TERM_ESNU} nombre="TERMINAL DE SUMINISTRO «ESNU» (LINDAB, DET. 21A-3, TABLA 21B-3)" foto="term21a3" tabla="21B-3" desc="Terminal de suministro «ESNU» de LINDAB" /></div>}
      {sub === 'matNoCom' && <div style={{ maxWidth: 1000 }}><MaterialesNoComerciales /></div>}
      {sub === 'koolair' && <div style={{ maxWidth: 1000 }}><Koolair21 /></div>}
      {sub === 'rejSum' && <div style={{ maxWidth: 1000 }}><TerminalRejilla tipo="sum" /></div>}
      {sub === 'rejExt' && <div style={{ maxWidth: 1000 }}><TerminalRejilla tipo="ext" /></div>}
      {sub === 'difus234' && <div style={{ maxWidth: 1000 }}><Difusor234 /></div>}
      {sub === 'bellCirc' && <div style={{ maxWidth: 1000 }}><BellmouthCircular /></div>}
      {sub === 'bellRect' && <div style={{ maxWidth: 1000 }}><BellmouthRectangular /></div>}
      {sub === 'termRect' && <div style={{ maxWidth: 1000 }}><TerminalRectangular /></div>}
      {sub === 'mallaCirc' && <div style={{ maxWidth: 1000 }}><MallaCircular /></div>}
      {sub === 'cSold45' && <div style={{ maxWidth: 1000 }}><CodoSoldable ang={45} /></div>}
      {sub === 'cSold90' && <div style={{ maxWidth: 1000 }}><CodoSoldable ang={90} /></div>}
      {sub === 'espiroAc' && <div style={{ maxWidth: 1000 }}><EspiroAislado ac /></div>}
      {sub === 'estanco' && <div style={{ maxWidth: 1000 }}><DuctoEstanco /></div>}
      {sub === 'espiroAis' && <div style={{ maxWidth: 1000 }}><EspiroAislado /></div>}
      {sub === 'taponM' && <div style={{ maxWidth: 1000 }}><TaponMacho /></div>}
      {sub === 'taponH' && <div style={{ maxWidth: 1000 }}><TaponHembra /></div>}
      {sub === 'acopHembra' && <div style={{ maxWidth: 1000 }}><AcoplamientoHembra /></div>}
      {sub === 'acopMacho' && <div style={{ maxWidth: 1000 }}><AcoplamientoMacho /></div>}
      {sub === 'acoplamiento' && <div style={{ maxWidth: 1000 }}><NwtAcoplamiento /></div>}
      {sub === 'redHH' && <div style={{ maxWidth: 1000 }}><ReduccionHH /></div>}
      {sub === 'reducciones' && <div style={{ maxWidth: 1000 }}><NwtReduccion /></div>}
      {/^ce\d$/.test(sub) && <div style={{ maxWidth: 1000 }}><NwtCodo c={CODOS_DET[Number(sub[2])]} /></div>}
      {sub === 'deriv45' && <div style={{ maxWidth: 1000 }}><NwtDerivacion conica={false} /></div>}
      {sub === 'deriv90a' && <div style={{ maxWidth: 1000 }}><Deriv90Aislada /></div>}
      {sub === 'cAis15' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={15} /></div>}
      {sub === 'cAis30' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={30} /></div>}
      {sub === 'cAis45' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={45} /></div>}
      {sub === 'cAis60' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={60} /></div>}
      {sub === 'cAis90' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={90} /></div>}
      {sub === 'deriv90' && <div style={{ maxWidth: 1000 }}><Deriv90Comercial /></div>}
      {sub === 'derivCon' && <div style={{ maxWidth: 1000 }}><NwtDerivacion conica /></div>}
      {sub === 'dmpReg' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="reg" /></div>}
      {sub === 'dmpEst' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="est" /></div>}
      {sub === 'dmpAnti' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="anti" /></div>}
      {sub === 'dmpRegAis' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="regAis" /></div>}
      {sub === 'dmpEstAis' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="estAis" /></div>}
      {sub === 'dmpAntiAis' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="antiAis" /></div>}
      {sub === 'dmpMontaje' && <div style={{ maxWidth: 1000 }}><MontajeDampers /></div>}
      {sub === 'diafragma' && <div style={{ maxWidth: 1000 }}><DiafragmaPag /></div>}
      {sub === 'plenumMBB' && <div style={{ maxWidth: 1000 }}><PlenumMBB /></div>}
      {sub === 'difPKA' && <div style={{ maxWidth: 1000 }}><DifusorPKA /></div>}
      {sub === 'rejGS23' && <div style={{ maxWidth: 1000 }}><RejillaGS23 /></div>}
      {sub === 'montaje22d' && <div style={{ maxWidth: 1000 }}><MontajePlenums /></div>}
      {sub === 'vmValvula' && <div style={{ maxWidth: 1000 }}><ValvulaMariposa /></div>}
      {sub === 'vmCodo' && <div style={{ maxWidth: 1000 }}><CodoValvula /></div>}
      {sub === 'vmMat' && <div style={{ maxWidth: 1000 }}><MaterialesValvulas /></div>}
      {sub === 'seriesDN' && <div style={{ maxWidth: 1850 }}><SeriesDN ir={ir} /></div>}
      {sub === 'conjunto' && <div style={{ maxWidth: 1000 }}><ConjuntoMasas /></div>}
      {sub === 'notasGen' && <div style={{ maxWidth: 1000 }}><NotasGenerales /><ComprobadorNotas /></div>}
      {sub === 'derivGen' && <div style={{ maxWidth: 1000 }}><Derivaciones /></div>}
      {sub === 'transiciones' && <div style={{ maxWidth: 1850, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(max(520px, calc(50% - 8px)), 1fr))', gap: 16, alignItems: 'start' }}><TransicionCircular /><TransicionRectangular /><TransicionCircRect /></div>}
      {sub === 'juntas' && <div style={{ maxWidth: 1850, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(max(520px, calc(50% - 8px)), 1fr))', gap: 16, alignItems: 'start' }}><JuntaCircularNoAcustica /><JuntaRectNoAcustica /><JuntaManguito /><UnionMetu /></div>}
      {sub === 'pasamuros' && <div style={{ maxWidth: 900 }}><JuntaPasamuros /></div>}
      {sub === 'pT1' && <div style={{ maxWidth: 1000 }}><PenetracionTipo1 /></div>}
      {sub === 'pT2' && <div style={{ maxWidth: 1000 }}><PenetracionTipo2 /></div>}
      {sub === 'pT3' && <div style={{ maxWidth: 1000 }}><PenetracionTipo3 /></div>}
      {sub === 'pT45' && <div style={{ maxWidth: 1000 }}><PenetracionTipo45 /></div>}
      {sub === 'pTub' && <div style={{ maxWidth: 1000 }}><TuboAceroCompensacion /></div>}
      {sub === 'pCod' && <div style={{ maxWidth: 1000 }}><CodoAcero /></div>}
      {sub === 'bridas' && (
        <div style={{ maxWidth: 1850, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(max(520px, calc(50% - 8px)), 1fr))', gap: 16, alignItems: 'start' }}>
          <BridaCircularNoEstanca />
          <BridaRectangular tipo={1} />
          <BridaCircularTipo2 />
          <BridaRectangular tipo={2} />
          <BridaCircularNoEstanca t4 />
          <BridaRectangular tipo={3} />
          <div />
          <BridaRectangularMallas />
          <div />
          <BridaRectangularMallas t6 />
        </div>
      )}
    </div>
    </TituloCtx.Provider>
  );
}
