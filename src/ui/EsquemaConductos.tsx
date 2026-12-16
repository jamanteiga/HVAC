import { useMemo, useState } from 'react';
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

interface Nodo { r: DuctRow; x0: number; x1: number; row: number; est: Estado; texto: string; ref: string; padre?: Nodo; cont: boolean }

/** Dibuja el árbol: cada línea es un tramo horizontal; los ramales salen hacia abajo desde el final de su línea y las continuaciones siguen en la misma fila. */
export function EsquemaConductos({ ducts, calc, onClose }: { ducts: DuctRow[]; calc: Map<string, DuctCalc>; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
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
    return { nodos: out, W: Math.max(400, ...out.map(n => n.x1)) + 60, H: Math.max(1, fila + 1) * 56 + 20 };
  }, [ducts, calc]);
  const y = (row: number) => 46 + row * 56;
  // Conectores verticales: cada tramo nuevo parte de la fila del hermano anterior (o del padre) y toma el color del tramo al que llega.
  const conectores = useMemo(() => {
    const out: { k: string; x: number; y0: number; y1: number; est: Estado }[] = []; const ult = new Map<string, number>();
    nodos.filter(d => d.padre && !d.cont).forEach(d => { const k = d.padre!.r.uid; const y0 = ult.get(k) ?? d.padre!.row; ult.set(k, d.row); out.push({ k: d.r.uid, x: d.x0, y0, y1: d.row, est: d.est }); });
    return out;
  }, [nodos]);
  const n = (e: Estado) => nodos.filter(x => x.est === e).length;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, width: 'min(1400px, 94vw)', height: '86vh', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 30px rgba(0,0,0,.45)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: '1px solid rgba(128,128,128,.3)', flexWrap: 'wrap' }}>
          <Subtitle2>Vista árbol</Subtitle2>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.ok, display: 'inline-block' }} /><Text size={200}>Cumple ({n('ok')})</Text></span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.mal, display: 'inline-block' }} /><Text size={200}>No cumple ({n('mal')})</Text></span>
          <span style={{ flex: 1 }} />
          <Button size="small" onClick={() => setZoom(z => Math.max(0.4, z - 0.15))}>−</Button><Text size={200}>{Math.round(zoom * 100)} %</Text>
          <Button size="small" onClick={() => setZoom(z => Math.min(2.5, z + 0.15))}>+</Button><Button size="small" onClick={() => setZoom(1)}>100 %</Button>
          <Button appearance="primary" size="small" onClick={onClose}>Cerrar</Button>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
          {!nodos.length ? <Text>No hay conductos que dibujar (las ramas principales contraídas en el árbol no se muestran). Crea o expande una línea principal en el árbol.</Text> :
            <svg width={W * zoom} height={H * zoom} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
              {conectores.map(c => <line key={'c' + c.k} x1={c.x} y1={y(c.y0)} x2={c.x} y2={y(c.y1)} stroke={COLOR[c.est]} strokeWidth={3} />)}
              {nodos.map(d => <g key={d.r.uid}>
                <line x1={d.x0} y1={y(d.row)} x2={d.x1} y2={y(d.row)} stroke={COLOR[d.est]} strokeWidth={6} strokeLinecap="round" />
                <text x={d.x0 + 4} y={y(d.row) - 12} fontSize={13} fill="currentColor"><tspan fontWeight={700}>{d.ref}</tspan><tspan dx={6}>{d.texto}</tspan></text>
              </g>)}
            </svg>}
        </div>
      </div>
    </div>
  );
}
