import React, { useMemo, useState } from 'react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Text } from '@fluentui/react-components';
import { usePS } from '../calcState';
import { useNav } from '../nav';
import { KINDS, TIPOS, disponibles, parseDim, type ElLinea, type KindEl, type TipoId } from '../engine/compat';
import { SECCIONES } from './seccionesM6';
import { useTipoTrab } from './AvisoCompat';

const inp: React.CSSProperties = { padding: '3px 6px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit' };
const CON_BRIDAS: KindEl[] = ['damper', 'valvula', 'junta', 'juntaFlex'];
const PROPONIDOS: KindEl[] = ['damper'];
const ICONO = { si: '✓', parcial: '~', no: '✗', sinDN: '✗' } as const;

/** Construye la secuencia de la línea: ducto, [brida] elemento [brida], …, ducto (puro, para pruebas). */
export function secuenciaConjunto(sel: KindEl[], dim: string, conBridas: boolean): ElLinea[] {
  const els: ElLinea[] = [{ kind: 'ducto', dim, dim2: '' }];
  for (const k of sel) {
    if (k === 'ducto' || k === 'brida') continue;
    if (conBridas && CON_BRIDAS.includes(k)) els.push({ kind: 'brida', dim: '', dim2: '' }, { kind: k, dim: '', dim2: '' }, { kind: 'brida', dim: '', dim2: '' });
    else els.push({ kind: k, dim: '', dim2: '' });
    els.push({ kind: 'ducto', dim: '', dim2: '' });
  }
  if (els[els.length - 1].kind !== 'ducto') els.push({ kind: 'ducto', dim: '', dim2: '' });
  if (els.length === 1) els.push({ kind: 'ducto', dim: '', dim2: '' });
  return els;
}

/** Asistente «Crear conjunto»: tipo de ducto + dimensión + componentes → fija la dimensión de trabajo y monta la línea. */
export function AsistenteConjunto({ etiqueta = 'Crear conjunto…' }: { etiqueta?: string }) {
  const ir = useNav(x => x.setModule);
  const [abierto, setAbierto] = useState(false);
  const [tipoT, setTipoT] = useTipoTrab();
  const [tipo, setTipo] = useState<TipoId>((tipoT || 'espiro') as TipoId);
  const [dim, setDim] = useState('200');
  const [sel, setSel] = useState<KindEl[]>(PROPONIDOS);
  const [bridas, setBridas] = useState(true);
  const [, setTrab] = usePS<{ d: string; a: string; b: string; auto: boolean }>('m6.trab', { d: '', a: '', b: '', auto: false });
  const [, setBase] = usePS<TipoId>('m6.lin.tipo', 'espiro');
  const [, setEls] = usePS<ElLinea[]>('m6.lin.els', []);
  const t = TIPOS.find(x => x.id === tipo)!, d = parseDim(dim);
  const dn = d?.t === 'circ' ? d.d : null;
  const lista = useMemo(() => disponibles(tipo, t.circ ? dn : null), [tipo, dn, t.circ]);
  const kinds = KINDS.filter(k => k.id !== 'ducto' && k.id !== 'brida' && k.id !== 'terminal');
  const estado = (k: KindEl) => { const c = KINDS.find(x => x.id === k)!.comp; return lista.find(x => x.comp.id === c)?.estado ?? 'no'; };
  const formaOk = d != null && (t.circ ? d.t === 'circ' : d.t === 'rect');
  const aplicar = () => {
    if (!d) return;
    const ok = sel.filter(k => estado(k) !== 'no' && estado(k) !== 'sinDN');
    setTipoT(tipo); setBase(tipo);
    setTrab(p => ({ ...p, ...(d.t === 'circ' ? { d: String(d.d) } : { a: String(d.a), b: String(d.b) }), auto: true }));
    setEls(secuenciaConjunto(ok, dim.trim(), bridas));
    setAbierto(false);
    const f = SECCIONES.find(x => x.sub === 'montajeLinea'); if (f) ir(f.num);
  };
  return (
    <>
      <Button size="small" appearance="primary" data-testid="btn-crear-conjunto" onClick={() => setAbierto(true)} title="Elige tipo de ducto, dimensión y componentes: fija la dimensión de trabajo y monta la línea">{etiqueta}</Button>
      <Dialog open={abierto} onOpenChange={(_, x) => setAbierto(x.open)}>
        <DialogSurface style={{ maxWidth: 640 }}><DialogBody>
          <DialogTitle>Crear conjunto (tramo de línea)</DialogTitle>
          <DialogContent data-testid="asistente-conjunto">
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
              <label>Tipo de ducto <select data-testid="asis-tipo" style={inp} value={tipo} onChange={e => { const n = e.target.value as TipoId; setTipo(n); setDim(TIPOS.find(x => x.id === n)!.circ ? '200' : '400x300'); }}>{TIPOS.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
              <label>{t.circ ? 'ØDN (mm)' : 'A×B (mm)'} <input data-testid="asis-dim" style={{ ...inp, width: 100 }} value={dim} onChange={e => setDim(e.target.value)} /></label>
            </div>
            {!formaOk && <Text size={200} style={{ color: '#b00020', display: 'block', marginBottom: 6 }}>{t.circ ? 'Escribe el diámetro (p. ej. 200).' : 'Escribe A×B (p. ej. 400x300).'}</Text>}
            <Text size={200} style={{ display: 'block', marginBottom: 4 }}>Componentes del tramo (se insertan entre tramos de ducto, en este orden):</Text>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              {kinds.map(k => { const e = estado(k.id), off = e === 'no' || e === 'sinDN'; return (
                <label key={k.id} style={{ opacity: off ? 0.5 : 1, fontSize: 14 }} title={off ? 'No hay ficha para este tipo de ducto / dimensión' : e === 'parcial' ? 'Cobertura parcial' : ''}>
                  <input type="checkbox" data-testid={'asis-' + k.id} disabled={off} checked={sel.includes(k.id) && !off} onChange={ev => setSel(a => ev.target.checked ? [...a, k.id] : a.filter(x => x !== k.id))} /> {ICONO[e]} {k.nombre}
                </label>); })}
            </div>
            <label style={{ display: 'block', marginTop: 8, fontSize: 14 }}><input type="checkbox" data-testid="asis-bridas" checked={bridas} onChange={e => setBridas(e.target.checked)} /> Bridas a cada lado de dampers, válvulas y juntas</label>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAbierto(false)}>Cancelar</Button>
            <Button appearance="primary" data-testid="asis-aplicar" disabled={!formaOk} onClick={aplicar}>Crear y abrir el montaje</Button>
          </DialogActions>
        </DialogBody></DialogSurface>
      </Dialog>
    </>
  );
}
