import { useEffect, useMemo, useState } from 'react';
import { useLocal } from './Mas3dPanel';
import { Button } from '@fluentui/react-components';
import type { DuctRow, TipoAire } from '../engine/types';
import type { Tramo3d } from '../engine/ductos3d';
import { TIPO_OBST, cajaTramo, type Obstaculo3d, type TipoObst, type V3, type Incumple } from '../engine/obstaculos3d';
import { buscarRutas, legsConMarcas, type Alternativa, type PedidoRuta } from '../engine/autoruta3d';
import { revisaRuta, reubicaMarcas, ajustaVertice, type OpcionesRevision } from '../engine/rutaEdicion3d';
import { layout3d, infoAire } from '../engine/ductos3d';
import { ESPIRO_DIAMETROS, PEN_E1 } from '../engine/components';
import type { CompItem } from '../engine/ductos3dComp';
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
        <b style={{ flex: 1, cursor: 'pointer' }} onClick={() => enfoca(o)}>{o.nombre}</b><span>{TIPO_OBST[o.tipo].nombre}{o.material && o.material !== 'Aluminio' ? ` ${o.material}` : ''}{o.inclinado ? ' ∠' : ''}{o.atravesable ? ' ⇄' : ''}{o.fuego ? ' 🔥' : ''}</span>
        <Button size="small" data-testid="obst-del" onClick={() => setObst(l => l.filter(x => x.id !== o.id))}>✕</Button></div>)}</div>
  </div>;
}

/* ───────────── Trazado automático ───────────── */
const DIRS_TXT: [string, V3 | null][] = [['libre', null], ['+X proa', [1, 0, 0]], ['−X popa', [-1, 0, 0]], ['+Y babor', [0, 1, 0]], ['−Y estribor', [0, -1, 0]], ['+Z arriba', [0, 0, 1]], ['−Z abajo', [0, 0, -1]]];
const AIRES_UI: [TipoAire, string][] = [['impulsion', 'Impulsión'], ['recirculacion', 'Recirculación'], ['exhaustacion', 'Exhaustación'], ['desenfumaje', 'Desenfumaje (smoke duct)'], ['natural', 'Ventilación natural'], ['nbq', 'Protección NBQ']];
const EXC: [string, string][] = [['', 'Concéntrica'], ['arriba', 'Excéntrica: pared de arriba alineada'], ['abajo', 'Excéntrica: pared de abajo alineada'], ['babor', 'Excéntrica: pared de babor alineada'], ['estribor', 'Excéntrica: pared de estribor alineada']];
interface Sec { forma: 'rect' | 'circ'; a: string; h: string }
interface ViaUi { p: string[]; sec: boolean; dir: number; s: Sec; exc: string }
/** Ø comercial de espirotubo igual o superior al pedido */
const espiroDe = (d: number) => { const l = [...ESPIRO_DIAMETROS].sort((x, y) => x - y); return l.find(x => x >= d - 1e-6) ?? Math.ceil(d / 5) * 5; };
const medSec = (s: Sec) => (s.forma === 'circ' ? { a: espiroDe(n0(s.a)), h: espiroDe(n0(s.a)) } : { a: n0(s.a), h: n0(s.h) });
const parcheSec = (s: Sec): Partial<DuctRow> => { const m = medSec(s); return s.forma === 'rect' ? { forma: 'Rectangular', eAncho: m.a, eAlto: m.h, fAncho: m.a, fAlto: m.h, eDiam: null, fDiam: null } : { forma: 'Circular-espiro', eDiam: m.a, fDiam: m.a, eAncho: null, eAlto: null, fAncho: null, fAlto: null }; };
/** Premisas por tipo de ducto (editables en la ventana y guardadas en el navegador): holgura a obstáculos y aislamiento fijo (sin RITE) */
export interface ReglaAire { hol: number; ais: boolean; aisMm: number }
export const REGLAS_AIRE_DEF: Record<string, ReglaAire> = { impulsion: { hol: 50, ais: false, aisMm: 30 }, recirculacion: { hol: 50, ais: false, aisMm: 30 }, exhaustacion: { hol: 50, ais: false, aisMm: 30 }, desenfumaje: { hol: 100, ais: false, aisMm: 30 }, natural: { hol: 50, ais: false, aisMm: 30 }, nbq: { hol: 50, ais: false, aisMm: 30 } };
interface CfgRuta { solo: boolean; secs: Sec[]; marcas: { p: V3; i: number }[]; exc: string[]; ais: number; contra: boolean; rev: OpcionesRevision; pant: number | null; aire: TipoAire; linea: string }

export function VentanaRuta({ D, lay, obst, selUid, pedir, rutas, previa, avisar }: { D: DuctRow[]; lay: Map<string, Tramo3d>; obst: Obstaculo3d[]; selUid: string | null; pedir: (cb: (p: V3) => void) => void; rutas?: (g: { puntos: number[][]; color: number; sel: boolean }[] | null, mover?: (k: number, p: [number, number, number], vert: boolean, libre: boolean) => void) => void; previa: (segs: [number[], number[]][] | null, color?: number) => void; avisar: (m: string) => void }) {
  const [o, setO] = useState(['0', '0', '0']), [dst, setDst] = useState(['5000', '0', '0']), [vias, setVias] = useState<ViaUi[]>([]);
  const [dO, setDO] = useState(0), [dD, setDD] = useState(0), [s0, setS0] = useState<Sec>({ forma: 'rect', a: '400', h: '300' }), [aire, setAire] = useState<TipoAire>('impulsion'), [linea, setLinea] = useState('');
  const [hol, setHol] = useState('50'), [minT, setMinT] = useState('100'), [mpen, setMpen] = useState('200'), [desde, setDesde] = useState<string | null>(null);
  const [ais, setAis] = useState(false), [aisMm, setAisMm] = useState('30'), [contra, setContra] = useState(true), [pant, setPant] = useState(false), [pantAng, setPantAng] = useState('30'), [pend, setPend] = useState<string[]>([]);
  const [reglas, setReglas] = useLocal<Record<string, ReglaAire>>('hvac.d3.reglasAire', REGLAS_AIRE_DEF), [solo, setSolo] = useState(false), [verReglas, setVerReglas] = useState(false);
  const rg = (a: string): ReglaAire => reglas[a] ?? REGLAS_AIRE_DEF[a] ?? REGLAS_AIRE_DEF.impulsion;
  const cambiaAire = (a: TipoAire) => { setAire(a); const r = rg(a); setHol(String(r.hol)); setAis(r.ais); setAisMm(String(r.aisMm)); };
  const [res, setRes] = useState<{ alts: Alternativa[]; error?: string; cfg: CfgRuta } | null>(null), [sel, setSel] = useState(0);
  useEffect(() => () => previa(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const alts = res?.alts ?? [];
  const [ed, setEd] = useState<Record<string, V3[]>>({});
  const [mk, setMk] = useState<Record<string, V3[]>>({}); // cambios de sección reubicados al editar la ruta
  const puntosDe = (al: Alternativa): V3[] => ed[al.clave] ?? al.puntos;
  const marcasDe = (al: Alternativa): V3[] => mk[al.clave] ?? (res?.cfg.marcas.map(m => m.p) ?? []);
  /** Aplica una edición de vértices y arrastra con ella los cambios de sección */
  const aplica = (al: Alternativa, nuevos: V3[]) => { const antes = puntosDe(al), ms = marcasDe(al); setMk(m => ({ ...m, [al.clave]: reubicaMarcas(ms, antes, nuevos) })); setEd(m => ({ ...m, [al.clave]: nuevos })); };
  const revisiones = useMemo(() => { const out: Record<string, ReturnType<typeof revisaRuta>> = {}; if (res) for (const al of res.alts) if (ed[al.clave]) out[al.clave] = revisaRuta(ed[al.clave], res.cfg.rev, mk[al.clave] ?? res.cfg.marcas.map(m => m.p)); return out; }, [res, ed, mk]);
  const crucesDe = (al: Alternativa) => revisiones[al.clave]?.cruces ?? al.cruces;
  const stats = (pts: V3[]) => { let L = 0, codos = 0; for (let i = 0; i + 1 < pts.length; i++) { L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); if (i + 2 < pts.length) { const a = [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]], b = [pts[i + 2][0] - pts[i + 1][0], pts[i + 2][1] - pts[i + 1][1], pts[i + 2][2] - pts[i + 1][2]], la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]); if (la > 1e-6 && lb > 1e-6 && (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb) < 1 - 1e-9) codos++; } } return { L, codos }; };
  const PAL = [0x16a34a, 0x2563eb, 0xea580c, 0x9333ea, 0xdc2626];
  useEffect(() => { if (!rutas) return; rutas(alts.length ? alts.map((al, i) => ({ puntos: puntosDe(al), color: PAL[i % PAL.length], sel: i === sel })) : null, (k, p, vert, libre) => { const al = alts[sel]; if (!al || (k === 0 && desde)) return; const base = puntosDe(al).map(q => [...q] as V3); if (!base[k]) return; base[k] = libre ? ([...p] as V3) : ajustaVertice(base, k, p as V3, vert); aplica(al, base); }); }, [res, sel, ed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => rutas?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const dibuja = (_al: Alternativa | undefined) => { /* el dibujo de todas las rutas lo hace el efecto de «rutas» */ };
  const seccionOk = (s: Sec, nombre: string): string | null => { const m = medSec(s); if (!(m.a > 0) || !(m.h > 0)) return `${nombre}: medidas no válidas`; if (s.forma === 'rect' && Math.max(m.a, m.h) / Math.min(m.a, m.h) > 3.5 + 1e-9) return `${nombre}: rectangular con ancho ≤ 3,5 × alto`; return null; };
  const [recalc, setRecalc] = useState(0);
  useEffect(() => { if (recalc > 0) calcula(); }, [recalc]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Longitud de arco, a lo largo de la ruta, del punto de ella más cercano a p */
  const arco = (pts: V3[], p: V3) => { let acc = 0, best = { d: Infinity, s: 0 }; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], L = Math.sqrt(L2), f = L2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L2)), q = [a[0] + d[0] * f, a[1] + d[1] * f, a[2] + d[2] * f], dist = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (dist < best.d) best = { d: dist, s: acc + L * f }; acc += L; } return best.s; };
  /** Fuerza que el trazado pase por un vértice de la ruta elegida y recalcula las alternativas */
  const pasarPor = (al: Alternativa, k: number) => {
    const pts = puntosDe(al), P = pts[k]; if (!P) return; const sP = arco(pts, P);
    if (vias.some(v => { const q = v3(v.p); return ok3(q) && Math.hypot(q[0] - P[0], q[1] - P[1], q[2] - P[2]) < 1; })) { avisar('Ya hay un punto intermedio ahí'); return; }
    const nuevo: ViaUi = { p: P.map(fq), sec: false, dir: 1, s: { ...s0 }, exc: '' };
    setVias(l => { const pos = l.map(v => arco(pts, v3(v.p))); let i = pos.findIndex(x => x > sP); if (i < 0) i = l.length; return [...l.slice(0, i), nuevo, ...l.slice(i)]; });
    setRecalc(n => n + 1); avisar(`Recalculando para que pase por el vértice ${k + 1}`);
  };
  const calcula = () => {
    const O = v3(o), Dt = v3(dst), V = vias.map(v => v3(v.p)), ae = ais ? Math.max(0, n0(aisMm) || 0) : 0;
    if (![O, Dt, ...V].every(ok3)) { avisar('Revisa las coordenadas'); return; }
    const secs: Sec[] = [s0, ...vias.filter(v => v.sec).map(v => v.s)]; for (let i = 0; i < secs.length; i++) { const e = seccionOk(secs[i], i ? `Sección ${i + 1}` : 'Sección inicial'); if (e) { avisar(e); return; } }
    const meds = secs.map(medSec), A = Math.max(...meds.map(m => m.a)) + 2 * ae, H = Math.max(...meds.map(m => m.h)) + 2 * ae; // la ruta se holgura con la mayor sección (y su aislamiento)
    const avisosCfg: string[] = []; if (secs.some(s => s.forma === 'circ' && Math.abs(espiroDe(n0(s.a)) - n0(s.a)) > 1e-6)) avisosCfg.push('Ø de espirotubo ajustado a la serie comercial');
    if (!infoAire(aire).haciaFin) avisosCfg.push(`${infoAire(aire).nombre}: el aire va hacia el origen; el origen debe ser el lado del equipo`);
    const viaRecto = vias.map((v, k) => { if (!v.sec) return null; const dir = DIRS_TXT[v.dir]?.[1]; if (!dir) return null; const i = vias.slice(0, k + 1).filter(x => x.sec).length, A0 = meds[i - 1], B0 = meds[i], cambia = secs[i - 1].forma !== secs[i].forma, dif = secs[i].forma === 'circ' ? Math.abs(A0.a - B0.a) : Math.max(Math.abs(A0.a - B0.a), Math.abs(A0.h - B0.h)); return cambia ? { v: dir, antes: 200, despues: 200 } : { v: dir, antes: 100, despues: 100 + Math.max(120, 3 * dif) }; });
    if (vias.some((v, k) => v.sec && !viaRecto[k])) { avisar('Elige el sentido de paso en los cambios de sección'); return; }
    const extra = Array.from(lay.values()).filter(tr => tr.uid && !(desde && tr.uid === desde)).map(tr => ({ id: tr.uid, nombre: `Ducto ${tr.uid.slice(0, 4)}`, caja: cajaTramo(tr) })).filter(b => ![O, Dt].some(p => [0, 1, 2].every(i => p[i]! >= b.caja.lo[i]! - Math.max(A, H) && p[i]! <= b.caja.hi[i]! + Math.max(A, H))));
    const p: PedidoRuta = { origen: O, dirOrigen: DIRS_TXT[dO][1], destino: Dt, dirDestino: DIRS_TXT[dD][1], via: V, viaRecto, a: A, h: H, holgura: n0(hol) >= 0 ? n0(hol) : 50, minTramo: n0(minT) > 0 ? n0(minT) : 100, margenPen: n0(mpen) >= 0 ? n0(mpen) : 200, obst, extra };
    const r = buscarRutas(p), cfg: CfgRuta = { solo, secs, marcas: vias.map((v, k) => ({ p: V[k], i: k })).filter((_, k) => vias[k].sec), exc: vias.filter(v => v.sec).map(v => v.exc), ais: ae, contra, rev: { obst, extra, a: A, h: H, holgura: p.holgura, margenPen: p.margenPen, minTramo: secs.every(x => x.forma === 'circ') ? 80 : 100 }, pant: pant ? n0(pantAng) || 30 : null, aire, linea: linea.trim() };
    r.alternativas.forEach(a => a.avisos.push(...avisosCfg)); setRes({ alts: r.alternativas, error: r.error, cfg }); setEd({}); setMk({}); setSel(0); dibuja(r.alternativas[0]);
    avisar(r.alternativas.length ? `${r.alternativas.length} alternativa(s) de trazado` : r.error ?? 'Sin trazado posible');
  };
  /** Da por buena la alternativa elegida: se descartan las otras y se añade al árbol */
  const crea = () => {
    const al = alts[sel]; if (!al || !al.legs.length || !res) return; const { cfg } = res, st = useStore.getState(), C = 'ducts3d' as const, ops = crearOps(C, () => {}), filas = () => useStore.getState().project[C] ?? [];
    const pts = puntosDe(al), editada = !!ed[al.clave], legs = legsConMarcas(pts, cfg.marcas.map((m, k) => ({ p: marcasDe(al)[k] ?? m.p, tag: m.i }))); if (!legs.length) return;
    const segDe: number[] = []; let seg = 0; legs.forEach(l => { segDe.push(seg); if (l.finTag !== undefined) seg++; });
    const med = (i: number) => ({ ...parcheSec(cfg.secs[segDe[i]]), ...(cfg.ais > 0 ? { aislado: true, aisMm: cfg.ais } : { aislado: false, aisMm: undefined }) });
    let uid = desde; const avisos: string[] = [];
    if (!uid) {
      const antes = new Set(filas().map(r => r.uid)); st.add(C, null); const n = filas().find(r => !antes.has(r.uid)); if (!n) return;
      st.update(C, n.uid, { padre: null, codigo: nuevaLinea(filas(), 1), ...parcheSentido(legs[0].v), ...med(0), x0: pts[0][0], y0: pts[0][1], z0: pts[0][2], longitud: legs[0].len, aire: cfg.aire, linea: cfg.linea, elemento: 'Trazado automático' }); uid = n.uid;
      const err = legs.length > 1 ? ops.ruta(uid, legs.slice(1)) : null; if (err) { avisar(err); return; }
    } else { const err = ops.ruta(uid, legs); if (err) { avisar(err); return; } }
    // filas de la ruta (en orden): la 0 es la raíz (o el tramo de partida si se parte de uno existente)
    const cadena: string[] = []; { let cur = desde ? filas().find(x => x.continuaDe === desde)?.uid : uid; if (!desde && cur) cadena.push(cur), cur = filas().find(x => x.continuaDe === cur)?.uid; while (cur) { cadena.push(cur); cur = filas().find(x => x.continuaDe === cur)?.uid; } }
    cadena.forEach((u, i) => { if (i < legs.length) { const patch = med(i); if (i > 0 && segDe[i] !== segDe[i - 1]) { const ex = cfg.exc[segDe[i] - 1]; if (ex) (patch as Partial<DuctRow>).reducExc = ex as DuctRow['reducExc']; } st.update(C, u, patch); } });
    // transiciones circular ↔ rectangular (pieza en la línea, sin alargarla) y cambios de forma
    legs.forEach((l, i) => { if (l.finTag === undefined || i + 1 >= legs.length) return; const a = cfg.secs[segDe[i]], b = cfg.secs[segDe[i + 1]]; if (a.forma === b.forma) return; if (cfg.solo) { avisos.push('Transición circular↔rectangular no insertada (solo ducto)'); return; }
      const deCirc = a.forma === 'circ', it: CompItem = { clave: 'trans', kind: 'transicion', familia: 'Transiciones', nombre: deCirc ? 'Transición circular-rectangular' : 'Transición rectangular-circular', detalle: '', largo: 200, dSal: null, ficha: 'transiciones', copic: '', masa: null, avisos: [], cierra: false };
      const m = ops.insertarCompHueco(cadena[i], it, parcheSec(b)); if (m) avisos.push(m); });
    // penetraciones estancas en cada obstáculo atravesado: anillo tipo 2 con brida estanca a cada lado, junta y contrabrida
    const L = layout3d(filas()), enCadena = new Set(cadena);
    for (const c of cfg.solo ? [] : crucesDe(al)) {
      const ob = obst.find(x => x.id === c.obst), cen = c.entra.map((x, k) => (x + c.sale[k]) / 2) as V3, esp = Math.hypot(c.sale[0] - c.entra[0], c.sale[1] - c.entra[1], c.sale[2] - c.entra[2]);
      let puesto = false; for (const r of filas()) { if (!enCadena.has(r.uid) || r.comp) continue; const t = L.get(r.uid); if (!t) continue; const w = [cen[0] - t.p0[0], cen[1] - t.p0[1], cen[2] - t.p0[2]], d = w[0] * t.v[0] + w[1] * t.v[1] + w[2] * t.v[2], perp = Math.hypot(w[0] - t.v[0] * d, w[1] - t.v[1] * d, w[2] - t.v[2] * d);
        if (perp > 1 || d < 0 || d > t.long) continue; const e1 = PEN_E1.find(x => x >= esp - 1e-6) ?? PEN_E1[PEN_E1.length - 1];
        const m = ops.punto(r.uid, { cat: 'pen', sub: 'pT2', nombre: `Penetración estanca · ${c.nombre}`, d: Math.round(d * 10) / 10, e1, junta: ob?.fuego ? 'fibra' : 'goma', contra: cfg.contra ? 'estanca' : 'no' }); if (m) avisos.push(m); else puesto = true; break; }
      if (!puesto) avisos.push(`No se pudo colocar la penetración en ${c.nombre} (cae sobre un componente)`);
    }
    const ult = cadena[Math.min(cadena.length, legs.length) - 1] ?? uid; let pendientes: string[] = [];
    if (cfg.pant) { const m = ops.pantalon(filas().filter(r => enCadena.has(r.uid)).pop()?.uid ?? ult, cfg.pant); if (m) avisos.push(m); else pendientes = filas().filter(r => r.padre === (filas().filter(x => enCadena.has(x.uid)).pop()?.uid)).map(r => r.uid); }
    setPend(pendientes); previa(null); setRes(null); setDesde(null);
    avisar(`Ruta añadida al árbol: ${legs.length} tramo(s), ${stats(pts).codos} codo(s), ${cfg.solo ? 0 : crucesDe(al).length} penetración(es)${editada && revisiones[al.clave]?.avisos.length ? ` · ${revisiones[al.clave].avisos.length} aviso(s) sin resolver en la ruta editada` : ''}${avisos.length ? ` · ${avisos.join(' · ')}` : ''}${pendientes.length ? ' · traza ahora cada salida del pantalón' : ''}`);
  };
  const parte = (uid: string | null) => { const r = uid ? D.find(x => x.uid === uid) : null, tr = uid ? lay.get(uid) : null; if (!r || !tr) { avisar('Selecciona el tramo del que partir'); return; } if (D.some(x => x.continuaDe === r.uid)) { avisar('El final de ese tramo ya tiene continuación'); return; }
    setDesde(r.uid); setO(tr.p1.map(fq)); setDO(Math.max(0, DIRS_TXT.findIndex(([, v]) => v && v.every((x, i) => Math.abs(x - tr.v[i]) < 1e-6)))); if (r.aire) cambiaAire(r.aire);
    if (r.forma === 'Rectangular' || r.fAncho) setS0({ forma: 'rect', a: String(r.fAncho ?? r.eAncho ?? s0.a), h: String(r.fAlto ?? r.eAlto ?? s0.h) }); else if (r.fDiam ?? r.eDiam) setS0({ forma: 'circ', a: String(r.fDiam ?? r.eDiam), h: s0.h }); if (r.aislado) { setAis(true); if (r.aisMm) setAisMm(String(r.aisMm)); } };
  const setVia = (i: number, f: (v: ViaUi) => ViaUi) => setVias(l => l.map((q, k) => (k === i ? f(q) : q)));
  const SecUi = ({ s, set, id }: { s: Sec; set: (s: Sec) => void; id: string }) => <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}><select data-testid={`${id}-forma`} value={s.forma} onChange={e => set({ ...s, forma: e.target.value as 'rect' | 'circ' })}><option value="rect">{t('Rectangular')}</option><option value="circ">{t('Circular espirotubo')}</option></select>
    <label>{s.forma === 'rect' ? t('Ancho') : 'Ø'} <input data-testid={`${id}-a`} style={inp} value={s.a} onKeyDown={e => e.stopPropagation()} onChange={e => set({ ...s, a: e.target.value })} /></label>{s.forma === 'rect' && <label>{t('Alto')} <input data-testid={`${id}-h`} style={inp} value={s.h} onKeyDown={e => e.stopPropagation()} onChange={e => set({ ...s, h: e.target.value })} /></label>}</span>;
  return <div data-testid="ruta-win" style={{ fontSize: 12.5 }}>
    <div style={fila}><b>{t('Origen')}</b><Xyz id="ruta-o" v={o} set={setO} pedir={pedir} /><select data-testid="ruta-do" value={dO} onChange={e => setDO(+e.target.value)}>{DIRS_TXT.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select></div>
    <div style={fila}><Button size="small" data-testid="ruta-desde" onClick={() => parte(selUid)}>{desde ? t('Partir del final del tramo elegido ✓') : t('Partir del final del tramo seleccionado')}</Button>{desde && <Button size="small" onClick={() => setDesde(null)}>✕</Button>}
      {pend.length > 0 && <Button size="small" data-testid="ruta-pant-sig" onClick={() => { const u = pend[0]; setPend(l => l.slice(1)); parte(u); }}>{t('Trazar la siguiente salida del pantalón')} ({pend.length})</Button>}</div>
    <div style={fila}><b>{t('Sección inicial')}</b><SecUi s={s0} set={setS0} id="ruta" /></div>
    {vias.map((v, i) => <div key={i} style={{ ...fila, borderTop: '1px solid #e2e8f0', paddingTop: 4 }}><b>{v.sec ? t('Cambio de sección') : t('Paso')} {i + 1}</b><Xyz id={`ruta-v${i}`} v={v.p} set={x => setVia(i, q => ({ ...q, p: x }))} pedir={pedir} nota={t('Penetración estanca o punto de paso')} />
      <label><input type="checkbox" data-testid={`ruta-v${i}-sec`} checked={v.sec} onChange={e => setVia(i, q => ({ ...q, sec: e.target.checked }))} /> {t('cambia la sección')}</label><Button size="small" onClick={() => setVias(l => l.filter((_, k) => k !== i))}>✕</Button>
      {v.sec && <><span>{t('Sentido de paso')}</span><select data-testid={`ruta-v${i}-dir`} value={v.dir} onChange={e => setVia(i, q => ({ ...q, dir: +e.target.value }))}>{DIRS_TXT.slice(1).map(([n], k) => <option key={n} value={k + 1}>{n}</option>)}</select><SecUi s={v.s} set={x => setVia(i, q => ({ ...q, s: x }))} id={`ruta-v${i}`} />
        <select data-testid={`ruta-v${i}-exc`} value={v.exc} onChange={e => setVia(i, q => ({ ...q, exc: e.target.value }))}>{EXC.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></>}</div>)}
    <div style={fila}><Button size="small" data-testid="ruta-addvia" onClick={() => setVias(l => [...l, { p: ['0', '0', '0'], sec: false, dir: 1, s: { ...s0 }, exc: '' }])}>{t('+ Punto intermedio (penetración / cambio de sección)')}</Button></div>
    <div style={fila}><b>{t('Destino')}</b><Xyz id="ruta-d" v={dst} set={setDst} pedir={pedir} /><select data-testid="ruta-dd" value={dD} onChange={e => setDD(+e.target.value)}>{DIRS_TXT.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select></div>
    <div style={fila}><label>{t('Aire')} <select data-testid="ruta-aire" value={aire} onChange={e => cambiaAire(e.target.value as TipoAire)}>{AIRES_UI.map(([k, n]) => <option key={k} value={k}>{t(n)}</option>)}</select></label><label>{t('Línea')} <input style={{ ...inp, width: 90 }} value={linea} onKeyDown={e => e.stopPropagation()} onChange={e => setLinea(e.target.value)} /></label></div>
    <div style={fila}><label><input type="checkbox" data-testid="ruta-ais" checked={ais} onChange={e => setAis(e.target.checked)} /> {t('Aislado')}</label>{ais && <label><input data-testid="ruta-aismm" style={inp} value={aisMm} onKeyDown={e => e.stopPropagation()} onChange={e => setAisMm(e.target.value)} /> mm</label>}
      <label><input type="checkbox" data-testid="ruta-contra" checked={contra} onChange={e => setContra(e.target.checked)} /> {t('Contrabrida estanca en penetraciones')}</label></div>
    <div style={fila}><label><input type="checkbox" data-testid="ruta-solo" checked={solo} onChange={e => setSolo(e.target.checked)} /> {t('Solo ducto (sin penetraciones ni transiciones: los componentes los añado yo)')}</label></div>
    <div style={fila}><Button size="small" data-testid="ruta-reglas" onClick={() => setVerReglas(v => !v)}>{verReglas ? '▾' : '▸'} {t('Premisas por tipo de ducto')}</Button></div>
    {verReglas && <div data-testid="ruta-reglas-tab" style={{ marginTop: 4 }}>{AIRES_UI.map(([k, n]) => { const r = rg(k), set = (q: Partial<ReglaAire>) => setReglas(l => ({ ...l, [k]: { ...rg(k), ...q } })); return <div key={k} style={{ ...fila, marginTop: 2 }}><span style={{ width: 150 }}>{t(n)}</span><label>{t('Holgura')} <input data-testid={`rg-${k}-hol`} style={{ ...inp, width: 48 }} value={r.hol} onKeyDown={e => e.stopPropagation()} onChange={e => set({ hol: n0(e.target.value) >= 0 ? n0(e.target.value) : r.hol })} /></label><label><input type="checkbox" data-testid={`rg-${k}-ais`} checked={r.ais} onChange={e => set({ ais: e.target.checked })} /> {t('Aislado')}</label><input style={{ ...inp, width: 48 }} value={r.aisMm} onKeyDown={e => e.stopPropagation()} onChange={e => set({ aisMm: n0(e.target.value) >= 0 ? n0(e.target.value) : r.aisMm })} /> mm</div>; })}</div>}
    <div style={fila}><label><input type="checkbox" data-testid="ruta-pant" checked={pant} onChange={e => setPant(e.target.checked)} /> {t('Terminar en pantalón (dos salidas)')}</label>{pant && <label>{t('Ángulo')} <input style={inp} value={pantAng} onKeyDown={e => e.stopPropagation()} onChange={e => setPantAng(e.target.value)} />°</label>}</div>
    <div style={fila}><label>{t('Holgura')} <input data-testid="ruta-hol" style={inp} value={hol} onKeyDown={e => e.stopPropagation()} onChange={e => setHol(e.target.value)} /></label><label>{t('Tramo mín.')} <input style={inp} value={minT} onKeyDown={e => e.stopPropagation()} onChange={e => setMinT(e.target.value)} /></label><label>{t('Recto en penetración')} <input style={inp} value={mpen} onKeyDown={e => e.stopPropagation()} onChange={e => setMpen(e.target.value)} /></label></div>
    <div style={fila}><Button size="small" appearance="primary" data-testid="ruta-calc" onClick={calcula}>{t('Calcular trazado')}</Button>{alts.length > 0 && <Button size="small" appearance="primary" data-testid="ruta-crear" onClick={crea}>{t('Dar por buena la elegida y añadir al árbol')}</Button>}</div>
    {res?.error && !alts.length && <div data-testid="ruta-error" style={{ marginTop: 6, color: '#b91c1c' }}>{res.error}</div>}
    {alts.map((al, i) => <div key={al.clave} data-testid={`ruta-alt-${al.clave}`} onClick={() => { setSel(i); dibuja(al); }} style={{ marginTop: 6, padding: 6, border: `2px solid ${sel === i ? '#16a34a' : '#e2e8f0'}`, borderRadius: 6, cursor: 'pointer' }}>
      <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 6, background: '#' + PAL[i % PAL.length].toString(16).padStart(6, '0'), marginRight: 6, verticalAlign: 'middle' }} /><b>{al.nombre}</b> — {ed[al.clave] ? stats(puntosDe(al)).codos : al.codos} {t('codos')} · {fq((ed[al.clave] ? stats(puntosDe(al)).L : al.longitud) / 1000)} m · {crucesDe(al).length} {t('cruces')} · {t('holgura')} {al.holguraUsada} mm{ed[al.clave] ? ` · ${t('editada')}` : ''}
      {al.avisos.map((x, k) => <div key={k} style={{ color: '#b45309' }}>⚠ {x}</div>)}
      {(revisiones[al.clave]?.avisos ?? []).map((x, k) => <div key={`r${k}`} data-testid="ruta-aviso" style={{ color: x.tipo === 'choque' ? '#b91c1c' : '#b45309' }}>⚠ {x.texto}</div>)}
      {sel === i && <div data-testid="ruta-vertices" onClick={e => e.stopPropagation()} style={{ marginTop: 6, borderTop: '1px dashed #cbd5e1', paddingTop: 4 }}>
        <div style={{ color: '#475569' }}>{t('Vértices de la ruta (se pueden mover, añadir o quitar; cualquier ángulo)')}</div><div style={{ color: '#64748b' }}>{t('También se arrastran las esferas en el 3D (Mayús = vertical, Ctrl = ángulo libre)')}</div>
        {puntosDe(al).map((pt, k, arr) => { const fijo = k === 0 && !!desde, setP = (j: number, val: string) => { const base = puntosDe(al).map(q => [...q] as V3); base[k][j] = n0(val.replace(',', '.')); aplica(al, base); };
          return <div key={k} style={fila}><b style={{ width: 16 }}>{k + 1}</b>{[0, 1, 2].map(j => <input key={`${k}-${j}-${fq(pt[j])}`} data-testid={`ruta-vx-${k}-${j}`} style={{ ...inp, width: 66 }} disabled={fijo} defaultValue={fq(pt[j])} onKeyDown={e => e.stopPropagation()} onBlur={e => { if (Number.isFinite(n0(e.target.value))) setP(j, e.target.value); else e.target.value = fq(pt[j]); }} />)}
            <Button size="small" data-testid={`ruta-pasar-${k}`} title={t('Recalcular las alternativas obligando a pasar por este vértice')} disabled={k === 0 || k === arr.length - 1} onClick={() => pasarPor(al, k)}>{t('Pasar por aquí')}</Button>
            <Button size="small" title={t('Añadir un vértice a medio camino hacia el siguiente')} disabled={k + 1 >= arr.length} onClick={() => { const base = puntosDe(al).map(q => [...q] as V3), a = base[k], b = base[k + 1]; base.splice(k + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as V3); aplica(al, base); }}>＋</Button>
            <Button size="small" title={t('Quitar el vértice')} disabled={k === 0 || k === arr.length - 1} onClick={() => { const base = puntosDe(al).map(q => [...q] as V3); base.splice(k, 1); aplica(al, base); }}>✕</Button></div>; })}
        {ed[al.clave] && <div style={fila}><Button size="small" data-testid="ruta-vx-reset" onClick={() => { setEd(m => { const { [al.clave]: _x, ...r } = m; return r; }); setMk(m => { const { [al.clave]: _x, ...r } = m; return r; }); }}>{t('Restablecer la ruta propuesta')}</Button></div>}
      </div>}</div>)}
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
