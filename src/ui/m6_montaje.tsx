import React, { Suspense, useMemo, useState } from 'react';
import { Button, Text } from '@fluentui/react-components';
import { Visor3D, montarEscenas } from './Visor3D';
import { useMontaje } from './montaje3d';
import { C, cell } from './m6common';

const inp: React.CSSProperties = { padding: '3px 6px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit' };

/** Montaje 3D de fichas: piezas con el eje en Z, unidas por su cara de acoplamiento o a continuación, con giro de 180°. */
export function Montaje3D() {
  const { items, set, del, mover, clear } = useMontaje();
  const [env, setEnv] = useState('');
  const clave = JSON.stringify(items.map(x => [x.id, x.giro, x.modo, x.sep]));
  const escena = useMemo(() => (items.length ? montarEscenas(items) : null), [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div data-testid="montaje3d">
      <Text size={200} style={{ display: 'block', marginBottom: 6 }}>En cada ficha, pulsa «Añadir al montaje 3D» (junto a «Ver 3D»). Aquí se alinean por el eje Z: «cara a cara» hace coincidir la cara de acoplamiento con la de la pieza anterior (usa el giro de 180° para enfrentarlas); «a continuación» la coloca después, con la separación indicada.</Text>
      {!items.length ? <Text data-testid="montaje3d-vacio" style={{ color: 'var(--subtle)' }}>Todavía no has añadido ninguna ficha.</Text> : (
        <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: 8 }}>
          <thead><tr>{['#', 'Ficha', 'Unión con la anterior', 'Separación (mm)', 'Giro 180°', ''].map((h, i) => <th key={i} style={{ background: C.head, color: '#fff', padding: '4px 8px', textAlign: 'left' }}>{h}</th>)}</tr></thead>
          <tbody>{items.map((x, i) => (
            <tr key={x.id} data-testid={'mont-fila-' + i}>
              <td style={cell}>{i + 1}</td><td style={cell}>{x.titulo}</td>
              <td style={cell}>{i === 0 ? '— (origen)' : <select style={inp} value={x.modo} onChange={e => set(x.id, { modo: e.target.value as 'cara' | 'seguido' })}><option value="cara">Cara con cara (z = 0)</option><option value="seguido">A continuación</option></select>}</td>
              <td style={cell}>{i > 0 && x.modo === 'seguido' ? <input style={{ ...inp, width: 70, background: C.in }} value={x.sep} onChange={e => set(x.id, { sep: Number(e.target.value.replace(',', '.')) || 0 })} /> : '—'}</td>
              <td style={cell}><input type="checkbox" data-testid={'mont-giro-' + i} checked={x.giro} onChange={e => set(x.id, { giro: e.target.checked })} /></td>
              <td style={cell}><div style={{ display: 'flex', gap: 2 }}><Button size="small" appearance="subtle" aria-label="Subir" disabled={i === 0} onClick={() => mover(x.id, -1)}>↑</Button><Button size="small" appearance="subtle" aria-label="Bajar" disabled={i === items.length - 1} onClick={() => mover(x.id, 1)}>↓</Button><Button size="small" appearance="subtle" aria-label="Quitar" onClick={() => del(x.id)}>✕</Button></div></td>
            </tr>))}</tbody>
        </table>)}
      {items.length > 0 && <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
        <Button size="small" onClick={clear}>Vaciar montaje</Button>
        <Button size="small" appearance="primary" data-testid="montaje3d-step" disabled={!escena} title="Descarga el montaje como ensamblaje STEP (un producto por ficha, en mm) para Inventor, SolidWorks o NX." onClick={() => { if (!escena) return; setEnv('Generando STEP…'); void import('../io/step').then(m => m.exportarStep(escena, 'Montaje_fichas', 'montaje', items.map(x => x.titulo))).then(n => setEnv('Guardado: ' + n)).catch(() => setEnv('No se pudo exportar el STEP')).finally(() => setTimeout(() => setEnv(''), 4500)); }}>Exportar STEP</Button>
        {env && <span style={{ color: '#107c10', fontWeight: 600 }}>{env}</span>}
      </div>}
      {escena && <Suspense fallback={<div>Cargando vista 3D…</div>}><div data-testid="montaje3d-visor"><Visor3D escena={escena} alto={520} /></div></Suspense>}
    </div>
  );
}
