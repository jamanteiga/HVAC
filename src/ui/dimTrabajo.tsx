import React, { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { Button, Text } from '@fluentui/react-components';
import { usePS, ultimosActivos, fijarUltimosActivos } from '../calcState';
import { useStore } from '../store';

/** Dimensión de trabajo compartida entre fichas del módulo 6: se fija desde una ficha y se aplica a las demás. */
type Kind = 'd' | 'a' | 'b';
interface Reg { key: string; set: (v: string) => void; init: string; kind: Kind }
interface Regs { regs: Reg[]; add: (r: Reg) => void; del: (key: string) => void }
const useReg = create<Regs>(set => ({
  regs: [],
  add: r => set(s => ({ regs: [...s.regs.filter(x => x.key !== r.key), r] })),
  del: key => set(s => ({ regs: s.regs.filter(x => x.key !== key) })),
}));

function useDim(kind: Kind) {
  return (key: string, init: string) => {
    const [v, set] = usePS<string>(key, init);
    useEffect(() => { useReg.getState().add({ key, set, init, kind }); return () => useReg.getState().del(key); }, [key, set, init]);
    return [v, set] as const;
  };
}
/** Igual que usePS, pero el valor se puede fijar/aplicar desde la barra de «dimensión de trabajo». */
export const useDn = useDim('d');   // Ø / DN circular
export const useDa = useDim('a');   // primera dimensión rectangular (A / C)
export const useDb = useDim('b');   // segunda dimensión rectangular (B / D)

const valor = (r: Reg) => String((useStore.getState().project.calc?.[r.key] as string | undefined) ?? r.init);
const num = (s: string) => { const n = Number(String(s).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const cerca = (serie: number[], d: number) => serie.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));

interface Trab { d: string; a: string; b: string; auto: boolean }
/** Barra bajo el título de cada ficha: fijar la dimensión de esta ficha como de trabajo y aplicarla a otras. */
export function BarraDim({ sub, serie }: { sub: string; serie?: number[] }) {
  const regs = useReg(s => s.regs);
  const [t, setT] = usePS<Trab>('m6.trab', { d: '', a: '', b: '', auto: true });
  const [msg, setMsg] = useState('');
  const hechos = useRef(new Set<string>());
  const ds = regs.filter(r => r.kind === 'd'), as = regs.filter(r => r.kind === 'a'), bs = regs.filter(r => r.kind === 'b');

  const aplicar = (cual: { d: boolean; r: boolean }, solo?: Reg[]): string => {
    const out: string[] = []; const en = (r: Reg) => !solo || solo.includes(r);
    if (cual.d) { const d = num(t.d); if (d != null && ds.some(en)) {
      if (serie && serie.length && !serie.includes(d)) out.push(`Ø${d} no existe en esta ficha (serie: ${serie.join(', ')}); el más próximo es Ø${cerca(serie, d)}.`);
      else { ds.filter(en).forEach(r => r.set(String(d))); out.push(`Ø${d} aplicado en ${ds.filter(en).length} campo(s).`); } } }
    if (cual.r) { const a = num(t.a), b = num(t.b); if (a != null && b != null && as.some(en)) { as.filter(en).forEach(r => r.set(String(a))); bs.filter(en).forEach(r => r.set(String(b))); out.push(`${a}×${b} aplicado.`); } }
    return out.join(' ');
  };
  // aplicación automática: solo a campos que acaban de abrirse con la ficha
  useEffect(() => {
    const vivos = new Set(regs.map(r => r.key)); [...hechos.current].forEach(k => { if (!vivos.has(k)) hechos.current.delete(k); });
    if (!t.auto) return;
    const nuevos = regs.filter(r => !hechos.current.has(r.key)); if (!nuevos.length) return;
    nuevos.forEach(r => hechos.current.add(r.key)); const m = aplicar({ d: true, r: true }, nuevos); if (m) setMsg(m);
  }, [regs, t.auto]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMsg(''); }, [sub]);
  // la primera dimensión que el usuario escribe (distinta de la inicial de la ficha) pasa a ser la de trabajo, si aún no hay ninguna
  const vd = useStore(s => (ds[0] ? String((s.project.calc?.[ds[0].key] as string | undefined) ?? ds[0].init) : '')), va = useStore(s => (as[0] ? String((s.project.calc?.[as[0].key] as string | undefined) ?? as[0].init) : '')), vb = useStore(s => (bs[0] ? String((s.project.calc?.[bs[0].key] as string | undefined) ?? bs[0].init) : ''));
  useEffect(() => {
    if (!t.auto) return;
    const nd = ds[0] && vd !== ds[0].init ? num(vd) : null, na = as[0] && va !== as[0].init ? num(va) : null, nb = bs[0] && vb !== bs[0].init ? num(vb) : null;
    const ponD = nd != null && num(t.d) == null, ponR = na != null && nb != null && (num(t.a) == null || num(t.b) == null);
    if (ponD || ponR) { setT(p => ({ ...p, ...(ponD ? { d: String(nd) } : {}), ...(ponR ? { a: String(na), b: String(nb) } : {}) })); setMsg(`Dimensión de trabajo tomada de esta ficha${ponD ? ` · Ø${nd}` : ''}${ponR ? ` · ${na}×${nb}` : ''}`); }
  }, [vd, va, vb]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ult, setUlt] = useState(ultimosActivos());
  if (!regs.length) return null;

  const fijar = () => {
    const d = ds.length ? num(valor(ds[0])) : null, a = as.length ? num(valor(as[0])) : null, b = bs.length ? num(valor(bs[0])) : null;
    setT(p => ({ ...p, ...(d != null ? { d: String(d) } : {}), ...(a != null && b != null ? { a: String(a), b: String(b) } : {}) }));
    setMsg(`Dimensión de trabajo fijada${d != null ? ` · Ø${d}` : ''}${a != null && b != null ? ` · ${a}×${b}` : ''}`);
  };
  const inp: React.CSSProperties = { width: 62, padding: '2px 5px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit' };
  const hay = num(t.d) != null || (num(t.a) != null && num(t.b) != null);
  return (
    <div className="no-print" data-testid="barra-dim" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '6px 10px', background: '#fff', border: '1px solid rgba(0,0,0,.15)', borderRadius: 6, color: '#111' }}>
      <b style={{ fontSize: 13 }}>Dimensión de trabajo</b>
      {ds.length > 0 && <label style={{ fontSize: 13 }}>Ø <input data-testid="trab-d" style={inp} value={t.d} onChange={e => setT(p => ({ ...p, d: e.target.value }))} inputMode="numeric" /></label>}
      {as.length > 0 && bs.length > 0 && <label style={{ fontSize: 13 }}>A×B <input data-testid="trab-a" style={inp} value={t.a} onChange={e => setT(p => ({ ...p, a: e.target.value }))} /> × <input data-testid="trab-b" style={inp} value={t.b} onChange={e => setT(p => ({ ...p, b: e.target.value }))} /></label>}
      <Button size="small" data-testid="trab-fijar" title="Toma el valor de esta ficha como dimensión de trabajo del proyecto" onClick={fijar}>Usar el de esta ficha</Button>
      <Button size="small" appearance="primary" data-testid="trab-aplicar" disabled={!hay} title="Escribe la dimensión de trabajo en los campos de esta ficha" onClick={() => setMsg(aplicar({ d: true, r: true }) || 'Esta ficha no tiene campos para esa dimensión.')}>Aplicar a esta ficha</Button>
      <label style={{ fontSize: 12 }} title="Al abrir una ficha, rellena sus campos de Ø / A×B con la dimensión de trabajo (si existe en su serie)"><input data-testid="trab-auto" type="checkbox" checked={t.auto} onChange={e => setT(p => ({ ...p, auto: e.target.checked }))} /> Aplicar al abrir cada ficha</label>
      <label style={{ fontSize: 12 }} title="Propone en cada ficha la última flecha (f, f1, f2) escrita en otra"><input data-testid="trab-ult" type="checkbox" checked={ult} onChange={e => { setUlt(e.target.checked); fijarUltimosActivos(e.target.checked); }} /> Recordar últimas flechas</label>
      {msg && <Text size={200} data-testid="trab-msg" style={{ color: msg.includes('no existe') ? '#b00020' : '#107c10', fontWeight: 600 }}>{msg}</Text>}
    </div>
  );
}
