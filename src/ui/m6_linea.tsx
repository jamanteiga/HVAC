import React, { useMemo } from 'react';
import { Button, Text } from '@fluentui/react-components';
import { usePS } from '../calcState';
import { useNav } from '../nav';
import { COMPONENTES, TIPOS, KINDS, disponibles, validarLinea, bomLinea, dimTxt, tipoEfectivo, parseDim, type TipoId, type KindEl, type ElLinea } from '../engine/compat';
import { escenaLinea } from '../engine/escena3d_b';
import { SECCIONES } from './seccionesM6';
import { numVista } from './numVista';
import { AsistenteConjunto } from './AsistenteConjunto';
import { C, Fila3D, cell, fmt } from './m6common';
import { exportBomExcel } from '../io/exportLazy';

const COL = { si: '#d4f4d0', parcial: '#fff3a6', no: '#f8d0d0', sinDN: '#f8d0d0' } as const;
const SIM = { si: '✓', parcial: '~', no: '✗', sinDN: '✗' } as const;
const ficha = (sub: string) => SECCIONES.find(x => x.sub === sub);
const inp: React.CSSProperties = { padding: '3px 6px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit' };

function IrFicha({ sub }: { sub: string }) {
  const ir = useNav(x => x.setModule), f = ficha(sub);
  if (!f) return null;
  return <Button size="small" appearance="subtle" onClick={() => ir(f.num)} title="Abre la ficha en el módulo 7">{`Ficha ${numVista(f.num)}`}</Button>;
}

/** Búsqueda inversa: qué componentes existen (o faltan) para un tipo de ducto y un ØDN. */
export function BusquedaDN() {
  const [tipo, setTipo] = usePS<TipoId>('m6.bdn.tipo', 'espiroAis');
  const [dnTxt, setDnTxt] = usePS<string>('m6.bdn.dn', '225');
  const t = TIPOS.find(x => x.id === tipo)!, dn = t.circ ? parseDim(dnTxt) : null, dnN = dn?.t === 'circ' ? dn.d : null;
  const lista = useMemo(() => disponibles(tipo, dnN), [tipo, dnN]);
  const n = (e: string) => lista.filter(x => x.estado === e).length;
  return (
    <div data-testid="busqueda-dn">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
        <label>Tipo de ducto <select data-testid="bdn-tipo" style={inp} value={tipo} onChange={e => setTipo(e.target.value as TipoId)}>{TIPOS.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
        {t.circ && <label>ØDN (mm) <input data-testid="bdn-dn" style={{ ...inp, width: 80, background: C.in }} value={dnTxt} onChange={e => setDnTxt(e.target.value)} inputMode="numeric" /></label>}
      </div>
      <Text size={200} style={{ display: 'block', marginBottom: 6 }}>{n('si')} existen · {n('parcial')} parciales · {n('no') + n('sinDN')} sin cobertura{dnN != null ? ` (Ø${dnN})` : ''}. Interpretación a partir de las fichas actuales; las celdas «~» y «✗» conviene verificarlas con el suministrador de los datos.</Text>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr>{['Componente', '', 'Detalle', 'Serie de ØDN', ''].map((h, i) => <th key={i} style={{ background: C.head, color: '#fff', padding: '4px 8px', textAlign: 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{lista.map(x => (
          <tr key={x.comp.id} data-testid={'bdn-' + x.comp.id} data-estado={x.estado} style={{ background: COL[x.estado] }}>
            <td style={cell}>{x.comp.nombre}</td><td style={{ ...cell, fontWeight: 700 }}>{SIM[x.estado]}</td><td style={cell}>{x.texto}</td>
            <td style={{ ...cell, fontSize: 12 }}>{x.serie ? x.serie.join(', ') : '—'}</td><td style={cell}>{x.estado !== 'no' && <IrFicha sub={x.comp.sub} />}</td>
          </tr>))}</tbody>
      </table>
    </div>
  );
}

const VACIA: ElLinea[] = [{ kind: 'ducto', dim: '200', dim2: '' }, { kind: 'brida', dim: '', dim2: '' }, { kind: 'damper', dim: '', dim2: '' }, { kind: 'brida', dim: '', dim2: '' }, { kind: 'ducto', dim: '', dim2: '' }];

/** Montaje de una línea completa: secuencia de elementos validada unión a unión, con masa y 3D. */
export function MontajeLinea() {
  const [base, setBase] = usePS<TipoId>('m6.lin.tipo', 'espiro');
  const [els, setElsRaw] = usePS<ElLinea[]>('m6.lin.els', VACIA);
  // historial para deshacer / rehacer (en esta sesión de la ficha)
  const pasado = React.useRef<ElLinea[][]>([]), futuro = React.useRef<ElLinea[][]>([]); const [, fuerza] = React.useState(0);
  const setEls = (x: ElLinea[] | ((p: ElLinea[]) => ElLinea[])) => { const nv = typeof x === 'function' ? x(els) : x; if (JSON.stringify(nv) === JSON.stringify(els)) return; pasado.current = [...pasado.current.slice(-49), els]; futuro.current = []; setElsRaw(nv); };
  const deshacer = () => { const p = pasado.current; if (!p.length) return; futuro.current = [els, ...futuro.current]; const v = p[p.length - 1]; pasado.current = p.slice(0, -1); setElsRaw(v); fuerza(n => n + 1); };
  const rehacer = () => { const f = futuro.current; if (!f.length) return; pasado.current = [...pasado.current, els]; const v = f[0]; futuro.current = f.slice(1); setElsRaw(v); fuerza(n => n + 1); };
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'SELECT') return; if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) { e.preventDefault(); rehacer(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const res = useMemo(() => validarLinea(base, els), [base, els]);
  const escena = useMemo(() => escenaLinea(res.filas.map(f => ({ kind: f.kind, entrada: f.entrada, salida: f.salida, largo: f.largo }))), [res]);
  const bom = useMemo(() => bomLinea(res.filas), [res]); const [verBom, setVerBom] = React.useState(false);
  const upd = (i: number, p: Partial<ElLinea>) => setEls(a => a.map((e, j) => (j === i ? { ...e, ...p } : e)));
  const cambio = (k: KindEl) => k === 'reduccion' || k === 'transicion';
  return (
    <div data-testid="montaje-linea">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
        <label>Tipo de ducto base <select data-testid="lin-tipo" style={inp} value={base} onChange={e => setBase(e.target.value as TipoId)}>{TIPOS.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
        <Button size="small" data-testid="lin-add" onClick={() => setEls(a => [...a, { kind: 'ducto', dim: '', dim2: '' }])}>+ Elemento</Button>
        <Button size="small" onClick={() => setEls(VACIA)}>Restablecer</Button>
        <Button size="small" data-testid="lin-undo" disabled={!pasado.current.length} title="Deshacer el último cambio de la línea (Ctrl+Z)" onClick={deshacer}>↶ Deshacer</Button>
        <Button size="small" data-testid="lin-redo" disabled={!futuro.current.length} title="Rehacer (Ctrl+Y)" onClick={rehacer}>↷ Rehacer</Button>
        <AsistenteConjunto etiqueta="Asistente…" />
        <Button size="small" data-testid="lin-bom" onClick={() => setVerBom(v => !v)}>{verBom ? 'Ocultar lista de materiales' : 'Lista de materiales'}</Button>
      </div>
      <Text size={200} style={{ display: 'block', marginBottom: 6 }}>Deja la dimensión vacía para heredar la salida del elemento anterior (Ø225 o 400×300). Reducciones y transiciones piden también la dimensión de salida.</Text>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr>{['#', 'Elemento', 'Entrada', 'Salida', 'Largo (mm)', 'Masa (kg)', 'Avisos', ''].map((h, i) => <th key={i} style={{ background: C.head, color: '#fff', padding: '4px 8px', textAlign: 'left' }}>{h}</th>)}</tr></thead>
        <tbody>
          {els.map((e, i) => { const r = res.filas[i]; return (
            <tr key={i} data-testid={'lin-fila-' + i} style={{ background: r.avisos.length ? '#fff0f0' : undefined }}>
              <td style={cell}>{i + 1}</td>
              <td style={cell}><select style={inp} value={e.kind} onChange={ev => upd(i, { kind: ev.target.value as KindEl })}>{KINDS.map(k => <option key={k.id} value={k.id}>{k.nombre}</option>)}</select></td>
              <td style={cell}><input style={{ ...inp, width: 90, background: C.in }} placeholder={dimTxt(r.entrada)} value={e.dim} onChange={ev => upd(i, { dim: ev.target.value })} /></td>
              <td style={cell}>{cambio(e.kind) ? <input style={{ ...inp, width: 90, background: C.in }} value={e.dim2} onChange={ev => upd(i, { dim2: ev.target.value })} /> : dimTxt(r.salida)}</td>
              <td style={cell}><input style={{ ...inp, width: 70 }} placeholder={String(r.largo)} value={e.largo ?? ''} onChange={ev => upd(i, { largo: ev.target.value === '' ? undefined : Number(ev.target.value.replace(',', '.')) || undefined })} /></td>
              <td style={cell}>{r.masa != null ? fmt(r.masa, 1) : '—'}</td>
              <td style={{ ...cell, color: '#b00020', fontSize: 12 }} data-testid={'lin-avisos-' + i}>{r.avisos.map((a, j) => <div key={j}>{a}</div>)}</td>
              <td style={cell}><div style={{ display: 'flex', gap: 2 }}><IrFicha sub={r.ficha} /><Button size="small" appearance="subtle" aria-label="Eliminar" onClick={() => setEls(a => a.filter((_, j) => j !== i))}>✕</Button></div></td>
            </tr>); })}
          <tr style={{ background: C.out, fontWeight: 600 }}><td style={cell} colSpan={6}>Total ({res.conMasa} de {res.filas.length} elementos con masa en tabla)</td><td style={cell} data-testid="lin-masa">{fmt(res.masaTotal, 1)}</td><td style={cell} colSpan={2} data-testid="lin-nav">{res.avisos} aviso(s)</td></tr>
          <Fila3D escena={escena} id="montajeLinea" />
        </tbody>
      </table>
      {verBom && <div data-testid="lin-bom-tabla" style={{ marginTop: 10 }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr>{['#', 'Elemento', 'Dimensión', 'Cantidad', 'Longitud total (mm)', 'Masa total (kg)'].map((h, i) => <th key={i} style={{ background: C.head, color: '#fff', padding: '4px 8px', textAlign: 'left' }}>{h}</th>)}</tr></thead>
          <tbody>{bom.map((b, i) => <tr key={i}><td style={cell}>{i + 1}</td><td style={cell}>{b.nombre}</td><td style={cell}>{b.dim}</td><td style={cell}>{b.cantidad}</td><td style={cell}>{b.longitud ?? '—'}</td><td style={cell}>{b.masa != null ? fmt(b.masa, 1) : '—'}</td></tr>)}</tbody>
        </table>
        <Button size="small" appearance="primary" style={{ marginTop: 6 }} data-testid="lin-bom-xlsx" onClick={() => void exportBomExcel('Montaje de línea', bom)}>Exportar a Excel</Button>
      </div>}
      <Text size={200} style={{ display: 'block', marginTop: 6, color: 'var(--subtle)' }}>Tipo efectivo por elemento según su sección: {[...new Set(res.filas.map(f => TIPOS.find(t => t.id === f.tipo)!.nombre))].join('; ')}.</Text>
    </div>
  );
}
void COMPONENTES; void tipoEfectivo;
