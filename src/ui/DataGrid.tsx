import { useEffect, useMemo, useRef, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AllCommunityModule, ModuleRegistry, ColDef } from 'ag-grid-community';
import { gridThemeFor, useUi } from '../theme';
import { Button, Toolbar, ToolbarButton, ToolbarDivider, Tooltip } from '@fluentui/react-components';
import { Add24Regular, ArrowUp24Regular, ArrowDown24Regular, Delete24Regular, ArrowUpload24Regular } from '@fluentui/react-icons';

ModuleRegistry.registerModules([AllCommunityModule]);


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
  onChange: (id: string, field: string, value: any) => void;
  sinBotonesFila?: boolean; onAdd?: () => void; onInsert?: (id: string, where: 'above' | 'below') => void; onRemove?: (id: string) => void;
  onImport?: (file: File) => Promise<void>;
  onReady?: (api: any) => void; fit?: boolean; zebra?: boolean;
  menu?: { label: string; onClick: (id: string) => void }[];
  extra?: React.ReactNode; message?: string; rowStyle?: (d: any) => any;
}

export function DataGrid(p: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const defaultColDef = useMemo<ColDef>(() => ({ resizable: true, sortable: false, minWidth: 60, wrapHeaderText: true, autoHeaderHeight: true }), []);
  const [cm, setCm] = useState<{ x: number; y: number; id: string } | null>(null);
  const api = useRef<any>(null);
  useEffect(() => { api.current?.refreshCells({ force: true }); }, [p.rows]); // recalcula valores y colores de toda la fila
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
  const sel = p.selectedId; const theme = useUi(s => s.theme);
  // Selecciona y muestra en pantalla la fila indicada desde fuera (por ejemplo, al saltar desde el informe de incumplimientos).
  const mostrar = () => { const a = api.current; if (!a || !sel) return; const n = a.getRowNode(sel); if (n) { if (!n.isSelected()) n.setSelected(true); a.ensureNodeVisible(n, 'middle'); } };
  useEffect(() => { mostrar(); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 6 }}>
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
        {hit && <span style={{ fontSize: 12, color: hit.n ? 'var(--subtle)' : '#c50f1f' }}>{hit.n ? `${hit.n}/${hit.de}` : 'Sin resultados'}</span>}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--subtle)', paddingRight: 8 }}>{p.message ?? `${p.rows.length} filas`}</span>
      </Toolbar>
      <div className={p.zebra ? 'zebra' : undefined} style={{ flex: 1, minHeight: 0 }}>
        <AgGridReact
          onGridReady={e => { api.current = e.api; p.onReady?.(e.api); setTimeout(mostrar, 0); }}
          theme={gridThemeFor(theme)} rowData={p.rows} columnDefs={p.columns} defaultColDef={defaultColDef}
          getRowId={x => x.data.uid} rowSelection={{ mode: 'singleRow', checkboxes: false, enableClickSelection: true }}
          onSelectionChanged={e => p.onSelect(e.api.getSelectedRows()[0]?.uid ?? null)}
          onCellValueChanged={e => { if (e.colDef.field && e.newValue !== e.oldValue) p.onChange(e.data.uid, e.colDef.field, e.newValue); }}
          stopEditingWhenCellsLoseFocus enterNavigatesVerticallyAfterEdit
          onGridSizeChanged={p.fit ? (e => { const tot = e.api.getAllGridColumns().reduce((a, c) => a + (c.getColDef().width ?? 100), 0); if (e.clientWidth < tot) e.api.sizeColumnsToFit(); }) : undefined}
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
