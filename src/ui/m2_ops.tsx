import { tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Text } from '@fluentui/react-components';
import { DuctRow, DesignData, ESTADOS_LINEA, GrilleRow } from '../engine/types';
import { DUCT_TYPE_TABLE } from '../engine/defaults';
import { catalogoTerminales } from '../engine/terminales';
import { useStore } from '../store';
import { useNav } from '../nav';
import { SECCIONES } from './seccionesM6';
import { opcionesComponentes, tramoAnterior } from '../engine/componentesLinea';
import { FiltroDuctos, FILTRO_VACIO, hayFiltro, propuestaRedimension, aplicarRedimension, PropuestaRedim, OpcionesRedim } from '../engine/ductosOps';

const sel: React.CSSProperties = { height: 26, fontSize: 13, border: '1px solid var(--border, #bbb)', borderRadius: 4, background: 'var(--surface, #fff)', color: 'inherit', maxWidth: 150 };
const fmt1 = (v: number | null | undefined, d = 2) => (v == null ? '—' : v.toLocaleString('es-ES', { maximumFractionDigits: d }));
const dim = (f: PropuestaRedim['forma'], g: { fAlto: number | null; fAncho: number | null; fDiam: number | null }) =>
  f.startsWith('Circular') ? (g.fDiam ? `Ø${g.fDiam}` : '—') : (g.fAlto && g.fAncho ? `${g.fAncho}×${g.fAlto}` : '—');

/* ------------------------------------ Filtros y vistas guardadas ------------------------------------ */
interface Vista { nombre: string; filtro: FiltroDuctos; ocultas: string[] }
const KEY_VISTAS = 'hvac.vistasDuctos';
const leerVistas = (): Vista[] => { try { const v = JSON.parse(localStorage.getItem(KEY_VISTAS) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const guardarVistas = (v: Vista[]) => { try { localStorage.setItem(KEY_VISTAS, JSON.stringify(v)); } catch { /* */ } };

/** Barra de filtros (sistema, bloque, estado, tipo, solo con avisos), selector de columnas y vistas guardadas. */
export function BarraFiltros({ ducts, filtro, setFiltro, api, nVisibles }: { ducts: DuctRow[]; filtro: FiltroDuctos; setFiltro: (f: FiltroDuctos) => void; api: any; nVisibles: number }) {
  const [vistas, setVistas] = useState<Vista[]>(leerVistas); const [nombre, setNombre] = useState(''); const [, setTic] = useState(0);
  const sistemas = useMemo(() => [...new Set(ducts.map(r => r.sistema).filter(x => x != null).map(String))].sort((a, b) => Number(a) - Number(b)), [ducts]);
  const bloques = useMemo(() => [...new Set(ducts.map(r => r.bloque).filter(Boolean))].sort(), [ducts]);
  const columnas: { id: string; nombre: string; visible: boolean }[] = (api?.getColumns?.() ?? []).filter((c: any) => !['id', 'ag-Grid-SelectionColumn'].includes(c.getColId()))
    .map((c: any) => ({ id: c.getColId(), nombre: String(c.getColDef().headerName ?? c.getColId()), visible: c.isVisible() }));
  const ocultas = columnas.filter(c => !c.visible).map(c => c.id);
  const aplicarVista = (n: string) => { const v = vistas.find(x => x.nombre === n); if (!v || !api) return; setFiltro({ ...FILTRO_VACIO, ...v.filtro }); api.setColumnsVisible(columnas.map(c => c.id), true); if (v.ocultas.length) api.setColumnsVisible(v.ocultas, false); setTic(t => t + 1); };
  const guardar = () => { const n = nombre.trim(); if (!n) return; const nv = [...vistas.filter(v => v.nombre !== n), { nombre: n, filtro, ocultas }]; setVistas(nv); guardarVistas(nv); setNombre(''); };
  const borrar = (n: string) => { const nv = vistas.filter(v => v.nombre !== n); setVistas(nv); guardarVistas(nv); };
  const S = (k: keyof FiltroDuctos, titulo: string, opciones: [string, string][]) => (
    <select style={sel} title={titulo} value={String(filtro[k])} onChange={e => setFiltro({ ...filtro, [k]: e.target.value })}>
      <option value="">{`${titulo}: todos`}</option>{opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>);
  return (
    <div data-testid="barra-filtros" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', fontSize: 13, padding: '2px 4px' }}>
      <b>Filtros</b>
      {S('sistema', 'Sistema', sistemas.map(s => [s, s]))}
      {S('bloque', 'Bloque', bloques.map(b => [b, b]))}
      {S('estado', 'Estado', ESTADOS_LINEA.map(e => [e[0], e[1]]))}
      {S('forma', 'Tipo', ['Circular', 'Circular-espiro', 'Rectangular', 'Oval'].map(f => [f, f]))}
      <label style={{ display: 'flex', alignItems: 'center', gap: 3 }} title="Solo las líneas que tienen incumplimientos o avisos"><input type="checkbox" checked={filtro.soloAvisos} onChange={e => setFiltro({ ...filtro, soloAvisos: e.target.checked })} />Solo con avisos</label>
      <Button size="small" disabled={!hayFiltro(filtro)} onClick={() => setFiltro(FILTRO_VACIO)}>Limpiar</Button>
      {hayFiltro(filtro) && <span style={{ color: 'var(--subtle)' }}>{`${nVisibles} de ${ducts.length} líneas`}</span>}
      <span style={{ flex: 1 }} />
      <details style={{ position: 'relative' }}><summary style={{ cursor: 'pointer', listStyle: 'none', border: '1px solid var(--border, #bbb)', borderRadius: 4, padding: '2px 8px' }} onClick={() => setTic(t => t + 1)}>{`Columnas${ocultas.length ? ` (${ocultas.length} ocultas)` : ''} ▾`}</summary>
        <div style={{ position: 'absolute', right: 0, zIndex: 20, background: 'var(--surface, #fff)', border: '1px solid var(--border, #ccc)', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.25)', padding: 8, maxHeight: 320, overflow: 'auto', minWidth: 220 }}>
          {columnas.map(c => <label key={c.id} style={{ display: 'flex', gap: 6, padding: '1px 0', whiteSpace: 'nowrap' }}><input type="checkbox" checked={c.visible} onChange={e => { api.setColumnsVisible([c.id], e.target.checked); setTic(t => t + 1); }} />{c.nombre}</label>)}
          {ocultas.length > 0 && <Button size="small" style={{ marginTop: 6 }} onClick={() => { api.setColumnsVisible(ocultas, true); setTic(t => t + 1); }}>Mostrar todas</Button>}
        </div></details>
      <select style={sel} title="Vistas guardadas (filtros + columnas visibles)" value="" onChange={e => e.target.value && aplicarVista(e.target.value)}>
        <option value="">{`Vistas${vistas.length ? ` (${vistas.length})` : ''}…`}</option>{vistas.map(v => <option key={v.nombre} value={v.nombre}>{v.nombre}</option>)}</select>
      <input value={nombre} onChange={e => setNombre(e.target.value)} onKeyDown={e => e.key === 'Enter' && guardar()} placeholder="Nombre de la vista" style={{ ...sel, width: 120, padding: '0 6px' }} />
      <Button size="small" disabled={!nombre.trim()} onClick={guardar} title="Guarda los filtros y las columnas visibles actuales con ese nombre">Guardar vista</Button>
      {vistas.length > 0 && <select style={sel} title="Borrar una vista guardada" value="" onChange={e => e.target.value && confirm(tr(`¿Borrar la vista «${e.target.value}»?`)) && borrar(e.target.value)}>
        <option value="">Borrar vista…</option>{vistas.map(v => <option key={v.nombre} value={v.nombre}>{v.nombre}</option>)}</select>}
    </div>
  );
}

/* -------------------------------------------- Edición en lote -------------------------------------------- */
type CampoLote = 'estado' | 'bloque' | 'sistema' | 'forma' | 'tipo' | 'terminal';
export function DialogoLote({ filas, ambito, grilles, onClose, onApply }: { filas: DuctRow[]; ambito: string; grilles: GrilleRow[]; onClose: () => void; onApply: (parches: Record<string, Record<string, unknown>>) => void }) {
  const [usar, setUsar] = useState<Record<CampoLote, boolean>>({ estado: false, bloque: false, sistema: false, forma: false, tipo: false, terminal: false });
  const [v, setV] = useState({ estado: 'pendiente', bloque: '', sistema: '', forma: 'Circular', tipo: '3', terminal: '' });
  const cat = useMemo(() => catalogoTerminales(grilles), [grilles]);
  const alguno = Object.values(usar).some(Boolean);
  const aplicar = () => {
    const parches: Record<string, Record<string, unknown>> = {};
    for (const r of filas) {
      const p: Record<string, unknown> = {};
      if (usar.estado) p.estado = v.estado;
      if (usar.bloque) p.bloque = v.bloque.trim();
      if (usar.sistema) p.sistema = v.sistema.trim() === '' ? null : Number(v.sistema.replace(',', '.'));
      if (usar.forma) Object.assign(p, v.forma.startsWith('Circular') ? { forma: v.forma, fAlto: null, fAncho: null } : { forma: v.forma, fDiam: null });
      if (usar.tipo) p.tipo = Number(v.tipo);
      if (usar.terminal) p.terminal = v.terminal;
      parches[r.uid] = p;
    }
    onApply(parches);
  };
  const fila = (k: CampoLote, titulo: string, ctrl: React.ReactNode) => (
    <label style={{ display: 'grid', gridTemplateColumns: '24px 150px 1fr', gap: 6, alignItems: 'center', padding: '3px 0' }}>
      <input type="checkbox" checked={usar[k]} onChange={e => setUsar({ ...usar, [k]: e.target.checked })} /><span>{titulo}</span><span onClick={e => e.preventDefault()}>{ctrl}</span></label>);
  const inp: React.CSSProperties = { ...sel, maxWidth: 260, width: '100%', padding: '0 6px' };
  return (
    <Dialog open onOpenChange={(_, d) => !d.open && onClose()}>
      <DialogSurface style={{ maxWidth: 560 }}><DialogBody>
        <DialogTitle>Edición en lote</DialogTitle>
        <DialogContent>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{`${filas.length} ${filas.length === 1 ? 'línea' : 'líneas'} · ${ambito}`}</div>
          <Text size={200} style={{ color: 'var(--subtle)' }}>Marca los campos que quieres cambiar; se aplican a todas las líneas del ámbito de una sola vez (un único «Deshacer»).</Text>
          <div style={{ marginTop: 8 }}>
            {fila('estado', 'Estado', <select style={inp} value={v.estado} onChange={e => setV({ ...v, estado: e.target.value })}>{ESTADOS_LINEA.map(e => <option key={e[0]} value={e[0]}>{e[1]}</option>)}</select>)}
            {fila('bloque', 'Bloque', <input style={inp} value={v.bloque} onChange={e => setV({ ...v, bloque: e.target.value })} />)}
            {fila('sistema', 'Sistema', <input style={inp} inputMode="decimal" value={v.sistema} onChange={e => setV({ ...v, sistema: e.target.value })} />)}
            {fila('forma', 'Tipo de conducto', <select style={inp} value={v.forma} onChange={e => setV({ ...v, forma: e.target.value })}>{['Circular', 'Circular-espiro', 'Rectangular', 'Oval'].map(f => <option key={f}>{f}</option>)}</select>)}
            {fila('tipo', 'Tipo (velocidad)', <select style={inp} value={v.tipo} onChange={e => setV({ ...v, tipo: e.target.value })}>{DUCT_TYPE_TABLE.map(t => <option key={t.id} value={t.id}>{t.id} · {t.label}</option>)}</select>)}
            {fila('terminal', 'Terminal', <select style={inp} value={v.terminal} onChange={e => setV({ ...v, terminal: e.target.value })}><option value="">Ninguno</option>{cat.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>)}
          </div>
          {usar.forma && <Text size={200} style={{ color: 'var(--warn)' }}>Al cambiar el tipo de conducto se borran las medidas que ya no corresponden (diámetro o alto/ancho).</Text>}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button appearance="primary" disabled={!alguno || !filas.length} onClick={aplicar}>{`Aplicar a ${filas.length}`}</Button>
        </DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
  );
}

/* ---------------------------------------- Redimensionado en cascada ---------------------------------------- */
export function DialogoRedim({ ducts, design, uidsSel, uidsVisibles, onClose, onApply }: { ducts: DuctRow[]; design: DesignData; uidsSel: string[]; uidsVisibles: string[]; onClose: () => void; onApply: (rows: DuctRow[], n: number) => void }) {
  const [ambito, setAmbito] = useState<'sel' | 'vis'>(uidsSel.length > 1 ? 'sel' : 'vis');
  const [mantenerAlto, setMantenerAlto] = useState(false); const [ajustarTodas, setAjustarTodas] = useState(false);
  const o: OpcionesRedim = { uids: ambito === 'sel' ? uidsSel : uidsVisibles, mantenerAlto, ajustarTodas };
  const props = useMemo(() => propuestaRedimension(ducts, design, o), [ducts, design, ambito, mantenerAlto, ajustarTodas, uidsSel, uidsVisibles]); // eslint-disable-line react-hooks/exhaustive-deps
  const [quitadas, setQuitadas] = useState<Set<string>>(new Set()); useEffect(() => setQuitadas(new Set()), [ambito, mantenerAlto, ajustarTodas]);
  const elegidas = props.filter(p => p.cambia && !quitadas.has(p.uid));
  const th: React.CSSProperties = { textAlign: 'left', padding: '3px 6px', background: 'var(--hdr)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }, td: React.CSSProperties = { padding: '3px 6px', whiteSpace: 'nowrap' };
  return (
    <Dialog open onOpenChange={(_, d) => !d.open && onClose()}>
      <DialogSurface style={{ maxWidth: 980, width: '94vw' }}><DialogBody>
        <DialogTitle>Redimensionar por velocidad</DialogTitle>
        <DialogContent style={{ maxHeight: '68vh', overflow: 'auto' }}>
          <Text size={200} style={{ color: 'var(--subtle)' }}>Propone la sección mínima de cada tramo con caudal para que su velocidad no supere la teórica (la de la fila o la de los datos de diseño). Circular: Ø según el paso de diseño; espiro: tabla 4A-2; rectangular: relación de aspecto de diseño. Los ovales no se tocan.</Text>
          <div style={{ fontSize: 12, color: 'var(--subtle)' }}>{`Paso de diseño: ${design.paso} mm · Relación de aspecto: ${design.relacionAspecto}:1`}</div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', margin: '8px 0', fontSize: 13 }}>
            <label><input type="radio" checked={ambito === 'sel'} disabled={uidsSel.length < 1} onChange={() => setAmbito('sel')} /> {`Selección (${uidsSel.length})`}</label>
            <label><input type="radio" checked={ambito === 'vis'} onChange={() => setAmbito('vis')} /> {`Líneas visibles (${uidsVisibles.length})`}</label>
            <label><input type="checkbox" checked={mantenerAlto} onChange={e => setMantenerAlto(e.target.checked)} /> Rectangulares: conservar el alto</label>
            <label title="Incluye también los tramos que ya cumplen, ajustándolos a la sección mínima"><input type="checkbox" checked={ajustarTodas} onChange={e => setAjustarTodas(e.target.checked)} /> Ajustar también los que ya cumplen</label>
          </div>
          {props.length === 0 ? <Text>Ningún tramo necesita cambios: todos cumplen la velocidad teórica (o no tienen caudal/tipo definidos).</Text> : (
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
              <thead><tr><th style={th} /><th style={th}>Ref.</th><th style={th}>Nº línea</th><th style={th}>Q (m³/h)</th><th style={th}>v teórica</th><th style={th}>Actual</th><th style={th}>v actual</th><th style={th}>Propuesta</th><th style={th}>v propuesta</th><th style={th}>Nota</th></tr></thead>
              <tbody>{props.map(p => (
                <tr key={p.uid} style={{ opacity: p.cambia ? 1 : .5 }}>
                  <td style={td}><input type="checkbox" disabled={!p.cambia} checked={p.cambia && !quitadas.has(p.uid)} onChange={e => { const n = new Set(quitadas); if (e.target.checked) n.delete(p.uid); else n.add(p.uid); setQuitadas(n); }} /></td>
                  <td style={td}>{p.ref}</td><td style={td}>{p.linea}</td><td style={td}>{fmt1(p.q, 0)}</td><td style={td}>{fmt1(p.vTeor, 2)}</td>
                  <td style={td}>{dim(p.forma, p.antes)}</td><td style={{ ...td, color: p.vAntes != null && p.vAntes > p.vTeor + 1e-9 ? 'var(--err)' : undefined }}>{fmt1(p.vAntes, 2)}</td>
                  <td style={{ ...td, fontWeight: 600 }}>{dim(p.forma, p.despues)}</td><td style={td}>{fmt1(p.vDespues, 2)}</td>
                  <td style={{ ...td, color: 'var(--warn)' }}>{p.nota ?? (p.cambia ? '' : 'sin cambios')}</td></tr>))}</tbody>
            </table>)}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button appearance="primary" disabled={!elegidas.length} onClick={() => onApply(aplicarRedimension(ducts, elegidas), elegidas.length)}>{`Aplicar a ${elegidas.length} ${elegidas.length === 1 ? 'línea' : 'líneas'}`}</Button>
        </DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
  );
}

/* ------------------------------------ Componentes de una línea (fichas del módulo 6) ------------------------------------ */
/** Lista los componentes que corresponden a la sección de la línea seleccionada y abre su ficha con las medidas ya cargadas. */
export function DialogoComponentes({ ducts, uid, onClose }: { ducts: DuctRow[]; uid: string; onClose: () => void }) {
  const ir = useNav(x => x.setModule);
  const r = ducts.find(x => x.uid === uid); if (!r) return null;
  const ops = opcionesComponentes(r, tramoAnterior(ducts, r));
  const abrir = (o: (typeof ops)[number]) => {
    const num = SECCIONES.find(x => x.sub === o.sub)?.num; if (!num) return;
    useStore.setState(st => ({ project: { ...st.project, calc: { ...st.project.calc, ...o.valores }, updatedAt: Date.now() } }));
    onClose(); ir(num);
  };
  return (
    <Dialog open onOpenChange={(_, x) => { if (!x.open) onClose(); }}>
      <DialogSurface style={{ maxWidth: 560 }}><DialogBody>
        <DialogTitle>{`Componentes de la línea ${r.codigo || r.id} ${r.linea ?? ''}`}</DialogTitle>
        <DialogContent>
          <div data-testid="dlg-componentes" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            {ops.length === 0 && <Text>Esta línea no tiene medidas finales suficientes (Ø o ancho × alto) o no hay componentes asociados a su sección.</Text>}
            {ops.map(o => {
              const num = SECCIONES.find(x => x.sub === o.sub)?.num;
              return <div key={o.sub} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                <span><b>{o.etiqueta}</b> · {num}<br /><span style={{ opacity: 0.8 }}>{o.detalle}</span></span>
                <Button size="small" appearance="primary" data-testid={`comp-${o.sub}`} onClick={() => abrir(o)}>Abrir la ficha</Button>
              </div>;
            })}
            {ops.length > 0 && <Text size={200} style={{ opacity: 0.75 }}>Medidas finales (Foran) de la línea. En el codo, A = lado menor y B = lado mayor. La reducción usa el diámetro del tramo anterior.</Text>}
          </div>
        </DialogContent>
        <DialogActions><Button onClick={onClose}>Cerrar</Button></DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
  );
}
