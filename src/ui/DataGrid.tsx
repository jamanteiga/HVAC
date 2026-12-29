import { useEffect, useMemo, useRef, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, ColDef, ClientSideRowModelModule, ClientSideRowModelApiModule, TextEditorModule, NumberEditorModule, SelectEditorModule, LargeTextEditorModule, CellStyleModule, RowStyleModule, RowSelectionModule, ColumnAutoSizeModule, ScrollApiModule, RenderApiModule, EventApiModule, CellApiModule, ColumnApiModule, RowApiModule, TooltipModule, LocaleModule, CheckboxEditorModule, RowAutoHeightModule } from 'ag-grid-community';
import { useUi } from '../theme';
import { gridThemeFor } from '../gridTheme';
import { Button, Toolbar, ToolbarButton, ToolbarDivider, Tooltip } from '@fluentui/react-components';
import { Add24Regular, ArrowUp24Regular, ArrowDown24Regular, Delete24Regular, ArrowUpload24Regular } from '@fluentui/react-icons';

// Solo los módulos de ag-grid que usa la aplicación (el paquete completo pesa más del doble).
ModuleRegistry.registerModules([ClientSideRowModelModule, ClientSideRowModelApiModule, TextEditorModule, NumberEditorModule, SelectEditorModule, LargeTextEditorModule, CellStyleModule, RowStyleModule, RowSelectionModule, ColumnAutoSizeModule, ScrollApiModule, RenderApiModule, EventApiModule, CellApiModule, ColumnApiModule, RowApiModule, TooltipModule, LocaleModule, CheckboxEditorModule, RowAutoHeightModule]);


/** Color de fondo con texto oscuro legible en cualquier tema. */
export const paint = (bg?: string, bold = true) => (bg ? { backgroundColor: bg, color: '#111', fontWeight: bold ? 600 : 400 } : undefined);
export const COLORS = { blue: '#9cc8f0', green: 'rgb(0,255,0)', red: '#ff6b6b', orange: '#ffb347', warn: '#fff4ce', softGreen: '#9be69b' };

export const parseNum = (v: any): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
export const fmt = (d = 2) => (p: { value: any }) => (p.value == null || p.value === '' || (typeof p.value === 'number' && !Number.isFinite(p.value)) ? '' : typeof p.value === 'number' ? p.value.toLocaleString('es-ES', { maximumFractionDigits: d }) : String(p.value));

export const numCol = (field: string, headerName: string, o: Partial<ColDef> & { d?: number } = {}): ColDef => ({
  field, headerName, editable: true, type: 'numericColumn', width: 100, valueParser: p => parseNum(p.newValue), valueFormatter: fmt(o.d ?? 2), ...o,
});
export const calcCol = (headerName: string, getter: (d: any) => any, o: Partial<ColDef> & { d?: number } = {}): ColDef => ({
  headerName, editable: false, type: 'numericColumn', width: 100, valueGetter: p => (p.data ? getter(p.data) : null), valueFormatter: fmt(o.d ?? 2),
  headerClass: 'calc-header', ...o,
});

interface Props {
  rows: any[]; columns: ColDef[]; selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Selección múltiple (casillas + Ctrl/Mayús); avisa de todos los uids seleccionados. */
  multi?: boolean; onSelectMany?: (uids: string[]) => void;
  onChange: (id: string, field: string, value: any) => void;
  sinBotonesFila?: boolean; onAdd?: () => void; onInsert?: (id: string, where: 'above' | 'below') => void; onRemove?: (id: string) => void;
  onImport?: (file: File) => Promise<void>;
  onReady?: (api: any) => void; autoAlto?: boolean;  // la tabla crece con sus filas (sin scroll interno); el scroll lo hace el contenedor
  fit?: boolean; zebra?: boolean; /** Relleno horizontal de celda y cabecera (px); por defecto el del tema. */ pad?: number;
  menu?: { label: string; onClick: (id: string) => void }[];
  /** Pegado desde Excel (Ctrl+V) y relleno hacia abajo (Ctrl+D): celdas a cambiar; uid null = fila nueva (por debajo del final de la tabla). */
  onCeldas?: (cambios: { uid: string | null; fila: number; campo: string; valor: any }[], origen: 'pegar' | 'rellenar') => void;
  extra?: React.ReactNode; message?: string; rowStyle?: (d: any) => any;
}

export function DataGrid(p: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // Tab / Mayús+Tab: pasan a la siguiente/anterior celda editable (saltando a la fila siguiente/anterior al final) y nunca sacan el foco de la tabla.
  // Se gestiona aquí porque el Tab nativo del grid se escapaba al navegador (Fluent/tabster) al editar la última fila.
  const caja = useRef<HTMLDivElement>(null);
  const tabular = (ev: KeyboardEvent) => {
    const a = api.current; if (!a || ev.key !== 'Tab' || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const cur = a.getEditingCells()[0] ?? a.getFocusedCell(); if (!cur) return;
        const x = { event: ev, api: a, node: { rowIndex: cur.rowIndex }, column: cur.column };
    const cols = a.getAllDisplayedColumns(); const back = ev.shiftKey; const n = a.getDisplayedRowCount();
    const ok = (c: any, row: number) => { const node = a.getDisplayedRowAtIndex(row); const e = c.getColDef().editable; return !!node && (typeof e === 'function' ? !!e({ node, data: node.data, column: c, colDef: c.getColDef(), api: a, context: undefined }) : !!e); };
    let r = x.node.rowIndex as number, i = cols.findIndex((c: any) => c.getColId() === x.column.getColId());
    for (let k = 0; k < cols.length * n + 1; k++) {
      i += back ? -1 : 1; if (i >= cols.length) { i = 0; r++; } else if (i < 0) { i = cols.length - 1; r--; }
      if (r < 0 || r >= n) { // fin de la tabla: se queda en la misma celda (confirmando el valor)
        ev.preventDefault(); ev.stopImmediatePropagation(); const r0 = cur.rowIndex, c0 = cur.column; a.stopEditing();
        requestAnimationFrame(() => { a.setFocusedCell(r0, c0); a.startEditingCell({ rowIndex: r0, colKey: c0 }); }); return;
      }
      if (ok(cols[i], r)) { ev.preventDefault(); ev.stopPropagation(); a.stopEditing(); a.ensureIndexVisible(r); a.ensureColumnVisible(cols[i]); // si la columna estaba fuera de pantalla, el grid necesita pintarla antes de poder editarla
        const ir = () => { a.setFocusedCell(r, cols[i]); a.startEditingCell({ rowIndex: r, colKey: cols[i] }); };
        requestAnimationFrame(() => { ir(); requestAnimationFrame(() => { if (!a.getEditingCells().length) ir(); }); }); return; }
    }
  };
  useEffect(() => { const el = caja.current; if (!el) return; el.addEventListener('keydown', tabular, true); return () => el.removeEventListener('keydown', tabular, true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Pegado de un bloque copiado de Excel (TSV) a partir de la celda activa, y relleno hacia abajo con Ctrl+D.
  const edit = (a: any, c: any, node: any) => { const e = c.getColDef().editable; return !!c.getColDef().field && (typeof e === 'function' ? !!e({ node, data: node.data, column: c, colDef: c.getColDef(), api: a }) : e !== false && !!e); };
  const enEdicion = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('input,textarea,select,[contenteditable=true]');
  const pegar = (ev: ClipboardEvent) => {
    const a = api.current; if (!a || !p.onCeldas || enEdicion(ev.target)) return;
    const f = a.getFocusedCell(); const txt = ev.clipboardData?.getData('text/plain'); if (!f || !txt) return;
    ev.preventDefault();
    const m = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t'));
    const cols = a.getAllDisplayedColumns(); const c0 = cols.findIndex((c: any) => c.getColId() === f.column.getColId()); if (c0 < 0) return;
    const n = a.getDisplayedRowCount(); const out: { uid: string | null; fila: number; campo: string; valor: any }[] = [];
    const sel = (a.getSelectedNodes() as any[]).sort((x, y) => x.rowIndex - y.rowIndex);
    if (m.length === 1 && m[0].length === 1 && sel.length > 1) { // un valor y varias filas marcadas: se aplica a todas
      sel.forEach(nd => { const c = cols[c0]; if (edit(a, c, nd)) out.push({ uid: nd.data.uid, fila: nd.rowIndex, campo: c.getColDef().field, valor: m[0][0] }); });
    } else m.forEach((fila, i) => fila.forEach((v, j) => {
      const c = cols[c0 + j]; if (!c) return; const r = f.rowIndex + i; const nd = r < n ? a.getDisplayedRowAtIndex(r) : null;
      if (nd && !edit(a, c, nd)) return; const campo = c.getColDef().field; if (!campo) return;
      out.push({ uid: nd ? nd.data.uid : null, fila: r, campo, valor: v });
    }));
    if (out.length) p.onCeldas(out, 'pegar');
  };
  const rellenar = (ev: KeyboardEvent) => {
    const a = api.current; if (!a || !p.onCeldas || !(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.key.toLowerCase() !== 'd' || enEdicion(ev.target)) return;
    const f = a.getFocusedCell(); if (!f) return; ev.preventDefault();
    const col = f.column, campo = col.getColDef().field; if (!campo) return;
    const sel = (a.getSelectedNodes() as any[]).sort((x, y) => x.rowIndex - y.rowIndex);
    const out: { uid: string | null; fila: number; campo: string; valor: any }[] = [];
    if (sel.length > 1) { const v = sel[0].data[campo]; sel.slice(1).forEach(nd => { if (edit(a, col, nd)) out.push({ uid: nd.data.uid, fila: nd.rowIndex, campo, valor: v }); }); }
    else if (f.rowIndex > 0) { const nd = a.getDisplayedRowAtIndex(f.rowIndex), arriba = a.getDisplayedRowAtIndex(f.rowIndex - 1); if (nd && arriba && edit(a, col, nd)) out.push({ uid: nd.data.uid, fila: f.rowIndex, campo, valor: arriba.data[campo] }); }
    if (out.length) p.onCeldas(out, 'rellenar');
  };
  useEffect(() => { const el = caja.current; if (!el) return; el.addEventListener('paste', pegar); el.addEventListener('keydown', rellenar, true); return () => { el.removeEventListener('paste', pegar); el.removeEventListener('keydown', rellenar, true); }; }); // eslint-disable-line react-hooks/exhaustive-deps
  const defaultColDef = useMemo<ColDef>(() => ({ resizable: true, sortable: false, minWidth: 60, wrapHeaderText: true, autoHeaderHeight: true }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [cm, setCm] = useState<{ x: number; y: number; id: string } | null>(null);
  const api = useRef<any>(null);
  // Recalcula valores y colores de toda la fila, pero sin tocar la celda que se está editando: si no, al pulsar Tab el refresco destruye el editor de la celda siguiente y se pierde el foco.
  useEffect(() => {
    const a = api.current; if (!a) return; const ed = a.getEditingCells?.() ?? [];
    if (!ed.length) { a.refreshCells({ force: true }); return; }
    const skip = new Set(ed.map((c: any) => `${c.rowIndex}|${c.column.getColId()}`)); const nodes: any[] = [];
    a.forEachNode((n: any) => nodes.push(n));
    for (const n of nodes) { const cols = a.getAllDisplayedColumns().filter((c: any) => !skip.has(`${n.rowIndex}|${c.getColId()}`)); a.refreshCells({ force: true, rowNodes: [n], columns: cols }); }
  }, [p.rows]);
  // Búsqueda: recorre todas las celdas visibles (por filas) y lleva a la siguiente coincidencia.
  const [q, setQ] = useState(''); const [hit, setHit] = useState<{ n: number; de: number } | null>(null); const last = useRef<{ q: string; i: number }>({ q: '', i: -1 });
  const norm = (v: any) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const buscar = (atras = false) => {
    const a = api.current; const t = norm(q.trim()); if (!a || !t) { setHit(null); return; }
    // * = cualquier texto, ? = un carácter; el resto, literal.
    const re = new RegExp(t.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.'));
    const cols = a.getAllDisplayedColumns(); const found: { r: number; c: any }[] = [];
    a.forEachNode((n: any) => { if (n.rowIndex == null) return; for (const c of cols) { let v: any; try { v = a.getCellValue({ rowNode: n, colKey: c, useFormatter: true }); } catch { v = n.data?.[c.getColDef().field]; } if (v != null && re.test(norm(v))) found.push({ r: n.rowIndex, c }); } });
    found.sort((x, y) => x.r - y.r || cols.indexOf(x.c) - cols.indexOf(y.c));
    if (!found.length) { setHit({ n: 0, de: 0 }); return; }
    let i = last.current.q === t ? last.current.i + (atras ? -1 : 1) : 0; i = (i + found.length) % found.length; last.current = { q: t, i };
    const f = found[i]; a.ensureIndexVisible(f.r, 'middle'); a.ensureColumnVisible(f.c); a.setFocusedCell(f.r, f.c); a.getDisplayedRowAtIndex(f.r)?.setSelected(true);
    setHit({ n: i + 1, de: found.length });
  };
  const sel = p.selectedId; const theme = useUi(s => s.theme), custom = useUi(s => s.custom);
  // Selecciona y muestra en pantalla la fila indicada desde fuera (por ejemplo, al saltar desde el informe de incumplimientos).
  const mostrar = () => { const a = api.current; if (!a || !sel) return; const n = a.getRowNode(sel); if (n) { if (!n.isSelected()) n.setSelected(true, true); a.ensureNodeVisible(n, 'middle'); } };
  useEffect(() => { mostrar(); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: p.autoAlto ? 'auto' : '100%', gap: 6 }}>
      <Toolbar size="small" style={{ background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        {!p.sinBotonesFila && p.onAdd && <Tooltip content="Añadir línea al final" relationship="label"><ToolbarButton icon={<Add24Regular />} onClick={p.onAdd}>Añadir</ToolbarButton></Tooltip>}
        {!p.sinBotonesFila && p.onInsert && <ToolbarButton icon={<ArrowUp24Regular />} disabled={!sel} onClick={() => sel && p.onInsert!(sel, 'above')}>Insertar encima</ToolbarButton>}
        {!p.sinBotonesFila && p.onInsert && <ToolbarButton icon={<ArrowDown24Regular />} disabled={!sel} onClick={() => sel && p.onInsert!(sel, 'below')}>Insertar debajo</ToolbarButton>}
        {!p.sinBotonesFila && p.onRemove && <ToolbarButton icon={<Delete24Regular />} disabled={!sel} onClick={() => sel && p.onRemove!(sel)}>Eliminar</ToolbarButton>}
        {p.onImport && <>{!p.sinBotonesFila && <ToolbarDivider />}
          <ToolbarButton icon={<ArrowUpload24Regular />} disabled={busy} onClick={() => file.current?.click()}>Importar Excel…</ToolbarButton>
          <input ref={file} type="file" accept=".xlsx,.xlsm" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setBusy(true); try { await p.onImport!(f); } finally { setBusy(false); } }} /></>}
        {p.extra}
        <ToolbarDivider />
        <input value={q} onChange={e => { setQ(e.target.value); setHit(null); last.current = { q: '', i: -1 }; }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); buscar(e.shiftKey); } }} placeholder="Buscar en la tabla…" title="Enter: siguiente coincidencia · Mayús+Enter: anterior · * = cualquier texto · ? = un carácter"
          style={{ width: 150, height: 26, padding: '0 6px', border: '1px solid var(--border, #bbb)', borderRadius: 4, background: 'var(--surface, #fff)', color: 'inherit', fontSize: 13 }} />
        <ToolbarButton onClick={() => buscar()} disabled={!q.trim()}>Buscar</ToolbarButton>
        {hit && <span style={{ fontSize: 12, color: hit.n ? 'var(--subtle)' : 'var(--err)' }}>{hit.n ? `${hit.n}/${hit.de}` : 'Sin resultados'}</span>}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--subtle)', paddingRight: 8 }}>{p.message ?? `${p.rows.length} filas`}</span>
      </Toolbar>
      <div ref={caja} className={p.zebra ? 'zebra' : undefined} style={p.autoAlto ? undefined : { flex: 1, minHeight: 0 }}>
        <AgGridReact
          domLayout={p.autoAlto ? 'autoHeight' : undefined}
          onGridReady={e => { api.current = e.api; p.onReady?.(e.api); setTimeout(mostrar, 0); }}
          theme={p.pad != null ? gridThemeFor(theme, custom).withParams({ cellHorizontalPadding: p.pad }) : gridThemeFor(theme, custom)} rowData={p.rows} columnDefs={p.columns} defaultColDef={defaultColDef}
          getRowId={x => x.data.uid} rowSelection={p.multi ? { mode: 'multiRow', checkboxes: true, headerCheckbox: true, enableClickSelection: true } : { mode: 'singleRow', checkboxes: false, enableClickSelection: true }}
          onSelectionChanged={e => { const sr = e.api.getSelectedRows(); p.onSelect(sr[0]?.uid ?? null); p.onSelectMany?.(sr.map((r: any) => r.uid)); }}
          onCellValueChanged={e => { if (e.colDef.field && e.newValue !== e.oldValue) p.onChange(e.data.uid, e.colDef.field, e.newValue); }}
          stopEditingWhenCellsLoseFocus enterNavigatesVerticallyAfterEdit
          onGridSizeChanged={p.fit ? (e => {
            const tot = e.api.getAllGridColumns().reduce((a, c) => a + (c.getColDef().width ?? 100), 0);
            if (e.clientWidth < tot) {
              e.api.sizeColumnsToFit();
              // El redondeo de sizeColumnsToFit puede pasarse 1-2 px y aparecer el scroll horizontal: se descuenta de la columna más ancha.
              setTimeout(() => {
                const cs = e.api.getAllGridColumns(); const ex = cs.reduce((a, c) => a + c.getActualWidth(), 0) - (e.clientWidth - 2);
                if (ex > 0) { const m = cs.filter(c => !c.getColDef().suppressSizeToFit).sort((a, b) => b.getActualWidth() - a.getActualWidth())[0]; if (m) e.api.setColumnWidths([{ key: m, newWidth: Math.max(m.getMinWidth(), m.getActualWidth() - ex) }]); }
              }, 60);
            }
          }) : undefined}
          onCellKeyDown={(e: any) => {
            const ev = e.event as KeyboardEvent | null; if (!ev) return;
            const inp = ev.target as HTMLInputElement;
            // Flecha arriba/abajo con la celda en edición: confirma el valor y pasa a la misma columna de la fila anterior/siguiente.
            if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && !ev.altKey && e.api.getEditingCells().length && inp?.tagName === 'INPUT' && e.rowIndex != null) {
              const r = e.rowIndex + (ev.key === 'ArrowDown' ? 1 : -1); ev.preventDefault(); e.api.stopEditing();
              if (r >= 0 && r < e.api.getDisplayedRowCount()) e.api.setFocusedCell(r, e.column);
              return;
            }
            if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
            if (!e.api.getEditingCells().length || inp?.tagName !== 'INPUT') return;
            const alFinal = ev.key === 'ArrowRight' ? inp.selectionStart === inp.value.length && inp.selectionEnd === inp.value.length : inp.selectionStart === 0 && inp.selectionEnd === 0;
            if (!alFinal) return; // en medio del texto, la flecha mueve el cursor
            ev.preventDefault(); const cols = e.api.getAllDisplayedColumns(); const i = cols.findIndex((c: any) => c.getColId() === e.column.getColId()); const sig = cols[i + (ev.key === 'ArrowRight' ? 1 : -1)];
            e.api.stopEditing(); if (sig && e.rowIndex != null) e.api.setFocusedCell(e.rowIndex, sig);
          }}
          preventDefaultOnContextMenu onCellContextMenu={p.menu ? (e => { const ev = e.event as MouseEvent; e.node.setSelected(true); setCm({ x: ev.clientX, y: ev.clientY, id: e.data.uid }); }) : undefined}
          getRowStyle={p.rowStyle ? (x => p.rowStyle!(x.data)) : undefined}
          localeText={{ noRowsToShow: 'Sin datos. Añade líneas o importa desde Excel.' }}
        />
      </div>
      {cm && p.menu && <div onClick={() => setCm(null)} onContextMenu={e => { e.preventDefault(); setCm(null); }} style={{ position: 'fixed', inset: 0, zIndex: 1000 }}>
        <div style={{ position: 'fixed', left: cm.x, top: cm.y, background: 'var(--surface, #fff)', border: '1px solid var(--border, #ccc)', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.25)', minWidth: 140, padding: 4 }}>
          {p.menu.map(m => <div key={m.label} onClick={() => { const id = cm.id; setCm(null); m.onClick(id); }}
            style={{ padding: '6px 12px', cursor: 'pointer', borderRadius: 4, fontSize: 13 }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(128,128,128,.2)')} onMouseLeave={e => (e.currentTarget.style.background = '')}>{m.label}</div>)}
        </div>
      </div>}
    </div>
  );
}
export { Button };
