import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { DuctRow } from '../engine/types';
import { DuctCalc } from '../engine/ducts';

type Estado = 'ok' | 'mal';
const COLOR: Record<Estado, string> = { ok: '#16a34a', mal: '#dc2626' };

/** Verde si cumple (velocidad ≤ teórica y ØDh calculado ≥ diagrama); rojo si falla alguna comprobación o falta algún dato para verificarla. */
export function estadoDuct(c: DuctCalc): Estado {
  if (c.state === 'high' || c.dhOk === false) return 'mal';
  return (c.state === 'low' || c.state === 'equal' || c.dhOk === true) ? 'ok' : 'mal';
}

let ctxMed: CanvasRenderingContext2D | null | undefined;
/** Ancho real del rótulo (código en negrita + texto) a 13 px; si no hay canvas, estimación por caracteres. */
function anchoRotulo(ref: string, texto: string): number {
  try {
    if (ctxMed === undefined) ctxMed = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    if (ctxMed) { const fam = getComputedStyle(document.body).fontFamily || 'Segoe UI, Arial, sans-serif'; ctxMed.font = `700 13px ${fam}`; const a = ctxMed.measureText(ref).width; ctxMed.font = `400 13px ${fam}`; return a + 6 + ctxMed.measureText(texto).width; }
  } catch { /* sin canvas */ }
  return ref.length * 8.2 + 6 + texto.length * 7.2;
}

/** Ancho real de un texto a los px indicados (para rotular las líneas verticales). */
function anchoTexto(t: string, px: number, peso = 600): number {
  try {
    if (ctxMed === undefined) ctxMed = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    if (ctxMed) { ctxMed.font = `${peso} ${px}px ${getComputedStyle(document.body).fontFamily || 'Segoe UI, Arial, sans-serif'}`; return ctxMed.measureText(t).width; }
  } catch { /* sin canvas */ }
  return t.length * px * 0.6;
}

/** Separación vertical entre filas (px): deja sitio para rotular la denotación en las líneas verticales cortas. */
const PASO = 72;

interface Nodo { r: DuctRow; x0: number; x1: number; row: number; est: Estado; texto: string; ref: string; padre?: Nodo; cont: boolean }

/** Dibuja el árbol: cada línea es un tramo horizontal; los ramales salen hacia abajo desde el final de su línea y las continuaciones siguen en la misma fila. */
export function EsquemaConductos({ ducts, calc, onClose }: { ducts: DuctRow[]; calc: Map<string, DuctCalc>; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1400, vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const [pos, setPos] = useState({ x: Math.round(vw * 0.1), y: Math.round(vh * 0.1) }); // se abre al 80 % del área, centrada
  const panel = useRef<HTMLDivElement>(null), area = useRef<HTMLDivElement>(null);
  /** Mover la ventana arrastrando su barra superior. */
  const arrastrar = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const x0 = e.clientX - pos.x, y0 = e.clientY - pos.y; const el = e.currentTarget; el.setPointerCapture(e.pointerId);
    const mv = (ev: PointerEvent) => setPos({ x: Math.min(Math.max(ev.clientX - x0, 0), window.innerWidth - 200), y: Math.min(Math.max(ev.clientY - y0, 0), window.innerHeight - 40) });
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  };
  const { nodos, W, H } = useMemo(() => {
    const porUid = new Map(ducts.map(r => [r.uid, r])); const hijos = new Map<string, DuctRow[]>(); const raices: DuctRow[] = [];
    ducts.forEach(r => { const e = r.continuaDe || r.padre; if (e && porUid.has(e)) { (hijos.get(e) ?? hijos.set(e, []).get(e)!).push(r); } else raices.push(r); });
    const out: Nodo[] = []; let fila = 0; const vistos = new Set<string>();
    const visita = (r: DuctRow, padre: Nodo | undefined, x0: number, row: number, cont: boolean) => {
      if (vistos.has(r.uid)) return; vistos.add(r.uid);
      const q = r.eCaudal ? Math.round(r.eCaudal * 10) / 10 : null;
      const texto = `${r.linea || '—'}${q != null ? ' - ' + q : ''}`;
      const refTxt = r.codigo || String(r.id); const n: Nodo = { r, x0, x1: x0 + Math.ceil(anchoRotulo(refTxt, texto)) + 22, row, est: estadoDuct(calc.get(r.uid) ?? ({} as DuctCalc)), texto, ref: refTxt, padre, cont };
      out.push(n);
      // primero los ramales propios del tramo (justo debajo), después la continuación con los suyos (más abajo y más a la derecha)
      for (const h of hijos.get(r.uid) ?? []) { if (h.continuaDe !== r.uid) visita(h, n, n.x1, ++fila, false); }
      for (const h of hijos.get(r.uid) ?? []) { if (h.continuaDe === r.uid) visita(h, n, n.x1, n.row, true); }
    };
    raices.forEach(r => visita(r, undefined, 30, fila++, false));
    ducts.forEach(r => { if (!vistos.has(r.uid)) visita(r, undefined, 30, fila++, false); });
    return { nodos: out, W: Math.max(400, ...out.map(n => n.x1)) + 60, H: Math.max(1, fila + 1) * PASO + 20 };
  }, [ducts, calc]);
  const y = (row: number) => 46 + row * PASO;
  // Conectores verticales: cada tramo nuevo parte de la fila del hermano anterior (o del padre) y toma el color del tramo al que llega.
  const conectores = useMemo(() => {
    const out: { k: string; x: number; y0: number; y1: number; est: Estado; txt: string }[] = []; const ult = new Map<string, number>();
    nodos.filter(d => d.padre && !d.cont).forEach(d => { const k = d.padre!.r.uid; const y0 = ult.get(k) ?? d.padre!.row; ult.set(k, d.row); out.push({ k: d.r.uid, x: d.x0, y0, y1: d.row, est: d.est, txt: d.r.linea || d.ref }); });
    return out;
  }, [nodos]);
  const [hx, setHx] = useState(false);
  const [q, setQ] = useState(''); const [cur, setCur] = useState(0);
  /** Búsqueda con comodín *: sin asteriscos busca el texto contenido; con ellos, cada * vale «cualquier cosa». Sin distinguir mayúsculas. */
  const coinc = useMemo(() => {
    const t = q.trim(); if (!t) return [] as Nodo[];
    const re = new RegExp(t.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*'), 'i');
    return nodos.filter(d => re.test(`${d.ref} ${d.texto}`));
  }, [q, nodos]);
  const sel = new Set(coinc.map(d => d.r.uid)); const actual = coinc.length ? coinc[Math.min(cur, coinc.length - 1)] : undefined;
  const ir = (k: number) => {
    if (!coinc.length) return; const i = (k + coinc.length) % coinc.length; setCur(i); const d = coinc[i], a = area.current; if (!a) return;
    a.scrollTo({ left: Math.max(0, (d.x0 - 40) * zoom), top: Math.max(0, (46 + d.row * PASO - 80) * zoom), behavior: 'smooth' });
  };
  /** Ctrl + rueda (y Mayús + rueda) hacen zoom solo del árbol, centrado en el puntero; no llegan al zoom del navegador. */
  const zoomRef = useRef(zoom); zoomRef.current = zoom;
  useEffect(() => {
    const el = panel.current; if (!el) return;
    const h = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.shiftKey && !e.metaKey) return;
      e.preventDefault(); e.stopPropagation(); const a = area.current; if (!a) return;
      const z0 = zoomRef.current, z1 = Math.min(2.5, Math.max(0.1, z0 * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); if (z1 === z0) return;
      const r = a.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; const cx = (a.scrollLeft + px) / z0, cy = (a.scrollTop + py) / z0;
      setZoom(z1); requestAnimationFrame(() => { a.scrollLeft = cx * z1 - px; a.scrollTop = cy * z1 - py; });
    };
    el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h);
  }, []);
  const ajustar = () => { const a = area.current; if (!a) return; setZoom(Math.max(0.1, Math.min(4, Math.min((a.clientWidth - 20) / W, (a.clientHeight - 20) / H)))); a.scrollTo(0, 0); };
  const n = (e: Estado) => nodos.filter(x => x.est === e).length;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1200, pointerEvents: 'none' }}>
      <div ref={panel} data-testid="esquema-ventana" style={{ pointerEvents: 'auto', position: 'absolute', left: pos.x, top: pos.y, background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, width: '80vw', height: '80vh', minWidth: 360, minHeight: 240, maxWidth: `calc(100vw - ${pos.x}px)`, maxHeight: `calc(100vh - ${pos.y}px)`, resize: 'both', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 30px rgba(0,0,0,.45)', border: '1px solid rgba(128,128,128,.5)' }}>
        <div data-testid="esquema-barra" onPointerDown={arrastrar} title="Arrastra esta barra para mover la ventana; el borde inferior derecho la redimensiona" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: '1px solid rgba(128,128,128,.3)', flexWrap: 'wrap', cursor: 'move', userSelect: 'none', touchAction: 'none' }}>
          <Subtitle2>Vista árbol</Subtitle2>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.ok, display: 'inline-block' }} /><Text size={200}>Cumple ({n('ok')})</Text></span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.mal, display: 'inline-block' }} /><Text size={200}>No cumple ({n('mal')})</Text></span>
          <span style={{ flex: 1 }} />
          <input data-testid="esquema-buscar" value={q} placeholder="Buscar (* = comodín)" aria-label="Buscar en el árbol" title="Busca en los códigos y nombres de línea. * sustituye a cualquier texto. Intro: siguiente coincidencia" onChange={e => { setQ(e.target.value); setCur(0); }}
            onKeyDown={e => { if (e.key === 'Enter') ir(cur + (e.shiftKey ? -1 : 1)); }} style={{ width: 170, height: 24, padding: '0 6px', border: '1px solid #888', borderRadius: 4, background: 'var(--surface, #fff)', color: 'inherit' }} />
          {q.trim() && <Text size={200} data-testid="esquema-n">{coinc.length ? `${Math.min(cur, coinc.length - 1) + 1}/${coinc.length}` : '0'}</Text>}
          <Button size="small" onClick={() => setZoom(z => Math.max(0.1, z - 0.15))}>−</Button><Text size={200}>{Math.round(zoom * 100)} %</Text>
          <Button size="small" onClick={() => setZoom(z => Math.min(2.5, z + 0.15))}>+</Button><Button size="small" onClick={() => setZoom(1)}>100 %</Button>
          <Button size="small" data-testid="esquema-ajustar" title="Ajusta el tamaño de la red de conductos a la ventana" onClick={ajustar}>Ajustar</Button><button type="button" data-testid="esquema-cerrar" aria-label="Cerrar" title="Cerrar" onClick={onClose} onMouseEnter={() => setHx(true)} onMouseLeave={() => setHx(false)} style={{ width: 46, height: 32, margin: '-10px -14px -10px 4px', border: 'none', background: hx ? '#e81123' : 'transparent', color: hx ? '#fff' : 'inherit', fontSize: 16, cursor: 'default', alignSelf: 'flex-start' }}>✕</button>
        </div>
        <div ref={area} style={{ flex: 1, overflow: 'auto', padding: 8, minHeight: 0 }}>
          {!nodos.length ? <Text>No hay conductos que dibujar (las ramas principales contraídas en el árbol no se muestran). Crea o expande una línea principal en el árbol.</Text> :
            <svg width={W * zoom} height={H * zoom} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
              {conectores.map(c => <line key={'c' + c.k} x1={c.x} y1={y(c.y0)} x2={c.x} y2={y(c.y1)} stroke={COLOR[c.est]} strokeWidth={3} />)}
              {conectores.map(c => {
                // Denotación del tramo al que llega la línea vertical (junto a su extremo inferior); si no cabe, se conserva el final, que es lo que distingue una línea de otra
                const disp = Math.max(0, y(c.y1) - y(c.y0) - 10); let fs = 11; while (fs > 8.5 && anchoTexto(c.txt, fs) > disp) fs -= 0.5; let t = c.txt; if (anchoTexto(t, fs) > disp) { while (t.length > 3 && anchoTexto('…' + t, fs) > disp) t = t.slice(1); t = '…' + t; }
                return <text key={'t' + c.k} data-testid="esquema-vtxt" transform={`rotate(-90 ${c.x - 5} ${y(c.y1) - 6})`} x={c.x - 5} y={y(c.y1) - 6} fontSize={fs} fontWeight={600} fill="currentColor"><title>{c.txt}</title>{t}</text>;
              })}
              {nodos.map(d => <g key={d.r.uid}>
                {sel.has(d.r.uid) && <rect data-testid="esquema-sel" x={d.x0 - 2} y={y(d.row) - 30} width={d.x1 - d.x0 + 4} height={24} rx={4} fill={d === actual ? '#fdba74' : '#fef08a'} stroke={d === actual ? '#ea580c' : '#ca8a04'} strokeWidth={d === actual ? 2 : 1} />}
                <line x1={d.x0} y1={y(d.row)} x2={d.x1} y2={y(d.row)} stroke={COLOR[d.est]} strokeWidth={6} strokeLinecap="round" />
                <text x={d.x0 + 4} y={y(d.row) - 12} fontSize={13} fill="currentColor"><tspan fontWeight={700}>{d.ref}</tspan><tspan dx={6}>{d.texto}</tspan></text>
              </g>)}
            </svg>}
        </div>
      </div>
    </div>
  );
}
