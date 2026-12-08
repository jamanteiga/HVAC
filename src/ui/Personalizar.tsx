import React, { useState } from 'react';
import { Button, Dialog, DialogBody, DialogSurface, DialogTitle, Text } from '@fluentui/react-components';
import { CUSTOM0, FUENTES, PALETTES, useUi, type Custom } from '../theme';

const ACENTOS = ['#0067c0', '#0f7b6c', '#2e7d32', '#b45309', '#c42b1c', '#8e24aa', '#5b5fc7', '#374151'];
const sel: React.CSSProperties = { padding: '3px 6px', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--surface)', color: 'var(--text)', font: 'inherit' };
const fila: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', flexWrap: 'wrap' };
const etq: React.CSSProperties = { width: 150, fontSize: 13 };

/** Botón «Personalizar…» del menú: color de acento, tamaño de letra, esquinas, densidad, tipo de letra y contraste alto. */
export function Personalizar() {
  const [abierto, setAbierto] = useState(false);
  const { theme, custom: c, setCustom, resetCustom } = useUi();
  const acento = c.accent || PALETTES[theme].accent;
  return (
    <>
      <Button size="small" style={{ width: '100%', marginTop: 8 }} data-testid="btn-personalizar" onClick={() => setAbierto(true)}>Personalizar…</Button>
      <Dialog open={abierto} onOpenChange={(_, d) => setAbierto(d.open)}>
        <DialogSurface style={{ maxWidth: 520 }}>
          <DialogBody style={{ display: 'block' }}>
            <DialogTitle action={<Button appearance="subtle" aria-label="Cerrar" onClick={() => setAbierto(false)}>✕</Button>}>Personalizar el estilo visual</DialogTitle>
            <div data-testid="panel-personalizar">
              <div style={fila}><span style={etq}>Color de acento</span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  {ACENTOS.map(a => <button key={a} type="button" aria-label={a} data-testid={'acento-' + a.slice(1)} onClick={() => setCustom({ accent: a })} style={{ width: 24, height: 24, borderRadius: '50%', background: a, border: acento.toLowerCase() === a ? '3px solid var(--text)' : '1px solid var(--border)', cursor: 'pointer' }} />)}
                  <input type="color" value={acento} onChange={e => setCustom({ accent: e.target.value })} aria-label="Otro color" data-testid="acento-libre" style={{ width: 32, height: 26, padding: 0, border: 'none', background: 'none' }} />
                </div></div>
              <div style={fila}><span style={etq}>Tamaño de letra</span><input type="range" min={85} max={130} step={5} value={c.fontScale} data-testid="p-tam" onChange={e => setCustom({ fontScale: Number(e.target.value) })} /><span style={{ fontSize: 13, width: 44 }}>{c.fontScale} %</span></div>
              <div style={fila}><span style={etq}>Esquinas</span><select style={sel} value={c.radius} data-testid="p-radio" onChange={e => setCustom({ radius: e.target.value as Custom['radius'] })}><option value="recto">Rectas</option><option value="suave">Suaves</option><option value="redondo">Redondeadas</option></select></div>
              <div style={fila}><span style={etq}>Densidad de las tablas</span><select style={sel} value={c.density} data-testid="p-dens" onChange={e => setCustom({ density: e.target.value as Custom['density'] })}><option value="compacta">Compacta</option><option value="normal">Normal</option><option value="amplia">Amplia</option></select></div>
              <div style={fila}><span style={etq}>Tipo de letra</span><select style={sel} value={c.font} data-testid="p-fuente" onChange={e => setCustom({ font: e.target.value as Custom['font'] })}>{(Object.keys(FUENTES) as Custom['font'][]).map(k => <option key={k} value={k}>{FUENTES[k].nombre}</option>)}</select></div>
              <div style={fila}><span style={etq}>Contraste alto</span><input type="checkbox" checked={c.contraste} data-testid="p-contraste" onChange={e => setCustom({ contraste: e.target.checked })} /></div>
              <div style={{ ...fila, justifyContent: 'space-between' }}>
                <Text size={200} style={{ color: 'var(--subtle)' }}>Se aplica al instante y se guarda en este equipo.</Text>
                <Button size="small" data-testid="p-reset" disabled={JSON.stringify(c) === JSON.stringify(CUSTOM0)} onClick={resetCustom}>Restablecer</Button>
              </div>
            </div>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
}
