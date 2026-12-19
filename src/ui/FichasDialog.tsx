import { useMemo, useRef, useState } from 'react';
import { Button } from '@fluentui/react-components';
import type { DuctRow, PuntoFicha } from '../engine/types';
import type { TipoId } from '../engine/compat';
import type { CompItem } from '../engine/ductos3dComp';
import { RENDER3D } from './render3d';
import { buscarSecciones } from './seccionesM6';
import { numVista } from './numVista';
import { arbolFichas, estadoFicha, itemsDeFicha, itemGenerico, BRIDAS } from './fichas3d';
import type { NodoFicha, AccionNodo } from './fichas3d';

export const miniatura = (sub: string, hijos?: NodoFicha[]) => { const n = RENDER3D[sub] ?? (hijos?.length ? RENDER3D[hijos[0].sub] : undefined); return n ? `./img/t3d/${n}.png` : null; };
const num = (t: string) => Number(t.replace(',', '.'));
/** Espesores de la estructura que atraviesa la penetración (mm) */
const E1 = ['0.5', '0.8', '1', '1.5', '2', '2.5', '3', '3.5', '4', ...Array.from({ length: 26 }, (_, i) => String(i + 5))];
const CAT: Record<PuntoFicha['cat'], string> = { pen: 'Penetración', tapa: 'Tapa de acceso', sonda: 'Sonda' };

/**
 * Selector del apartado «Componentes» (el mismo árbol del menú, con sus miniaturas) para colocar una ficha en el final de un tramo.
 * Según la ficha: pieza en línea (longitud de la ficha), brida (marca en el nodo), penetración / tapa / sonda (a una distancia del inicio)
 * o la operación del nodo que corresponde (codo, derivación, transición, continuación).
 */
export function FichasDialog({ r, tipo, dn, cat, long, esRaiz, tipoNombre, iniTop, enInicio, motivoItem, onItem, onBrida, onPunto, onQuitaPunto, onAccion, onClose }: {
  r: DuctRow; tipo: TipoId; dn: number | null; cat: CompItem[]; long: number; esRaiz: boolean; tipoNombre: string; iniTop?: string; /** abre con «brida en el inicio» marcada (contrabrida para conectar un equipo) */ enInicio?: boolean; motivoItem: (i: CompItem) => string | null;
  onItem: (i: CompItem) => string | null; onBrida: (sub: string | null, fin: boolean) => string | null; onPunto: (p: Omit<PuntoFicha, 'id'>) => string | null; onQuitaPunto: (id: string) => void; onAccion: (id: AccionNodo, ang?: number) => void; onClose: () => void;
}) {
  const arbol = useMemo(() => arbolFichas(), []), [q, setQ] = useState(''), [abiertos, setAbiertos] = useState<Set<string>>(new Set(iniTop ? [iniTop] : []));
  const plano = useMemo(() => arbol.flatMap(t => (t.hijos.length ? t.hijos : [t])), [arbol]);
  const [selSub, setSelSub] = useState<string>(() => { const t = iniTop ? arbol.find(x => x.sub === iniTop) : null; return (t?.hijos[0] ?? t ?? plano[0])?.sub ?? ''; });
  const sel = plano.find(x => x.sub === selSub) ?? null, est = sel ? estadoFicha(sel, tipo, dn, cat) : null;
  const [err, setErr] = useState(''), [kItem, setKItem] = useState(0), [largo, setLargo] = useState('300'), [dist, setDist] = useState(String(Math.round(long))), [pos, setPos] = useState({ x: 0, y: 0 }), arr = useRef<{ x: number; y: number } | null>(null), [e1, setE1] = useState(''), [estanca, setEstanca] = useState(true), [fin, setFin] = useState(!enInicio);
  const coin = useMemo(() => { const t = q.trim(); if (!t) return null; const c = new Set<string>(buscarSecciones(t).map(x => x.sub as string));
    // también por número tal como se ve en el menú (7.14.3) y por prefijo (7.14 → todo el apartado)
    if (/^\d+(\.\d+)*\.?$/.test(t)) { const n = t.replace(/\.$/, ''); for (const x of plano) { const v = numVista(x.num); if (v === n || v.startsWith(n + '.')) c.add(x.sub); } }
    return c; }, [q, plano]);
  const items = sel?.col?.t === 'linea' ? itemsDeFicha(sel.col, cat) : [], item = items[Math.min(kItem, items.length - 1)] ?? null;
  const fila = (n: NodoFicha, nivel: number) => { const e = estadoFicha(n, tipo, dn, cat), on = selSub === n.sub, img = miniatura(n.sub, n.hijos);
    return <div key={n.sub} data-testid={`ficha-${n.sub}`} data-off={n.col && !e.ok ? '1' : undefined} title={e.motivo ?? ''} onClick={() => { if (n.hijos.length) setAbiertos(a => { const x = new Set(a); if (x.has(n.sub)) x.delete(n.sub); else x.add(n.sub); return x; }); else { setSelSub(n.sub); setErr(''); setKItem(0); } }}
      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 6px', paddingLeft: 6 + nivel * 16, cursor: 'pointer', fontSize: 12.5, borderRadius: 4, background: on ? 'rgba(13,148,136,.25)' : undefined, opacity: n.col && !e.ok ? 0.45 : 1 }}>
      {n.hijos.length ? <span style={{ width: 10, color: '#0d9488' }}>{abiertos.has(n.sub) ? '▾' : '▸'}</span> : <span style={{ width: 10 }} />}
      <span style={{ width: 26, height: 20, flexShrink: 0, background: '#fff', border: '1px solid #ddd', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{img && <img src={img} alt="" loading="lazy" style={{ maxWidth: '100%', maxHeight: '100%' }} />}</span>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{numVista(n.num)} {n.titulo}</span></div>; };
  const lista = coin ? plano.filter(n => coin.has(n.sub)).map(n => fila(n, 0)) : arbol.map(t => t.hijos.length ? <div key={t.sub}>{fila(t, 0)}{abiertos.has(t.sub) && t.hijos.map(h => fila(h, 1))}</div> : fila(t, 0));
  const ya = [...(r.bridaIni ? [{ id: 'bi', txt: `Brida en el inicio: ${BRIDAS[r.bridaIni]?.corto ?? r.bridaIni}`, quita: () => onBrida(null, false) }] : []), ...(r.bridaFin ? [{ id: 'bf', txt: `Brida en el final: ${BRIDAS[r.bridaFin]?.corto ?? r.bridaFin}`, quita: () => onBrida(null, true) }] : []), ...(r.puntos ?? []).map(p => ({ id: p.id, txt: `${CAT[p.cat]}: ${p.nombre} a ${Math.round(p.d)} mm`, quita: () => onQuitaPunto(p.id) }))];
  const acepta = () => {
    if (!sel?.col || !est?.ok) return; const c = sel.col; let m: string | null = null;
    if (c.t === 'linea') { if (item) m = motivoItem(item) ?? onItem(item); } else if (c.t === 'generica') { const l = num(largo); if (!(l > 0)) m = 'La longitud debe ser mayor que 0'; else m = onItem(itemGenerico(sel, l)); }
    else if (c.t === 'brida') m = onBrida(sel.sub, fin); else if (c.t === 'punto') { const d = num(dist), x = num(e1); m = onPunto({ cat: c.cat, sub: sel.sub, nombre: sel.titulo, d, e1: c.cat === 'pen' && e1.trim() && x > 0 ? x : null, estanca: c.cat === 'pen' ? estanca : undefined }); }
    else { onAccion(c.id, c.ang); return; }
    if (m) setErr(m); else if (c.t === 'linea' || c.t === 'generica') onClose(); else setErr('');
  };
  const inp: React.CSSProperties = { width: 90, padding: '3px 6px', fontSize: 13 };
  const accNombre: Record<AccionNodo, string> = { cont: 'Continuación recta', codo: 'Codo…', d45: 'Derivación a 45°…', d90: 'Derivación a 90°…', dcono: 'Derivación cónica…', trans: 'Transición…' };
  // ventana flotante: no bloquea el área gráfica (zoom, giro y desplazamiento siguen activos) y se mueve arrastrando el título
  return <div data-testid="dlg-comp3d" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div style={{ pointerEvents: 'auto', transform: `translate(${pos.x}px, ${pos.y}px)`, background: 'Canvas', color: 'CanvasText', borderRadius: 6, padding: '12px 14px', width: 820, maxWidth: '96vw', boxShadow: '0 8px 30px rgba(0,0,0,.4)', border: '1px solid #888' }}>
      <div data-testid="comp-titulo" title="Arrastra para mover la ventana" style={{ fontWeight: 700, cursor: 'move', userSelect: 'none', touchAction: 'none' }}
        onPointerDown={e => { arr.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={e => { if (arr.current) setPos({ x: e.clientX - arr.current.x, y: e.clientY - arr.current.y }); }}
        onPointerUp={e => { arr.current = null; (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); }}>Componentes · final del tramo {r.codigo}</div>
      <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>{tipoNombre}{dn ? ` · Ø${dn}` : ''} · lo que no existe para este tramo sale en gris con su motivo</div>
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ width: 340, flexShrink: 0 }}>
          <input data-testid="comp-q" autoFocus placeholder="Buscar: damper, brida, penetración, tapón…" value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '5px 8px', fontSize: 13, marginBottom: 6 }} />
          <div data-testid="comp-lista" style={{ height: 380, overflow: 'auto', border: '1px solid #bbb', borderRadius: 4, padding: 2 }}>{lista.length ? lista : <div style={{ padding: 10, color: '#777', fontSize: 13 }}>Nada coincide.</div>}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {sel && <>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ width: 120, height: 90, background: '#fff', border: '1px solid #ddd', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{miniatura(sel.sub) && <img src={miniatura(sel.sub)!} alt="" style={{ maxWidth: '100%', maxHeight: '100%' }} />}</div>
              <div><div style={{ fontWeight: 700, fontSize: 13.5 }}>{numVista(sel.num)} {sel.titulo}</div>
                <div data-testid="comp-estado" style={{ fontSize: 12, marginTop: 4, color: est?.ok ? '#0d6b62' : '#b00020' }}>{est?.ok ? (sel.col?.t === 'linea' ? 'Disponible para este tramo' : sel.col?.t === 'brida' ? 'Brida en el nodo' : sel.col?.t === 'punto' ? `${CAT[sel.col.cat]} a una distancia del inicio` : sel.col?.t === 'accion' ? 'Se coloca con la operación del nodo' : 'Pieza en línea (longitud orientativa)') : est?.motivo}</div>
                {est?.aviso && <div style={{ fontSize: 12, color: '#b45309' }}>⚠ {est.aviso}</div>}</div></div>
            <div style={{ margin: '10px 0', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {est?.ok && sel.col?.t === 'linea' && <>
                {items.length > 1 && <label>Medida: <select data-testid="comp-sel-item" value={Math.min(kItem, items.length - 1)} onChange={e => setKItem(Number(e.target.value))}>{items.map((i, n) => <option key={i.clave} value={n}>{i.dSal != null ? `Ø${dn} → Ø${i.dSal}` : i.nombre}</option>)}</select></label>}
                {item && <div data-testid="comp-detalle" style={{ fontSize: 12, color: '#444' }}>{item.nombre} · L {Math.round(item.largo)} mm{item.dSal != null ? ` · sale a Ø${item.dSal}` : ''}{item.copic ? ` · COPIC ${item.copic}` : ''}{item.masa != null ? ` · ${item.masa} kg` : ''}{item.avisos.map(a => <div key={a} style={{ color: '#b45309' }}>⚠ {a}</div>)}</div>}</>}
              {est?.ok && sel.col?.t === 'generica' && <label>Longitud: <input data-testid="comp-largo" style={inp} value={largo} onChange={e => setLargo(e.target.value)} onFocus={e => e.currentTarget.select()} /> mm <span style={{ color: '#b45309', fontSize: 12 }}>orientativa: la ficha no da longitud en línea; se puede editar después</span></label>}
              {est?.ok && sel.col?.t === 'brida' && <div style={{ display: 'flex', gap: 14 }}><label><input type="radio" data-testid="comp-brida-fin" checked={fin} onChange={() => setFin(true)} /> En el final del tramo</label><label style={{ opacity: esRaiz ? 1 : 0.45 }} title={esRaiz ? '' : 'Solo una línea principal tiene brida en el inicio'}><input type="radio" data-testid="comp-brida-ini" disabled={!esRaiz} checked={!fin} onChange={() => setFin(false)} /> En el inicio</label></div>}
              {est?.ok && sel.col?.t === 'punto' && <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><label>Distancia al inicio: <input data-testid="comp-dist" style={inp} value={dist} onChange={e => setDist(e.target.value)} onFocus={e => e.currentTarget.select()} /> mm (tramo de {Math.round(long)})</label>{sel.col.cat === 'pen' && <label>Espesor de la estructura e1: <select data-testid="comp-e1" style={{ ...inp, width: 70 }} value={e1} onChange={e => setE1(e.target.value)}><option value="">—</option>{E1.map(v => <option key={v} value={v}>{v}</option>)}</select> mm</label>}{sel.col.cat === 'pen' && <label>Bridas: <select data-testid="comp-estanca" style={{ ...inp, width: 170 }} value={estanca ? '1' : '0'} onChange={e => setEstanca(e.target.value === '1')}><option value="1">Estancas (tipo 2)</option><option value="0">No estancas (tipo 1)</option></select></label>}</div>}
              {est?.ok && sel.col?.t === 'accion' && <div style={{ fontSize: 12, color: '#444' }}>Abre «{accNombre[sel.col.id]}» con las orientaciones que valen desde este tramo{sel.col.ang ? ` (ángulo ${sel.col.ang}° ya elegido)` : ''}.</div>}
            </div>
            {err && <div data-testid="comp-err" style={{ color: '#c62828', fontSize: 12 }}>{err}</div>}
            <div style={{ display: 'flex', gap: 10 }}><Button data-testid="comp-ok" appearance="primary" disabled={!est?.ok} onClick={acepta}>{sel.col?.t === 'brida' ? 'Poner brida' : sel.col?.t === 'punto' ? 'Añadir' : sel.col?.t === 'accion' ? 'Abrir' : 'Insertar'}</Button><Button onClick={onClose}>Cerrar</Button></div>
          </>}
          {ya.length > 0 && <div data-testid="comp-ya" style={{ marginTop: 'auto', borderTop: '1px solid #ccc', paddingTop: 6, fontSize: 12 }}><b>En este tramo</b>{ya.map(y => <div key={y.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{y.txt}</span><span data-testid={`comp-quita-${y.id}`} style={{ cursor: 'pointer', color: '#c62828' }} title="Quitar" onClick={() => { y.quita(); }}>✕</span></div>)}</div>}
        </div>
      </div>
    </div></div>;
}
