import { useMemo, useRef, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { useStore } from '../store';
import { Ductos3dPanel } from './Ductos3dPanel';
import { crearOps } from './opsDuctos';
import { DIRS, layout3d, dirPorDefecto } from '../engine/ductos3d';
import { esCirc } from '../engine/ducts';
import type { DuctRow, Dir3 } from '../engine/types';

const C = 'ducts3d' as const, VACIO: DuctRow[] = [];
const FORMAS: NonNullable<DuctRow['forma']>[] = ['Circular', 'Circular-espiro', 'Rectangular', 'Oval'];
const num = (t: string) => { const n = Number(t.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

/** Pregunta el sentido (y, si es principal, el punto de origen XYZ) al crear un nodo en Ductos 3D. */
export function DialogoDir3d({ r, principal, dirIni, xyzIni, onOk, onSaltar }: { r: DuctRow; principal: boolean; dirIni: Dir3; xyzIni: [number, number, number]; onOk: (p: Partial<DuctRow>) => void; onSaltar: () => void }) {
  const [dir, setDir] = useState<Dir3>(dirIni); const [xyz, setXyz] = useState(xyzIni.map(String)); const [lon, setLon] = useState(String(r.longitud ?? 1000));
  const n0 = (t: string) => { const n = num(t); return Number.isFinite(n) ? n : 0; };
  const ok = () => onOk({ dir, longitud: n0(lon) > 0 ? n0(lon) : 1000, ...(principal ? { x0: n0(xyz[0]), y0: n0(xyz[1]), z0: n0(xyz[2]) } : {}) });
  const inp: React.CSSProperties = { width: 90, padding: '3px 6px', fontSize: 13 };
  return <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center' }} data-testid="dlg-dir3d"
    onKeyDown={e => { if (e.key === 'Escape') onSaltar(); else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') ok(); }}>
    <div style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, padding: 16, width: 430, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>{principal ? 'Nueva línea principal' : r.continuaDe ? 'Nueva continuación' : 'Nuevo ramal'} {r.codigo}</Subtitle2>
      {principal && <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>Punto de origen (mm)</b>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>{['X', 'Y', 'Z'].map((n, i) => <label key={n} style={{ fontSize: 13 }}>{n} <input data-testid={`d3-${n}`} style={inp} value={xyz[i]} onChange={e => setXyz(o => o.map((v, k) => (k === i ? e.target.value : v)))} /></label>)}</div></div>}
      <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>¿Hacia dónde va?</b>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 4 }}>{DIRS.map(x => <Button key={x.d} data-testid={`d3-dir-${x.d}`} appearance={dir === x.d ? 'primary' : 'secondary'} onClick={() => setDir(x.d)}>{x.nombre}</Button>)}</div></div>
      <label style={{ fontSize: 13, display: 'block', margin: '10px 0' }}>Longitud del tramo (mm) <input data-testid="d3-long" style={inp} value={lon} onChange={e => setLon(e.target.value)} /></label>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><Button onClick={onSaltar}>Más tarde</Button><Button appearance="primary" data-testid="d3-ok" onClick={ok}>Aceptar</Button></div>
    </div>
  </div>;
}

/** Casilla numérica que confirma al salir o con Intro (Esc devuelve el valor anterior). */
function Campo({ id, etiqueta, valor, onCommit, unidad = 'mm', ayuda }: { id: string; etiqueta: string; valor: number | null | undefined; onCommit: (v: number) => void; unidad?: string; ayuda?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const confirmar = () => { const el = ref.current; if (!el) return; const v = num(el.value); if (Number.isFinite(v) && v >= 0 && v !== valor) onCommit(v); else el.value = valor != null ? String(valor) : ''; };
  return <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }} title={ayuda}>
    <span style={{ width: 92 }}>{etiqueta}</span>
    <input ref={ref} key={`${id}-${valor ?? ''}`} data-testid={`ed3-${id}`} defaultValue={valor != null ? String(valor) : ''} placeholder="def. 200" inputMode="decimal" style={{ width: 84, padding: '2px 6px', fontSize: 12 }}
      onBlur={confirmar} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); else if (e.key === 'Escape') { (e.target as HTMLInputElement).value = valor != null ? String(valor) : ''; (e.target as HTMLInputElement).blur(); } }} />
    <span style={{ color: '#666' }}>{unidad}</span>
  </label>;
}

/** Visor 3D con edición: crear ramales, continuaciones, bifurcaciones y trifurcaciones, y cambiar sentido, longitud, tipo y medidas del tramo seleccionado.
 *  Todo se escribe en la misma tabla de Ductos 3D (store), de modo que la tabla del apartado 3 y cualquier otra ventana lo ven al instante. */
export function Editor3d() {
  const D = useStore(s => s.project[C]) ?? VACIO, selUid = useStore(s => s.selected[C]), update = useStore(s => s.update), setSelected = useStore(s => s.setSelected);
  const [ajuste, setAjuste] = useState(0), [cola, setCola] = useState<string[]>([]);
  const ops = useMemo(() => crearOps(C, uid => setCola(c => [...c, uid])), []);
  const tramos = useMemo(() => [...layout3d(D).values()], [D]), etq = useMemo(() => new Map(D.map(r => [r.uid, r.codigo ?? ''])), [D]);
  const sel = D.find(r => r.uid === selUid), principal = !!sel && !sel.padre && !sel.continuaDe;
  const set = (patch: Partial<DuctRow>) => { if (sel) update(C, sel.uid, patch); };
  const cambiarForma = (forma: NonNullable<DuctRow['forma']>) => {
    if (!sel) return; const circ = forma === 'Circular' || forma === 'Circular-espiro', patch: Partial<DuctRow> = { forma };
    if (circ && sel.fDiam == null) patch.fDiam = (sel.eDiam ?? Math.max(sel.fAncho ?? 0, sel.fAlto ?? 0, sel.eAncho ?? 0, sel.eAlto ?? 0)) || 200;
    if (!circ && sel.fAncho == null && sel.fAlto == null) { patch.fAncho = sel.eAncho ?? sel.fDiam ?? sel.eDiam ?? 200; patch.fAlto = sel.eAlto ?? sel.fDiam ?? sel.eDiam ?? 200; }
    set(patch);
  };
  const circ = !!sel && (sel.forma ? esCirc(sel) : !((sel.fAlto ?? sel.eAlto) != null && (sel.fAncho ?? sel.eAncho) != null));
  const btn = (id: string, txt: string, tip: string, fn: (b: DuctRow) => void) => <Button size="small" data-testid={`ed3-${id}`} disabled={!sel} title={tip} onClick={() => sel && fn(sel)}>{txt}</Button>;
  const r0 = cola.length ? D.find(x => x.uid === cola[0]) : undefined;
  if (cola.length && !r0) queueMicrotask(() => setCola(c => c.slice(1)));
  return <div style={{ display: 'flex', height: '100%', minHeight: 0, gap: 8 }}>
    <div style={{ flex: 1, minWidth: 0, minHeight: 0 }}><Ductos3dPanel tramos={tramos} etiquetas={etq} seleccionado={selUid ?? null} onSelect={u => setSelected(C, u)} ajustar={ajuste} /></div>
    <div data-testid="ed3-panel" style={{ width: 270, flexShrink: 0, overflow: 'auto', borderLeft: '1px solid #ccc', paddingLeft: 8 }}>
      <Button size="small" data-testid="v3d-encajar" onClick={() => setAjuste(n => n + 1)} title="Encuadra toda la red">Encajar</Button>
      <div style={{ margin: '8px 0 4px', fontWeight: 700, fontSize: 13 }}>Crear desde el tramo seleccionado</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {btn('ramal', 'Ramal', 'Nuevo ramal que sale del final del tramo', b => ops.ramal(b))}
        {btn('cont', 'Continuación', 'Mismo tramo en otra zona, a continuación', b => ops.continuacion(b))}
        {btn('bif', 'Bifurcación', 'Continuación y dos ramales que se reparten el caudal', b => ops.bifurcar(b))}
        {btn('trif', 'Trifurcación', 'Dos ramales y una continuación, caudal a tercios', b => ops.trifurcar(b))}
        <Button size="small" data-testid="ed3-principal" title="Nueva línea principal" onClick={() => { const antes = new Set((useStore.getState().project[C] ?? VACIO).map(r => r.uid)); useStore.getState().add(C, null); const n = (useStore.getState().project[C] ?? VACIO).find(r => !antes.has(r.uid)); if (n) { setSelected(C, n.uid); setCola(c => [...c, n.uid]); } }}>Línea principal</Button>
      </div>
      <div style={{ margin: '12px 0 4px', fontWeight: 700, fontSize: 13 }}>{sel ? `Tramo ${sel.codigo ?? ''} ${sel.linea ?? ''}` : 'Selecciona un tramo en el visor'}</div>
      {sel && <>
        <Text size={200} style={{ color: '#666' }}>{principal ? 'Línea principal' : sel.continuaDe ? 'Continuación' : 'Ramal'}</Text>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Sentido</span>
          <select data-testid="ed3-dir" value={sel.dir ?? '+X'} onChange={e => set({ dir: e.target.value as Dir3 })} style={{ fontSize: 12 }}>{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select></label>
        <Campo id="long" etiqueta="Longitud" valor={sel.longitud} onCommit={v => set({ longitud: v })} ayuda="Longitud del tramo en mm" />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Tipo conducto</span>
          <select data-testid="ed3-forma" value={sel.forma ?? (circ ? 'Circular' : 'Rectangular')} onChange={e => cambiarForma(e.target.value as NonNullable<DuctRow['forma']>)} style={{ fontSize: 12 }}>{FORMAS.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        {circ ? <Campo id="diam" etiqueta="Diámetro" valor={sel.fDiam ?? sel.eDiam} onCommit={v => set({ fDiam: v })} />
          : <><Campo id="ancho" etiqueta="Ancho" valor={sel.fAncho ?? sel.eAncho} onCommit={v => set({ fAncho: v })} /><Campo id="alto" etiqueta="Alto" valor={sel.fAlto ?? sel.eAlto} onCommit={v => set({ fAlto: v })} /></>}
        {principal && <>
          <div style={{ margin: '8px 0 2px', fontSize: 12, fontWeight: 600 }}>Origen de la línea</div>
          <Campo id="x0" etiqueta="X0 (proa +)" valor={sel.x0 ?? 0} onCommit={v => set({ x0: v })} /><Campo id="y0" etiqueta="Y0 (babor +)" valor={sel.y0 ?? 0} onCommit={v => set({ y0: v })} /><Campo id="z0" etiqueta="Z0 (arriba +)" valor={sel.z0 ?? 0} onCommit={v => set({ z0: v })} />
        </>}
        <Text size={100} style={{ color: '#666', display: 'block', marginTop: 8 }}>Los cambios se aplican a la tabla de Ductos 3D al instante.</Text>
      </>}
    </div>
    {r0 && (() => {
      const base = D.find(x => x.uid === (r0.continuaDe || r0.padre)), prin = !r0.padre && !r0.continuaDe, ult = [...D].reverse().find(x => x.uid !== r0.uid && !x.padre && !x.continuaDe);
      return <DialogoDir3d key={r0.uid} r={r0} principal={prin} dirIni={r0.dir ?? dirPorDefecto(base, !!r0.continuaDe)} xyzIni={[r0.x0 ?? ult?.x0 ?? 0, r0.y0 ?? ult?.y0 ?? 0, r0.z0 ?? ult?.z0 ?? 0]}
        onOk={patch => { update(C, r0.uid, patch); setCola(c => c.slice(1)); }} onSaltar={() => { update(C, r0.uid, { dir: r0.dir ?? dirPorDefecto(base, !!r0.continuaDe) }); setCola(c => c.slice(1)); }} />;
    })()}
  </div>;
}
