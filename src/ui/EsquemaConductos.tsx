import { useMemo, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { DuctRow } from '../engine/types';
import { DuctCalc } from '../engine/ducts';

type Estado = 'ok' | 'mal' | 'sin';
const COLOR: Record<Estado, string> = { ok: '#16a34a', mal: '#dc2626', sin: '#9ca3af' };

/** Cumple si la velocidad no supera la teórica y el ØDh calculado ≥ el del diagrama; rojo si falla alguna de las dos. */
export function estadoDuct(c: DuctCalc): Estado {
  if (c.state === 'high' || c.dhOk === false) return 'mal';
  if (c.state === 'low' || c.state === 'equal' || c.dhOk === true) return 'ok';
  return 'sin';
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
      const n: Nodo = { r, x0, x1: x0 + Math.max(130, texto.length * 7.4 + 54), row, est: estadoDuct(calc.get(r.uid) ?? ({} as DuctCalc)), texto, ref: r.codigo || String(r.id), padre, cont };
      out.push(n);
      for (const h of hijos.get(r.uid) ?? []) { if (h.continuaDe === r.uid) visita(h, n, n.x1, n.row, true); }
      for (const h of hijos.get(r.uid) ?? []) { if (h.continuaDe !== r.uid) visita(h, n, n.x1, ++fila, false); }
    };
    raices.forEach(r => visita(r, undefined, 30, fila++, false));
    ducts.forEach(r => { if (!vistos.has(r.uid)) visita(r, undefined, 30, fila++, false); });
    return { nodos: out, W: Math.max(400, ...out.map(n => n.x1)) + 60, H: Math.max(1, fila + 1) * 56 + 20 };
  }, [ducts, calc]);
  const y = (row: number) => 46 + row * 56;
  const n = (e: Estado) => nodos.filter(x => x.est === e).length;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, width: 'min(1400px, 94vw)', height: '86vh', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 30px rgba(0,0,0,.45)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: '1px solid rgba(128,128,128,.3)', flexWrap: 'wrap' }}>
          <Subtitle2>Esquema de conductos</Subtitle2>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.ok, display: 'inline-block' }} /><Text size={200}>Cumple ({n('ok')})</Text></span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.mal, display: 'inline-block' }} /><Text size={200}>No cumple ({n('mal')})</Text></span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><b style={{ width: 22, height: 5, borderRadius: 3, background: COLOR.sin, display: 'inline-block' }} /><Text size={200}>Sin datos ({n('sin')})</Text></span>
          <span style={{ flex: 1 }} />
          <Button size="small" onClick={() => setZoom(z => Math.max(0.4, z - 0.15))}>−</Button><Text size={200}>{Math.round(zoom * 100)} %</Text>
          <Button size="small" onClick={() => setZoom(z => Math.min(2.5, z + 0.15))}>+</Button><Button size="small" onClick={() => setZoom(1)}>100 %</Button>
          <Button appearance="primary" size="small" onClick={onClose}>Cerrar</Button>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
          {!nodos.length ? <Text>No hay conductos que dibujar. Crea la línea principal en el árbol.</Text> :
            <svg width={W * zoom} height={H * zoom} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
              {nodos.map(d => d.padre && !d.cont && <polyline key={'c' + d.r.uid} fill="none" stroke="rgba(128,128,128,.7)" strokeWidth={2} points={`${d.x0},${y(d.padre.row)} ${d.x0},${y(d.row)}`} />)}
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
