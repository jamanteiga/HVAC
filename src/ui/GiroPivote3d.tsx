import { useEffect, useState } from 'react';
import { Button } from '@fluentui/react-components';
import type { DuctRow } from '../engine/types';
import type { Tramo3d } from '../engine/ductos3d';
import { planGiro, type V3 } from '../engine/giroPivote3d';
import { useStore } from '../store';
const t = (s: string) => s; // el traductor global del DOM (dic_visor) traduce estos textos
const inp: React.CSSProperties = { width: 64, padding: '2px 4px', border: '1px solid #cbd5e1', borderRadius: 4, fontSize: 12.5 };
const fila: React.CSSProperties = { display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, flexWrap: 'wrap', fontSize: 12.5 };
const num = (s: string) => { const x = parseFloat(s.replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
const EJES: [string, V3][] = [['Z (vertical)', [0, 0, 1]], ['X (proa–popa)', [1, 0, 0]], ['Y (babor–estribor)', [0, 1, 0]]];

/** Girar el ducto seleccionado (y todo lo que cuelga de él) alrededor de un punto: centro de un extremo o de una cara, vértice de esquina o cuadrante (12, 3, 6, 9 h) de una arista circular. */
export function VentanaGiroPivote({ D, lay, selUid, pedir, previa, avisar }: { D: DuctRow[]; lay: Map<string, Tramo3d>; selUid: string | null | undefined; pedir: (cb: (p: V3) => void) => void; previa: (segs: [number[], number[]][] | null, color?: number) => void; avisar: (m: string) => void }) {
  const sel = D.find(r => r.uid === selUid), ts = sel ? lay.get(sel.uid) : undefined;
  const [piv, setPiv] = useState<string[]>(['', '', '']), [eje, setEje] = useState(0), [ang, setAng] = useState('90'), [sep, setSep] = useState(true), [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [selPrev, setSelPrev] = useState<string | null | undefined>(null);
  if (selPrev !== selUid) { setSelPrev(selUid); if (ts) setPiv(ts.p0.map(x => String(Math.round(x * 10) / 10))); setMsg(null); }
  const pv = piv.map(num) as V3, a = num(ang), ok = !!sel && pv.every(Number.isFinite) && Number.isFinite(a) && a !== 0;
  const plan = ok ? planGiro(D, sel!.uid, pv, EJES[eje][1], a, sep) : null;
  useEffect(() => { previa(plan && !plan.error ? plan.previa : null, 0x22c55e); }, [selUid, piv.join(','), eje, ang, sep]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => previa(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sel || !ts) return <div style={{ fontSize: 12.5 }}>{t('Selecciona el ducto que quieres girar (en el árbol o en el 3D).')}</div>;
  const pon = (p: readonly number[]) => setPiv(p.map(x => String(Math.round(x * 10) / 10)));
  const gira = () => {
    if (!plan) return; if (plan.error) { setMsg({ ok: false, txt: plan.error }); return; }
    useStore.getState().patchMany('ducts3d', plan.parches as Record<string, Record<string, unknown>>);
    const n = Object.keys(plan.parches).length, txt = `Girado ${a}° sobre el eje ${EJES[eje][0].split(' ')[0]}: ${n} tramo${n === 1 ? '' : 's'}${plan.separa ? ' (el ducto se ha separado del tramo del que salía)' : ''}.`; setMsg({ ok: true, txt }); avisar(txt);
  };
  return <div data-testid="gp-win">
    <div style={{ fontWeight: 700, fontSize: 13 }}>{sel.codigo} {sel.linea} {t('y lo que cuelga de él')}</div>
    <div style={fila}>{t('Punto de giro')} {['X', 'Y', 'Z'].map((n, i) => <label key={n}>{n} <input data-testid={`gp-p${n}`} style={inp} value={piv[i]} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setPiv(o => o.map((v, j) => (j === i ? e.target.value : v)))} /></label>)}</div>
    <div style={fila}><Button size="small" appearance="primary" data-testid="gp-pick" onClick={() => pedir(p => pon(p))}>⌖ {t('Elegir en el visor')}</Button>
      <Button size="small" data-testid="gp-ini" onClick={() => pon(ts.p0)}>{t('Inicio del tramo')}</Button><Button size="small" data-testid="gp-fin" onClick={() => pon(ts.p1)}>{t('Final del tramo')}</Button></div>
    <div style={{ fontSize: 12, color: '#555' }}>{t('En el visor: centro de un extremo o de una cara, vértice de una esquina (extremo) o cuadrante de una arista circular (12, 3, 6 y 9 h).')}</div>
    <div style={fila}>{t('Eje')} <select data-testid="gp-eje" value={eje} onChange={e => setEje(Number(e.target.value))}>{EJES.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select>
      {t('Ángulo')} <input data-testid="gp-ang" style={inp} value={ang} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setAng(e.target.value)} /> °</div>
    <div style={fila}>{[-90, -45, -15, 15, 45, 90].map(g => <Button key={g} size="small" data-testid={`gp-a${g}`} onClick={() => setAng(String(g))}>{g > 0 ? '+' : ''}{g}°</Button>)}</div>
    <div style={fila}><label><input type="checkbox" data-testid="gp-sep" checked={sep} onChange={e => setSep(e.target.checked)} /> {t('Permitir separarlo del tramo del que sale (si el punto de giro no es su inicio)')}</label></div>
    {plan?.error && <div style={{ ...fila, color: '#b91c1c' }}>{plan.error}</div>}
    <div style={fila}><Button size="small" appearance="primary" data-testid="gp-gira" disabled={!ok} onClick={gira}>{t('Girar')}</Button>{msg && <span data-testid="gp-msg" style={{ color: msg.ok ? '#166534' : '#b91c1c' }}>{msg.txt}</span>}</div>
  </div>;
}
