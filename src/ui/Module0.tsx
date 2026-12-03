import { Card, Title3, Text } from '@fluentui/react-components';
import { useState } from 'react';
import { ColDef } from 'ag-grid-community';
import { useStore } from '../store';
import { DataGrid } from './DataGrid';
import { normDatosImportantes } from '../engine/defaults';
import { DatoImportante, CATEGORIAS_DATO, ESTADOS_DATO } from '../engine/types';

const selCol = (field: string, h: string, values: any[], width = 120): ColDef => ({ field, headerName: h, width, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values } });

const multi = (field: string, headerName: string, flex: number, minWidth: number): ColDef => ({ field, headerName, flex, minWidth, editable: true, wrapText: true, autoHeight: true,
  suppressKeyboardEvent: (e: any) => e.editing && e.event.key === 'Enter' && !e.event.ctrlKey && !e.event.metaKey, // Enter = salto de línea; Ctrl+Enter / Tab / clic fuera = aceptar
  cellEditor: 'agLargeTextCellEditor', cellEditorPopup: true, cellEditorParams: { maxLength: 2000, rows: 6, cols: 50 }, cellStyle: { whiteSpace: 'pre-wrap', lineHeight: '1.4', paddingTop: '6px', paddingBottom: '6px' } });
const cols: ColDef[] = [
  multi('concepto', 'Descripción', 3, 260),
  selCol('categoria', 'Categoría', [...CATEGORIAS_DATO], 140),
  multi('fuente', 'Fuente', 2, 180),
  selCol('estado', 'Estado', [...ESTADOS_DATO], 130),
  multi('obs', 'Observaciones', 3, 220),
];

export function Module0() {
  const set = useStore(s => s.setDesign); const raw = useStore(s => s.project.design.datosImportantes); const lista: DatoImportante[] = normDatosImportantes(raw);
  const [sel, setSel] = useState<string | null>(null);
  const rows = lista.map((l, i) => ({ ...l, uid: String(i) }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      <Card style={{ flex: 1, minHeight: 0 }}>
        <Title3>0. Datos importantes</Title3>
        <Text size={200} style={{ color: 'var(--subtle)' }}>Datos y criterios clave del proyecto (por ejemplo, distancia de choque = 50 mm). Descripción, Fuente y Observaciones admiten varias líneas (Enter = salto de línea; Ctrl+Enter, Tab o clic fuera = aceptar). Escribe el valor dentro de la descripción (p. ej. «Distancia de choque: 50 mm»). Se guardan con el proyecto y salen en el informe.</Text>
        <div style={{ flex: 1, minHeight: 0 }}><DataGrid rows={rows} columns={cols} selectedId={sel} onSelect={setSel} message={`${lista.length} datos`}
          onChange={(id, f, v) => set({ datosImportantes: lista.map((l, i) => String(i) === id ? { ...l, [f]: v ?? '' } : l) })}
          onAdd={() => set({ datosImportantes: [...lista, { concepto: '', categoria: '', fuente: '', estado: 'Pendiente', obs: '' }] })}
          onRemove={id => set({ datosImportantes: lista.filter((_, i) => String(i) !== id) })} /></div>
      </Card>
    </div>
  );
}
