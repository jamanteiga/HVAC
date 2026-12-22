import { useMemo, useState } from 'react';
import type { TipoId } from '../engine/compat';
import type { CompItem } from '../engine/ductos3dComp';
import { buscarSecciones } from './seccionesM6';
import { numVista } from './numVista';
import { arbolFichas, estadoFicha } from './fichas3d';
import type { NodoFicha } from './fichas3d';
import { miniatura } from './FichasDialog';

/**
 * Paleta de componentes del apartado «Componentes» (flotante o fija): cada ficha se arrastra al visor y se imanta al tramo
 * (a su inicio, a su final o a un punto del tubo); el botón «+» la pone al final del tramo seleccionado.
 * Lo que no existe para el tipo y el Ø del tramo de referencia sale atenuado, con su motivo.
 */
export function PaletaComp3d({ tipo, dn, cat, tipoNombre, refCodigo, onAdd, onColocar, onArrastra, propios = [], onGuardaPropio, onBorraPropio }: {
  tipo: TipoId; dn: number | null; cat: CompItem[]; tipoNombre: string; refCodigo: string;
  onAdd: (n: NodoFicha) => void; /** modo colocar: clic sobre varios tramos seguidos (con cota opcional) hasta Esc */ onColocar?: (n: NodoFicha) => void; onArrastra: (n: NodoFicha | null, ev?: React.DragEvent<HTMLElement>) => void;
  /** biblioteca propia del usuario (componentes guardados a partir de uno colocado) */ propios?: NodoFicha[]; onGuardaPropio?: () => void; onBorraPropio?: (sub: string) => void;
}) {
  const arbol = useMemo(() => arbolFichas(), []), [q, setQ] = useState(''), [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const plano = useMemo(() => arbol.flatMap(t => (t.hijos.length ? t.hijos : [t])), [arbol]);
  const coin = useMemo(() => (q.trim() ? new Set<string>(buscarSecciones(q).map(x => x.sub as string)) : null), [q]);
  const hoja = (n: NodoFicha, nivel: number) => {
    const e = estadoFicha(n, tipo, dn, cat), off = !!n.col && !e.ok, img = miniatura(n.sub, n.hijos);
    return <div key={n.sub} data-testid={`pal-${n.sub}`} data-off={off ? '1' : undefined} draggable={!!n.col && !off} title={e.motivo ?? (n.col ? 'Arrástrala al visor: se imanta al tramo' : '')}
      onDragStart={ev => { ev.dataTransfer.setData('text/plain', n.sub); ev.dataTransfer.effectAllowed = 'copy'; onArrastra(n, ev); }} onDragEnd={() => onArrastra(null)}
      onClick={() => { if (n.hijos.length) setAbiertos(a => { const x = new Set(a); if (x.has(n.sub)) x.delete(n.sub); else x.add(n.sub); return x; }); }}
      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 6px', paddingLeft: 6 + nivel * 14, cursor: n.hijos.length ? 'pointer' : off ? 'not-allowed' : 'grab', fontSize: 12.5, borderRadius: 4, opacity: off ? 0.4 : 1, background: n.hijos.length ? 'rgba(128,128,128,.12)' : undefined, marginBottom: 1 }}>
      {n.hijos.length ? <span style={{ width: 10, color: '#0d9488' }}>{abiertos.has(n.sub) ? '▾' : '▸'}</span> : <span style={{ width: 10 }} />}
      <span style={{ width: 28, height: 22, flexShrink: 0, background: '#fff', border: '1px solid #ddd', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{img && <img src={img} alt="" loading="lazy" draggable={false} style={{ maxWidth: '100%', maxHeight: '100%' }} />}</span>
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{numVista(n.num)} {n.titulo}</span>
      {!n.hijos.length && n.col && onColocar && <button type="button" data-testid={`pal-col-${n.sub}`} disabled={off} title="Colocar sobre el tramo que pulses (varias veces seguidas, con cota opcional; Esc termina)" onClick={ev => { ev.stopPropagation(); onColocar(n); }} style={{ border: '1px solid #0d9488', color: '#0d9488', background: 'transparent', borderRadius: 4, width: 22, height: 20, cursor: 'pointer', lineHeight: 1 }}>◎</button>}
      {!n.hijos.length && n.col && <button type="button" data-testid={`pal-add-${n.sub}`} disabled={off} title="Poner al final del tramo seleccionado" onClick={ev => { ev.stopPropagation(); onAdd(n); }} style={{ border: '1px solid #0d9488', color: '#0d9488', background: 'transparent', borderRadius: 4, width: 22, height: 20, cursor: off ? 'not-allowed' : 'pointer', lineHeight: 1 }}>+</button>}
    </div>;
  };
  const lista = coin ? plano.filter(n => coin.has(n.sub)).map(n => hoja(n, 0)) : arbol.map(t => t.hijos.length ? <div key={t.sub}>{hoja(t, 0)}{abiertos.has(t.sub) && t.hijos.map(h => hoja(h, 1))}</div> : hoja(t, 0));
  const misProp = <div data-testid="pal-propios" style={{ marginBottom: 6, borderBottom: '1px solid #ddd', paddingBottom: 4 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700 }}><span>Mis componentes ({propios.length})</span>
      <button type="button" data-testid="pal-guarda-propio" onClick={onGuardaPropio} title="Guarda en tu biblioteca el componente seleccionado (nombre, tipo, ficha y longitud)" style={{ fontSize: 11, border: '1px solid #0d9488', color: '#0d9488', background: 'none', borderRadius: 4, cursor: 'pointer' }}>+ Guardar el seleccionado</button></div>
    {propios.map(n => <div key={n.sub} data-testid={`pal-${n.sub}`} draggable title="Arrástralo al visor: se imanta al tramo" onDragStart={ev => { ev.dataTransfer.setData('text/plain', n.sub); ev.dataTransfer.effectAllowed = 'copy'; onArrastra(n, ev); }} onDragEnd={() => onArrastra(null)} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '2px 6px', fontSize: 12.5, cursor: 'grab' }}>
      <span style={{ flex: 1 }}>★ {n.titulo}</span>
      {onColocar && <button type="button" data-testid={`pal-col-${n.sub}`} title="Colocar sobre el tramo que pulses (varias veces seguidas, con cota opcional; Esc termina)" onClick={ev => { ev.stopPropagation(); onColocar(n); }} style={{ border: '1px solid #0d9488', color: '#0d9488', background: 'transparent', borderRadius: 4, width: 22, height: 20, cursor: 'pointer', lineHeight: 1 }}>◎</button>}
      <button type="button" data-testid={`pal-add-${n.sub}`} title="Poner al final del tramo seleccionado" onClick={() => onAdd(n)} style={{ border: '1px solid #0d9488', color: '#0d9488', background: 'none', borderRadius: 4, cursor: 'pointer' }}>+</button>
      <button type="button" title="Quitar de mi biblioteca" onClick={() => onBorraPropio?.(n.sub)} style={{ border: 0, color: '#c62828', background: 'none', cursor: 'pointer' }}>✕</button></div>)}
  </div>;
  return <div data-testid="paleta3d">
    <div style={{ fontSize: 11.5, opacity: 0.75, marginBottom: 4 }}>{tipoNombre}{dn ? ` · Ø${dn}` : ''}{refCodigo ? ` (tramo ${refCodigo})` : ''} · arrastra al ducto: se imanta al inicio, al final o al punto del tubo</div>
    <input data-testid="pal-q" placeholder="Buscar: damper, brida, tapón…" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.stopPropagation()} style={{ width: '100%', boxSizing: 'border-box', padding: '4px 8px', fontSize: 13, marginBottom: 6 }} />
    {onGuardaPropio && !q.trim() && misProp}
    {lista.length ? lista : <div style={{ padding: 8, opacity: 0.7 }}>Nada coincide.</div>}
  </div>;
}
