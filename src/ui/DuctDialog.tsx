import { useState } from 'react';
import { Button, Subtitle2 } from '@fluentui/react-components';
import { descendientes, esContenedor, dhDeLinea, esCirc } from '../engine/ducts';
import { ESPIRO_DIAMETROS } from '../engine/components';
import { DuctRow, ESTADOS_LINEA } from '../engine/types';

/** Editar (datos y medidas de la línea) / Modificar (de qué línea sale) una línea de la tabla de ductos. */
export function DuctDialog({ r, modo, todos, onSave, onClose, incrustado }: { r: DuctRow; modo: 'editar' | 'modificar'; todos: DuctRow[]; onSave: (p: Partial<DuctRow>) => void; onClose: () => void; /** sin fondo ni marco: se dibuja dentro de otra ventana */ incrustado?: boolean }) {
  const [v, setV] = useState<Partial<DuctRow>>({ ...r });
  const set = (k: keyof DuctRow, x: any) => setV(o => ({ ...o, [k]: x }));
  const num = (k: keyof DuctRow) => (e: any) => set(k, e.target.value === '' ? null : Number(String(e.target.value).replace(',', '.')));
  const prohibidos = new Set([r.uid, ...descendientes(todos, r.uid)]);
  const fila = (t: string, c: React.ReactNode) => <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}><span style={{ width: incrustado ? 120 : 170, fontSize: 13 }}>{t}</span>{c}</label>;
  const inp: React.CSSProperties = { flex: 1, padding: '3px 6px', fontSize: 13 };
  const env = (children: React.ReactNode) => incrustado ? <div data-testid="ficha-inc">{children}</div> : <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose}>{children}</div>;
  return env(<>
    <div onClick={e => e.stopPropagation()} style={incrustado ? { padding: 0 } : { background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, padding: 16, width: 440, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      {!incrustado && <Subtitle2>{modo === 'editar' ? 'Editar' : 'Modificar'} línea {r.codigo} {r.linea}</Subtitle2>}
      {fila('Nº línea', <input style={inp} value={v.linea ?? ''} onChange={e => { const el = e.target, pos = el.selectionStart; set('linea', el.value.toUpperCase()); requestAnimationFrame(() => { try { el.setSelectionRange(pos, pos); } catch { /* */ } }); }} />)}
      {modo === 'modificar' && fila('Sale de', <select style={inp} value={v.padre ?? ''} onChange={e => set('padre', e.target.value || null)}>
        <option value="">— principal —</option>
        {todos.filter(x => !prohibidos.has(x.uid)).map(x => <option key={x.uid} value={x.uid}>{x.codigo} {x.linea}</option>)}</select>)}
      {modo === 'editar' && <>
        {fila('Bloque', <input style={inp} value={v.bloque ?? ''} onChange={e => set('bloque', e.target.value)} />)}
        {fila('Sistema', <input style={inp} type="number" value={v.sistema ?? ''} onChange={num('sistema')} />)}
        {fila('Tipo conducto', <select style={inp} value={v.forma ?? 'Circular'} onChange={e => setV(o => ({ ...o, forma: e.target.value as any, ...(e.target.value.startsWith('Circular') ? { fAlto: null, fAncho: null } : { fDiam: null }) }))}>{['Circular', 'Circular-espiro', 'Rectangular', 'Oval'].map(t => <option key={t}>{t}</option>)}</select>)}
        {fila('V teórica (m/s)', <input style={inp} type="number" step="any" value={v.velTeorica ?? ''} onChange={num('velTeorica')} />)}
        {fila('Q diagrama (m³/h)', <input style={inp} type="number" step="any" value={v.eCaudal ?? ''} onChange={num('eCaudal')} disabled={esContenedor(todos, r.uid)} title={esContenedor(todos, r.uid) ? 'Suma automática de sus ramales y continuaciones' : undefined} />)}
        {esCirc(v as DuctRow)
          ? fila('Diámetro conducto (mm)', v.forma === 'Circular-espiro'
            ? <select style={inp} value={v.fDiam ?? ''} onChange={e => set('fDiam', e.target.value === '' ? null : Number(e.target.value))}><option value="">—</option>{[...new Set([...(v.fDiam != null && !ESPIRO_DIAMETROS.includes(v.fDiam) ? [v.fDiam] : []), ...ESPIRO_DIAMETROS])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{n}</option>)}</select>
            : <input style={inp} type="number" value={v.fDiam ?? ''} onChange={num('fDiam')} />)
          : <>{fila('Alto conducto (mm)', <input style={inp} type="number" value={v.fAlto ?? ''} onChange={num('fAlto')} />)}
            {fila('Ancho conducto (mm)', <input style={inp} type="number" value={v.fAncho ?? ''} onChange={num('fAncho')} />)}</>}
        {fila('Estado', <select style={inp} value={v.estado ?? 'pendiente'} onChange={e => set('estado', e.target.value)}>{ESTADOS_LINEA.map(e => <option key={e[0]} value={e[0]}>{e[1]}</option>)}</select>)}
        {fila('Comentario', <input style={inp} value={v.comentario ?? ''} onChange={e => set('comentario', e.target.value)} />)}
        {fila('ØDh diagrama (mm)', <input style={inp} type="number" step="any" value={dhDeLinea(v.linea) ?? v.dhDiagrama ?? ''} onChange={num('dhDiagrama')} disabled={dhDeLinea(v.linea) != null} title={dhDeLinea(v.linea) != null ? 'Automático: cifras iniciales del Nº de línea' : undefined} />)}
</>}
      {modo === 'editar' && (r.hist?.length ?? 0) > 0 && <details style={{ marginTop: 8, fontSize: 12 }}><summary style={{ cursor: 'pointer' }}>Historial de cambios ({r.hist!.length})</summary>
        <div style={{ maxHeight: 160, overflow: 'auto', marginTop: 4 }}>{[...r.hist!].reverse().map((h, i) => <div key={i} style={{ borderBottom: '1px solid var(--border, #ddd)', padding: '2px 0' }}>
          <span style={{ color: 'var(--subtle)' }}>{new Date(h.t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })} · {h.autor}</span><br /><b>{h.campo}</b>: {h.de || '—'} → {h.a || '—'}</div>)}</div></details>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
        {!incrustado && <Button onClick={onClose}>Cancelar</Button>}<Button appearance="primary" data-testid="ficha-ok" onClick={() => onSave(v)}>{incrustado ? 'Aplicar ficha' : 'Aceptar'}</Button></div>
    </div>
  </>);
}
