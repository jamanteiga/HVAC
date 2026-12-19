import { useEffect, useMemo, useState } from 'react';
import { Button } from '@fluentui/react-components';
import type { DuctRow, TipoAire } from '../engine/types';
import type { Tramo3d } from '../engine/ductos3d';
import { TIPO_OBST, cajaTramo, type Obstaculo3d, type TipoObst, type V3, type Incumple } from '../engine/obstaculos3d';
import { buscarRutas, type Alternativa, type PedidoRuta } from '../engine/autoruta3d';
import { useStore } from '../store';
import { parcheSentido } from '../engine/ductos3dNodo';
import { crearOps } from './opsDuctos';
import { nuevaLinea } from '../engine/ducts';
const t = (s: string) => s; // el traductor global del DOM (dic_visor) traduce estos textos

const inp: React.CSSProperties = { width: 62, padding: '2px 4px', border: '1px solid #cbd5e1', borderRadius: 4, fontSize: 12.5 };
const fila: React.CSSProperties = { display: 'flex', gap: 6, alignItems: 'center', marginTop: 5, flexWrap: 'wrap', fontSize: 12.5 };
const n0 = (s: string) => { const x = parseFloat(s.replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
const v3 = (a: string[]): V3 => [n0(a[0]), n0(a[1]), n0(a[2])];
const ok3 = (v: V3) => v.every(Number.isFinite);
const fq = (x: number) => String(Math.round(x * 100) / 100);

function Xyz({ id, v, set, pedir, nota }: { id: string; v: string[]; set: (v: string[]) => void; pedir?: (cb: (p: V3) => void) => void; nota?: string }) {
  return <>{['X', 'Y', 'Z'].map((e, i) => <label key={e}>{e} <input data-testid={`${id}-${e.toLowerCase()}`} style={inp} value={v[i]} inputMode="decimal" onKeyDown={ev => ev.stopPropagation()} onChange={ev => set(v.map((q, k) => (k === i ? ev.target.value : q)))} /></label>)}
    {pedir && <Button size="small" data-testid={`${id}-pick`} title={nota ?? t('Tomar el punto con el osnap en el visor')} onClick={() => pedir(p => set(p.map(fq)))}>⌖</Button>}</>;
}

/* ───────────── Obstáculos ───────────── */
export function VentanaObstaculos({ obst, setObst, pedir, enfoca }: { obst: Obstaculo3d[]; setObst: (f: (o: Obstaculo3d[]) => Obstaculo3d[]) => void; pedir: (cb: (p: V3) => void) => void; enfoca: (o: Obstaculo3d) => void }) {
  const [tipo, setTipo] = useState<TipoObst>('estructura'), [forma, setForma] = useState<'caja' | 'cilindro'>('caja'), [nombre, setNombre] = useState('');
  const [a, setA] = useState(['0', '0', '0']), [b, setB] = useState(['1000', '1000', '10']), [d, setD] = useState('100'), [ais, setAis] = useState('0'), [atr, setAtr] = useState(true), [fuego, setFuego] = useState(false);
  const valido = ok3(v3(a)) && ok3(v3(b)) && (forma === 'caja' || n0(d) > 0);
  const añade = () => { if (!valido) return; const id = `o${Date.now().toString(36)}${obst.length}`; setObst(o => [...o, { id, tipo, nombre: nombre.trim() || `${TIPO_OBST[tipo].nombre} ${o.length + 1}`, forma, a: v3(a), b: v3(b), d: forma === 'cilindro' ? n0(d) : undefined, ais: forma === 'cilindro' ? Math.max(0, n0(ais) || 0) : undefined, atravesable: atr && (tipo === 'estructura' || tipo === 'cubierta' || tipo === 'cenefa'), fuego }]); setNombre(''); };
  const estruct = tipo === 'estructura' || tipo === 'cubierta' || tipo === 'cenefa';
  return <div data-testid="obst-win" style={{ fontSize: 12.5 }}>
    <div style={fila}><label>{t('Tipo')} <select data-testid="obst-tipo" value={tipo} onChange={e => { const v = e.target.value as TipoObst; setTipo(v); setForma(v === 'tuberia' ? 'cilindro' : 'caja'); setAtr(v === 'estructura' || v === 'cubierta' || v === 'cenefa'); }}>{(Object.keys(TIPO_OBST) as TipoObst[]).map(k => <option key={k} value={k}>{TIPO_OBST[k].nombre}</option>)}</select></label>
      <label>{t('Forma')} <select data-testid="obst-forma" value={forma} onChange={e => setForma(e.target.value as 'caja' | 'cilindro')}><option value="caja">{t('Caja (plancha / perfil)')}</option><option value="cilindro">{t('Cilindro (tubería)')}</option></select></label></div>
    <div style={fila}><label>{t('Nombre')} <input data-testid="obst-nombre" style={{ ...inp, width: 150 }} value={nombre} onKeyDown={e => e.stopPropagation()} onChange={e => setNombre(e.target.value)} /></label></div>
    <div style={fila}>{forma === 'caja' ? t('Esquina A') : t('Eje: punto A')}<Xyz id="obst-a" v={a} set={setA} pedir={pedir} /></div>
    <div style={fila}>{forma === 'caja' ? t('Esquina opuesta B') : t('Eje: punto B')}<Xyz id="obst-b" v={b} set={setB} pedir={pedir} /></div>
    {forma === 'cilindro' && <div style={fila}><label>Ø <input data-testid="obst-d" style={inp} value={d} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setD(e.target.value)} /> mm</label><label>{t('Aislamiento')} <input data-testid="obst-ais" style={inp} value={ais} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setAis(e.target.value)} /> mm</label></div>}
    <div style={fila}>{estruct && <label><input type="checkbox" data-testid="obst-atr" checked={atr} onChange={e => setAtr(e.target.checked)} /> {t('Atravesable (penetración estanca)')}</label>}<label><input type="checkbox" data-testid="obst-fuego" checked={fuego} onChange={e => setFuego(e.target.checked)} /> {t('Zona de fuego')}</label></div>
    <div style={fila}><Button size="small" appearance="primary" data-testid="obst-add" disabled={!valido} onClick={añade}>{t('Añadir obstáculo')}</Button></div>
    <div style={{ marginTop: 8, maxHeight: 220, overflow: 'auto' }}>{obst.length === 0 && <i>{t('Aún no hay obstáculos.')}</i>}
      {obst.map(o => <div key={o.id} data-testid="obst-fila" style={{ ...fila, borderTop: '1px solid #e2e8f0', paddingTop: 3 }}><span style={{ width: 11, height: 11, background: '#' + TIPO_OBST[o.tipo].color.toString(16).padStart(6, '0'), display: 'inline-block', border: '1px solid #334155' }} />
        <b style={{ flex: 1, cursor: 'pointer' }} onClick={() => enfoca(o)}>{o.nombre}</b><span>{TIPO_OBST[o.tipo].nombre}{o.atravesable ? ' ⇄' : ''}{o.fuego ? ' 🔥' : ''}</span>
        <Button size="small" data-testid="obst-del" onClick={() => setObst(l => l.filter(x => x.id !== o.id))}>✕</Button></div>)}</div>
  </div>;
}

/* ───────────── Trazado automático ───────────── */
const DIRS_TXT: [string, V3 | null][] = [['libre', null], ['+X proa', [1, 0, 0]], ['−X popa', [-1, 0, 0]], ['+Y babor', [0, 1, 0]], ['−Y estribor', [0, -1, 0]], ['+Z arriba', [0, 0, 1]], ['−Z abajo', [0, 0, -1]]];
const AIRES: [TipoAire, string][] = [['impulsion', 'Impulsión'], ['recirculacion', 'Recirculación'], ['exhaustacion', 'Extracción'], ['desenfumaje', 'Desenfumaje'], ['natural', 'Natural'], ['nbq', 'NBQ']];

export function VentanaRuta({ D, lay, obst, selUid, pedir, previa, avisar }: { D: DuctRow[]; lay: Map<string, Tramo3d>; obst: Obstaculo3d[]; selUid: string | null; pedir: (cb: (p: V3) => void) => void; previa: (segs: [number[], number[]][] | null, color?: number) => void; avisar: (m: string) => void }) {
  const [o, setO] = useState(['0', '0', '0']), [dst, setDst] = useState(['5000', '0', '0']), [vias, setVias] = useState<string[][]>([]);
  const [dO, setDO] = useState(0), [dD, setDD] = useState(0), [forma, setForma] = useState<'rect' | 'circ'>('rect'), [a, setA] = useState('400'), [h, setH] = useState('300'), [aire, setAire] = useState<TipoAire>('impulsion'), [linea, setLinea] = useState('');
  const [hol, setHol] = useState('50'), [minT, setMinT] = useState('100'), [mpen, setMpen] = useState('200'), [desde, setDesde] = useState<string | null>(null);
  const [res, setRes] = useState<{ alts: Alternativa[]; error?: string } | null>(null), [sel, setSel] = useState(0);
  useEffect(() => () => previa(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const alts = res?.alts ?? [];
  const dibuja = (al: Alternativa | undefined) => previa(al ? al.puntos.slice(1).map((p, i) => [al.puntos[i], p] as [number[], number[]]) : null, 0x16a34a);
  const calcula = () => {
    const O = v3(o), Dt = v3(dst), V = vias.map(v3), A = forma === 'circ' ? n0(a) : n0(a), H = forma === 'circ' ? n0(a) : n0(h);
    if (![O, Dt, ...V].every(ok3) || !(A > 0) || !(H > 0)) { avisar('Revisa las coordenadas y la sección'); return; }
    if (forma === 'rect' && Math.max(A, H) / Math.min(A, H) > 3.5 + 1e-9) { avisar('Sección rectangular: ancho ≤ 3,5 × alto'); return; }
    const extra = Array.from(lay.values()).filter(tr => tr.uid && !(desde && tr.uid === desde)).map(tr => ({ id: tr.uid, nombre: `Ducto ${tr.uid.slice(0, 4)}`, caja: cajaTramo(tr) })).filter(b => ![O, Dt].some(p => [0, 1, 2].every(i => p[i]! >= b.caja.lo[i]! - Math.max(A, H) && p[i] <= b.caja.hi[i] + Math.max(A, H))));
    const p: PedidoRuta = { origen: O, dirOrigen: DIRS_TXT[dO][1], destino: Dt, dirDestino: DIRS_TXT[dD][1], via: V, a: A, h: H, holgura: n0(hol) >= 0 ? n0(hol) : 50, minTramo: n0(minT) > 0 ? n0(minT) : 100, margenPen: n0(mpen) >= 0 ? n0(mpen) : 200, obst, extra };
    const r = buscarRutas(p); setRes({ alts: r.alternativas, error: r.error }); setSel(0); dibuja(r.alternativas[0]);
    avisar(r.alternativas.length ? `${r.alternativas.length} alternativa(s) de trazado` : r.error ?? 'Sin trazado posible');
  };
  const crea = () => {
    const al = alts[sel]; if (!al || !al.legs.length) return; const st = useStore.getState(); const C = 'ducts3d' as const;
    const rect = forma === 'rect', A = n0(a), H = rect ? n0(h) : A, med = rect ? { eAncho: A, eAlto: H, fAncho: A, fAlto: H, forma: 'Rectangular' as const } : { eDiam: A, fDiam: A, forma: 'Circular-espiro' as const };
    const l0 = al.legs[0]; let uid = desde;
    if (!uid) {
      const antes = new Set((st.project[C] ?? []).map(r => r.uid)); st.add(C, null); const n = (useStore.getState().project[C] ?? []).find(r => !antes.has(r.uid)); if (!n) return;
      st.update(C, n.uid, { padre: null, codigo: nuevaLinea(st.project[C] ?? [], 1), ...parcheSentido(l0.v), ...med, x0: al.puntos[0][0], y0: al.puntos[0][1], z0: al.puntos[0][2], longitud: l0.len, aire, linea: linea.trim(), elemento: 'Trazado automático' }); uid = n.uid;
      const err = al.legs.length > 1 ? crearOps('ducts3d', () => {}).ruta(uid, al.legs.slice(1)) : null; if (err) { avisar(err); return; }
    } else { const err = crearOps('ducts3d', () => {}).ruta(uid, al.legs); if (err) { avisar(err); return; } }
    previa(null); avisar(`Ruta creada: ${al.legs.length} tramo(s), ${al.codos} codo(s)`); setRes(null);
  };
  const delSel = () => { const r = selUid ? D.find(x => x.uid === selUid) : null, tr = selUid ? lay.get(selUid) : null; if (!r || !tr) { avisar('Selecciona el tramo del que partir'); return; } if (D.some(x => x.continuaDe === r.uid)) { avisar('El final de ese tramo ya tiene continuación'); return; }
    setDesde(r.uid); setO(tr.p1.map(fq)); setDO(Math.max(0, DIRS_TXT.findIndex(([, v]) => v && v.every((x, i) => Math.abs(x - tr.v[i]) < 1e-6)))); if (r.forma === 'Rectangular' || r.fAncho) { setForma('rect'); setA(String(r.fAncho ?? r.eAncho ?? a)); setH(String(r.fAlto ?? r.eAlto ?? h)); } else if (r.fDiam ?? r.eDiam) { setForma('circ'); setA(String(r.fDiam ?? r.eDiam)); } };
  return <div data-testid="ruta-win" style={{ fontSize: 12.5 }}>
    <div style={fila}><b>{t('Origen')}</b><Xyz id="ruta-o" v={o} set={setO} pedir={pedir} /><select data-testid="ruta-do" value={dO} onChange={e => setDO(+e.target.value)}>{DIRS_TXT.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select></div>
    <div style={fila}><Button size="small" data-testid="ruta-desde" onClick={delSel}>{desde ? t('Partir del final del tramo elegido ✓') : t('Partir del final del tramo seleccionado')}</Button>{desde && <Button size="small" onClick={() => setDesde(null)}>✕</Button>}</div>
    {vias.map((v, i) => <div key={i} style={fila}><b>{t('Paso')} {i + 1}</b><Xyz id={`ruta-v${i}`} v={v} set={x => setVias(l => l.map((q, k) => (k === i ? x : q)))} pedir={pedir} nota={t('Penetración estanca o punto de paso')} /><Button size="small" onClick={() => setVias(l => l.filter((_, k) => k !== i))}>✕</Button></div>)}
    <div style={fila}><Button size="small" data-testid="ruta-addvia" onClick={() => setVias(l => [...l, ['0', '0', '0']])}>{t('+ Punto intermedio (penetración)')}</Button></div>
    <div style={fila}><b>{t('Destino')}</b><Xyz id="ruta-d" v={dst} set={setDst} pedir={pedir} /><select data-testid="ruta-dd" value={dD} onChange={e => setDD(+e.target.value)}>{DIRS_TXT.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select></div>
    <div style={fila}><select data-testid="ruta-forma" value={forma} onChange={e => setForma(e.target.value as 'rect' | 'circ')}><option value="rect">{t('Rectangular')}</option><option value="circ">{t('Circular espirotubo')}</option></select>
      <label>{forma === 'rect' ? t('Ancho') : 'Ø'} <input data-testid="ruta-a" style={inp} value={a} onKeyDown={e => e.stopPropagation()} onChange={e => setA(e.target.value)} /></label>{forma === 'rect' && <label>{t('Alto')} <input data-testid="ruta-h" style={inp} value={h} onKeyDown={e => e.stopPropagation()} onChange={e => setH(e.target.value)} /></label>}</div>
    <div style={fila}><label>{t('Aire')} <select value={aire} onChange={e => setAire(e.target.value as TipoAire)}>{AIRES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><label>{t('Línea')} <input style={{ ...inp, width: 90 }} value={linea} onKeyDown={e => e.stopPropagation()} onChange={e => setLinea(e.target.value)} /></label></div>
    <div style={fila}><label>{t('Holgura')} <input data-testid="ruta-hol" style={inp} value={hol} onKeyDown={e => e.stopPropagation()} onChange={e => setHol(e.target.value)} /></label><label>{t('Tramo mín.')} <input style={inp} value={minT} onKeyDown={e => e.stopPropagation()} onChange={e => setMinT(e.target.value)} /></label><label>{t('Recto en penetración')} <input style={inp} value={mpen} onKeyDown={e => e.stopPropagation()} onChange={e => setMpen(e.target.value)} /></label></div>
    <div style={fila}><Button size="small" appearance="primary" data-testid="ruta-calc" onClick={calcula}>{t('Calcular trazado')}</Button>{alts.length > 0 && <Button size="small" appearance="primary" data-testid="ruta-crear" onClick={crea}>{t('Crear la alternativa elegida')}</Button>}</div>
    {res?.error && !alts.length && <div data-testid="ruta-error" style={{ marginTop: 6, color: '#b91c1c' }}>{res.error}</div>}
    {alts.map((al, i) => <div key={al.clave} data-testid={`ruta-alt-${al.clave}`} onClick={() => { setSel(i); dibuja(al); }} style={{ marginTop: 6, padding: 6, border: `2px solid ${sel === i ? '#16a34a' : '#e2e8f0'}`, borderRadius: 6, cursor: 'pointer' }}>
      <b>{al.nombre}</b> — {al.codos} {t('codos')} · {fq(al.longitud / 1000)} m · {al.cruces.length} {t('cruces')} · {t('holgura')} {al.holguraUsada} mm
      {al.avisos.map((x, k) => <div key={k} style={{ color: '#b45309' }}>⚠ {x}</div>)}</div>)}
  </div>;
}

/* ───────────── Holgura 50 mm ───────────── */
export const ESTADOS_HOLG: [string, string][] = [['', 'Sin revisar'], ['vb', 'Visto bueno del diseñador'], ['igual', 'Le da igual'], ['consciente', 'El diseñador es consciente']];
export function VentanaHolgura({ lista, D, onSel }: { lista: Incumple[]; D: DuctRow[]; onSel: (uid: string) => void }) {
  const por = useMemo(() => { const m = new Map<string, Incumple[]>(); for (const i of lista) m.set(i.uid, [...(m.get(i.uid) ?? []), i]); return [...m.entries()]; }, [lista]);
  const pend = por.filter(([u]) => !D.find(r => r.uid === u)?.holgura50).length;
  const pon = (uid: string, v: string) => useStore.getState().update('ducts3d', uid, { holgura50: (v || undefined) as DuctRow['holgura50'] });
  return <div data-testid="holg-win" style={{ fontSize: 12.5 }}>
    <div data-testid="holg-pend"><b>{pend}</b> {t('sin revisar')} · {por.length - pend} {t('aceptadas')}</div>
    <div style={{ maxHeight: 300, overflow: 'auto', marginTop: 6 }}>{por.length === 0 && <i>{t('Ningún tramo a menos de 50 mm de un obstáculo.')}</i>}
      {por.map(([uid, l]) => { const r = D.find(x => x.uid === uid); return <div key={uid} data-testid="holg-fila" style={{ ...fila, borderTop: '1px solid #e2e8f0', paddingTop: 4 }}>
        <b style={{ cursor: 'pointer', color: r?.holgura50 ? '#7c3aed' : '#b91c1c' }} onClick={() => onSel(uid)}>{r?.codigo ?? uid.slice(0, 4)}</b>
        <span style={{ flex: 1 }}>{l.map(x => `${x.nombre}: ${fq(x.dist)} mm`).join(' · ')}</span>
        <select data-testid="holg-estado" value={r?.holgura50 ?? ''} onChange={e => pon(uid, e.target.value)}>{ESTADOS_HOLG.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></div>; })}</div>
  </div>;
}
