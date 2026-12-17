import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Subtitle2, Text } from '@fluentui/react-components';
import { useStore } from '../store';
import { Ductos3dPanel } from './Ductos3dPanel';
import type { Api3d, ColorPor } from './Ductos3dPanel';
import { crearOps } from './opsDuctos';
import { DIRS, AIRES, infoAire, nomenclatura, nombreServicio, layout3d, dirPorDefecto, validar } from '../engine/ductos3d';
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
  const lay = useMemo(() => layout3d(D), [D]), tramos = useMemo(() => [...lay.values()], [lay]), avisos = useMemo(() => validar(D, lay), [D, lay]), avisosSet = useMemo(() => new Set(avisos.map(a => a.uid)), [avisos]), etq = useMemo(() => new Map(D.map(r => [r.uid, `${r.linea || r.codigo || ''} ${infoAire(r.aire).abr}`.trim()])), [D]);
  const [malla, setMalla] = useState('1000'), [verMalla, setVerMalla] = useState(true), paso = verMalla ? Math.max(0, Number(malla.replace(',', '.')) || 0) : 0;
  const sel = D.find(r => r.uid === selUid), principal = !!sel && !sel.padre && !sel.continuaDe;
  const apiRef = useRef<Api3d | null>(null), opsSil = useMemo(() => crearOps(C, () => {}), []), copiado = useRef<string | null>(null);
  const [multi, setMulti] = useState<Set<string>>(new Set()), [prop, setProp] = useState(false), [modo, setModo] = useState<'normal' | 'dibujo' | 'medir'>('normal'), [cotas, setCotas] = useState(false), [arbol, setArbol] = useState(true), [verAvisos, setVerAvisos] = useState(true);
  const [colorPor, setColorPor] = useState<ColorPor>('ninguno'), [fLinea, setFLinea] = useState(''), [fAire, setFAire] = useState(''), [fModo, setFModo] = useState<'atenuar' | 'ocultar'>('atenuar'), [opac, setOpac] = useState(1), [corteOn, setCorteOn] = useState(false), [cz, setCz] = useState(1000);
  const lineas = useMemo(() => [...new Set(D.map(r => r.linea || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), [D]);
  const zMin = Math.min(0, ...tramos.map(t => Math.min(t.p0[2], t.p1[2]))) - 300, zMax = Math.max(1000, ...tramos.map(t => Math.max(t.p0[2], t.p1[2]))) + 600;
  const clic = (uid: string, m?: boolean) => { if (m) setMulti(o => { const n = new Set(o.size ? o : selUid ? [selUid] : []); if (n.has(uid)) n.delete(uid); else n.add(uid); return n; }); else setMulti(new Set()); setSelected(C, uid); };
  // Historial (deshacer / rehacer): instantáneas de la tabla de Ductos 3D; los cambios seguidos en menos de 0,4 s cuentan como uno
  const hist = useRef({ u: [] as DuctRow[][], r: [] as DuctRow[][], ult: useStore.getState().project[C] ?? VACIO, t: 0, skip: false });
  useEffect(() => useStore.subscribe(st => {
    const rows = st.project[C] ?? VACIO, h = hist.current; if (rows === h.ult) return;
    if (!h.skip) { const now = Date.now(); if (now - h.t > 400 || !h.u.length) { h.u.push(h.ult); if (h.u.length > 100) h.u.shift(); } h.r.length = 0; h.t = now; }
    h.skip = false; h.ult = rows;
  }), []);
  const deshacer = () => { const h = hist.current; if (!h.u.length) return; const prev = h.u.pop()!; h.r.push(h.ult); h.skip = true; useStore.getState().replaceRows(C, prev); h.skip = false; h.t = 0; };
  const rehacer = () => { const h = hist.current; if (!h.r.length) return; const nx = h.r.pop()!; h.u.push(h.ult); h.skip = true; useStore.getState().replaceRows(C, nx); h.skip = false; h.t = 0; };
  // Tramos a los que se aplican los cambios de tipo, medidas, espesor y aire: la selección múltiple y, si se quiere, todo lo que cuelga de ellos
  const objetivos = useMemo(() => { const base = multi.size > 1 ? [...multi].filter(u => D.some(r => r.uid === u)) : sel ? [sel.uid] : [], o = new Set(base); if (prop) base.forEach(u => descendientes(D, u).forEach(x => o.add(x))); return [...o]; }, [multi, sel, prop, D]);
  const setT = (patch: Partial<DuctRow>, solo?: (r: DuctRow) => boolean) => { const q: Record<string, Record<string, unknown>> = {}; for (const u of objetivos) { const r = D.find(x => x.uid === u); if (r && (!solo || solo(r))) q[u] = patch; } if (Object.keys(q).length) useStore.getState().patchMany(C, q); };
  const set = (patch: Partial<DuctRow>) => { if (sel) update(C, sel.uid, patch); };
  const cambiarForma = (forma: NonNullable<DuctRow['forma']>, fila: DuctRow | undefined = sel) => {
    if (!fila) return; const sel = fila, set = (p: Partial<DuctRow>) => update(C, fila.uid, p); const circ = forma === 'Circular' || forma === 'Circular-espiro', patch: Partial<DuctRow> = { forma };
    if (circ && sel.fDiam == null) patch.fDiam = (sel.eDiam ?? Math.max(sel.fAncho ?? 0, sel.fAlto ?? 0, sel.eAncho ?? 0, sel.eAlto ?? 0)) || 200;
    if (!circ && sel.fAncho == null && sel.fAlto == null) { patch.fAncho = sel.eAncho ?? sel.fDiam ?? sel.eDiam ?? 200; patch.fAlto = sel.eAlto ?? sel.fDiam ?? sel.eDiam ?? 200; }
    set(patch);
  };
  const cambiarFormaT = (forma: NonNullable<DuctRow['forma']>) => objetivos.forEach(u => cambiarForma(forma, (useStore.getState().project[C] ?? VACIO).find(r => r.uid === u)));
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
  const repetir = (b: DuctRow) => { opsSil.continuacion(b); const n = useStore.getState().selected[C]; if (n) update(C, n, { dir: lay.get(b.uid)?.dir ?? b.dir, longitud: b.longitud, fDiam: b.fDiam, fAncho: b.fAncho, fAlto: b.fAlto, espesor3d: b.espesor3d, aire: b.aire, aireInv: b.aireInv }); };
  const onDibujo = (i: { uid: string | null; dir: Dir3; long: number }) => { const b = D.find(r => r.uid === i.uid); if (!b) return; opsSil.ramal(b); const n = useStore.getState().selected[C]; if (n) update(C, n, { dir: i.dir, longitud: i.long }); };
  const copiar = () => { if (sel) copiado.current = sel.uid; };
  const pegar = () => { if (copiado.current && (useStore.getState().project[C] ?? VACIO).some(r => r.uid === copiado.current)) opsSil.copiarRama(copiado.current, { dy: 500 }); };
  const espejo = () => { if (sel) opsSil.copiarRama(sel.uid, { espejo: true }); };
  const pdf = async () => {
    const img = apiRef.current?.captura() ?? null, cv = document.querySelector('[data-testid=ductos3d-canvas] canvas') as HTMLCanvasElement | null, { exportarVisor3d } = await import('../io/exportaVisor3d');
    exportarVisor3d({ proyecto: String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? ''), imagen: img, filas: D, tramos: lay, avisos, ancho: cv?.width ?? 4, alto: cv?.height ?? 3 });
  };
  const acc = useRef<(e: KeyboardEvent) => void>(() => {});
  acc.current = e => {
    const t = e.target as HTMLElement; if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable || document.querySelector('[role=dialog],[data-testid=dlg-dir3d],[data-testid=dlg-mover3d]')) return;
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey, ya = () => e.preventDefault();
    if (ctrl) { if (k === 'z') { ya(); if (e.shiftKey) rehacer(); else deshacer(); } else if (k === 'y') { ya(); rehacer(); } else if (k === 'c') { ya(); copiar(); } else if (k === 'v') { ya(); pegar(); } return; }
    if (e.altKey) return;
    if (k === 'escape') { setModo('normal'); setMenu(null); setMulti(new Set()); }
    else if (k === 'd') setModo(m => (m === 'dibujo' ? 'normal' : 'dibujo')); else if (k === 'm') setModo(m => (m === 'medir' ? 'normal' : 'medir'));
    else if (k === 'f') apiRef.current?.zoomSel(); else if (k === '1') apiRef.current?.vista('planta'); else if (k === '2') apiRef.current?.vista('alzado'); else if (k === '3') apiRef.current?.vista('perfil'); else if (k === '4') apiRef.current?.vista('iso');
    else if (!sel) return;
    else if (k === 'r') ops.ramal(sel); else if (k === 'c') ops.continuacion(sel); else if (k === 'b') ops.bifurcar(sel); else if (k === 't') ops.trifurcar(sel); else if (k === 'e') repetir(sel); else if (k === 'delete' || k === 'backspace') eliminar(sel);
  };
  useEffect(() => { const f = (e: KeyboardEvent) => acc.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  const tb = (id: string, txt: string, tip: string, fn: () => void, on = false, dis = false) => <Button size="small" data-testid={`tb3-${id}`} appearance={on ? 'primary' : 'secondary'} title={tip} disabled={dis} onClick={fn}>{txt}</Button>;
  const arb = (() => { const hijos = new Map<string, DuctRow[]>(); const raices: DuctRow[] = []; for (const r of D) { const e = r.continuaDe || r.padre; if (e && D.some(x => x.uid === e)) { const a = hijos.get(e); if (a) a.push(r); else hijos.set(e, [r]); } else raices.push(r); }
    const fila = (r: DuctRow, n: number, vis: Set<string>): React.ReactNode[] => { if (vis.has(r.uid)) return []; vis.add(r.uid); const on = r.uid === selUid || multi.has(r.uid), av = avisosSet.has(r.uid);
      return [<div key={r.uid} data-testid={`arb-${r.uid}`} onClick={e => clic(r.uid, e.ctrlKey || e.metaKey)} style={{ paddingLeft: 4 + n * 12, cursor: 'pointer', fontSize: 12, whiteSpace: 'nowrap', background: on ? 'rgba(245,158,11,.35)' : undefined, color: av ? '#b91c1c' : undefined, borderRadius: 3 }} title={av ? 'Tiene avisos' : undefined}>{r.continuaDe ? '↳ ' : n ? '· ' : ''}{r.codigo} {r.linea} <span style={{ color: '#777' }}>{infoAire(r.aire).abr}</span></div>, ...(hijos.get(r.uid) ?? []).flatMap(h => fila(h, n + 1, vis))]; };
    const vis = new Set<string>(); return raices.flatMap(r => fila(r, 0, vis)); })();
  return <div style={{ display: 'flex', height: '100%', minHeight: 0, gap: 8 }}>
    {arbol && <div data-testid="ed3-arbol" style={{ width: 190, flexShrink: 0, overflow: 'auto', borderRight: '1px solid #ccc', paddingRight: 4 }}><div style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 4px' }}>Árbol de la red</div>{arb}<Text size={100} style={{ color: '#666', display: 'block', marginTop: 6 }}>Ctrl+clic: selección múltiple</Text></div>}
    <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div data-testid="tb3" style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {tb('arbol', 'Árbol', 'Muestra u oculta el árbol de la red', () => setArbol(a => !a), arbol)}
        {tb('planta', 'Planta', 'Vista en planta (1)', () => apiRef.current?.vista('planta'))}{tb('alzado', 'Alzado', 'Vista de alzado (2)', () => apiRef.current?.vista('alzado'))}{tb('perfil', 'Perfil', 'Vista de perfil (3)', () => apiRef.current?.vista('perfil'))}{tb('iso', 'Iso', 'Vista isométrica (4)', () => apiRef.current?.vista('iso'))}
        {tb('zoomsel', 'Zoom selección', 'Encuadra el tramo seleccionado (F)', () => apiRef.current?.zoomSel(), false, !sel)}
        {tb('dibujo', 'Dibujar', 'Arrastra desde un tramo para crear un ramal con sentido y longitud (D). Shift: plano vertical', () => setModo(m => (m === 'dibujo' ? 'normal' : 'dibujo')), modo === 'dibujo')}
        {tb('medir', 'Medir', 'Mide la distancia entre dos puntos (M)', () => setModo(m => (m === 'medir' ? 'normal' : 'medir')), modo === 'medir')}
        {tb('cotas', 'Cotas', 'Muestra la longitud de cada tramo, editable', () => setCotas(c => !c), cotas)}
        {tb('undo', '↶ Deshacer', 'Ctrl+Z', deshacer)}{tb('redo', '↷ Rehacer', 'Ctrl+Y', rehacer)}
        {tb('pdf', 'PDF 3D', 'Exporta la vista actual con leyenda y la tabla de tramos', pdf)}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}><Ductos3dPanel tramos={tramos} etiquetas={etq} seleccionado={selUid ?? null} seleccionados={multi.size > 1 ? multi : undefined} onSelect={clic} ajustar={ajuste} malla={paso} onContext={(uid, x, y) => setMenu({ uid, x, y })}
        colorPor={colorPor} filtro={{ linea: fLinea, aire: fAire, modo: fModo }} opac={opac} corteZ={corteOn ? cz : null} cotas={cotas} onLong={(u, mm) => update(C, u, { longitud: mm })} modo={modo} onDibujo={onDibujo} avisos={avisosSet} apiRef={apiRef} /></div>
    </div>
    <div data-testid="ed3-panel" style={{ width: 270, flexShrink: 0, overflow: 'auto', borderLeft: '1px solid #ccc', paddingLeft: 8 }}>
      <Button size="small" data-testid="v3d-encajar" onClick={() => setAjuste(n => n + 1)} title="Encuadra toda la red">Encajar</Button>
      <div style={{ margin: '8px 0 2px', fontWeight: 700, fontSize: 13 }}>Visualización</div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }}><span style={{ width: 92 }}>Color por</span><select data-testid="ed3-colorpor" value={colorPor} onChange={e => setColorPor(e.target.value as ColorPor)} style={{ fontSize: 12 }}>{([['ninguno', 'Ninguno'], ['aire', 'Tipo de aire'], ['diam', 'Diámetro'], ['linea', 'Línea'], ['espesor', 'Espesor']] as [ColorPor, string][]).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }}><span style={{ width: 92 }}>Solo línea</span><select data-testid="ed3-flinea" value={fLinea} onChange={e => setFLinea(e.target.value)} style={{ fontSize: 12, maxWidth: 150 }}><option value="">(todas)</option>{lineas.map(l => <option key={l} value={l}>{l}</option>)}</select></label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }}><span style={{ width: 92 }}>Solo aire</span><select data-testid="ed3-faire" value={fAire} onChange={e => setFAire(e.target.value)} style={{ fontSize: 12, maxWidth: 150 }}><option value="">(todos)</option>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
      {(fLinea || fAire) && <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }}><span style={{ width: 92 }}>Resto</span><select data-testid="ed3-fmodo" value={fModo} onChange={e => setFModo(e.target.value as 'atenuar' | 'ocultar')} style={{ fontSize: 12 }}><option value="atenuar">Atenuar</option><option value="ocultar">Ocultar</option></select></label>}
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }}><span style={{ width: 92 }}>Transparencia</span><input data-testid="ed3-opac" type="range" min={0.15} max={1} step={0.05} value={opac} onChange={e => setOpac(Number(e.target.value))} style={{ width: 120 }} title="Baja la opacidad para ver el interior y lo que queda detrás" /></label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }}><input type="checkbox" data-testid="ed3-corte" checked={corteOn} onChange={e => { setCorteOn(e.target.checked); if (e.target.checked) setCz(Math.round((zMin + zMax) / 2)); }} /><span>Corte horizontal Z ≤</span><input data-testid="ed3-cz" type="range" min={Math.round(zMin)} max={Math.round(zMax)} step={50} value={cz} disabled={!corteOn} onChange={e => setCz(Number(e.target.value))} style={{ width: 70 }} /><span style={{ color: '#555' }}>{cz}</span></label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '8px 0 0' }}><input type="checkbox" data-testid="ed3-vermalla" checked={verMalla} onChange={e => setVerMalla(e.target.checked)} /><span>Malla plano XY (mm)</span>
        <input data-testid="ed3-malla" value={malla} onChange={e => setMalla(e.target.value)} style={{ width: 62, fontSize: 12 }} title="Paso de la malla del plano XY" /></label>
      <div style={{ margin: '8px 0 4px', fontWeight: 700, fontSize: 13 }}>Crear desde el tramo seleccionado</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {btn('ramal', 'Ramal', 'Nuevo ramal que sale del final del tramo', b => ops.ramal(b))}
        {btn('cont', 'Continuación', 'Mismo tramo en otra zona, a continuación', b => ops.continuacion(b))}
        {btn('bif', 'Bifurcación', 'Continuación y dos ramales que se reparten el caudal', b => ops.bifurcar(b))}
        {btn('rep', 'Repetir tramo', 'Otro tramo igual a continuación, con mismo sentido, longitud, medidas y aire (E)', b => repetir(b))}
        {btn('copiar', 'Copiar rama', 'Copia el tramo con todo lo que cuelga de él (Ctrl+C)', () => copiar())}
        <Button size="small" data-testid="ed3-pegar" title="Pega la rama copiada como línea principal desplazada 500 mm (Ctrl+V)" onClick={pegar}>Pegar</Button>
        {btn('espejo', 'Duplicar en espejo', 'Copia la rama simétrica respecto al plano XZ (Y → −Y)', () => espejo())}
        {btn('trif', 'Trifurcación', 'Dos ramales y una continuación, caudal a tercios', b => ops.trifurcar(b))}
        <Button size="small" data-testid="ed3-principal" title="Nueva línea principal" onClick={() => { const antes = new Set((useStore.getState().project[C] ?? VACIO).map(r => r.uid)); useStore.getState().add(C, null); const n = (useStore.getState().project[C] ?? VACIO).find(r => !antes.has(r.uid)); if (n) { setSelected(C, n.uid); setCola(c => [...c, n.uid]); } }}>Línea principal</Button>
      </div>
      <div style={{ margin: '12px 0 4px', fontWeight: 700, fontSize: 13 }}>{sel ? `Tramo ${sel.codigo ?? ''} ${sel.linea ?? ''}` : 'Selecciona un tramo en el visor'}</div>
      {sel && <>
        {multi.size > 1 && <Text size={200} style={{ color: '#b45309', display: 'block' }}>{multi.size} tramos seleccionados: tipo, medidas, espesor y aire se aplican a todos.</Text>}
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '2px 0' }} title="Los cambios de tipo, medidas, espesor y aire se aplican también a todos sus ramales y continuaciones"><input type="checkbox" data-testid="ed3-prop" checked={prop} onChange={e => setProp(e.target.checked)} /><span>Aplicar también aguas abajo</span></label>
        <Text size={200} style={{ color: '#666' }}>{principal ? 'Línea principal' : sel.continuaDe ? 'Continuación' : 'Ramal'}</Text>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Sentido</span>
          <select data-testid="ed3-dir" value={sel.dir ?? '+X'} onChange={e => set({ dir: e.target.value as Dir3 })} style={{ fontSize: 12 }}>{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select></label>
        <Campo id="long" etiqueta="Longitud" valor={sel.longitud} onCommit={v => set({ longitud: v })} ayuda="Longitud del tramo en mm" />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Tipo conducto</span>
          <select data-testid="ed3-forma" value={sel.forma ?? (circ ? 'Circular' : 'Rectangular')} onChange={e => cambiarFormaT(e.target.value as NonNullable<DuctRow['forma']>)} style={{ fontSize: 12 }}>{FORMAS.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        {circ ? (sel.forma === 'Circular-espiro'
          ? <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Ø y espesor</span>
              <select data-testid="ed3-espiro" value={sel.fDiam ?? sel.eDiam ?? ''} onChange={e => setT({ fDiam: Number(e.target.value) }, esCirc)} style={{ fontSize: 12 }}>
                {!ESPIRO_DIAMETROS.includes(sel.fDiam ?? sel.eDiam ?? -1) && <option value={sel.fDiam ?? sel.eDiam ?? ''}>{`Ø${sel.fDiam ?? sel.eDiam ?? '—'} (no comercial)`}</option>}
                {ESPIRO_DIAMETROS.map(d => <option key={d} value={d}>{`Ø${d} · e=${espesorEspiro(d)} mm`}</option>)}</select></label>
          : <Campo id="diam" etiqueta="Diámetro" valor={sel.fDiam ?? sel.eDiam} onCommit={v => setT({ fDiam: v }, esCirc)} />)
          : <><Campo id="ancho" etiqueta="Ancho" valor={sel.fAncho ?? sel.eAncho} onCommit={v => setT({ fAncho: v }, r => !esCirc(r))} /><Campo id="alto" etiqueta="Alto" valor={sel.fAlto ?? sel.eAlto} onCommit={v => setT({ fAlto: v }, r => !esCirc(r))} /></>}
        {sel.forma !== 'Circular-espiro' && <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Espesor (mm)</span>
          <select data-testid="ed3-espesor" value={sel.espesor3d ?? 1} onChange={e => setT({ espesor3d: Number(e.target.value) }, r => r.forma !== 'Circular-espiro')} style={{ fontSize: 12 }}>{PEN_THK.map(t => <option key={t} value={t}>{t}</option>)}</select></label>}
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><span style={{ width: 92 }}>Tipo de aire</span>
          <select data-testid="ed3-aire" value={infoAire(sel.aire).id} onChange={e => setT({ aire: e.target.value as TipoAire })} style={{ fontSize: 12, maxWidth: 150 }}>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }}><input type="checkbox" data-testid="ed3-inv" checked={!!sel.aireInv} onChange={e => setT({ aireInv: e.target.checked })} /><span>Invertir flecha del aire</span></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }} title="Nomenclatura, p. ej. 100VENT5616"><span style={{ width: 92 }}>Nº línea</span>
          <input key={`ln-${sel.uid}-${sel.linea ?? ''}`} data-testid="ed3-linea" defaultValue={sel.linea ?? ''} style={{ width: 120, padding: '2px 6px', fontSize: 12 }} onBlur={e => { if (e.target.value !== (sel.linea ?? '')) set({ linea: e.target.value.trim() }); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label>
        {(() => { const n = nomenclatura(sel.linea); return n.servicio ? <Text size={100} style={{ color: '#444', display: 'block' }}>{`Ø hidráulico ${n.dh ?? '—'} · ${nombreServicio(n.servicio)} · línea ${n.num ?? '—'}`}</Text> : null; })()}
        {principal && <>
          <div style={{ margin: '8px 0 2px', fontSize: 12, fontWeight: 600 }}>Origen de la línea</div>
          <Campo id="x0" etiqueta="X0 (proa +)" valor={sel.x0 ?? 0} onCommit={v => set({ x0: v })} /><Campo id="y0" etiqueta="Y0 (babor +)" valor={sel.y0 ?? 0} onCommit={v => set({ y0: v })} /><Campo id="z0" etiqueta="Z0 (arriba +)" valor={sel.z0 ?? 0} onCommit={v => set({ z0: v })} />
        </>}
        <Text size={100} style={{ color: '#666', display: 'block', marginTop: 8 }}>Los cambios se aplican a la tabla de Ductos 3D al instante.</Text>
      </>}
      <div style={{ margin: '12px 0 4px', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: avisos.length ? '#b91c1c' : undefined }} data-testid="ed3-avisos-tit" onClick={() => setVerAvisos(v => !v)}>{verAvisos ? '▾' : '▸'} Avisos ({avisos.length})</div>
      {verAvisos && (avisos.length ? avisos.map((a, i) => <div key={i} data-testid="ed3-aviso" onClick={() => clic(a.uid)} style={{ fontSize: 12, cursor: 'pointer', margin: '2px 0', color: '#b91c1c' }}>{D.find(r => r.uid === a.uid)?.codigo}: {a.texto}</div>) : <Text size={200} style={{ color: '#2e7d32' }}>Sin avisos</Text>)}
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
