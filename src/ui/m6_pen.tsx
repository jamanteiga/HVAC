import React from 'react';
import { useContext } from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { ESPIRO_COPIC, ESPIRO_DIAMETROS, espesorEspiro, ESPIRO_AIS, ESPIRO_AIS_DN, penetracionTipo2, PEN_THK, PEN_E1, PEN_L_MIN, PenTipo, JUNTA_DN, JUNTA_ESPIRO, ABRAZADERA, juntaCircular, juntaRectangular, remache, penetracionTipo1, penetracionTipo3, penetracionTipo45, tuboCompensacion, CODOS_ACERO, CODOS_ACERO_DN, TUBO_DN, PEN1_L } from '../engine/components';
import { parseNum } from './DataGrid';
import { FotoCotas, COTAS, cotaNum as cn } from './FotoCotas';
import { escenaPenetracion, escenaJuntaCirc, escenaJuntaRect, escenaPenTipo1, escenaPenTipo3, escenaPenTipo45, escenaTuboAcero, escenaCodoAcero } from '../engine/escena3d';
import { FilasBrida, useBridaPen } from './m6_rel';
import { FigPen2 } from './FigPen2';
import { Ampliable, C, Fila3D, Grande, Row, cell, f1, field, fmt, fotoJ, nd, selJ } from './m6common';
import { useDa, useDb, useDn } from './dimTrabajo';
import { useNav } from '../nav';
import { Button } from '@fluentui/react-components';
import { SECCIONES } from './seccionesM6';
import { BridaRectangular } from './m6_bridas';

// Foto del conducto elegido con los valores calculados superpuestos (posiciones en px sobre la imagen original).
export const FOTOS: Record<PenTipo, { src: string; w: number; h: number; fs: number; etq: { k: string; x: number; y: number; rot?: boolean }[] }> = {
  rectangular: { src: './img/penetracion-rect.png', w: 465, h: 459, fs: 4.6, etq: [{ k: 'E', x: 246, y: 12 }, { k: 'C', x: 246, y: 47 }, { k: 'D', x: 205, y: 255, rot: true }, { k: 'F', x: 256, y: 255, rot: true }, { k: 'R', x: 335, y: 283 }, { k: 'R1', x: 30, y: 428 }] },
  oval: { src: './img/penetracion-oval.png', w: 506, h: 412, fs: 4.3, etq: [{ k: 'E', x: 232, y: 15 }, { k: 'C', x: 232, y: 75 }, { k: 'D', x: 218, y: 238, rot: true }, { k: 'F', x: 470, y: 255, rot: true }] },
  circular: { src: './img/penetracion-circ.png', w: 345, h: 473, fs: 7, etq: [{ k: 'ØD3', x: 180, y: 12 }, { k: 'ØD2', x: 180, y: 55 }] },
};

export function FotoPen({ tipo, v, mal, notas }: { tipo: PenTipo; v: Record<string, string | null>; mal: boolean; notas?: string[] }) {
  const f = FOTOS[tipo];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', maxWidth: tipo === 'circular' ? 300 : 460, containerType: 'inline-size' }}>
        <div style={{ position: 'relative' }}>
        <img loading="lazy" decoding="async" src={f.src} alt={`Penetración ${tipo}`} style={{ width: '100%', height: 'auto', display: 'block' }} />
        {f.etq.map(e => { const val = v[e.k]; return (
          <span key={e.k} style={{ position: 'absolute', left: `${(e.x / f.w) * 100}%`, top: `${(e.y / f.h) * 100}%`, transform: `translate(-50%,-58%)${e.rot ? ' rotate(-90deg)' : ''}`, background: '#fff', padding: '0 1.2cqw 1.4cqw', fontSize: `${f.fs}cqw`, lineHeight: 1.15, fontWeight: 700, whiteSpace: 'nowrap', color: val ? ((mal && (e.k === 'C' || e.k === 'D' || e.k === 'E' || e.k === 'F')) ? '#b00020' : '#0b3d91') : '#111' }}>{e.k}{val ? ` = ${val}` : ''}</span>); })}
        </div>
        {notas && notas.length > 0 && <div style={{ color: '#b00020', fontWeight: 700, fontSize: `${f.fs}cqw`, lineHeight: 1.25, textAlign: 'center', marginTop: '1.5cqw' }}>{notas.map(n => <div key={n}>{n}</div>)}</div>}
      </div>
    </div>
  );
}


export function PenetracionTipo2() {
  const g = useContext(Grande);
  const [tipo, setTipo] = usePS<PenTipo>('pen2.' + 'tipo', 'rectangular'), [c, setC] = useDa('pen2.' + 'c', ''), [d, setD] = useDb('pen2.' + 'd', ''), [thk, setThk] = usePS('pen2.' + 'thk', ''), [e1, setE1] = usePS('pen2.' + 'e1', ''), [ee, setEe] = usePS('pen2.' + 'ee', ''), [l, setL] = usePS('pen2.' + 'l', '');
  const [verBr, setVerBr] = usePS('pen2.verBr', '0');
  // Enlace con 7.2 (refuerzo primario): nº de penetraciones y medidas del anillo exterior (A = C ext, h = D ext).
  const [nPen, setNPen] = usePS('pen2.nPen', '1'), [, setPn] = usePS('pn.n', '1'), [, setPnT] = usePS('pn.t', ''), [, setPnLink] = usePS('pn.link', '0'), [, setPnCirc] = usePS('pn.circ', '0'), irNav = useNav(x => x.setModule);
  const pnTipo = [usePS('pn.tipo', '')[1], usePS('pn.tipo2', '')[1], usePS('pn.tipo3', '')[1]], pnA = [usePS('pn.A', '')[1], usePS('pn.A2', '')[1], usePS('pn.A3', '')[1]], pnD = [usePS('pn.D', '')[1], usePS('pn.D2', '')[1], usePS('pn.D3', '')[1]];
  const circ = tipo === 'circular';
  const cc = parseNum(c), dd = parseNum(d), tv = thk ? Number(thk) : null, ladoA = cc != null && cc > 0 && tv != null ? cc + 2 * tv : null, ladoB = circ ? ladoA : dd != null && dd > 0 && tv != null ? dd + 2 * tv : null, e1v = e1 ? Number(e1) : null, eev = parseNum(ee), lv = parseNum(l);
  const r = penetracionTipo2({ tipo, c: cc != null && cc > 0 ? cc : null, d: circ || dd == null || dd <= 0 ? null : dd, e1: e1v, e: eev, l: lv });
  const cd = r.cMenorD;
  const brPz = useBridaPen('pen2', tipo, r.cExt, circ ? r.cExt : r.dExt, r.R != null && tv != null ? r.R + tv : null);
  const v = (x: number | null) => (x == null ? null : fmt(x, Number.isInteger(x) ? 0 : 1));
  const inp = (v: string, set: (s: string) => void, mal = false, dis = false) => <input value={v} disabled={dis} onChange={x => set(x.target.value)} inputMode="decimal" style={{ ...field, color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400, borderBottom: mal ? '2px solid #b00020' : field.borderBottom, opacity: dis ? 0.4 : 1 }} />;
  const sel = (v: string, set: (s: string) => void, vals: number[], vacio = '—') => <select value={v} onChange={x => set(x.target.value)} style={field}><option value="" style={{ color: '#111' }}>{vacio}</option>{vals.map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{fmt(n, Number.isInteger(n) ? 0 : 1)}</option>)}</select>;
  const rojo = (x?: boolean) => ({ color: x ? '#b00020' : undefined });
  const na = <span style={{ opacity: 0.5 }}>—</span>;
  return (
    <>
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>PENETRACIONES TIPO 2</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}><div style={{ flex: '0 1 100%', minWidth: 0 }}><FigPen2 tipo={tipo} mal={cd} v={{ E: v(r.E), C: v(r.cExt), D: v(r.dExt), F: v(r.F), R: v(r.R), R1: v(r.R1), 'ØD2': v(r.D2), 'ØD3': v(r.D3), e1: v(e1v), e: v(r.e), L: v(r.L) }} /></div><div style={{ flex: '0 1 250px', minWidth: 0 }}><FotoPen tipo={tipo} v={{ E: v(r.E), C: v(r.cExt), D: v(r.dExt), F: v(r.F), R: v(r.R), R1: v(r.R1), 'ØD2': v(r.D2), 'ØD3': v(r.D3) }} mal={cd} notas={circ ? (r.cExt != null ? ['Ø exterior = valor de C'] : []) : [...(r.cExt != null ? ['Lado A = valor de C'] : []), ...(r.dExt != null ? ['Lado B = valor de D'] : [])]} /></div></div></td></tr>
          <tr><td colSpan={3} style={{ ...cell, fontSize: 13, textAlign: 'center' }}>{`E × F${r.E != null && r.F != null ? ` = ${fmt(r.E, 1)} × ${fmt(r.F, 1)}` : ''}: medidas del corte en el mamparo · C × D${r.cExt != null && r.dExt != null ? ` = ${fmt(r.cExt, 1)} × ${fmt(r.dExt, 1)}` : ''}: medidas exteriores del anillo`}</td></tr>
          {cd && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: debe cumplirse ancho ≥ alto. Valores incorrectos en rojo: corrige el ancho y el alto.</td></tr>}
          <Row label="Tipo de conducto" color={C.in} unit=""><select value={tipo} onChange={x => setTipo(x.target.value as PenTipo)} style={field}><option value="rectangular" style={{ color: '#111' }}>Rectangular</option><option value="oval" style={{ color: '#111' }}>Oval</option><option value="circular" style={{ color: '#111' }}>Circular</option></select></Row>
          <Row label={circ ? 'Diámetro del conducto (medida nominal)' : 'Ancho del conducto (medida nominal)'} color={C.in} unit="mm">{inp(c, setC, cd)}</Row>
          <Row label="Alto del conducto (medida nominal)" color={C.in} unit="mm">{circ ? inp('', () => {}, false, true) : inp(d, setD, cd)}</Row>
          <Row label="Espesor del ducto" color={C.in} unit="mm">{sel(thk, setThk, PEN_THK)}</Row>
          <Row label="e1 · espesor de la estructura" color={C.in} unit="mm">{sel(e1, x => { setE1(x); setEe(x); }, PEN_E1)}</Row>
          <Row label="e · espesor de la compensación (por defecto = e1; mínimo e1)" color={C.in} unit="mm">{sel(ee, setEe, PEN_E1.filter(n => e1v == null || n >= e1v), e1v == null ? '—' : String(e1v))}</Row>
          <Row label={`L · longitud del anillo de penetración (opcional; mínimo ${fmt(r.lMin, 0)} = 200 + e1, det. 3D-1)`} color={C.in} unit="mm">{inp(l, setL)}</Row>
          <Row label="C = ancho del conducto + 2·e1 (exterior del anillo)" color={C.mid} unit="mm"><span style={rojo(cd)}>{r.cExt != null ? fmt(r.cExt, 1) : ''}</span></Row>
          <Row label={circ ? 'D = C (circular)' : 'D = alto del conducto + 2·e1 (exterior del anillo)'} color={C.mid} unit="mm"><span style={rojo(cd)}>{r.dExt != null ? fmt(r.dExt, 1) : ''}</span></Row>
          <Row label="E = C + 5 · corte en el mamparo" color={C.mid} unit="mm">{circ ? na : r.E != null ? fmt(r.E, 1) : ''}</Row>
          <Row label="F = D + 5 · corte en el mamparo" color={C.mid} unit="mm">{circ ? na : r.F != null ? fmt(r.F, 1) : ''}</Row>
          <Row label="R · radio interior, solo rectangular (25 si D ≤ 200 · 50 si D > 200 · D/8 si D > 400; múltiplo de 5)" color={C.mid} unit="mm">{tipo !== 'rectangular' ? na : r.R != null ? fmt(r.R, 0) : ''}</Row>
          <Row label="e = máx(e1, e introducido)" color={C.mid} unit="mm"><span style={rojo(r.eCorregido)}>{r.e != null ? fmt(r.e, 1) : ''}</span></Row>
          <Row label="R1 = R + e + 2,5 · radio de corte, solo rectangular" color={C.mid} unit="mm">{tipo !== 'rectangular' ? na : r.R1 != null ? fmt(r.R1, 1) : ''}</Row>
          <Row label="ØD2 = ØD nominal + 2·e1 · diámetro exterior del anillo, solo circular" color={C.mid} unit="mm">{!circ ? na : r.D2 != null ? fmt(r.D2, 1) : ''}</Row>
          <Row label="ØD3 = ØD2 + 5" color={C.mid} unit="mm">{!circ ? na : r.D3 != null ? fmt(r.D3, 1) : ''}</Row>
          <Row label={`L = máx(200 + e1 = ${fmt(r.lMin, 0)}, L introducida)`} color={C.mid} unit="mm"><span style={rojo(r.lCorregido)}>{fmt(r.L, 0)}</span></Row>
          <Row label="Reparto de L a partes iguales: (L − e1) / 2 a cada lado de la estructura (la brida queda a ≥ 100 mm de ella)" color={C.out} unit="mm" bold>{r.lado != null ? fmt(r.lado, 1) : ''}</Row>
          <Row label="ID 1 · chapa de acero de la compensación, espesor e" color={C.mid} unit="">{r.e != null ? `${fmt(r.e, 1)} mm` : ''}</Row>
          <FilasBrida pre="pen2" fijo radio tipo={tipo} cExt={r.cExt} dExt={circ ? r.cExt : r.dExt} />
          <Row label="Material · tubo (circular): ASTM A-106 Gr.B · ANSI B36.10" color={C.mid} unit="">{null}</Row>
          {r.eCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>e inferior a e1: se aplica e = e1 (nota 1: el espesor de compensación y el de la estructura serán, como mínimo, iguales).</td></tr>}
          {r.lCorregido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 13 }}>L inferior al mínimo (200 mm + espesor e1 de la estructura): se aplica L = {fmt(r.lMin, 0)} mm.</td></tr>}
          <tr><td colSpan={3} style={{ ...cell, fontSize: 12, lineHeight: 1.5 }}>
            <b>Notas del plano</b><br />
            (4) Salvo indicación en el Penetration Control Plan, R será múltiplo de 5.<br />
            (3) Si el spool atraviesa un componente estructural fuerte, el valor lo fija el plano «Penetration Control Plan» (E, F, ØD3, R).<br />
            (1) El espesor de compensación «e» y el de la estructura serán, como mínimo, iguales; en anillos de refuerzo que atraviesan un componente fuerte, espesor y calidad según el Penetration Control Plan.<br />
            (8)(6)(3) Longitud mínima del anillo de penetración (det. 3D-1): 200 mm más el espesor e1 de la estructura que atraviesa (e1 = 8 → 208 mm), de modo que la brida quede a 100 mm como mínimo de la estructura; una brida irá suelta para fijar a la estructura.<br />
            (2) Para bridas ver hojas 6A y 7A.
          </td></tr>
          {<tr><td colSpan={3} style={{ ...cell, fontSize: 14 }} data-testid="pen2-a-72"><b>Refuerzo primario (8.2)</b> · <label>nº de penetraciones: <select value={nPen} onChange={x => setNPen(x.target.value)} style={field}><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label>{' '}
            <Button appearance="primary" size="small" disabled={r.cExt == null || r.dExt == null || r.cMenorD} data-testid="btn-a-72" onClick={() => { const nn = Number(nPen) || 1; setPn(String(nn)); for (let i = 0; i < 3; i++) { pnA[i](i < nn && r.cExt != null ? String(r.cExt) : ''); pnD[i](i < nn && r.dExt != null ? String(r.dExt) : ''); } if (e1v != null) setPnT(String(e1v)); setPnCirc(circ ? '1' : '0'); for (let i = 0; i < 3; i++) pnTipo[i](tipo === 'circular' ? 'C' : tipo === 'oval' ? 'O' : 'R'); setPnLink('1'); irNav('7.2'); }} title="Lleva a 8.2 el número de penetraciones y el anillo exterior como A × h (rectangular y oval: C × D; circular: ØD2 × ØD2, sin radio de esquinas), con t = e1. Después, 8.2 adapta C y D de esta ficha a la penetración que se considere.">Calcular en 7.2 →</Button></td></tr>}
          {tipo !== 'oval' && <tr><td colSpan={3} style={{ ...cell, fontSize: 14 }}><label style={{ cursor: 'pointer' }}><input type="checkbox" data-testid="pen2-ver-brida" checked={verBr === '1'} onChange={x => setVerBr(x.target.checked ? '1' : '0')} /> <b>Mostrar la brida {SECCIONES.find(x => x.sub === (circ ? 'brCirc2' : 'brRect3'))?.num} y el detalle de instalación (det. 3D-1)</b> · medidas de la brida, soldadura y posición respecto a la estructura</label></td></tr>}
          <Fila3D id="pen2" escena={r.cExt != null && r.dExt != null && e1v != null && r.e != null ? escenaPenetracion({ tipo, cExt: r.cExt, dExt: r.dExt, thk: tv ?? e1v, E: r.E, F: r.F, R: r.R, R1: r.R1, D3: r.D3, e: r.e, e1: e1v, L: r.L, bridas: brPz }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
    {verBr === '1' && tipo !== 'oval' && <InstalacionBridaPen2 circ={circ} cExt={r.cExt} dExt={r.dExt} lado={r.lado} />}
    </>
  );
}



/** Bloque opcional de 6.14.3: brida correspondiente (6.2.6 rectangular tipo 3 / 6.2.2 circular tipo 2) con sus medidas, y detalle de soldadura y posición (det. 3D-1). */
function InstalacionBridaPen2({ circ, cExt, dExt, lado }: { circ: boolean; cExt: number | null; dExt: number | null; lado: number | null }) {
  const [, setA] = usePS('br3.a', ''), [, setW] = usePS('br3.w', '');
  const [, setD2] = usePS('bc2.d', '');
  // la brida se calcula sobre las medidas exteriores del anillo de penetración
  React.useEffect(() => {
    if (cExt == null) return;
    if (circ) setD2(String(cExt)); else if (dExt != null) { setA(String(dExt)); setW(String(cExt)); }
  }, [circ, cExt, dExt]); // eslint-disable-line react-hooks/exhaustive-deps
  const num = SECCIONES.find(x => x.sub === (circ ? 'brCirc2' : 'brRect3'))?.num;
  return (
    <div data-testid="pen2-instalacion" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10, maxWidth: 1000 }}>
      <Card style={{ padding: 8 }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Instalación de la brida (det. 3D-1) · ficha {num}</div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <img loading="lazy" decoding="async" src="./img/pen-tipo2-instalacion.png" alt="Det. 3D-1: soldadura y posición de la brida en el anillo de penetración" style={{ width: 380, maxWidth: '100%', background: '#fff' }} />
          <div style={{ flex: 1, minWidth: 240, fontSize: 13, lineHeight: 1.5 }}>
            Soldadura y posicionado de la brida según el detalle: la brida va en el extremo del anillo de penetración, a <b>100 mm como mínimo</b> de la estructura{lado != null ? <> (con la L adoptada: <b>{fmt(lado, 1)} mm</b>)</> : null}.
            {lado != null && lado < 100 - 1e-9 && <div style={{ color: '#b00020', fontWeight: 700 }}>⚠ Distancia a la estructura inferior a 100 mm.</div>}
          </div>
        </div>
      </Card>
      {circ ? <Card style={{ padding: 8, fontSize: 13 }}>Ducto circular: consulta la ficha {num} (brida circular tipo 2).</Card> : <BridaRectangular tipo={3} />}
    </div>
  );
}

// ---- 6.7 Penetraciones: tipos 1, 3, 4/5, tubos y codos de acero ----
export const pInp = (v: string, set: (s: string) => void, mal = false, dis = false) => <input value={v} disabled={dis} onChange={x => set(x.target.value)} inputMode="decimal" style={{ ...field, color: mal ? '#b00020' : '#111', fontWeight: mal ? 700 : 400, borderBottom: mal ? '2px solid #b00020' : field.borderBottom, opacity: dis ? 0.4 : 1 }} />;

export const pSel = (v: string, set: (s: string) => void, vals: number[], vacio = '—') => <select value={v} onChange={x => set(x.target.value)} style={field}><option value="" style={{ color: '#111' }}>{vacio}</option>{vals.map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{fmt(n, Number.isInteger(n) ? 0 : 1)}</option>)}</select>;

export const avisoC = <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: debe cumplirse C ≥ D (ancho ≥ alto). Corrige C y D.</td></tr>;

/** Filas comunes: tipo de conducto, C y D interiores y espesor Thk. */
export type TipoDucto = PenTipo | 'espiro' | 'espiroAis';
export function useDuctoPen(k: string, ovalOk = true, conThk = true) {
  const [sel, setTipo] = usePS<TipoDucto>(k + '.tipo', 'rectangular'), [c, setC] = useDa(k + '.c', ''), [d, setD] = useDb(k + '.d', ''), [thk, setThk] = usePS(k + '.thk', '');
  const esp = sel === 'espiro' || sel === 'espiroAis', tipo: PenTipo = esp ? 'circular' : sel, circ = tipo === 'circular';
  const cc = parseNum(c), dd = parseNum(d);
  // Espirotubo: el diámetro se elige de la tabla (4A-2 sin aislamiento, 4S-1 con aislamiento).
  const dnE = esp && c !== '' ? Number(c) : null;
  const filaAis = sel === 'espiroAis' && dnE != null ? ESPIRO_AIS.find(r => r[0] === dnE) ?? null : null;
  const dnOkSin = sel === 'espiro' && dnE != null && ESPIRO_DIAMETROS.includes(dnE) ? dnE : null;
  const eEsp = dnOkSin != null ? espesorEspiro(dnOkSin) : null;
  const tt = sel === 'espiro' ? eEsp : sel === 'espiroAis' ? (filaAis ? 0 : null) : conThk && thk ? Number(thk) : null;
  const cOk = sel === 'espiro' ? dnOkSin : sel === 'espiroAis' ? (filaAis ? filaAis[1] : null) : cc != null && cc > 0 ? cc : null;
  const dOk = circ || dd == null || dd <= 0 ? null : dd, mal = !circ && cOk != null && dOk != null && cOk < dOk;
  const opt = (v: string, t: string) => <option value={v} style={{ color: '#111' }}>{t}</option>;
  const filas = (<>
    <Row label="Tipo de conducto" color={C.in} unit=""><select value={sel} onChange={x => { setTipo(x.target.value as TipoDucto); setC(''); }} style={field}>{opt('rectangular', 'Rectangular')}{ovalOk && opt('oval', 'Oval')}{opt('circular', 'Circular')}{opt('espiro', 'Espirotubo sin aislamiento')}{opt('espiroAis', 'Espirotubo con aislamiento')}</select></Row>
    {sel === 'espiro' && <Row label="Ød nominal del espirotubo, interior (tabla 4A-2)" color={C.in} unit="mm">{pSel(c, setC, ESPIRO_DIAMETROS)}</Row>}
    {sel === 'espiroAis' && <Row label="Ød nominal del espirotubo aislado (tabla 4S-1)" color={C.in} unit="mm">{pSel(c, setC, ESPIRO_AIS_DN)}</Row>}
    {!esp && <Row label={conThk ? (circ ? 'Diámetro del conducto C (interior, sin material)' : 'Ancho del conducto C (interior, sin material)') : circ ? 'Diámetro del conducto (medida nominal)' : 'Ancho del conducto (medida nominal)'} color={C.in} unit="mm">{pInp(c, setC, mal)}</Row>}
    {!esp && <Row label={conThk ? 'Alto del conducto D (interior, sin material)' : 'Alto del conducto (medida nominal)'} color={C.in} unit="mm">{circ ? pInp('', () => {}, false, true) : pInp(d, setD, mal)}</Row>}
    {!esp && conThk && <Row label="Espesor del conducto" color={C.in} unit="mm">{pSel(thk, setThk, PEN_THK)}</Row>}
    {sel === 'espiro' && <Row label="e · espesor del espirotubo (0,5 hasta Ø200; 0,8 por encima)" color={C.mid} unit="mm">{eEsp != null ? f1(eEsp) : ''}</Row>}
    {sel === 'espiro' && <Row label="Material · espirotubo (tabla 4A-2)" color={C.mid} unit="">{null}</Row>}
    {sel === 'espiroAis' && <Row label="ØD · diámetro exterior con aislamiento (tabla 4S-1)" color={C.mid} unit="mm">{filaAis ? String(filaAis[1]) : ''}</Row>}
    {sel === 'espiroAis' && <Row label="M · masa (kg, para L = 3000 mm) (tabla 4S-1)" color={C.mid} unit="">{filaAis ? fmt(filaAis[2], 1) : ''}</Row>}
  </>);
  const etiquetaD1 = sel === 'espiroAis' ? 'ØD1 = diámetro exterior del espirotubo aislado (tabla 4S-1)' : sel === 'espiro' ? 'ØD1 = diámetro exterior del conducto = Ød + 2·e' : 'ØD1 = diámetro exterior del conducto = C + 2·espesor del conducto';
  return { tipo, circ, c: cOk, d: dOk, thk: tt, mal, filas, esp, etiquetaD1 };
}

export const NOTA_PEN = (t: React.ReactNode) => <tr><td colSpan={3} style={{ ...cell, fontSize: 12, lineHeight: 1.5 }}>{t}</td></tr>;


export function PenetracionTipo1() {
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
          <Row label={circ ? du.etiquetaD1 : 'Lado A = C + 2·espesor del conducto · Lado B = D + 2·espesor del conducto (A × B, exterior)'} color={C.mid} unit="mm">{circ ? f1(r.D1) : r.A != null ? `${f1(r.A)} × ${f1(r.B)}` : ''}</Row>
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


export function PenetracionTipo3() {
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
          <Row label={circ ? 'Ø exterior del conducto = C + 2·espesor del conducto' : 'Lado A = C + 2·espesor del conducto · Lado B = D + 2·espesor del conducto (exterior)'} color={C.mid} unit="mm">{circ ? f1(r.A) : r.A != null ? `${f1(r.A)} × ${f1(r.B)}` : ''}</Row>
          <Row label={circ ? 'ØD2 = Ø exterior + 150 · chapa de collarín' : 'C × D = exterior + 150 · chapa de collarín'} color={C.out} unit="mm" bold>{circ ? f1(r.C) : r.C != null ? `${f1(r.C)} × ${f1(r.D)}` : ''}</Row>
          <Row label={circ ? 'ØD3 = Ø exterior + 90 · corte en la estructura' : 'E × F = exterior + 90 · corte en la estructura'} color={C.out} unit="mm" bold>{circ ? f1(r.E) : r.E != null ? `${f1(r.E)} × ${f1(r.F)}` : ''}</Row>
          <Row label="R · radio, solo rectangular (25 si F ≤ 200 · 50 si F > 200 · F/8 si F > 400; múltiplo de 5)" color={C.out} unit="mm" bold>{rect ? f1(r.R, 0) : nd}</Row>
          <Row label="① Material · chapa de acero galvanizado" color={C.mid} unit="">{null}</Row>
          <Row label="② Material · remache pop cerrado galvanizado Ø4,8" color={C.mid} unit="">{null}</Row>
          <Row label="Taladros Ø5 separados ≈ 75 mm · nº aprox. por chapa (perímetro del corte / 75)" color={C.mid} unit="ud">{r.remaches != null ? String(r.remaches) : ''}</Row>
          {NOTA_PEN(<><b>Notas del plano</b><br />(1) La chapa se ajusta al conducto sin holgura; se aplica sellante tipo fuego. (2) Se coloca en la cara del mamparo sin aislamiento o la más accesible. (3) Si no es factible cortar según el Penetration Control Plan, se usa la penetración de la hoja 3D (tipo 2). (4) La chapa de 3 mm se usa para retardo al fuego, donde se requiera. Las formas de chapa son orientativas. Aplicable a mamparos metálicos de unión.</>)}
          <Fila3D id="pen3" escena={ok ? escenaPenTipo3({ tipo: du.tipo, A: r.A!, B: r.B!, thk: du.thk!, C: r.C!, D: r.D!, E: r.E!, F: r.F!, R: r.R, chapa: Number(ch) }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function PenetracionTipo45() {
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


/** Valores de e1 de la lista desplegable de la ficha 6.14.7 (mm): las filas de la tabla 3S-1. */
const E1_TUBO = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11.5, 12, 14, 14.5];
export function TuboAceroCompensacion() {
  const [dn, setDn] = useDn('tub.dn', '100'), [e1, setE1] = usePS('tub.e1', '');
  const e1v = parseNum(e1), res = tuboCompensacion(Number(dn), e1v);
  const t = res && res !== 'fuera' ? res.tubo : null, vacio = res && res !== 'fuera' && !res.tubo;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>TUBO DE ACERO PARA COMPENSACIONES (TABLAS 3S-1 Y 3T-1)</th></tr></thead>
        <tbody>
          {fotoJ(<div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', width: '100%' }}><div style={{ flex: '0 1 58%', minWidth: 0, border: '1px solid #bbb', borderRadius: 4, padding: 4, display: 'flex', flexDirection: 'column', gap: 4 }}><div style={{ fontSize: 13, fontWeight: 700, textAlign: 'center' }}>Tubo de acero para compensaciones (hoja 3S)</div><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><img loading="lazy" decoding="async" src="./img/tubo-tabla.png" alt="Tabla 3S-1: selección de tubos" style={{ flex: '0 1 68%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /><img loading="lazy" decoding="async" src="./img/tubo-3s.png" alt="Detalle 3S-1" style={{ flex: '0 1 32%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /></div></div><div style={{ flex: '0 1 42%', minWidth: 0, border: '1px solid #bbb', borderRadius: 4, padding: 4, display: 'flex', flexDirection: 'column', gap: 4 }}><div style={{ fontSize: 13, fontWeight: 700, textAlign: 'center' }}>Tubo de acero para compensaciones · tabla de materiales (hoja 3T)</div><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><img loading="lazy" decoding="async" src="./img/tubo-mat.png" alt="Tabla 3T-1: material (tubos de acero)" style={{ flex: '0 1 78%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /><img loading="lazy" decoding="async" src="./img/tubo-det.png" alt="Detalle 3T-1" style={{ flex: '0 1 22%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /></div></div></div>)}
          <Row label="Diámetro nominal del conducto (tubo de unión)" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{TUBO_DN.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          <Row label="e1 · espesor de la estructura (valores intermedios: se elige el superior)" color={C.in} unit="mm">{pSel(e1, setE1, E1_TUBO)}</Row>
          <Row label="e1 de la tabla (valor superior)" color={C.mid} unit="mm">{res && res !== 'fuera' ? f1(res.e1Tabla) : ''}</Row>
          <Row label="ØDe · diámetro exterior" color={C.out} unit="mm" bold>{t ? fmt(t.De, 2) : ''}</Row>
          <Row label="ØDi · diámetro interior" color={C.out} unit="mm" bold>{t ? fmt(t.Di, 2) : ''}</Row>
          <Row label="e · espesor de pared" color={C.out} unit="mm" bold>{t ? fmt(t.e, 2) : ''}</Row>
          {(res === 'fuera' || vacio) && <Row label="Tubo de acero" color={C.out} unit="" bold>{res === 'fuera' ? 'e1 fuera de tabla (máx. 14,5)' : 'Sin tubo en la tabla 3S-1'}</Row>}
          <Row label="Tipo · Schedule" color={C.mid} unit="">{t ? (t.tipo === 'tubo' ? `Tubo ASTM A-106 Gr.B ANSI B36.10 · Sch ${t.sch}` : 'Barra hueca ST-52 SIS 1-2-3') : ''}</Row>
          {NOTA_PEN('Para valores intermedios de e1 se elige el valor superior. Las casillas vacías de la tabla 3S-1 no tienen tubo definido.')}
          <Fila3D id="tub" escena={t ? escenaTuboAcero({ De: t.De, e: t.e }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function CodoAcero() {
  const [dn, setDn] = useDn('cac.dn', '100'), [rad, setRad] = usePS<'largo' | 'corto'>('cac.rad', 'largo');
  const d = CODOS_ACERO[Number(dn)], sel = d?.[rad];
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODOS DE ACERO PARA COMPENSACIONES · 90° (TABLA 3U-2)</th></tr></thead>
        <tbody>
          {fotoJ(<div style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%' }}><img loading="lazy" decoding="async" src="./img/codo-acero.png" alt="Detalle 3U-1: codo de 90° para soldar a tope" style={{ flex: '0 1 30%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /><div style={{ flex: '0 1 70%', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}><img loading="lazy" decoding="async" src="./img/codo-mat.png" alt="Tabla 3U-1: material" style={{ width: '100%', height: 'auto' }} /><img loading="lazy" decoding="async" src="./img/codo-tabla.png" alt="Tabla 3U-2: codos de 90°" style={{ width: '100%', height: 'auto' }} /></div></div>)}
          <Row label="ØDN" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{CODOS_ACERO_DN.map(x => <option key={x} value={x}>{x}</option>)}</select></Row>
          <Row label="Radio del codo (se prefiere el largo)" color={C.in} unit=""><select value={rad} onChange={e => setRad(e.target.value as any)} style={selJ}><option value="largo">Radio largo (1,5 · ØDN)</option><option value="corto">Radio corto</option></select></Row>
          <Row label="ØDe · diámetro exterior" color={C.out} unit="mm" bold>{fmt(d.De, 1)}</Row>
          <Row label="ØDi · diámetro interior" color={C.out} unit="mm" bold>{fmt(d.Di, 2)}</Row>
          <Row label="e · espesor" color={C.out} unit="mm" bold>{fmt(d.e, 2)}</Row>
          <Row label="R · radio" color={C.out} unit="mm" bold>{fmt(sel.R, 1)}</Row>
          <Row label="Radio alternativo (otro radio)" color={C.mid} unit="mm">{`${rad === 'largo' ? 'corto' : 'largo'}: R = ${fmt(d[rad === 'largo' ? 'corto' : 'largo'].R, 1)}`}</Row>
          {NOTA_PEN('Codo de 90° para soldar a tope, acero serie DIN. Se usará preferentemente el de radio largo.')}
          <Fila3D id="cac" escena={escenaCodoAcero({ De: d.De, e: d.e, R: sel.R })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function JuntaPasamuros() {
  const [tipo, setTipo] = usePS<'circular' | 'rectangular' | 'espirotubo'>('jpm.' + 'tipo', 'circular');
  const esp = tipo === 'espirotubo';
  const [dn, setDn] = useDn('jpm.' + 'dn', ''), [dnEsp, setDnEsp] = usePS('jpm.' + 'dnEsp', String(JUNTA_DN[0]));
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
              <Row label="Material · junta espirotubo" color={C.mid} unit="">{null}</Row>
              <Row label="Abrazadera · espesor de unión" color={C.mid} unit="mm">{ABRAZADERA[dnv as number].espesor}</Row>
              <Row label="Material · abrazadera" color={C.mid} unit="">{null}</Row>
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

/** Spool de compensación completo: penetración tipo 2 + chapa o tubo de acero (3S/3T) + codo de acero (3U) + brida (6A/7A). */
export function SpoolCompensacion() {
  const du = useDuctoPen('spool', true, false), [e1, setE1] = usePS('spool.e1', ''), [ee, setEe] = usePS('spool.ee', ''), [l, setL] = usePS('spool.l', '');
  const e1v = e1 ? Number(e1) : null, eev = parseNum(ee), lv = parseNum(l);
  const r = penetracionTipo2({ tipo: du.tipo, c: du.c, d: du.d, thk: du.esp ? du.thk : undefined, e1: e1v, e: eev, l: lv });
  const dnTubo = du.circ && du.c != null ? TUBO_DN.find(x => x >= du.c!) ?? null : null;
  const tub = dnTubo != null ? tuboCompensacion(dnTubo, e1v) : null;
  const t = tub && tub !== 'fuera' ? tub.tubo : null;
  const dnCodo = dnTubo != null ? CODOS_ACERO_DN.find(x => x >= dnTubo) ?? null : null, codo = dnCodo != null ? CODOS_ACERO[dnCodo] : null;
  const na = <span style={{ opacity: 0.5 }}>—</span>;
  const brPz = useBridaPen('spoolb', du.tipo, r.cExt, du.circ ? r.cExt : r.dExt);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>SPOOL DE COMPENSACIÓN COMPLETO (PENETRACIÓN TIPO 2 · TUBO 3S · CODO 3U · BRIDA 6A/7A)</th></tr></thead>
        <tbody>
          {du.mal && <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: debe cumplirse ancho ≥ alto. Corrige el ancho y el alto.</td></tr>}
          {du.filas}
          <Row label="e1 · espesor de la estructura" color={C.in} unit="mm">{pSel(e1, x => { setE1(x); setEe(x); }, PEN_E1)}</Row>
          <Row label="e · espesor de la compensación (por defecto = e1)" color={C.in} unit="mm">{pSel(ee, setEe, PEN_E1.filter(n => e1v == null || n >= e1v), e1v == null ? '—' : String(e1v))}</Row>
          <Row label={`L · longitud (opcional, mínimo ${PEN_L_MIN})`} color={C.in} unit="mm">{pInp(l, setL)}</Row>
          <Row label="L aplicada · reparto (L − e1)/2 a cada lado" color={C.out} unit="mm" bold>{r.lado != null ? `${fmt(r.L, 0)} · ${fmt(r.lado, 1)}` : ''}</Row>
          <Row label="C ext · D ext · E · F (hueco en la estructura)" color={C.out} unit="mm" bold>{r.cExt != null ? [r.cExt, r.dExt, r.E, r.F].map(x => (x == null ? '—' : fmt(x, 1))).join(' · ') : ''}</Row>
          <Row label="① Chapa de acero de la compensación, espesor e" color={C.out} unit="" bold>{du.circ ? na : r.e != null ? `${fmt(r.e, 1)} mm` : ''}</Row>
          <Row label="① Tubo de acero (circular): ØDN · ØDe × e · tipo" color={C.out} unit="" bold>{!du.circ ? na : tub === 'fuera' ? 'e1 fuera de tabla (máx. 14,5)' : t ? `${dnTubo} · Ø${fmt(t.De, 1)}×${fmt(t.e, 2)} · ${t.tipo === 'tubo' ? 'Sch ' + t.sch : 'barra hueca'}` : dnTubo != null ? 'Sin tubo en la tabla 3S-1' : ''}</Row>
          <Row label="② Codo de acero 90° (circular, si el spool cambia de dirección): ØDN · radio largo / corto" color={C.out} unit="" bold>{!du.circ ? na : codo ? `${dnCodo} · R ${fmt(codo.largo.R, 1)} / R ${fmt(codo.corto.R, 1)}` : dnTubo != null ? 'Sin codo normalizado para ese ØDN' : ''}</Row>
          <FilasBrida pre="spoolb" fijo tipo={du.tipo} cExt={r.cExt} dExt={du.circ ? r.cExt : r.dExt} />
          {NOTA_PEN('Vista de conjunto de las fichas «Penetraciones tipo 2», «Tubo de acero para compensaciones», «Codos de acero para compensaciones» y las bridas 6A/7A. El spool lleva bridas en ambos extremos, una de ellas suelta para fijar a la estructura (longitud mínima 200 mm). El tubo y el codo se eligen con el primer ØDN normalizado ≥ el Ø del conducto; revisar si el proyecto fija otro.')}
          <Fila3D id="spool" escena={r.cExt != null && r.dExt != null && (du.thk != null || e1v != null) && r.e != null ? escenaPenetracion({ tipo: du.tipo, cExt: r.cExt, dExt: r.dExt, thk: du.thk ?? e1v!, E: r.E, F: r.F, R: r.R, R1: r.R1, D3: r.D3, e: r.e, e1: e1v, L: r.L, bridas: brPz }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
