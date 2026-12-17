import { useMemo, useRef, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { useStore } from '../store';
import { Ductos3dPanel } from './Ductos3dPanel';
import { crearOps } from './opsDuctos';
import { DIRS, AIRES, infoAire, nomenclatura, nombreServicio, layout3d, dirPorDefecto } from '../engine/ductos3d';
import { ESPIRO_DIAMETROS, espesorEspiro, PEN_THK } from '../engine/components';
import { esCirc, descendientes, moverRama } from '../engine/ducts';
import type { ModoMover } from '../engine/ducts';
import { DuctDialog } from './DuctDialog';
import type { DuctRow, Dir3, TipoAire } from '../engine/types';

const C = 'ducts3d' as const, VACIO: DuctRow[] = [];
const FORMAS: NonNullable<DuctRow['forma']>[] = ['Circular', 'Circular-espiro', 'Rectangular', 'Oval'];
const num = (t: string) => { const n = Number(t.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

/** Pregunta el sentido (y, si es principal, el punto de origen XYZ) al crear un nodo en Ductos 3D. */
export function DialogoDir3d({ r, principal, dirIni, xyzIni, onOk, onSaltar, titulo }: { titulo?: string; r: DuctRow; principal: boolean; dirIni: Dir3; xyzIni: [number, number, number]; onOk: (p: Partial<DuctRow>) => void; onSaltar: () => void }) {
  const [dir, setDir] = useState<Dir3>(dirIni); const [xyz, setXyz] = useState(xyzIni.map(String)); const [lon, setLon] = useState(String(r.longitud ?? 1000));
  const n0 = (t: string) => { const n = num(t); return Number.isFinite(n) ? n : 0; };
  const ok = () => onOk({ dir, longitud: n0(lon) > 0 ? n0(lon) : 1000, ...(principal ? { x0: n0(xyz[0]), y0: n0(xyz[1]), z0: n0(xyz[2]) } : {}) });
  const inp: React.CSSProperties = { width: 90, padding: '3px 6px', fontSize: 13 };
  return <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center' }} data-testid="dlg-dir3d"
    onKeyDown={e => { if (e.key === 'Escape') onSaltar(); else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') ok(); }}>
    <div style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, padding: 16, width: 430, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>{titulo ?? (principal ? 'Nueva línea principal' : r.continuaDe ? 'Nueva continuación' : 'Nuevo ramal')} {r.codigo}</Subtitle2>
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
  const tramos = useMemo(() => [...layout3d(D).values()], [D]), etq = useMemo(() => new Map(D.map(r => [r.uid, `${r.linea || r.codigo || ''} ${infoAire(r.aire).abr}`.trim()])), [D]);
  const [malla, setMalla] = useState('1000'), [verMalla, setVerMalla] = useState(true), paso = verMalla ? Math.max(0, Number(malla.replace(',', '.')) || 0) : 0;
  const sel = D.find(r => r.uid === selUid), principal = !!sel && !sel.padre && !sel.continuaDe;
  const set = (patch: Partial<DuctRow>) => { if (sel) update(C, sel.uid, patch); };
  const cambiarForma = (forma: NonNullable<DuctRow['forma']>, fila: DuctRow | undefined = sel) => {
    if (!fila) return; const sel = fila, set = (p: Partial<DuctRow>) => update(C, fila.uid, p); const circ = forma === 'Circular' || forma === 'Circular-espiro', patch: Partial<DuctRow> = { forma };
    if (circ && sel.fDiam == null) patch.fDiam = (sel.eDiam ?? Math.max(sel.fAncho ?? 0, sel.fAlto ?? 0, sel.eAncho ?? 0, sel.eAlto ?? 0)) || 200;
    if (!circ && sel.fAncho == null && sel.fAlto == null) { patch.fAncho = sel.eAncho ?? sel.fDiam ?? sel.eDiam ?? 200; patch.fAlto = sel.eAlto ?? sel.fDiam ?? sel.eDiam ?? 200; }
    set(patch);
  };
  const circ = !!sel && (sel.forma ? esCirc(sel) : !((sel.fAlto ?? sel.eAlto) != null && (sel.fAncho ?? sel.eAncho) != null));
  const btn = (id: string, txt: string, tip: string, fn: (b: DuctRow) => void) => <Button size="small" data-testid={`ed3-${id}`} disabled={!sel} title={tip} onClick={() => sel && fn(sel)}>{txt}</Button>;
  const [menu, setMenu] = useState<{ uid: string; x: number; y: number; sub?: boolean } | null>(null), [dlg, setDlg] = useState<{ uid: string; k: 'editar' | 'sentido' | 'mover' } | null>(null);
  const filaMenu = menu ? D.find(r => r.uid === menu.uid) : undefined;
  const eliminar = (r: DuctRow) => {
    const ds = descendientes(D, r.uid);
    if (!window.confirm(`Se eliminará el tramo ${r.codigo ?? ''} ${r.linea ?? ''}${ds.length ? ` y sus ${ds.length} ramales/continuaciones dependientes` : ''}. ¿Continuar?`)) return;
    const st = useStore.getState(); [...ds, r.uid].forEach(u => st.remove(C, u)); st.setSelected(C, null);
  };
  /** Continuación con otro tipo de conducto: crea la continuación y le pone el tipo elegido (con medidas por defecto si no las tiene). */
  const contConTipo = (b: DuctRow, forma: NonNullable<DuctRow['forma']>) => {
    const antes = new Set((useStore.getState().project[C] ?? VACIO).map(r => r.uid)); ops.continuacion(b);
    const n = (useStore.getState().project[C] ?? VACIO).find(r => !antes.has(r.uid)); if (n) cambiarForma(forma, n);
  };
  const r0 = cola.length ? D.find(x => x.uid === cola[0]) : undefined;
  if (cola.length && !r0) queueMicrotask(() => setCola(c => c.slice(1)));
  return <div style={{ display: 'flex', height: '100%', minHeight: 0, gap: 8 }}>
    <div style={{ flex: 1, minWidth: 0, minHeight: 0 }}><Ductos3dPanel tramos={tramos} etiquetas={etq} seleccionado={selUid ?? null} onSelect={u => setSelected(C, u)} ajustar={ajuste} malla={paso} onContext={(uid, x, y) => setMenu({ uid, x, y })} /></div>
    <div data-testid="ed3-panel" style={{ width: 270, flexShrink: 0, overflow: 'auto', borderLeft: '1px solid #ccc', paddingLeft: 8 }}>
      <Button size="small" data-testid="v3d-encajar" onClick={() => setAjuste(n => n + 1)} title="Encuadra toda la red">Encajar</Button>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '8px 0 0' }}><input type="checkbox" data-testid="ed3-vermalla" checked={verMalla} onChange={e => setVerMalla(e.target.checked)} /><span>Malla plano XY (mm)</span>
        <input data-testid="ed3-malla" value={malla} onChange={e => setMalla(e.target.value)} style={{ width: 62, fontSize: 12 }} title="Paso de la malla del plano XY" /></label>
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
        {circ ? (sel.forma === 'Circular-espiro'
          ? <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Ø y espesor</span>
              <select data-testid="ed3-espiro" value={sel.fDiam ?? sel.eDiam ?? ''} onChange={e => set({ fDiam: Number(e.target.value) })} style={{ fontSize: 12 }}>
                {!ESPIRO_DIAMETROS.includes(sel.fDiam ?? sel.eDiam ?? -1) && <option value={sel.fDiam ?? sel.eDiam ?? ''}>{`Ø${sel.fDiam ?? sel.eDiam ?? '—'} (no comercial)`}</option>}
                {ESPIRO_DIAMETROS.map(d => <option key={d} value={d}>{`Ø${d} · e=${espesorEspiro(d)} mm`}</option>)}</select></label>
          : <Campo id="diam" etiqueta="Diámetro" valor={sel.fDiam ?? sel.eDiam} onCommit={v => set({ fDiam: v })} />)
          : <><Campo id="ancho" etiqueta="Ancho" valor={sel.fAncho ?? sel.eAncho} onCommit={v => set({ fAncho: v })} /><Campo id="alto" etiqueta="Alto" valor={sel.fAlto ?? sel.eAlto} onCommit={v => set({ fAlto: v })} /></>}
        {sel.forma !== 'Circular-espiro' && <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Espesor (mm)</span>
          <select data-testid="ed3-espesor" value={sel.espesor3d ?? 1} onChange={e => set({ espesor3d: Number(e.target.value) })} style={{ fontSize: 12 }}>{PEN_THK.map(t => <option key={t} value={t}>{t}</option>)}</select></label>}
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Tipo de aire</span>
          <select data-testid="ed3-aire" value={infoAire(sel.aire).id} onChange={e => set({ aire: e.target.value as TipoAire })} style={{ fontSize: 12, maxWidth: 150 }}>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><input type="checkbox" data-testid="ed3-inv" checked={!!sel.aireInv} onChange={e => set({ aireInv: e.target.checked })} /><span>Invertir flecha del aire</span></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }} title="Nomenclatura, p. ej. 100VENT5616"><span style={{ width: 92 }}>Nº línea</span>
          <input key={`ln-${sel.uid}-${sel.linea ?? ''}`} data-testid="ed3-linea" defaultValue={sel.linea ?? ''} style={{ width: 120, padding: '2px 6px', fontSize: 12 }} onBlur={e => { if (e.target.value !== (sel.linea ?? '')) set({ linea: e.target.value.trim() }); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label>
        {(() => { const n = nomenclatura(sel.linea); return n.servicio ? <Text size={100} style={{ color: '#444', display: 'block' }}>{`Ø hidráulico ${n.dh ?? '—'} · ${nombreServicio(n.servicio)} · línea ${n.num ?? '—'}`}</Text> : null; })()}
        {principal && <>
          <div style={{ margin: '8px 0 2px', fontSize: 12, fontWeight: 600 }}>Origen de la línea</div>
          <Campo id="x0" etiqueta="X0 (proa +)" valor={sel.x0 ?? 0} onCommit={v => set({ x0: v })} /><Campo id="y0" etiqueta="Y0 (babor +)" valor={sel.y0 ?? 0} onCommit={v => set({ y0: v })} /><Campo id="z0" etiqueta="Z0 (arriba +)" valor={sel.z0 ?? 0} onCommit={v => set({ z0: v })} />
        </>}
        <Text size={100} style={{ color: '#666', display: 'block', marginTop: 8 }}>Los cambios se aplican a la tabla de Ductos 3D al instante.</Text>
      </>}
    </div>
    {menu && filaMenu && (() => {
      const item = (t: string, f: () => void, extra?: React.CSSProperties) => <div key={t} data-testid={`m3-${t}`} onClick={() => { setMenu(null); f(); }} style={{ padding: '6px 14px', cursor: 'pointer', borderRadius: 4, whiteSpace: 'nowrap', ...extra }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(128,128,128,.2)')} onMouseLeave={e => (e.currentTarget.style.background = '')}>{t}</div>;
      const sep = <div style={{ borderTop: '1px solid rgba(128,128,128,.4)', margin: '4px 0' }} />;
      const x = Math.min(menu.x, window.innerWidth - 270), y = Math.min(menu.y, window.innerHeight - 330);
      return <div data-testid="menu3d" onClick={() => setMenu(null)} onContextMenu={e => { e.preventDefault(); setMenu(null); }} onKeyDown={e => { if (e.key === 'Escape') setMenu(null); }} tabIndex={-1} ref={el => el?.focus()} style={{ position: 'fixed', inset: 0, zIndex: 1250, outline: 'none' }}>
        <div style={{ position: 'fixed', left: x, top: y, background: 'var(--surface, #fff)', color: 'inherit', border: '1px solid #bbb', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.3)', padding: 4, fontSize: 13, minWidth: 230 }} onClick={e => e.stopPropagation()}>
          <div style={{ padding: '4px 14px', fontWeight: 700, color: '#555' }}>Tramo {filaMenu.codigo} {filaMenu.linea}</div>{sep}
          {item('Añadir rama', () => ops.ramal(filaMenu))}
          {item('Continuación', () => ops.continuacion(filaMenu))}
          <div onMouseEnter={() => setMenu(m => (m ? { ...m, sub: true } : m))} style={{ position: 'relative' }}>
            <div data-testid="m3-cont-tipo" onClick={() => setMenu(m => (m ? { ...m, sub: true } : m))} style={{ padding: '6px 14px', cursor: 'pointer', borderRadius: 4, display: 'flex', justifyContent: 'space-between', gap: 12 }}>Continuación con otro tipo <span>▸</span></div>
            {menu.sub && <div style={{ marginLeft: 8, borderLeft: '2px solid #1565c0' }}>{FORMAS.map(f => item(`→ ${f}`, () => contConTipo(filaMenu, f), { padding: '5px 14px' }))}</div>}
          </div>
          {item('Bifurcación', () => ops.bifurcar(filaMenu))}
          {item('Trifurcación', () => ops.trifurcar(filaMenu))}{sep}
          {item('Editar…', () => setDlg({ uid: filaMenu.uid, k: 'editar' }))}
          {item('Modificar sentido y longitud…', () => setDlg({ uid: filaMenu.uid, k: 'sentido' }))}
          {item('Mover…', () => setDlg({ uid: filaMenu.uid, k: 'mover' }))}
          {item('Eliminar', () => eliminar(filaMenu), { color: '#c62828' })}
        </div>
      </div>;
    })()}
    {dlg && (() => {
      const r = D.find(x => x.uid === dlg.uid); if (!r) return null; const cerrar = () => setDlg(null);
      if (dlg.k === 'editar') return <DuctDialog r={r} modo="editar" todos={D} onClose={cerrar} onSave={patch => { const { padre, ...resto } = patch; void padre; update(C, r.uid, resto); cerrar(); }} />;
      if (dlg.k === 'sentido') { const prin = !r.padre && !r.continuaDe; return <DialogoDir3d key={r.uid} titulo="Modificar sentido y longitud ·" r={r} principal={prin} dirIni={r.dir ?? '+X'} xyzIni={[r.x0 ?? 0, r.y0 ?? 0, r.z0 ?? 0]} onOk={p => { update(C, r.uid, p); cerrar(); }} onSaltar={cerrar} />; }
      return <MoverDialog r={r} todos={D} onClose={cerrar} onMover={(dest, modo) => { const res = moverRama(useStore.getState().project[C] ?? VACIO, r.uid, dest, modo); if (res) { useStore.getState().replaceRows(C, res.rows); useStore.getState().setSelected(C, r.uid); } cerrar(); }} />;
    })()}
    {r0 && (() => {
      const base = D.find(x => x.uid === (r0.continuaDe || r0.padre)), prin = !r0.padre && !r0.continuaDe, ult = [...D].reverse().find(x => x.uid !== r0.uid && !x.padre && !x.continuaDe);
      return <DialogoDir3d key={r0.uid} r={r0} principal={prin} dirIni={r0.dir ?? dirPorDefecto(base, !!r0.continuaDe)} xyzIni={[r0.x0 ?? ult?.x0 ?? 0, r0.y0 ?? ult?.y0 ?? 0, r0.z0 ?? ult?.z0 ?? 0]}
        onOk={patch => { update(C, r0.uid, patch); setCola(c => c.slice(1)); }} onSaltar={() => { update(C, r0.uid, { dir: r0.dir ?? dirPorDefecto(base, !!r0.continuaDe) }); setCola(c => c.slice(1)); }} />;
    })()}
  </div>;
}

/** Mover el tramo (con todo lo que cuelga de él) a otro punto del árbol; el 3D lo recoloca solo, porque un tramo nace donde acaba su padre. */
function MoverDialog({ r, todos, onMover, onClose }: { r: DuctRow; todos: DuctRow[]; onMover: (destino: string | null, modo: ModoMover) => void; onClose: () => void }) {
  const prohibidos = new Set([r.uid, ...descendientes(todos, r.uid)]), cand = todos.filter(x => !prohibidos.has(x.uid));
  const [dest, setDest] = useState(cand[0]?.uid ?? ''), [modo, setModo] = useState<ModoMover>(cand.length ? 'dentro' : 'principal');
  const MODOS: [ModoMover, string][] = [['dentro', 'Como ramal de…'], ['continuacion', 'Como continuación de…'], ['antes', 'Justo antes de…'], ['despues', 'Justo después de…'], ['principal', 'Como línea principal']];
  return <div data-testid="dlg-mover3d" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, padding: 16, width: 400, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>Mover tramo {r.codigo} {r.linea}</Subtitle2>
      <div style={{ display: 'grid', gap: 4, margin: '10px 0' }}>{MODOS.map(([m, t]) => <label key={m} style={{ fontSize: 13 }}><input type="radio" name="mv3" data-testid={`mv3-${m}`} checked={modo === m} disabled={m !== 'principal' && !cand.length} onChange={() => setModo(m)} /> {t}</label>)}</div>
      {modo !== 'principal' && <label style={{ fontSize: 13 }}>Tramo destino <select data-testid="mv3-dest" value={dest} onChange={e => setDest(e.target.value)} style={{ fontSize: 13 }}>{cand.map(x => <option key={x.uid} value={x.uid}>{x.codigo} {x.linea}</option>)}</select></label>}
      <Text size={200} style={{ display: 'block', marginTop: 8, color: '#666' }}>Se mueve con todos sus ramales y continuaciones; los códigos solo se renombran si hace falta.</Text>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}><Button onClick={onClose}>Cancelar</Button><Button appearance="primary" data-testid="mv3-ok" onClick={() => onMover(modo === 'principal' ? null : dest, modo)}>Mover</Button></div>
    </div>
  </div>;
}
