import { Suspense, useEffect, useRef, useState } from 'react';
import { usePS } from '../calcState';
import { Card, Text, Title3 } from '@fluentui/react-components';
import { CODOS_ESPECIALES, deltaX, trianguloB, alineacionP1P2, codoP1P2, codoEjeX, evaluarCodos, type EstadoCodo } from '../engine/special';
import { parseNum } from './DataGrid';
import { leerCoords } from './leerCoords';
import { lazyRetry } from './lazyRetry';
const Vista3DAlin = lazyRetry(() => import('./Vista3DAlineacion').then(m => ({ default: m.Vista3DAlineacion })));
const Vista3D = lazyRetry(() => import('./Vista3D').then(m => ({ default: m.Vista3D })));

// Colores de la hoja: verde = dato manual, amarillo = calculado.
const C = { in: '#b9e6a5', calc: '#fff3a6', mid: '#d9c4f0', head: '#00b0f0' };
const cell: React.CSSProperties = { padding: '3px 8px', color: '#111', borderBottom: '1px solid rgba(0,0,0,.12)' };
const fmt = (v: number, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const Row = ({ label, color, children, unit, bold }: any) => (<tr style={{ background: color, fontWeight: bold ? 700 : 400 }}><td style={cell}>{label}</td><td style={{ ...cell, textAlign: 'right', width: 140 }}>{children}</td><td style={{ ...cell, textAlign: 'center', width: 70 }}>{unit}</td></tr>);
const field: React.CSSProperties = { width: 120, background: 'transparent', color: '#111', border: 'none', borderBottom: '1px solid #555', textAlign: 'right', fontSize: 13, padding: '2px 0' };


function FilasCodos({ e, alfa, extra }: { e: { codos: EstadoCodo[]; minimoQueCumple: number | null } | null; alfa: number; extra?: string }) {
  const sel = e?.codos.find(c => c.alfa === alfa);
  const txt = (c: EstadoCodo) => `${c.alfa}° ${c.cumple ? '✓ sobran ' + fmt(c.margen, 2) : c.motivo === 'solo-x' ? '✗ no se alcanza solo en X' : '✗ faltan ' + fmt(-c.margen, 2)}`;
  return <>
    <tr><td colSpan={3} style={{ ...cell, fontSize: 13, fontWeight: 700, background: sel ? (sel.cumple ? '#c9f0c9' : '#ffc9c9') : '#fff', color: sel ? (sel.cumple ? '#116611' : '#b00020') : '#111' }}>
      {!sel ? '' : sel.cumple ? `El codo de ${alfa}° CUMPLE (sobran ${fmt(sel.margen, 2)} mm de recorrido horizontal).`
        : sel.motivo === 'solo-x' ? `El codo de ${alfa}° NO CUMPLE: moviendo solo X no hay solución (necesita ${fmt(sel.Lh, 2)} mm en horizontal y |ΔY| es mayor).`
        : `El codo de ${alfa}° NO CUMPLE: no hay espacio, faltan ${fmt(-sel.margen, 2)} mm de recorrido horizontal.`}
      {sel && !sel.cumple && (e!.minimoQueCumple != null ? ` Se podría hacer con un codo de ${e!.minimoQueCumple}°.` : (extra ? ' Moviendo solo X ningún codo estándar lo resuelve: usa la tabla «ALINEACIÓN P1–P2», que mueve P1 en X e Y.' : ' Ningún codo estándar lo resuelve con estas condiciones.'))}
    </td></tr>
    {e && <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>Codos disponibles: {e.codos.map(txt).join(' · ')}{extra}</td></tr>}
  </>;
}

function AlineacionP1P2() {
  const [p, setP] = usePS<Record<string, string>>('m8a.' + 'p', {}); const [ang, setAng] = usePS('m8a.' + 'ang', '-45'), [tol, setTol] = usePS('m8a.' + 'tol', '0,001'), [alfa, setAlfa] = usePS('m8a.' + 'alfa', '15');
  const [estado, setEstado] = useState(''); const [vista, setVista] = useState<string | null>(null); const [ocr, setOcr] = useState<string[]>([]);
  const leer = async (f: File) => {
    setVista(URL.createObjectURL(f));
    const { coords, mensaje } = await leerCoords(f, setEstado);
    if (Object.keys(coords).length) { setP(o => ({ ...o, ...coords })); setOcr(Object.keys(coords)); }
    setEstado(mensaje);
  };
  const ks = ['x1', 'y1', 'z1', 'x2', 'y2', 'z2'], v = ks.map(k => parseNum(p[k] ?? '')), th = parseNum(ang), tl = parseNum(tol) ?? 1;
  const r = v.every(x => x != null) && th != null ? alineacionP1P2({ x: v[0]!, y: v[1]!, z: v[2]! }, { x: v[3]!, y: v[4]!, z: v[5]! }, th) : null;
  const ok = r ? Math.abs(r.lateral) <= tl : false;
  const al = +alfa, c = r && th != null ? codoP1P2({ x: v[0]!, y: v[1]!, z: v[2]! }, { x: v[3]!, y: v[4]!, z: v[5]! }, th, al) : null;
  const rd = (x: number) => Math.round(x * 1000) / 1000;
  const q = r && c ? { x: rd(v[0]! + c.p1X), y: rd(v[1]! + c.p1Y) } : null;
  const elong = q && r && th != null ? ((q.x - v[0]!) * Math.cos(th * Math.PI / 180) + (q.y - v[1]!) * Math.sin(th * Math.PI / 180)) * (r.longitudal >= 0 ? 1 : -1) : null;
  const res = q && r ? alineacionP1P2({ x: q.x, y: q.y, z: v[2]! }, { x: v[3]!, y: v[4]!, z: v[5]! }, th!) : null;
  const okInc = r ? Math.abs(r.inclinacion - al) <= 0.1 : false;
  const est = r ? evaluarCodos(Math.abs(r.longitudal), r.dZ) : null;
  return (
    <Card style={{ padding: 0, overflow: 'hidden', width: 560, maxWidth: '100%' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>ALINEACIÓN P1–P2 PERPENDICULAR A LA CARA</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: 0 }}><Suspense fallback={<div style={{ padding: 16, color: '#111' }}>Cargando vista 3D…</div>}>
            <Vista3DAlin d={{ ...(r ? { x1: v[0]!, y1: v[1]!, z1: v[2]!, x2: v[3]!, y2: v[4]!, z2: v[5]! } : { x1: 57586.27, y1: 3764.7, z1: 30516.17, x2: 57858.98, y2: 3492.01, z2: 30593.83 }), theta: th ?? -45, q1: q }} /></Suspense>
            {!r && <div style={{ fontSize: 11, color: '#555', padding: '2px 8px 6px' }}>Ejemplo con los datos de la foto; rellena X1…Z2 para usar los tuyos.</div>}
          </td></tr>
          <tr><td colSpan={3} style={{ background: '#fff', padding: '4px 8px 8px' }}>
            <div tabIndex={0} onPaste={e => { const f = [...e.clipboardData.files].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); e.stopPropagation(); leer(f); } }}
              onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/')); if (f) leer(f); }}
              style={{ border: '2px dashed #8a8a8a', borderRadius: 6, padding: 8, textAlign: 'center', color: '#333', fontSize: 12, background: '#fafafa' }}>
              {vista ? <img src={vista} alt="Coordenadas pegadas" style={{ maxWidth: '100%', maxHeight: 200, display: 'block', margin: '0 auto 6px' }} /> : null}
              Haz clic aquí y pega (Ctrl+V) la imagen con las coordenadas de P1 y P2, o arrástrala · <label style={{ textDecoration: 'underline', cursor: 'pointer' }}>elegir archivo<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) leer(f); e.target.value = ''; }} /></label>
              {estado && <div style={{ marginTop: 4, color: '#111', fontWeight: 600 }}>{estado}</div>}
            </div></td></tr>
          {ks.map(k => <Row key={k} label={k[0].toUpperCase() + k[1] + (k[0] === 'z' ? ' (cota)' : '')} color={C.in} unit="mm"><input value={p[k] ?? ''} onChange={e => { setOcr(o => o.filter(x => x !== k)); setP(o => ({ ...o, [k]: e.target.value })); }} inputMode="decimal" style={ocr.includes(k) ? { ...field, outline: '2px solid #ff8c00' } : field} /></Row>)}
          <Row label="Normal a la cara de P1: ángulo en planta desde +X (antihorario)" color={C.in} unit="°"><input value={ang} onChange={e => setAng(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Codo de (inclinación P1–P2)" color={C.in} unit="°"><select value={alfa} onChange={e => setAlfa(e.target.value)} style={field}>{CODOS_ESPECIALES.map(a => <option key={a} value={a} style={{ color: '#111' }}>{a}</option>)}</select></Row>
          <Row label="Tolerancia de alineación" color={C.in} unit="mm"><input value={tol} onChange={e => setTol(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="ΔX = X2 − X1" color={C.mid} unit="mm">{r ? fmt(r.dX) : ''}</Row>
          <Row label="ΔY = Y2 − Y1" color={C.mid} unit="mm">{r ? fmt(r.dY) : ''}</Row>
          <Row label="ΔZ = Z2 − Z1" color={C.mid} unit="mm">{r ? fmt(r.dZ) : ''}</Row>
          <Row label="D (distancia 3D)" color={C.mid} unit="mm">{r ? fmt(r.D) : ''}</Row>
          <Row label="Ángulo de P1→P2 en planta" color={C.mid} unit="°">{r ? fmt(r.anguloP1P2, 3) : ''}</Row>
          <Row label="Distancia a lo largo de la normal" color={C.mid} unit="mm">{r ? fmt(r.longitudal) : ''}</Row>
          <Row label="Desviación lateral de P2 respecto a la recta" color={C.calc} unit="mm" bold>{r ? <span style={{ color: ok ? undefined : '#b00020' }}>{fmt(r.lateral, 3)}</span> : ''}</Row>
          <Row label="Solo alinear en planta: mover P1 en X" color={C.calc} unit="mm" bold>{r ? fmt(r.moverX, 3) : ''}</Row>
          <Row label="Solo alinear en planta: mover P1 en Y" color={C.calc} unit="mm" bold>{r ? fmt(r.moverY, 3) : ''}</Row>
          <Row label="Inclinación actual de P1–P2 (por ΔZ)" color={C.mid} unit="°"><span style={{ color: okInc ? undefined : '#b00020' }}>{r ? fmt(r.inclinacion, 2) : ''}</span></Row>
          <Row label="Distancia horizontal necesaria = ΔZ / tan α" color={C.mid} unit="mm">{c ? fmt(c.Lh) : ''}</Row>
          <Row label="Longitud del codo P1–P2 = ΔZ / sen α" color={C.mid} unit="mm">{c ? fmt(c.Lcodo) : ''}</Row>
          <Row label="Sobra (+) / falta (−) de distancia horizontal" color={C.mid} unit="mm">{c ? fmt(c.sobra) : ''}</Row>
          <FilasCodos e={est} alfa={al} />
          <tr style={{ background: '#fff' }}><td colSpan={3} style={{ ...cell, fontWeight: 700 }}>A) Mover P1 (X, Y) para que P2 quede en la recta y a α°</td></tr>
          <Row label="Mover P1 en X" color={C.calc} unit="mm" bold>{c ? fmt(c.p1X, 3) : ''}</Row>
          <Row label="Mover P1 en Y" color={C.calc} unit="mm" bold>{c ? fmt(c.p1Y, 3) : ''}</Row>
          <Row label="P1 corregido: X (redondeado a 0,001)" color={C.calc} unit="mm" bold>{q ? fmt(q.x, 3) : ''}</Row>
          <Row label="P1 corregido: Y (redondeado a 0,001)" color={C.calc} unit="mm" bold>{q ? fmt(q.y, 3) : ''}</Row>
          <Row label="Alargamiento de ducto antes de P1" color={C.calc} unit="mm" bold>{elong != null ? fmt(elong, 3) : ''}</Row>
          <Row label="Alargar conducto hasta P2" color={C.calc} unit="mm" bold>{q && r ? fmt(Math.hypot(v[3]! - q.x, v[4]! - q.y, v[5]! - v[2]!), 3) : ''}</Row>
          <Row label="Desviación lateral residual con P1 corregido" color={C.mid} unit="mm">{res ? fmt(res.lateral, 4) : ''}</Row>
          <Row label="Inclinación resultante P1 corregido–P2" color={C.mid} unit="°">{res ? fmt(res.inclinacion, 4) : ''}</Row>
          <tr style={{ background: '#fff' }}><td colSpan={3} style={{ ...cell, fontWeight: 700 }}>B) Mover P2 (X, Y), dejando P1 fijo</td></tr>
          <Row label="Mover P2 en X" color={C.calc} unit="mm" bold>{c ? fmt(c.p2X, 3) : ''}</Row>
          <Row label="Mover P2 en Y" color={C.calc} unit="mm" bold>{c ? fmt(c.p2Y, 3) : ''}</Row>
          <tr style={{ background: '#fff' }}><td colSpan={3} style={{ ...cell, fontWeight: 700 }}>C) Sin mover X, Y: cambiar la cota</td></tr>
          <Row label="ΔZ necesario = avance · tan α" color={C.calc} unit="mm" bold>{c ? fmt(c.dZnecesario) : ''}</Row>
          <Row label="Cambio de cota de P2 (+ sube / − baja)" color={C.calc} unit="mm" bold>{c ? fmt(c.ajusteZ) : ''}</Row>
          {r && <tr><td colSpan={3} style={{ ...cell, fontSize: 12, fontWeight: 700, color: ok ? '#116611' : '#b00020' }}>{ok ? `En planta P2 queda sobre la recta (desviación ${fmt(Math.abs(r.lateral), 3)} mm ≤ ${fmt(tl, 3)} mm).` : `En planta NO coinciden: mover P1 los valores indicados.`}{okInc ? ` La inclinación es de ${fmt(al, 0)}°.` : ` La inclinación actual (${fmt(r.inclinacion)}°) no es la del codo (${fmt(al, 0)}°): usar A, B o C.`}</td></tr>}
        </tbody>
      </table>
    </Card>
  );
}

function CodoEjeX() {
  const [p, setP] = usePS<Record<string, string>>('m8c.' + 'p', {}); const [alfa, setAlfa] = usePS('m8c.' + 'alfa', '15');
  const [estado, setEstado] = useState(''); const [vista, setVista] = useState<string | null>(null); const [ocr, setOcr] = useState<string[]>([]);
  const leer = async (f: File) => {
    setVista(URL.createObjectURL(f));
    const { coords, mensaje } = await leerCoords(f, setEstado);
    if (Object.keys(coords).length) { setP(o => ({ ...o, ...coords })); setOcr(Object.keys(coords)); }
    setEstado(mensaje);
  };
  const ks = ['x1', 'y1', 'z1', 'x2', 'y2', 'z2'], v = ks.map(k => parseNum(p[k] ?? ''));
  const c = v.every(x => x != null) ? codoEjeX({ x: v[0]!, y: v[1]!, z: v[2]! }, { x: v[3]!, y: v[4]!, z: v[5]! }, +alfa) : null;
  const okInc = c ? Math.abs(c.inclinacion - +alfa) <= 0.01 : false;
  const est = c ? evaluarCodos(Math.hypot(c.dX, c.dY), c.dZ, Math.abs(c.dY)) : null;
  return (
    <Card style={{ padding: 0, overflow: 'hidden', width: 560, maxWidth: '100%' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODO CON P2 FIJO: MOVER P1 EN EJE X</th></tr></thead>
        <tbody>
          <tr><td colSpan={3} style={{ background: '#fff', padding: '4px 8px 8px' }}>
            <div tabIndex={0} onPaste={e => { const f = [...e.clipboardData.files].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); e.stopPropagation(); leer(f); } }}
              onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/')); if (f) leer(f); }}
              style={{ border: '2px dashed #8a8a8a', borderRadius: 6, padding: 8, textAlign: 'center', color: '#333', fontSize: 12, background: '#fafafa' }}>
              {vista ? <img src={vista} alt="Coordenadas pegadas" style={{ maxWidth: '100%', maxHeight: 200, display: 'block', margin: '0 auto 6px' }} /> : null}
              Haz clic aquí y pega (Ctrl+V) la imagen con las coordenadas de P1 y P2, o arrástrala · <label style={{ textDecoration: 'underline', cursor: 'pointer' }}>elegir archivo<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) leer(f); e.target.value = ''; }} /></label>
              {estado && <div style={{ marginTop: 4, color: '#111', fontWeight: 600 }}>{estado}</div>}
            </div></td></tr>
          {ks.map(k => <Row key={k} label={k[0].toUpperCase() + k[1] + (k[0] === 'z' ? ' (cota)' : '')} color={C.in} unit="mm"><input value={p[k] ?? ''} onChange={e => { setOcr(o => o.filter(x => x !== k)); setP(o => ({ ...o, [k]: e.target.value })); }} inputMode="decimal" style={ocr.includes(k) ? { ...field, outline: '2px solid #ff8c00' } : field} /></Row>)}
          <Row label="Codo de (inclinación P1–P2)" color={C.in} unit="°"><select value={alfa} onChange={e => setAlfa(e.target.value)} style={field}>{CODOS_ESPECIALES.map(a => <option key={a} value={a} style={{ color: '#111' }}>{a}</option>)}</select></Row>
          <Row label="DX = X2 − X1" color={C.mid} unit="mm">{c ? fmt(c.dX) : ''}</Row>
          <Row label="DY = Y2 − Y1" color={C.mid} unit="mm">{c ? fmt(c.dY) : ''}</Row>
          <Row label="DZ = Z2 − Z1" color={C.mid} unit="mm">{c ? fmt(c.dZ) : ''}</Row>
          <Row label="D (distancia a lo largo de la recta P1–P2)" color={C.mid} unit="mm">{c ? fmt(c.D) : ''}</Row>
          <Row label="Inclinación actual de P1–P2" color={C.mid} unit="°"><span style={{ color: okInc ? undefined : '#b00020' }}>{c ? fmt(c.inclinacion, 3) : ''}</span></Row>
          <Row label="Distancia horizontal necesaria = DZ / tan α" color={C.mid} unit="mm">{c ? fmt(c.Lh, 3) : ''}</Row>
          <FilasCodos e={est} alfa={+alfa} extra=" (mm de recorrido horizontal)" />
          <Row label="Mover P1 en X (+ hacia +X / − hacia −X)" color={C.calc} unit="mm" bold>{c?.valido ? fmt(c.moverX, 3) : ''}</Row>
          <Row label="P1 corregido: X" color={C.calc} unit="mm" bold>{c?.valido ? fmt(c.x1, 3) : ''}</Row>
          <Row label="Alargamiento de ducto antes de P1" color={C.calc} unit="mm" bold>{c?.valido ? fmt(c.alargar, 3) : ''}</Row>
          <Row label="Alargar conducto hasta P2 (D nuevo)" color={C.calc} unit="mm" bold>{c?.valido ? fmt(c.Dnuevo, 3) : ''}</Row>
          {c && !c.valido && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 12 }}>|DY| es mayor que la distancia horizontal necesaria: con este codo no hay solución moviendo solo X.</td></tr>}
        </tbody>
      </table>
    </Card>
  );
}

export function Module8() {
  const [dz, setDz] = usePS('m8d.' + 'dz', ''); const [codo, setCodo] = usePS('m8d.' + 'codo', '');
  const dx = codo ? deltaX(parseNum(dz) ?? NaN, +codo) : null;
  const [p, setP] = usePS<Record<string, string>>('m8d.' + 'p', {});
  const set = (k: string) => (e: any) => { setOcrKeys(o => o.filter(x => x !== k)); setP(o => ({ ...o, [k]: e.target.value })); };
  const [ocrKeys, setOcrKeys] = useState<string[]>([]); const [estado, setEstado] = useState(''); const [vista, setVista] = useState<string | null>(null);
  const leer = async (f: File) => {
    setVista(URL.createObjectURL(f));
    const { coords, mensaje } = await leerCoords(f, setEstado);
    if (Object.keys(coords).length) { setP(o => ({ ...o, ...coords })); setOcrKeys(Object.keys(coords)); }
    setEstado(mensaje);
  };
  const leerRef = useRef(leer); leerRef.current = leer;
  useEffect(() => {
    const h = (e: ClipboardEvent) => { const f = [...(e.clipboardData?.files ?? [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); leerRef.current(f); } };
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h);
  }, []);
  const ks = ['x1', 'y1', 'z1', 'x2', 'y2', 'z2'], vals = ks.map(k => parseNum(p[k] ?? ''));
  const ok = vals.every(v => v != null);
  const ejemplo = { x1: 57498.01, y1: 3852.99, z1: 30505, x2: 58198.39, y2: 3382.51, z2: 30605 };
  const [v3d, setV3d] = useState(false);
  const [a1, setA1] = usePS('m8d.' + 'a1', '45'), [a2, setA2] = usePS('m8d.' + 'a2', '45');
  const r = ok ? trianguloB({ x: vals[0]!, y: vals[1]!, z: vals[2]! }, { x: vals[3]!, y: vals[4]!, z: vals[5]! }, +a1) : null;
  const sel = (v: string, f: (x: string) => void) => <select value={v} onChange={e => f(e.target.value)} style={field}>{CODOS_ESPECIALES.map(a => <option key={a} value={a} style={{ color: '#111' }}>{a}</option>)}</select>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Card><Title3>Cálculos especiales</Title3>
        <Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo intermedio · amarillo: resultado. Decimales con punto o coma.</Text></Card>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
      <Card style={{ padding: 0, overflow: 'hidden', maxWidth: 460 }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
          <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CODO PARA SALVAR DESNIVEL</th></tr></thead>
          <tbody>
            <Row label="ΔZ" color={C.in} unit="mm"><input value={dz} onChange={e => setDz(e.target.value)} inputMode="decimal" style={field} /></Row>
            <Row label="Codo de" color={C.in} unit="°"><select value={codo} onChange={e => setCodo(e.target.value)} style={field}>
              <option value="" style={{ color: '#111' }}></option>{CODOS_ESPECIALES.map(a => <option key={a} value={a} style={{ color: '#111' }}>{a}</option>)}</select></Row>
            <Row label="ΔX" color={C.calc} unit="mm" bold>{dx != null ? fmt(dx) : ''}</Row>
          </tbody>
        </table>
      </Card>
      <Card style={{ padding: 0, overflow: 'hidden', width: 560, maxWidth: '100%' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
          <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>CÁLCULO DISTANCIA B</th></tr></thead>
          <tbody>
            <tr><td colSpan={3} style={{ background: '#fff', padding: '4px 8px', color: '#111', fontSize: 13 }}>
              <label style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={v3d} onChange={e => setV3d(e.target.checked)} /> Vista 3D interactiva (desactivado: esquema)</label>
            </td></tr>
            {v3d ? (<tr><td colSpan={3} style={{ background: '#fff', padding: 0 }}><Suspense fallback={<div style={{ padding: 16, color: '#111' }}>Cargando vista 3D…</div>}><Vista3D d={{ ...(ok ? { x1: vals[0]!, y1: vals[1]!, z1: vals[2]!, x2: vals[3]!, y2: vals[4]!, z2: vals[5]! } : ejemplo), beta: +a1 }} /></Suspense>
              {!ok && <div style={{ fontSize: 11, color: '#555', padding: '2px 8px 6px' }}>Ejemplo con los datos de la foto de Foran; rellena X1…Z2 para usar los tuyos.</div>}
            </td></tr>) : (<tr><td colSpan={3} style={{ background: '#fff', padding: 8, textAlign: 'center' }}><img src="./img/calculo-distancia-b.png" alt="Esquema P1, P2, P3, A, B, β y γ" style={{ width: '100%', height: 'auto', display: 'block' }} /></td></tr>)}
            <tr><td colSpan={3} style={{ background: '#fff', padding: '4px 8px 8px' }}>
              <div tabIndex={0} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/')); if (f) leer(f); }}
                style={{ border: '2px dashed #8a8a8a', borderRadius: 6, padding: 8, textAlign: 'center', color: '#333', fontSize: 12, background: '#fafafa' }}>
                {vista ? <img src={vista} alt="Coordenadas pegadas" style={{ maxWidth: '100%', maxHeight: 160, display: 'block', margin: '0 auto 6px' }} /> : null}
                Pega aquí (Ctrl+V) la imagen con las coordenadas de P1 y P2, o arrástrala · <label style={{ textDecoration: 'underline', cursor: 'pointer' }}>elegir archivo<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) leer(f); e.target.value = ''; }} /></label>
                {estado && <div style={{ marginTop: 4, color: '#111', fontWeight: 600 }}>{estado}</div>}
              </div></td></tr>
            {['x1', 'y1', 'z1', 'x2', 'y2', 'z2'].map(k => <Row key={k} label={k[0].toUpperCase() + k[1] + (k[0] === 'z' ? ' (cota)' : '')} color={C.in} unit="mm"><input value={p[k] ?? ''} onChange={set(k)} inputMode="decimal" style={ocrKeys.includes(k) ? { ...field, outline: '2px solid #ff8c00' } : field} /></Row>)}
            <Row label="β" color={C.in} unit="°">{sel(a1, setA1)}</Row>
            <Row label="γ" color={C.in} unit="°">{sel(a2, setA2)}</Row>
            <Row label="ΔX = |X2 − X1|" color={C.mid} unit="mm">{r ? fmt(r.dX) : ''}</Row>
            <Row label="ΔY = |Y2 − Y1|" color={C.mid} unit="mm">{r ? fmt(r.dY) : ''}</Row>
            <Row label="ΔZ = Z2 − Z1" color={C.mid} unit="mm">{r ? fmt(r.dZ) : ''}</Row>
            <Row label="A (P1–P2 en planta)" color={C.mid} unit="mm">{r ? fmt(r.A) : ''}</Row>
            <Row label="Longitud P1–P3 (ΔY / sen β)" color={C.mid} unit="mm">{r ? fmt(r.longitud) : ''}</Row>
            <Row label="Proyección P1–P3 en X (ΔY / tan β)" color={C.mid} unit="mm">{r ? fmt(r.proyeccion) : ''}</Row>
            <Row label="Distancia B" color={C.calc} unit="mm" bold>{r ? <span style={{ color: r.B < 0 ? '#b00020' : undefined }}>{fmt(r.B)}</span> : ''}</Row>
            {r && r.B < 0 && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontSize: 12 }}>β demasiado pequeño: P3 queda más allá de P2 (B negativo).</td></tr>}
          </tbody>
        </table>
      </Card>
      <AlineacionP1P2 />
      <CodoEjeX />
      </div>
    </div>
  );
}
