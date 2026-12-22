import { useEffect, useMemo, useState } from 'react';
import { Button } from '@fluentui/react-components';
import type { DuctRow } from '../engine/types';
import type { Tramo3d } from '../engine/ductos3d';
import type { ResultadoLim } from '../engine/spools3d';
import type { Api3d, Fondo3d } from './Ductos3dPanel';
import {
  giraGrupo, auditaUniones, fichasBridas, chequeoSeccion, sugiereReducciones, sugiereRegistros, codosReducidos, instantanea, comparaInst, malla3d, aObj, aGltf, aDxf3d, aIfc,
  COLOR_FAB, NOMBRE_FAB, type Instantanea,
} from '../engine/mejoras3d';
import { bomSpools, etiquetasPdf } from './informes3d';

/** Estado en localStorage (sobrevive a recargas; sin almacenamiento, se queda en memoria). */
export function useLocal<T>(clave: string, ini: T): [T, (v: T | ((o: T) => T)) => void] {
  const [v, setV] = useState<T>(() => { try { const s = localStorage.getItem(clave); return s ? (JSON.parse(s) as T) : ini; } catch { return ini; } });
  useEffect(() => { try { localStorage.setItem(clave, JSON.stringify(v)); } catch { /* sin almacenamiento */ } }, [clave, v]);
  return [v, setV];
}
export interface VistaG { nombre: string; cam: { p: [number, number, number]; t: [number, number, number] }; fondo: Fondo3d; inactivos: string[] }
export interface MedidaG { id: string; a: [number, number, number]; b: [number, number, number]; nota: string }
export interface OpsMas { insertarComp: (uid: string, it: never, extra?: Partial<DuctRow>) => string | null; punto: (uid: string, p: { cat: 'tapa'; sub: string; nombre: string; d: number }) => string | null }

interface Props {
  objetivos: string[]; radioKDef: number; setRadioKDef: (v: number) => void;
  D: DuctRow[]; lay: Map<string, Tramo3d>; spl: ResultadoLim; selUid: string | null; proyecto: string;
  update: (c: 'ducts3d', uid: string, p: Partial<DuctRow>) => void; seleccionar: (uid: string) => void; ops: OpsMas; api: Api3d | null;
  fondo: Fondo3d; setFondo: (f: Fondo3d) => void; medidas: MedidaG[]; setMedidas: (f: (o: MedidaG[]) => MedidaG[]) => void;
  fabColor: boolean; setFabColor: (b: boolean) => void; descarga: (url: string, nombre: string) => void; avisar: (m: string) => void;
}
const C = 'ducts3d' as const;
const SECC = ['Uniones', 'Codos', 'Grupo', 'Sugerencias', 'Producción', 'Revisiones', 'Vistas', 'Exportar'] as const;
const txt: React.CSSProperties = { fontSize: 12, lineHeight: 1.45 }, fila: React.CSSProperties = { ...txt, padding: '2px 4px', cursor: 'pointer', borderBottom: '1px solid #eee' };
const blob = (s: string, tipo: string) => URL.createObjectURL(new Blob([s], { type: tipo }));

/** Guarda la red 3D en el formato pedido (dxf, ifc, gltf, obj). */
export function guardaRed3d(f: string, D: DuctRow[], lay: Map<string, import('../engine/ductos3d').Tramo3d>, proyecto: string, descarga: (url: string, nombre: string) => void) {
  const m = malla3d(D, lay), base = `red_ductos_${new Date().toISOString().slice(0, 10)}`;
  if (f === 'dxf') descarga(blob(aDxf3d(m, lay), 'application/dxf'), `${base}.dxf`); else if (f === 'ifc') descarga(blob(aIfc(D, lay, proyecto || 'HVAC'), 'application/x-step'), `${base}.ifc`);
  else if (f === 'gltf') descarga(blob(aGltf(m), 'model/gltf+json'), `${base}.gltf`); else descarga(blob(aObj(m), 'text/plain'), `${base}.obj`);
}
export function Mas3dPanel(p: Props) {
  const { D, lay, spl, selUid } = p, [sec, setSec] = useState<(typeof SECC)[number]>('Uniones'), [maxAsp, setMaxAsp] = useState('3.5'), [velMax, setVelMax] = useState('12'), [cada, setCada] = useState('6'), [kRad, setKRad] = useState('1'), [alN, setAlN] = useState('2'), [alPos, setAlPos] = useState(''), [angPan, setAngPan] = useState('30'), [eje, setEje] = useState<'x' | 'y' | 'z'>('z'), [grados, setGrados] = useState('90'), [pivOrigen, setPivOrigen] = useState(false), [kDef, setKDef] = useState(String(p.radioKDef)), [lT, setLT] = useState('200');
  const [revs, setRevs] = useLocal<Instantanea[]>('hvac.d3.revs', []), [vistas, setVistas] = useLocal<VistaG[]>('hvac.d3.vistas', []), [nombre, setNombre] = useState(''), [rSel, setRSel] = useState(0);
  const n = (s: string) => Number(s.replace(',', '.')) || 0, cod = (u: string) => D.find(r => r.uid === u)?.codigo ?? u;
  const sel = D.find(r => r.uid === selUid), selT = selUid ? lay.get(selUid) : undefined;
  const uniones = useMemo(() => (sec === 'Uniones' ? auditaUniones(D, lay) : []), [sec, D, lay]);
  const fichas = useMemo(() => (sec === 'Uniones' ? fichasBridas(D, lay) : []), [sec, D, lay]);
  const seccion = useMemo(() => (sec === 'Uniones' ? chequeoSeccion(D, lay, { maxAspecto: n(maxAsp) || 3.5, velMax: n(velMax) || undefined }) : []), [sec, D, lay, maxAsp, velMax]); // eslint-disable-line react-hooks/exhaustive-deps
  const codosRed = useMemo(() => (sec === 'Codos' ? codosReducidos(lay) : []), [sec, lay]);
  const reds = useMemo(() => (sec === 'Sugerencias' ? sugiereReducciones(D, lay) : []), [sec, D, lay]);
  const regs = useMemo(() => (sec === 'Sugerencias' ? sugiereRegistros(D, lay, (n(cada) || 6) * 1000) : []), [sec, D, lay, cada]); // eslint-disable-line react-hooks/exhaustive-deps
  const dif = useMemo(() => (sec === 'Revisiones' && revs[rSel] ? comparaInst(revs[rSel], instantanea('actual', D, lay)) : null), [sec, revs, rSel, D, lay]);
  const lista = (h: { uid: string; texto: string; nivel?: string }[], vacio: string) => h.length ? h.map((x, i) => <div key={i} style={{ ...fila, color: x.nivel === 'info' ? '#475569' : '#b45309' }} onClick={() => p.seleccionar(x.uid)}>{x.nivel === 'info' ? 'ⓘ ' : '⚠ '}{x.texto}</div>) : <div style={{ ...txt, color: '#16a34a' }}>{vacio}</div>;

  const insertaReduccion = (r: ReturnType<typeof sugiereReducciones>[number]) => {
    const Lr = Math.max(120, Math.min((r.circ ? Math.abs(lay.get(r.uidA)!.d - r.d) : Math.max(Math.abs(lay.get(r.uidA)!.a - r.a), Math.abs(lay.get(r.uidA)!.h - r.h))) * 3, 400));
    const it = { clave: 'red:auto', kind: 'reduccion', familia: 'Reducciones', nombre: 'Reducción', detalle: '', largo: Lr, dSal: r.circ ? r.d : null, ficha: 'reducciones', copic: '', masa: null, avisos: [], cierra: false };
    const m = p.ops.insertarComp(r.uidA, it as never, r.circ ? { forma: 'Circular', fDiam: r.d, eDiam: r.d } : { forma: 'Rectangular', fAncho: r.a, fAlto: r.h, eAncho: r.a, eAlto: r.h, fDiam: null, eDiam: null }); p.avisar(m ?? 'Reducción insertada');
  };
  const spoolDeTramos = (id: string) => spl.spools.find(s => s.id === id)?.uids ?? [];
  const guardaVista = () => { const cam = p.api?.getCam(); if (!cam) return; setVistas(v => [...v, { nombre: nombre.trim() || `Vista ${v.length + 1}`, cam, fondo: p.fondo, inactivos: D.filter(r => r.inactivo).map(r => r.uid) }]); setNombre(''); };
  const aplicaVista = (v: VistaG) => { p.setFondo(v.fondo); const act = new Set(v.inactivos); for (const r of D) if (!!r.inactivo !== act.has(r.uid)) p.update(C, r.uid, { inactivo: act.has(r.uid) }); p.api?.setCam(v.cam); };
  const exporta = (f: string) => {
    const m = malla3d(D, lay); const base = `red_ductos_${new Date().toISOString().slice(0, 10)}`;
    if (f === 'dxf') p.descarga(blob(aDxf3d(m, lay), 'application/dxf'), `${base}.dxf`); else if (f === 'ifc') p.descarga(blob(aIfc(D, lay, p.proyecto || 'HVAC'), 'application/x-step'), `${base}.ifc`);
    else if (f === 'gltf') p.descarga(blob(aGltf(m), 'model/gltf+json'), `${base}.gltf`); else p.descarga(blob(aObj(m), 'text/plain'), `${base}.obj`);
  };

  return <div data-testid="mas3d">
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginBottom: 6 }}>{SECC.map(s => <Button key={s} size="small" appearance={s === sec ? 'primary' : 'secondary'} data-testid={`mas-${s}`} onClick={() => setSec(s)}>{s}</Button>)}</div>
    <div style={{ maxHeight: 420, overflow: 'auto' }}>
      {sec === 'Uniones' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Uniones embridadas ({uniones.length})</div>{lista(uniones, 'Sin incidencias en las uniones')}
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Sección y velocidad</div>
        <div style={{ ...txt, display: 'flex', gap: 8, alignItems: 'center' }}>Aspecto máx. <input data-testid="mas-asp" style={{ width: 44 }} value={maxAsp} onChange={e => setMaxAsp(e.target.value)} />:1 · Vel. máx. <input data-testid="mas-vel" style={{ width: 44 }} value={velMax} onChange={e => setVelMax(e.target.value)} /> m/s</div>
        {lista(seccion, 'Todo dentro de los límites')}
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Ficha de bridas y anillos ({fichas.length})</div>
        {fichas.length ? <table style={{ ...txt, borderCollapse: 'collapse', width: '100%' }} data-testid="mas-fichas"><thead><tr style={{ textAlign: 'left' }}><th>Unión</th><th>Cara</th><th>Ext.</th><th>Patrón</th><th>n</th><th>Ø tal.</th><th>e</th></tr></thead>
          <tbody>{fichas.map((f, i) => <tr key={i} style={{ cursor: 'pointer', borderTop: '1px solid #eee' }} onClick={() => p.seleccionar(f.uid)}><td>{f.ref}</td><td>{f.cara}{f.estanca ? ' (estanca)' : ''}</td><td>{f.exterior}</td><td>{f.patron}</td><td>{f.n}</td><td>{f.dTal}</td><td>{f.espesor}</td></tr>)}</tbody></table> : <div style={txt}>Sin bridas ni anillos de penetración.</div>}
      </>}
      {sec === 'Codos' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Radio del codo de entrada del tramo {sel ? sel.codigo : '(elige uno)'}</div>
        <div style={{ ...txt, display: 'flex', gap: 6, alignItems: 'center' }}>× ancho (Ø en circular): <input data-testid="mas-kr" style={{ width: 50 }} value={kRad} onChange={e => setKRad(e.target.value)} />
          <Button size="small" data-testid="mas-kr-ok" disabled={!sel} onClick={() => sel && p.update(C, sel.uid, { radioK: n(kRad) > 0 ? n(kRad) : undefined })}>Aplicar</Button>
          <Button size="small" disabled={!sel} onClick={() => sel && p.update(C, sel.uid, { radioK: undefined })}>Por defecto (1)</Button></div>
        <div style={{ ...txt, color: '#555' }}>Actual: {sel?.radioK ? `${sel.radioK}×` : '1× (por defecto)'}. Si no cabe entre los tramos, se reduce solo.</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Radio por defecto de todos los codos</div>
        <div style={{ ...txt, display: 'flex', gap: 6, alignItems: 'center' }}>× ancho (Ø): <input data-testid="mas-kdef" style={{ width: 50 }} value={kDef} onChange={e => setKDef(e.target.value)} />
          <Button size="small" data-testid="mas-kdef-ok" onClick={() => p.setRadioKDef(n(kDef) > 0 ? n(kDef) : 1)}>Aplicar a todo</Button>
          <Button size="small" data-testid="mas-klin" disabled={!sel} title="Fija ese radio en todos los tramos de la línea del tramo seleccionado" onClick={() => { if (!sel) return; for (const r of D) if (r.linea === sel.linea) p.update(C, r.uid, { radioK: n(kRad) > 0 ? n(kRad) : undefined }); p.avisar(`Radio ${n(kRad) || 1}× en la línea ${sel.linea}`); }}>Aplicar a la línea</Button></div>
        <div style={{ ...txt, color: '#555' }}>Actual: {p.radioKDef}×. El de un tramo (arriba) manda sobre el general.</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Tipo de codo de entrada del tramo {sel ? sel.codigo : ''}</div>
        <div style={{ ...txt, display: 'flex', gap: 4 }}>{([['arco', 'Arco simple'], ['recto', 'Con tramos rectos'], ['dosRadios', 'Ancho variable (dos radios)']] as const).map(([k, t]) => <Button key={k} size="small" data-testid={`mas-codo-${k}`} disabled={!sel} appearance={(sel?.codoTipo ?? 'arco') === k ? 'primary' : 'secondary'} onClick={() => sel && p.update(C, sel.uid, { codoTipo: k === 'arco' ? undefined : k })}>{t}</Button>)}</div>
        <div style={{ ...txt, color: '#555' }}>Con tramos rectos: la pieza lleva un tramo recto a cada lado (½ ancho, mín. 100 mm). Ancho variable: en rectangulares, el ancho pasa del tramo de entrada al de salida a lo largo del codo.</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Pieza de derivación del ramal {sel ? sel.codigo : ''} (rectangulares)</div>
        <div style={{ ...txt, display: 'flex', gap: 4 }}>{([['cruce', 'Te'], ['zapato', 'Zapato'], ['tRadio', 'T con radio']] as const).map(([k, t]) => <Button key={k} size="small" data-testid={`mas-der-${k}`} disabled={!sel?.padre} appearance={(sel?.derivTipo ?? 'cruce') === k ? 'primary' : 'secondary'} onClick={() => sel && p.update(C, sel.uid, { derivTipo: k === 'cruce' ? undefined : k })}>{t}</Button>)}</div>
        <div style={{ ...txt, color: '#555' }}>{sel?.padre ? 'Zapato: radio de garganta solo aguas abajo. T con radio: a ambos lados (r = ¼ del ancho del ramal, máx. 150 mm).' : 'Elige un ramal (tramo que cuelga de otro).'}</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Pantalón (Y) al final del tramo {sel ? sel.codigo : ''}</div>
        <div style={{ ...txt, display: 'flex', gap: 6, alignItems: 'center' }}>Ángulo de cada salida <input data-testid="mas-pan-ang" style={{ width: 44 }} value={angPan} onChange={e => setAngPan(e.target.value)} />°
          <Button size="small" data-testid="mas-pan-ok" disabled={!sel} onClick={() => { if (!sel) return; const m = (p.ops as unknown as { pantalon: (u: string, a: number) => string | null }).pantalon(sel.uid, n(angPan) || 30); p.avisar(m ?? 'Pantalón creado'); }}>Crear pantalón</Button></div>
        <div style={{ ...txt, color: '#555' }}>Dos salidas simétricas con la mitad del caudal y la misma sección total; la pieza de transición se dibuja en el visor.</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Longitud de la pieza seleccionada</div>
        <div style={{ ...txt, display: 'flex', gap: 6, alignItems: 'center' }}><input data-testid="mas-lt" style={{ width: 70 }} value={lT} onChange={e => setLT(e.target.value)} /> mm
          <Button size="small" data-testid="mas-lt-ok" disabled={!sel?.comp || n(lT) <= 0} onClick={() => sel && p.update(C, sel.uid, { longitud: n(lT) })}>Aplicar</Button></div>
        <div style={{ ...txt, color: '#555' }}>{sel?.comp ? `Pieza: ${sel.comp.nombre} · ${Math.round(selT?.long ?? 0)} mm` : 'Elige una transición, reducción u otra pieza en línea.'}</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Cambio de sección excéntrico en el tramo {sel ? sel.codigo : ''}</div>
        <div style={{ ...txt, display: 'flex', gap: 4, flexWrap: 'wrap' }}>{([[undefined, 'Concéntrico'], ['arriba', 'Alineado arriba'], ['abajo', 'Alineado abajo'], ['babor', 'Alineado babor'], ['estribor', 'Alineado estribor']] as const).map(([k, t]) => <Button key={t} size="small" data-testid={`mas-exc-${k ?? 'conc'}`} disabled={!sel} appearance={sel?.reducExc === k ? 'primary' : 'secondary'} onClick={() => sel && p.update(C, sel.uid, { reducExc: k })}>{t}</Button>)}</div>
        <div style={{ ...txt, color: '#555' }}>Vale cuando este tramo tiene otra sección que el anterior: la pared del lado elegido queda a ras y el resto de la línea se desplaza.</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Álabes del codo de entrada del tramo {sel ? sel.codigo : ''} (rectangulares)</div>
        <div style={{ ...txt, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>Nº <input data-testid="mas-al-n" style={{ width: 36 }} value={alN} onChange={e => setAlN(e.target.value)} /> posiciones 0–1 (separadas por ;) <input data-testid="mas-al-pos" style={{ width: 110 }} placeholder="auto" value={alPos} onChange={e => setAlPos(e.target.value)} />
          <Button size="small" data-testid="mas-al-ok" disabled={!sel} onClick={() => { if (!sel) return; const k = Math.max(0, Math.round(n(alN))), ps = alPos.split(/[;]/).map(x => n(x)).filter((_, i, a) => a.length === k && alPos.trim()); p.update(C, sel.uid, { alabes: { n: k, pos: ps.length === k && k > 0 ? ps : undefined } }); }}>Aplicar</Button>
          <Button size="small" data-testid="mas-al-auto" disabled={!sel} onClick={() => sel && p.update(C, sel.uid, { alabes: undefined })}>Quitar álabes</Button></div>
        <div style={{ ...txt, color: '#555' }}>{sel?.alabes ? `A mano: ${sel.alabes.n} álabes${sel.alabes.pos ? ' en ' + sel.alabes.pos.join('; ') : ' repartidos'}.` : 'Sin álabes (solo se dibujan si se piden aquí).'} 0 = pared interior, 1 = exterior; nº 0 = sin álabes. Se ven en el visor.</div>
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Codos con radio reducido ({codosRed.length})</div>
        {codosRed.length ? codosRed.map(c => <div key={c.uid} style={fila} onClick={() => p.seleccionar(c.uid)}>⚠ {cod(c.uid)}: el radio pedido no cabe; queda en {c.R} mm</div>) : <div style={{ ...txt, color: '#16a34a' }}>Todos los codos tienen el radio pedido</div>}
        <div style={{ ...txt, color: '#555', marginTop: 6 }}>Los codos rectangulares con R/W bajo llevan álabes (deflectores) según la tabla 1E-1; se dibujan en el visor.</div>
      </>}
      {sec === 'Grupo' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Girar las líneas seleccionadas ({p.objetivos.length} tramo{p.objetivos.length === 1 ? '' : 's'})</div>
        <div style={{ ...txt, color: '#555' }}>Se giran las líneas completas (con todo lo que cuelga) como un bloque. Elige tramos con Ctrl+clic o ventana.</div>
        <div style={{ ...txt, display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>Eje <select data-testid="mas-g-eje" value={eje} onChange={e => setEje(e.target.value as 'x' | 'y' | 'z')}><option value="z">Z (vertical)</option><option value="x">X (proa-popa)</option><option value="y">Y (babor-estribor)</option></select>
          Ángulo <input data-testid="mas-g-ang" style={{ width: 50 }} value={grados} onChange={e => setGrados(e.target.value)} />°</div>
        <label style={txt}><input type="checkbox" checked={pivOrigen} onChange={e => setPivOrigen(e.target.checked)} /> Girar alrededor del origen del barco (0,0,0), no del centro de las líneas</label>
        <div style={{ marginTop: 4 }}><Button size="small" appearance="primary" data-testid="mas-g-ok" disabled={!p.objetivos.length || !n(grados)} onClick={() => { const pa = giraGrupo(D, p.objetivos, eje, n(grados), pivOrigen ? [0, 0, 0] : undefined); for (const [u, v] of Object.entries(pa)) p.update(C, u, v); p.avisar(`${Object.keys(pa).length} tramos girados ${n(grados)}° alrededor de ${eje.toUpperCase()}`); }}>Girar</Button></div>
        <div style={{ ...txt, color: '#555', marginTop: 4 }}>Positivo = sentido antihorario mirando hacia el eje. Los ángulos que no son múltiplos de 90° dejan los tramos en sentido libre.</div>
      </>}
      {sec === 'Sugerencias' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Cambios de sección sin pieza ({reds.length})</div>
        {reds.length ? reds.map((r, i) => <div key={i} style={{ ...fila, display: 'flex', justifyContent: 'space-between', gap: 6 }}><span onClick={() => p.seleccionar(r.uidB)}>{r.texto}</span><Button size="small" data-testid={`mas-red-${i}`} onClick={() => insertaReduccion(r)}>Insertar</Button></div>) : <div style={{ ...txt, color: '#16a34a' }}>No faltan reducciones</div>}
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Registros de inspección sugeridos ({regs.length})</div>
        <div style={txt}>Cada <input data-testid="mas-cada" style={{ width: 40 }} value={cada} onChange={e => setCada(e.target.value)} /> m y tras damper/válvula</div>
        {regs.slice(0, 40).map((r, i) => <div key={i} style={fila} onClick={() => p.seleccionar(r.uid)}>{cod(r.uid)} @ {r.d} mm · {r.motivo}</div>)}
        <Button size="small" data-testid="mas-regs" disabled={!regs.length} style={{ marginTop: 4 }} onClick={() => { let k = 0; for (const r of regs) if (!p.ops.punto(r.uid, { cat: 'tapa', sub: 'tapas', nombre: 'Registro de inspección', d: r.d })) k++; p.avisar(`${k} registro(s) añadidos`); }}>Añadir los {regs.length} registros</Button>
      </>}
      {sec === 'Producción' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Estado de fabricación por spool</div>
        <label style={txt}><input type="checkbox" data-testid="mas-fabcolor" checked={p.fabColor} onChange={e => p.setFabColor(e.target.checked)} /> Colorear el visor por estado ({Object.entries(NOMBRE_FAB).map(([k, v]) => `${v}`).join(' · ')})</label>
        {spl.spools.map(s => { const est = D.find(r => r.uid === s.uids[0].split('#')[0])?.fab ?? 'pendiente'; return <div key={s.id} style={{ ...txt, display: 'flex', gap: 4, alignItems: 'center', borderBottom: '1px solid #eee', padding: '2px 0' }}>
          <b style={{ width: 40 }}>{s.id}</b><span style={{ width: 70, color: '#555' }}>{s.linea}</span><span style={{ width: 12, height: 12, background: '#' + COLOR_FAB[est].toString(16).padStart(6, '0'), display: 'inline-block' }} />
          {(['pendiente', 'cortado', 'montado'] as const).map(e2 => <Button key={e2} size="small" appearance={e2 === est ? 'primary' : 'secondary'} data-testid={`fab-${s.id}-${e2}`} onClick={() => { for (const u of spoolDeTramos(s.id)) { const base = u.split('#')[0]; p.update(C, base, { fab: e2 }); } }}>{NOMBRE_FAB[e2]}</Button>)}</div>; })}
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Etiquetas de spool</div>
        <Button size="small" data-testid="mas-etq" disabled={!spl.spools.length} onClick={async () => { const b = await etiquetasPdf(p.proyecto, bomSpools(spl.D2, spl.lay2, spl)); p.descarga(URL.createObjectURL(b), 'etiquetas_spools.pdf'); }}>PDF de etiquetas (10 por hoja)</Button>
        <div style={{ ...txt, color: '#555', marginTop: 4 }}>El isométrico de cada spool con cotas, bridas y marca sigue en Spools → PDF / DXF.</div>
      </>}
      {sec === 'Revisiones' && <>
        <div style={{ ...txt, display: 'flex', gap: 4 }}><input data-testid="mas-rev-nombre" placeholder="Nombre (Rev. A…)" style={{ flex: 1 }} value={nombre} onChange={e => setNombre(e.target.value)} />
          <Button size="small" data-testid="mas-rev-guardar" onClick={() => { setRevs(r => [...r, instantanea(nombre.trim() || `Rev. ${r.length + 1}`, D, lay)]); setNombre(''); }}>Guardar la actual</Button></div>
        {revs.map((r, i) => <div key={i} style={{ ...fila, background: i === rSel ? '#e0f2fe' : undefined, display: 'flex', justifyContent: 'space-between' }} onClick={() => setRSel(i)}><span>{r.nombre} · {new Date(r.fecha).toLocaleString('es-ES')} · {r.tramos.length} tramos</span><Button size="small" onClick={e => { e.stopPropagation(); setRevs(o => o.filter((_, k) => k !== i)); setRSel(0); }}>✕</Button></div>)}
        {dif && <div data-testid="mas-dif"><div style={{ ...txt, fontWeight: 700, marginTop: 6 }}>Frente a «{revs[rSel].nombre}»: {dif.nuevos.length} nuevos · {dif.borrados.length} borrados · {dif.cambiados.length} cambiados</div>
          {dif.nuevos.length > 0 && <div style={{ ...txt, color: '#16a34a' }}>+ {dif.nuevos.join(', ')}</div>}{dif.borrados.length > 0 && <div style={{ ...txt, color: '#dc2626' }}>− {dif.borrados.join(', ')}</div>}
          {dif.cambiados.map(c => <div key={c.uid} style={fila} onClick={() => p.seleccionar(c.uid)}>≠ {c.texto}</div>)}</div>}
        {!revs.length && <div style={txt}>Guarda una revisión para poder comparar después.</div>}
      </>}
      {sec === 'Vistas' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Vistas guardadas (cámara + fondo + líneas activas)</div>
        <div style={{ ...txt, display: 'flex', gap: 4 }}><input data-testid="mas-vista-nombre" placeholder="Nombre" style={{ flex: 1 }} value={nombre} onChange={e => setNombre(e.target.value)} /><Button size="small" data-testid="mas-vista-guardar" onClick={guardaVista}>Guardar vista</Button></div>
        {vistas.map((v, i) => <div key={i} style={{ ...fila, display: 'flex', justifyContent: 'space-between' }}><span onClick={() => aplicaVista(v)}>{v.nombre}</span><Button size="small" onClick={() => setVistas(o => o.filter((_, k) => k !== i))}>✕</Button></div>)}
        <div style={{ ...txt, fontWeight: 700, marginTop: 8 }}>Mediciones guardadas ({p.medidas.length})</div>
        <div style={{ ...txt, color: '#555' }}>Con «Medir» elige dos puntos: la medida se guarda aquí.</div>
        {p.medidas.map(m => { const d = [m.b[0] - m.a[0], m.b[1] - m.a[1], m.b[2] - m.a[2]]; return <div key={m.id} style={{ ...txt, display: 'flex', gap: 4, alignItems: 'center', borderBottom: '1px solid #eee' }}>
          <b>{Math.round(Math.hypot(...d))} mm</b><span style={{ color: '#555' }}>ΔX {Math.round(d[0])} ΔY {Math.round(d[1])} ΔZ {Math.round(d[2])}</span>
          <input style={{ flex: 1 }} placeholder="nota" value={m.nota} onChange={e => p.setMedidas(o => o.map(x => (x.id === m.id ? { ...x, nota: e.target.value } : x)))} /><Button size="small" onClick={() => p.setMedidas(o => o.filter(x => x.id !== m.id))}>✕</Button></div>; })}
        {p.medidas.length > 0 && <Button size="small" onClick={() => p.descarga(blob(['dx;dy;dz;dist;nota', ...p.medidas.map(m => `${Math.round(m.b[0] - m.a[0])};${Math.round(m.b[1] - m.a[1])};${Math.round(m.b[2] - m.a[2])};${Math.round(Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1], m.b[2] - m.a[2]))};${m.nota}`)].join('\n'), 'text/csv'), 'mediciones.csv')}>Descargar CSV</Button>}
      </>}
      {sec === 'Exportar' && <>
        <div style={{ ...txt, fontWeight: 700 }}>Red de ductos para otros programas</div>
        <div style={{ ...txt, color: '#555' }}>Un sólido por tramo (sin codos ni reducciones curvos). Unidades mm; X proa, Y babor, Z arriba (glTF: m, Y arriba).</div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>{[['dxf', 'DXF 3D'], ['ifc', 'IFC 4'], ['gltf', 'glTF'], ['obj', 'OBJ']].map(([k, t]) => <Button key={k} size="small" data-testid={`mas-exp-${k}`} onClick={() => exporta(k)}>{t}</Button>)}</div>
      </>}
    </div>
  </div>;
}
