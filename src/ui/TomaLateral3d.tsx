import { useState } from 'react';
import { Button } from '@fluentui/react-components';
import type { DuctRow } from '../engine/types';
import { carasToma, type Tramo3d } from '../engine/ductos3d';
import { useStore } from '../store';
import { crearOps } from './opsDuctos';
import { rangoToma, piezas3d } from '../engine/ductos3dPiezas';
const t = (s: string) => s; // el traductor global del DOM (dic_visor) traduce estos textos
const inp: React.CSSProperties = { width: 70, padding: '2px 4px', border: '1px solid #cbd5e1', borderRadius: 4, fontSize: 12.5 };
const fila: React.CSSProperties = { display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, flexWrap: 'wrap', fontSize: 12.5 };
const num = (s: string) => { const x = parseFloat(s.replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
const NOM_CARA: Record<string, string> = { '+Z': 'Superior (arriba)', '-Z': 'Inferior (abajo)', '+Y': 'Babor', '-Y': 'Estribor', '+X': 'Proa', '-X': 'Popa' };
type Toma = NonNullable<DuctRow['toma']>;
const ANGS: Toma['ang'][] = [30, 45, 60, 90];

/** Campos comunes de una toma lateral: cara, ángulo, sentido de la inclinación, posición a lo largo del tramo y longitud. */
function Campos({ v, long, rg, tm, longR, onTm, onLong }: { v: readonly number[]; long: number; /** recto libre donde cabe una toma (fuera de codos y piezas de los extremos) */ rg: { lo: number; hi: number; ok: boolean }; tm: Toma; longR: number; onTm: (p: Partial<Toma>) => void; onLong: (l: number) => void }) {
  const [d, setD] = useState(String(Math.round(tm.d))), [l, setL] = useState(String(Math.round(longR)));
  return <div>
    <div style={fila}>Cara <select data-testid="tm-cara" value={tm.cara} onChange={e => onTm({ cara: e.target.value as Toma['cara'] })}>{carasToma(v).map(c => <option key={c} value={c}>{NOM_CARA[c]}</option>)}</select></div>
    <div style={fila}>Ángulo {ANGS.map(a => <Button key={a} size="small" data-testid={`tm-ang-${a}`} appearance={tm.ang === a ? 'primary' : 'secondary'} onClick={() => onTm({ ang: a })}>{a}°</Button>)}</div>
    <div style={fila}>Inclinado hacia <select data-testid="tm-hacia" value={tm.hacia} disabled={tm.ang === 90} onChange={e => onTm({ hacia: Number(e.target.value) as 1 | -1 })}><option value={1}>el final del tramo</option><option value={-1}>el inicio del tramo</option></select></div>
    <div style={fila}>Posición <input data-testid="tm-d" style={inp} inputMode="decimal" value={d} onChange={e => { setD(e.target.value); const x = num(e.target.value); if (x >= 0 && x <= long) onTm({ d: Math.max(rg.ok ? Math.round(rg.lo) : 0, Math.min(rg.ok ? Math.round(rg.hi) : long, Math.round(x))) }); }} /> mm desde el inicio ({rg.ok ? `${Math.ceil(rg.lo)}–${Math.floor(rg.hi)}` : t('sin recto libre')})
      <Button size="small" data-testid="tm-mitad" onClick={() => { const c = rg.ok ? Math.round((rg.lo + rg.hi) / 2) : Math.round(long / 2); setD(String(c)); onTm({ d: c }); }}>Centrar</Button></div>
    <div style={fila}>Longitud del ramal <input data-testid="tm-long" style={inp} inputMode="decimal" value={l} onChange={e => { setL(e.target.value); const x = num(e.target.value); if (x >= 100) onLong(Math.round(x)); }} /> mm</div>
  </div>;
}

/** Toma lateral: ramal que sale del punto medio de una cara de un tramo a 30/45/60/90°. Con un ramal de toma seleccionado se edita; con otro tramo seleccionado se crea uno nuevo en él. */
export function VentanaToma({ D, lay, selUid, onSel, pick }: { D: DuctRow[]; lay: Map<string, Tramo3d>; selUid: string | null | undefined; onSel: (u: string) => void; /** último clic en una cara del tramo (en el 3D) */ pick?: { uid: string; cara: Toma['cara']; d: number; n: number } | null }) {
  const update = useStore(s => s.update), C = 'ducts3d' as const;
  const sel = D.find(r => r.uid === selUid), tSel = sel ? lay.get(sel.uid) : undefined;
  /** Recto libre del tramo `p` para una toma del tamaño de `r` (fuera de los codos y piezas de sus extremos). */
  const rangoDe = (p: Tramo3d, r: Tramo3d) => rangoToma(p.long, piezas3d([...lay.values()]).trim.get(p.uid), r.forma === 'circ' ? r.d : Math.max(r.a, r.h));
  const [nuevo, setNuevo] = useState<Toma | null>(null), [longN, setLongN] = useState(500), [msg, setMsg] = useState(''), [pickVisto, setPickVisto] = useState(0);
  if (pick && pick.n !== pickVisto && pick.uid === selUid) { setPickVisto(pick.n); setNuevo(o => ({ d: pick.d, cara: pick.cara, ang: o?.ang ?? 90, hacia: o?.hacia ?? 1 })); }
  if (!sel || !tSel) return <div style={{ fontSize: 12.5 }}>{t('Selecciona un tramo (en el árbol o en el 3D) para sacarle una toma lateral, o un ramal de toma para editarlo.')}</div>;
  if (sel.toma && sel.padre) {
    const padre = lay.get(sel.padre); if (!padre) return <div>{t('No existe el tramo padre')}</div>;
    return <div data-testid="tm-edit" key={sel.uid}>
      <div style={{ fontWeight: 700, fontSize: 13 }}>{t('Editando la toma')} {sel.codigo} {sel.linea}</div>
      <Campos v={padre.v} long={padre.long} rg={rangoDe(padre, tSel)} tm={sel.toma} longR={sel.longitud ?? tSel.long} onTm={p => update(C, sel.uid, { toma: { ...sel.toma!, ...p } })} onLong={l => update(C, sel.uid, { longitud: l })} />
      <div style={fila}><Button size="small" onClick={() => onSel(sel.padre!)}>{t('Ir al tramo del que sale')}</Button></div>
    </div>;
  }
  const cs = carasToma(tSel.v), rgN = rangoDe(tSel, tSel), tm: Toma = nuevo && cs.includes(nuevo.cara) ? { ...nuevo, d: Math.round(Math.max(rgN.ok ? rgN.lo : 0, Math.min(rgN.ok ? rgN.hi : tSel.long, nuevo.d))) } : { d: Math.round(rgN.ok ? (rgN.lo + rgN.hi) / 2 : tSel.long / 2), cara: cs.includes('+Y') ? '+Y' : cs[0], ang: 90, hacia: 1 };
  const crea = () => {
    if (!rgN.ok) { setMsg(t('No cabe una toma en este tramo: entre los codos o piezas de sus extremos queda poco tramo recto')); return; }
    const antes = new Set(useStore.getState().project[C]!.map(r => r.uid)); crearOps(C, () => {}).ramal(sel);
    const n = useStore.getState().project[C]!.find(r => !antes.has(r.uid)); if (!n) { setMsg('No se pudo crear el ramal'); return; }
    update(C, n.uid, { toma: tm, longitud: longN, derivTipo: undefined, deriv: undefined, elemento: `Toma lateral ${tm.ang}°` }); onSel(n.uid); setMsg('');
  };
  return <div data-testid="tm-nueva">
    <div style={{ fontWeight: 700, fontSize: 13 }}>{t('Nueva toma en')} {sel.codigo} {sel.linea}</div>
    <div style={{ fontSize: 12, color: '#555' }}>{t('El ramal arranca en la cara elegida (se imanta al punto medio). Puedes hacer clic en una cara del tramo en el 3D para fijar la cara y la posición; después se puede cambiar el ángulo y la longitud seleccionándolo.')}</div>
    <Campos key={`${sel.uid}|${pick?.n ?? 0}`} v={tSel.v} long={tSel.long} rg={rangoDe(tSel, tSel)} tm={tm} longR={longN} onTm={p => setNuevo({ ...tm, ...p })} onLong={setLongN} />
    <div style={fila}><Button size="small" appearance="primary" data-testid="tm-crear" onClick={crea}>{t('Insertar toma')}</Button>{msg && <span style={{ color: '#b91c1c' }}>{msg}</span>}</div>
  </div>;
}
