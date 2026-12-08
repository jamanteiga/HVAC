import React from 'react';
import { useContext } from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { FotoCotas, type CotasCfg } from './FotoCotas';
import { escenaCodoRect, escenaGajos, escenaTransicion, escenaDerivacion } from '../engine/escena3d';
import { transicionCircular, transicionRectangular, transicionCircRect, TRANS_L_STD, derivacion, DERIV_X_DEFECTO, type TipoDeriv, codoRectangular, codoGajos, CODO_MAX_ASPECTO, CODO_X_DEFLECTORES } from '../engine/components';
import { Ampliable, C, COTAS_TR, Fila3D, Grande, Row, T, cell, f1, field, fmt, useFormTr } from './m6common';
import { useDn } from './dimTrabajo';

export const COTAS_CODO: Record<string, CotasCfg> = {
  gajos: { src: './img/codo-gajos.png', w: 603, h: 476, fs: 3.3, etq: [{ k: 'D', x: 418, y: 72, t: T('D') }, { k: 'Z', x: 58, y: 157, rot: true, t: T('Z°') }, { k: 'a', x: 113, y: 184, rot: true, t: T('a') }, { k: 'a2', x: 134, y: 384, ang: 70, t: T('a/2') }] },
  a: { src: './img/codo-rect-a.png', w: 547, h: 489, fs: 3.3, etq: [{ k: 'X', x: 42, y: 214, rot: true, t: T('X°') }, { k: 'AB', x: 393, y: 118, ang: 50, t: T('A×B') }, { k: 'R', x: 515, y: 378, t: T('R') }, { k: 'W', x: 440, y: 442, t: T('W') }] },
  b: { src: './img/codo-rect-b.png', w: 546, h: 453, fs: 3.3, etq: [{ k: 'X', x: 43, y: 177, rot: true, t: T('X°') }, { k: 'AB', x: 373, y: 82, ang: 50, t: T('B×A') }, { k: 'R', x: 508, y: 330, t: T('R') }, { k: 'W', x: 440, y: 402, t: T('W') }] },
  det: { src: './img/codo-splitter-detalle.png', w: 980, h: 607, fs: 2.6, etq: [{ k: 'W', x: 95, y: 165, rot: true, t: T('W') }, { k: 'R1', x: 222, y: 382, t: T('R1') }, { k: 'R', x: 428, y: 348, t: T('R') }, { k: 'R2', x: 415, y: 458, t: T('R2') }, { k: 'R3', x: 520, y: 458, t: T('R3') }] },
};


export function CodosRectangulares() {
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
            <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><img loading="lazy" decoding="async" src="./img/codo-splitters-nota.png" alt="Nota: codos rectangulares con splitters si R/A o R/B < 1,5 y X > 44°, ver hoja 1E" style={{ width: '100%', maxWidth: 640, display: 'block', margin: '0 auto' }} /><img loading="lazy" decoding="async" src="./img/codo-splitters-notas2.png" alt="Notas: splitters en curvas de más de 44°, mismo material y espesor que el codo (acero > 3 mm: chapa galvanizada de 3 mm), necesidad según tabla 1E-1" style={{ width: '100%', maxWidth: 640, display: 'block', margin: '8px auto 0' }} /></td></tr>
            <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><FotoCotas cfg={COTAS_CODO.det} v={vDet} alt="Detalle 1E: W, R1, R, R2, R3" maxWidth={g ? 640 : 560} style={{ margin: '0 auto' }} /></td></tr>
            <Row label={`Tabla 1E-1 · código (${r.fila?.txt ?? 'sin fila'})`} color={C.mid} unit="">{r.fila?.cod ?? ''}</Row>
            <Row label="Nº de álabes (según tabla 1E-1)" color={C.in} unit=""><select value={String(r.N ?? '')} onChange={e => setNal(e.target.value)} style={field}>{r.opciones.map(n => <option key={n} value={String(n)} style={{ color: '#111' }}>{n}</option>)}</select></Row>
            {r.radios.map((q, k) => <Row key={k} label={`Radio del álabe ${k + 1} (a eje del conducto; nomograma 1E-2: reparto geométrico entre R interior y R exterior)`} color={C.out} unit="mm">{f1(q, 1)}</Row>)}
            {r.sep.map((q, k) => <Row key={'s' + k} label={k === 0 ? 'R2 · separación pared interior – álabe 1' : k === r.sep.length - 1 ? `R${k + 2} · separación álabe ${k} – pared exterior` : `R${k + 2} · separación álabe ${k} – álabe ${k + 1}`} color={C.mid} unit="mm">{f1(q, 1)}</Row>)}
            <Row label="Material y espesor de los álabes (mismo que el codo; acero > 3 mm → chapa galvanizada de 3 mm)" color={C.out} unit="mm">{r.eAlabe == null ? na : `${r.aceroGrueso ? 'Galv. ' : mat === 'acero' ? 'Acero ' : 'Igual '}${f1(r.eAlabe)}`}</Row>
            <Row label="Soldadura de los álabes: 3e (máx. 10 mm) – 25e · longitud de cordón / paso" color={C.out} unit="mm">{r.cordon != null ? `${f1(r.cordon)} / ${f1(r.paso)}` : na}</Row>
            <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>Para R/W ≤ 1 y A &gt; 300 ver tabla 1E-1. Los radios se leen en el nomograma 1E-2 uniendo el radio interior (izquierda) con el exterior (derecha) y cortando en la columna de cada álabe (1º de 3, 1º de 2, 2º de 3…); aquí se calcula en escala logarítmica.</td></tr>
            <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <img loading="lazy" decoding="async" src="./img/codo-splitter-tabla.png" alt="Tabla 1E-1 splitters" style={{ flex: '1 1 220px', maxWidth: 360, height: 'auto' }} />
              <img loading="lazy" decoding="async" src="./img/codo-splitter-grafico.png" alt="Tabla 1E-2 nomograma de radios" style={{ flex: '1 1 220px', maxWidth: 380, height: 'auto' }} />
            </div></td></tr>
          </>)}
          <Fila3D id="cod" escena={r.W != null && r.R != null && xv != null && !mal && av && bv ? escenaCodoRect({ W: r.W, H: plano === 'A' ? bv : av, R: r.R, X: xv, radios: r.radios, e: thk ? Number(thk) : 1 }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function CodoGajos() {
  const g = useContext(Grande);
  const [d, setD] = useDn('cog.d', ''), [z, setZ] = usePS('cog.z', '30'), [rr, setRr] = usePS('cog.r', ''), [nn, setNn] = usePS('cog.n', '');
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
export const COTAS_DERIV: Record<TipoDeriv, CotasCfg> = {
  rr: { src: './img/deriv-rr.png', w: 484, h: 377, fs: 3.3, etq: [{ k: 'A1B1', x: 385, y: 100, ang: 35, t: T('A1×B1') }, { k: 'AB', x: 27, y: 215, rot: true, t: T('A×B') }, { k: 'X', x: 211, y: 178, t: T('X°') }] },
  rc: { src: './img/deriv-rc.png', w: 453, h: 337, fs: 3.3, etq: [{ k: 'D', x: 322, y: 62, t: T('D') }, { k: 'X', x: 170, y: 172, t: T('X°') }] },
  cc: { src: './img/deriv-cc.png', w: 528, h: 317, fs: 3.3, etq: [{ k: 'D1', x: 35, y: 215, rot: true, t: T('D1') }, { k: 'D3', x: 405, y: 68, ang: 90, t: T('D3') }, { k: 'X', x: 322, y: 145, t: T('X°') }] },
  ccr: { src: './img/deriv-ccr.png', w: 599, h: 435, fs: 3.0, etq: [{ k: 'D1', x: 28, y: 262, rot: true, t: T('D1') }, { k: 'D2', x: 453, y: 265, rot: true, t: T('D2') }, { k: 'D3', x: 378, y: 63, ang: 35, t: T('D3') }, { k: 'X', x: 318, y: 160, t: T('X°') }, { k: 'L2', x: 200, y: 357, t: T('L/2') }, { k: 'L2', x: 308, y: 357, t: T('L/2') }, { k: 'L', x: 255, y: 412, t: T('L') }] },
};

export const NOMBRE_DERIV: Record<TipoDeriv, string> = { rr: 'Conducto rectangular con derivación rectangular (DET. 1F-1)', rc: 'Conducto rectangular con derivación circular', cc: 'Conducto circular con derivación circular', ccr: 'Conducto circular con reducción y derivación circular' };


export function Derivaciones() {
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


export const NOTA_TRANS = 'Donde sea posible, L ≥ 150 mm (valor estándar); el diseñador puede reducir esa distancia por razones de diseño.';


export function TransicionCircular() {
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


export function TransicionRectangular() {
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


export function TransicionCircRect() {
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

