import React from 'react';
import { Text } from '@fluentui/react-components';
import { usePS } from '../calcState';
import { TIPOS, compatFicha, compDeSub, type TipoId } from '../engine/compat';
import { SECCIONES } from './seccionesM6';

/** Estado compartido: tipo de ducto de trabajo del proyecto (módulo 6). '' = sin definir. */
export const useTipoTrab = () => usePS<TipoId | ''>('m6.trab.tipo', '');
const COL = { si: ['#e3f6df', '#107c10', '✓'], parcial: ['#fff6c8', '#8a6d00', '~'], no: ['#fbe0e0', '#b00020', '✗'], sinDN: ['#fbe0e0', '#b00020', '✗'] } as const;
const sel: React.CSSProperties = { padding: '2px 5px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit', fontSize: 13 };

/** Barra de compatibilidad en vivo: cruza el tipo de ducto y la dimensión de trabajo con la matriz de compatibilidad del componente de esta ficha. */
export function AvisoCompat({ sub }: { sub: string }) {
  const [tipo, setTipo] = useTipoTrab();
  const [trab] = usePS<{ d: string; a: string; b: string }>('m6.trab', { d: '', a: '', b: '' });
  const me = SECCIONES.find(x => x.sub === sub);
  const top = me?.padre ? SECCIONES.find(x => x.num === me.padre)?.sub ?? sub : sub;
  if (!compDeSub(top)) return null;
  const t = TIPOS.find(x => x.id === tipo);
  const d = Number(String(trab.d).replace(',', '.')), dn = t?.circ && Number.isFinite(d) && d > 0 ? d : null;
  const r = t ? compatFicha(top, t.id, dn) : null;
  const c = r ? COL[r.estado] : null;
  return (
    <div className="no-print" data-testid="aviso-compat" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '5px 10px', borderRadius: 4, border: '1px solid rgba(0,0,0,.15)', background: c ? c[0] : '#fff', flexShrink: 0 }}>
      <label style={{ fontSize: 13 }}><b>Tipo de ducto de trabajo</b> <select data-testid="compat-tipo" style={sel} value={tipo} onChange={e => setTipo(e.target.value as TipoId | '')}><option value="">— sin definir —</option>{TIPOS.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
      {r && c && <Text size={200} data-testid="compat-msg" data-estado={r.estado} style={{ color: c[1], fontWeight: 600 }}>
        {c[2]} {r.estado === 'si' ? `Compatible: ${r.comp.nombre} · ${r.texto}` : r.estado === 'parcial' ? `Cobertura parcial: ${r.texto}` : r.estado === 'sinDN' ? r.texto : `Sin ficha de ${r.comp.nombre.toLowerCase()} para ${t!.nombre.toLowerCase()} (${r.texto})`}
        {dn != null && r.estado === 'si' && r.serie ? ` · Ø${dn} en serie` : ''}
      </Text>}
      {!r && <Text size={200} style={{ color: 'var(--subtle)' }}>Elige el tipo de ducto para comprobar si esta ficha aplica a tu línea.</Text>}
    </div>
  );
}
