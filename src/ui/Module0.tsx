import { Card, Title3, Text } from '@fluentui/react-components';
import { useState } from 'react';
import { ColDef } from 'ag-grid-community';
import { useStore } from '../store';
import { DataGrid } from './DataGrid';
import { normDatosImportantes } from '../engine/defaults';
import { DatoImportante, CATEGORIAS_DATO, ESTADOS_DATO } from '../engine/types';

const selCol = (field: string, h: string, values: any[], width = 120): ColDef => ({ field, headerName: h, width, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values } });

const cols: ColDef[] = [
  { field: 'concepto', headerName: 'Concepto', flex: 2, minWidth: 220, editable: true },
  { field: 'valor', headerName: 'Valor', width: 190, editable: true },
  selCol('categoria', 'Categoría', [...CATEGORIAS_DATO], 140),
  { field: 'fuente', headerName: 'Fuente', flex: 2, minWidth: 160, editable: true },
  selCol('estado', 'Estado', [...ESTADOS_DATO], 130),
  { field: 'obs', headerName: 'Observaciones', flex: 3, minWidth: 200, editable: true },
];

export function Module0() {
  const set = useStore(s => s.setDesign); const raw = useStore(s => s.project.design.datosImportantes); const lista: DatoImportante[] = normDatosImportantes(raw);
  const [sel, setSel] = useState<string | null>(null);
  const rows = lista.map((l, i) => ({ ...l, uid: String(i) }));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      <Card style={{ flex: 1, minHeight: 0 }}>
        <Title3>0. Datos importantes</Title3>
        <Text size={200} style={{ color: 'var(--subtle)' }}>Datos y criterios clave del proyecto (por ejemplo, distancia de choque = 50 mm). Texto libre: el valor puede incluir la unidad («50 mm», «≥ 50 mm», «según plano»). Se guardan con el proyecto y salen en el informe.</Text>
        <div style={{ flex: 1, minHeight: 0 }}><DataGrid rows={rows} columns={cols} selectedId={sel} onSelect={setSel} message={`${lista.length} datos`}
          onChange={(id, f, v) => set({ datosImportantes: lista.map((l, i) => String(i) === id ? { ...l, [f]: v ?? '' } : l) })}
          onAdd={() => set({ datosImportantes: [...lista, { concepto: '', valor: '', categoria: '', fuente: '', estado: 'Pendiente', obs: '' }] })}
          onRemove={id => set({ datosImportantes: lista.filter((_, i) => String(i) !== id) })} /></div>
      </Card>
    </div>
  );
}
