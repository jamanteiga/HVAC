import { useEffect, useRef, useState } from 'react';
import { Button } from '@fluentui/react-components';
import { ESPIRO_DIAMETROS, espesorEspiro } from '../engine/components';

/** Relación máxima entre el lado mayor y el menor de un ducto rectangular. */
export const ASPECTO_MAX = 3.5;
/** Espesores de chapa disponibles para conducto rectangular (mm). */
export const ESPESORES_RECT = ['0.5', '0.8', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8'];
const inp = { width: 70 } as const, fila_ = { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', margin: '4px 0' } as const;
type Tipo = 'Circular' | 'Circular-espiro' | 'Rectangular';
const num = (s: string) => Number(String(s).replace(',', '.')) || 0, r1 = (x: number) => Math.round(x * 10) / 10, r2 = (x: number) => Math.round(x * 100) / 100;

/** Ventana de cálculo: dimensiona la sección de un ducto para un caudal (m³/h) y una velocidad (m/s) dadas. */
export interface DatosFila { clave: string; texto: string; forma: string | undefined; q: number | null; v: number | null; d: number | null; a: number | null; h: number | null }
export function Calculo3dPanel({ fila }: { fila?: DatosFila | null } = {}) {
  const [tipo, setTipo] = useState<Tipo>('Circular'), [esp, setEsp] = useState('1'), [v, setV] = useState('7'), [q, setQ] = useState('3000');
  const [dia, setDia] = useState('300'), [dEsp, setDEsp] = useState(String(ESPIRO_DIAMETROS[0])), [an, setAn] = useState('600'), [al, setAl] = useState('300'), [fijo, setFijo] = useState<'alto' | 'ancho' | 'ambos' | 'ninguno'>('ninguno');
  const [res, setRes] = useState<string[]>([]), [tomada, setTomada] = useState('');
  const toma = (f: DatosFila) => {
    const rect = f.forma === 'Rectangular' || f.forma === 'Oval' || (!f.forma && f.d == null && f.a != null), esp = f.forma === 'Circular-espiro', t: Tipo = rect ? 'Rectangular' : esp ? 'Circular-espiro' : 'Circular';
    setTipo(t); setRes([]); if (f.q != null) setQ(String(f.q)); if (f.v != null) setV(String(f.v));
    if (t === 'Rectangular') { if (f.a != null) setAn(String(f.a)); if (f.h != null) setAl(String(f.h)); if (!ESPESORES_RECT.includes(esp0)) setEsp('1'); }
    else if (f.d != null) { setDia(String(f.d)); if (ESPIRO_DIAMETROS.includes(f.d)) setDEsp(String(f.d)); }
    setTomada(f.texto);
  };
  const esp0 = esp;
  useEffect(() => { if (fila) toma(fila); }, [fila?.clave]); // eslint-disable-line react-hooks/exhaustive-deps
  const kgm = (perim: number, e = num(esp)) => r2(perim / 1000 * (e / 1000) * 7850);
  const calcula = () => {
    const V = num(v), Q = num(q) / 3600; if (V <= 0 || Q <= 0) { setRes(['Indica velocidad y caudal mayores que 0.']); return; }
    const A = Q / V * 1e6, out: string[] = [], vel = (area: number) => r2(Q / (area / 1e6));
    out.push(`Sección necesaria: ${Math.round(A)} mm² (${r2(Q / V)} m²) para ${num(q)} m³/h a ${V} m/s.`);
    if (tipo === 'Rectangular') {
      const a0 = num(an), h0 = num(al); let a = a0, h = h0;
      if (fijo === 'ambos') { setRes(['Marca solo uno de los dos: alto o ancho invariable.']); return; }
      if (fijo === 'alto') { if (h0 <= 0) { setRes(['Indica el alto.']); return; } a = Math.ceil(A / h0 / 10) * 10; }
      else if (fijo === 'ancho') { if (a0 <= 0) { setRes(['Indica el ancho.']); return; } h = Math.ceil(A / a0 / 10) * 10; }
      else { if (a0 <= 0 || h0 <= 0) { setRes(['Indica ancho y alto.']); return; } const k = Math.sqrt(A / (a0 * h0)); a = Math.ceil(a0 * k / 10) * 10; h = Math.ceil(h0 * k / 10) * 10; out.push('Sin medida fija: se escalan ancho y alto manteniendo la proporción.');
        if (Math.max(a, h) / Math.min(a, h) > ASPECTO_MAX + 1e-9) { const mn = Math.ceil(Math.sqrt(A / ASPECTO_MAX) / 10) * 10, mx = Math.ceil(A / mn / 10) * 10; if (a >= h) { h = mn; a = mx; } else { a = mn; h = mx; } out.push(`Se ajusta a la relación máxima ${ASPECTO_MAX}:1.`); } }
      const asp = Math.max(a, h) / Math.min(a, h);
      if (asp > ASPECTO_MAX + 1e-9) {
        const mn = Math.ceil(Math.sqrt(A / ASPECTO_MAX) / 10) * 10, mx = Math.ceil(A / mn / 10) * 10;
        out.push(`⚠ ${a} × ${h} supera la relación máxima ${ASPECTO_MAX}:1 (sale ${r1(asp)}:1).`);
        if (fijo === 'alto' || fijo === 'ancho') { const fx = fijo === 'alto' ? 'alto' : 'ancho', v0 = fijo === 'alto' ? h0 : a0; out.push(`Con ${fx} fijo ${v0} mm no se puede cumplir: sube el ${fx} a ${Math.max(mn, v0)} mm como mínimo (o mantén ${fx} y reparte el caudal en dos ductos).`); out.push(`Alternativa dentro del límite: ${Math.max(mx, mn)} × ${Math.min(mx, mn)} mm.`); }
        else { out.push(`Alternativa dentro del límite: ${Math.max(mx, mn)} × ${Math.min(mx, mn)} mm.`); }
      }
      out.push(`Ducto rectangular: ancho ${a} mm × alto ${h} mm (relación ${r1(Math.max(a, h) / Math.min(a, h))}:1), velocidad real ${vel(a * h)} m/s.`);
      out.push(`Chapa ${num(esp)} mm: ${kgm(2 * (a + h))} kg por metro.`);
      const alts: string[] = []; for (let hh = 100; hh <= 1500 && alts.length < 8; hh += hh < 500 ? 50 : 100) { const aa = Math.ceil(A / hh / 10) * 10; if (aa >= hh && aa / hh <= ASPECTO_MAX + 1e-9) alts.push(`${aa}×${hh}`); }
      if (alts.length) out.push(`Otras combinaciones ancho×alto: ${alts.join(' · ')}.`);
    } else {
      const dEx = Math.sqrt(4 * A / Math.PI);
      if (tipo === 'Circular') { const d = Math.ceil(dEx / 5) * 5; out.push(`Ø exacto ${r1(dEx)} mm → Ø ${d} mm (múltiplo de 5), velocidad real ${vel(Math.PI * d * d / 4)} m/s.`); out.push(`Chapa ${num(esp)} mm: ${kgm(Math.PI * d)} kg por metro.`); out.push(`Con el Ø actual ${num(dia)} mm: ${vel(Math.PI * num(dia) ** 2 / 4)} m/s.`); }
      else {
        const ok = ESPIRO_DIAMETROS.filter(d => d >= dEx - 1e-9), menor = [...ESPIRO_DIAMETROS].filter(d => d < dEx).pop(), d = ok[0];
        out.push(d ? `Espirotubo: Ø ${d} mm es la menor medida disponible que no supera ${V} m/s (real ${vel(Math.PI * d * d / 4)} m/s).` : `Ninguna medida disponible llega: se necesita Ø ${Math.ceil(dEx)} mm.`);
        if (menor) out.push(`La anterior, Ø ${menor} mm, daría ${vel(Math.PI * menor * menor / 4)} m/s (supera).`);
        out.push(`Con el Ø elegido ${dEsp} mm: ${vel(Math.PI * num(dEsp) ** 2 / 4)} m/s.`);
        if (d) out.push(`Chapa ${espesorEspiro(d)} mm: ${kgm(Math.PI * d, espesorEspiro(d))} kg por metro.`);
      }
      out.push(`Ø exacto para ${V} m/s: ${r1(dEx)} mm.`);
    }
    setRes(out);
  };
  return <div style={{ fontSize: 12 }}>
    {fila !== undefined && <div style={fila_}><Button size="small" data-testid="calc-tomar" disabled={!fila} onClick={() => fila && toma(fila)}>Tomar de la fila seleccionada</Button><span data-testid="calc-tomada" style={{ opacity: 0.75 }}>{fila ? (tomada || fila.texto) : 'Selecciona una fila.'}</span></div>}
    <div style={fila_}>Tipo de conducto <select data-testid="calc-tipo" value={tipo} onChange={e => { const t = e.target.value as Tipo; setTipo(t); setRes([]); if (t === 'Rectangular' && !ESPESORES_RECT.includes(esp)) setEsp('1'); }}><option value="Circular">Circular</option><option value="Circular-espiro">Espirotubo</option><option value="Rectangular">Rectangular</option></select>
      {tipo === 'Circular-espiro' ? <span data-testid="calc-esp-espiro">Espesor: {espesorEspiro(num(dEsp))} mm</span> : <>Espesor chapa (mm) {tipo === 'Rectangular' ? <select data-testid="calc-esp" value={esp} onChange={e => setEsp(e.target.value)}>{ESPESORES_RECT.map(n => <option key={n} value={n}>{n}</option>)}</select> : <input data-testid="calc-esp" style={inp} value={esp} onChange={e => setEsp(e.target.value)} />}</>}</div>
    <div style={fila_}>Velocidad (m/s) <input data-testid="calc-v" style={inp} value={v} onChange={e => setV(e.target.value)} /> Caudal (m³/h) <input data-testid="calc-q" style={inp} value={q} onChange={e => setQ(e.target.value)} /></div>
    {tipo === 'Circular' && <div style={fila_}>Ø actual (mm) <input data-testid="calc-dia" style={inp} value={dia} onChange={e => setDia(e.target.value)} /></div>}
    {tipo === 'Circular-espiro' && <div style={fila_}>Ø interior Di actual (mm) <select data-testid="calc-desp" value={dEsp} onChange={e => setDEsp(e.target.value)}>{ESPIRO_DIAMETROS.map(n => <option key={n} value={n}>{n}</option>)}</select></div>}
    {tipo === 'Rectangular' && <>
      <div style={fila_}>Ancho nominal (mm) <input data-testid="calc-an" style={inp} value={an} onChange={e => setAn(e.target.value)} /> Alto nominal (mm) <input data-testid="calc-al" style={inp} value={al} onChange={e => setAl(e.target.value)} /></div>
      <div style={fila_}><label><input type="checkbox" data-testid="calc-fal" checked={fijo === 'alto' || fijo === 'ambos'} onChange={e => setFijo(e.target.checked ? (fijo === 'ancho' ? 'ambos' : 'alto') : (fijo === 'ambos' ? 'ancho' : 'ninguno'))} /> Mantener el alto invariable</label>
        <label><input type="checkbox" data-testid="calc-fan" checked={fijo === 'ancho' || fijo === 'ambos'} onChange={e => setFijo(e.target.checked ? (fijo === 'alto' ? 'ambos' : 'ancho') : (fijo === 'ambos' ? 'alto' : 'ninguno'))} /> Mantener el ancho invariable</label></div></>}
    <div style={fila_}><Button size="small" appearance="primary" data-testid="calc-ok" onClick={calcula}>Calcular</Button></div>
    {res.map((t, i) => <div key={i} data-testid={`calc-res-${i}`} style={{ margin: '3px 0', fontWeight: i === 1 ? 700 : 400, color: t.startsWith('⚠') ? '#b45309' : undefined }}>{t}</div>)}
    <div style={{ opacity: 0.65, marginTop: 6 }}>Las medidas se redondean hacia arriba para no superar la velocidad indicada (rectangular a 10 mm, circular a 5 mm, espirotubo a las medidas disponibles). Peso de chapa con acero 7850 kg/m³.</div>
  </div>;
}

/** Ventana flotante y movible (arrastrando la barra de título) con la calculadora; no bloquea la pestaña. */
export function CalculoFlotante({ onClose, fila }: { onClose: () => void; fila: DatosFila | null }) {
  const [pos, setPos] = useState({ x: Math.max(20, window.innerWidth / 2 - 235), y: 90 }), arr = useRef<{ dx: number; dy: number } | null>(null);
  return <div data-testid="calc-flotante" style={{ position: 'fixed', left: pos.x, top: pos.y, width: 470, zIndex: 1000, background: 'var(--colorNeutralBackground1, #fff)', border: '1px solid #888', borderRadius: 6, boxShadow: '0 6px 24px rgba(0,0,0,.35)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'var(--colorBrandBackground, #0f6cbd)', color: '#fff', borderRadius: '6px 6px 0 0', cursor: 'move', userSelect: 'none', touchAction: 'none' }}
      title="Arrastra para mover la ventana"
      onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); arr.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }; }}
      onPointerMove={e => { if (arr.current) setPos({ x: Math.min(window.innerWidth - 80, Math.max(-380, e.clientX - arr.current.dx)), y: Math.min(window.innerHeight - 40, Math.max(0, e.clientY - arr.current.dy)) }); }}
      onPointerUp={() => { arr.current = null; }}>
      <b>Cálculo rápido de sección</b><button data-testid="calc-cerrar" onClick={onClose} style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer', fontSize: 16 }}>✕</button></div>
    <div style={{ padding: 10 }}><Calculo3dPanel fila={fila} /></div></div>;
}
