import { useEffect, useRef, useState } from 'react';
import { Button } from '@fluentui/react-components';
import { useLocal } from './Mas3dPanel';
import { cajaDe, distCajas, TIPO_OBST, type Obstaculo3d, type V3 } from '../engine/obstaculos3d';
import type { Tramo3d } from '../engine/ductos3d';
import { ACEROS, NOM_HERR, PARAMS_DEF, PUNTOS, copiaGrupo, zonaAlrededor, generaObstaculos, gripCercano, gripsDe, muevePunto, trasladaObst, type Herr, type ParamsObst } from '../engine/dibujoObst3d';
const t = (s: string) => s; // el traductor global del DOM (dic_visor) traduce estos textos
const inp: React.CSSProperties = { width: 56, padding: '2px 4px', border: '1px solid #cbd5e1', borderRadius: 4, fontSize: 12.5 };
const fila: React.CSSProperties = { display: 'flex', gap: 6, alignItems: 'center', marginTop: 5, flexWrap: 'wrap', fontSize: 12.5 };
const num = (s: string) => { const x = parseFloat(s.replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
const HERRS: Herr[] = ['zonaMant', 'zonaMont', 'plancha', 'planchaInc', 'refuerzo', 'perfil', 'cenefa', 'tuberia', 'bandeja', 'ducto', 'equipo'];
const DIRS: [string, V3][] = [['+X', [1, 0, 0]], ['−X', [-1, 0, 0]], ['+Y', [0, 1, 0]], ['−Y', [0, -1, 0]], ['+Z', [0, 0, 1]], ['−Z', [0, 0, -1]]];

/** Barra flotante para dibujar obstáculos en el visor: elegir herramienta, tomar puntos con osnap (o dar la distancia con ±X/±Y/±Z), Intro para terminar una poligonal y Esc para cancelar. */
export function BarraObst3d({ selTramo, obst, setObst, pedir, cancela, plano, setPlano, previa, avisar }: { plano: { z: number; paso: number }; setPlano: (p: { z: number; paso: number }) => void; selTramo?: Tramo3d | null; obst: Obstaculo3d[]; setObst: (f: (o: Obstaculo3d[]) => Obstaculo3d[]) => void; pedir: (cb: (p: V3) => void) => void; cancela: () => void; previa: (segs: [number[], number[]][] | null, color?: number) => void; avisar: (m: string) => void }) {
  const [p, setP] = useLocal<ParamsObst>('hvac.d3.barraObst', PARAMS_DEF), [herr, setHerr] = useState<Herr | null>(null), [pts, setPts] = useState<V3[]>([]), [dist, setDist] = useState('500');
  const [zTipo, setZTipo] = useState<'mantenimiento' | 'montaje'>('mantenimiento'), [zDet, setZDet] = useState('300'), [zDel, setZDel] = useState('600'), [zLat, setZLat] = useState('300'), [zSigue, setZSigue] = useState(true);
  const [ult, setUlt] = useState<string | null>(null), [nCop, setNCop] = useState('3'), [paso, setPaso] = useState('600'), [dCop, setDCop] = useState(0);
  const [edId, setEdId] = useState<string | null>(null), OB = useRef(obst); OB.current = obst; const ed = obst.find(o => o.id === edId);
  const R = useRef({ herr, pts, p, nObst: obst.length, plano }); R.current = { herr, pts, p: { ...PARAMS_DEF, ...p }, nObst: obst.length, plano };
  const pintar = (l: V3[]) => previa(l.length > 1 ? l.slice(1).map((q, i) => [l[i] as number[], q as number[]] as [number[], number[]]) : null, 0xf59e0b);
  const siguiente = () => pedir(q => add(q));
  const fin = () => {
    const { herr: h, pts: l, p: pr, nObst } = R.current; if (!h) return;
    const g = generaObstaculos(h, l, pr, nObst); if (!g.length) { avisar('Faltan puntos para crear el elemento'); return; }
    setObst(o => [...o, ...g]); setUlt(g[0].grupo ?? null); avisar(`${g.length} elemento${g.length === 1 ? '' : 's'} añadido${g.length === 1 ? '' : 's'} (${NOM_HERR[h]})`);
    R.current.pts = []; setPts([]); pintar([]); siguiente(); // la herramienta sigue activa para dibujar el siguiente
  };
  const add = (q: V3) => { const h = R.current.herr; if (!h) return; setPlano({ ...R.current.plano, z: q[2] }); const l = [...R.current.pts, q]; R.current.pts = l; setPts(l); pintar(l); if (PUNTOS[h] && l.length >= PUNTOS[h]) fin(); else siguiente(); };
  const elige = (h: Herr) => { setHerr(h); R.current.herr = h; R.current.pts = []; setPts([]); pintar([]); siguiente(); };
  const para = () => { setHerr(null); R.current.herr = null; R.current.pts = []; setPts([]); previa(null); cancela(); };
  useEffect(() => { if (!herr) return; const k = (e: KeyboardEvent) => { const tg = e.target as HTMLElement; if (/INPUT|SELECT|TEXTAREA/.test(tg?.tagName ?? '')) return; if (e.key === 'Enter') { e.preventDefault(); if (!PUNTOS[herr] || R.current.pts.length >= 2) fin(); } else if (e.key === 'Escape') para(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (herr) return; if (!ed) { previa(null); return; } const sg: [number[], number[]][] = []; for (const g of gripsDe(ed)) for (let k = 0; k < 3; k++) { const d = [0, 0, 0]; d[k] = 150; sg.push([[g.p[0] - d[0], g.p[1] - d[1], g.p[2] - d[2]], [g.p[0] + d[0], g.p[1] + d[1], g.p[2] + d[2]]]); } previa(sg, 0x22c55e); }, [ed, herr]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { previa(null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof ParamsObst, v: string | boolean) => setP({ ...R.current.p, [k]: typeof v === 'string' && k !== 'material' && k !== 'nombre' ? (num(v) >= 0 ? num(v) : 0) : v });
  const F = (k: keyof ParamsObst, et: string, w = 56) => <label key={k}>{t(et)} <input data-testid={`bo-${k}`} style={{ ...inp, width: w }} inputMode="decimal" defaultValue={String(R.current.p[k])} key={`${herr}-${k}`} onKeyDown={e => e.stopPropagation()} onChange={e => set(k, e.target.value)} /></label>;
  const acero = herr === 'plancha' || herr === 'planchaInc' || herr === 'refuerzo' || herr === 'perfil';
  const porDist = (d: V3) => { const l = R.current.pts, a = l[l.length - 1], L = num(dist); if (!a || !(L > 0)) { avisar('Primero un punto con el ratón; después se puede dar la distancia'); return; } add([a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L]); };
  const copia = () => { if (!ult) return; const n = Math.round(num(nCop)), s = num(paso); if (!(n >= 1) || !(s > 0)) { avisar('Indica nº de copias y separación'); return; } const nuevos = copiaGrupo(obst, ult, n, s, DIRS[dCop][1]); setObst(o => [...o, ...nuevos]); avisar(`${nuevos.length} elemento${nuevos.length === 1 ? '' : 's'} copiado${nuevos.length === 1 ? '' : 's'}`); };
  const elegirEn3d = () => { para(); pedir(q => { let mejor: Obstaculo3d | null = null, dm = Infinity; for (const o of OB.current) { const d = distCajas({ lo: q, hi: q }, cajaDe(o)); if (d < dm) { dm = d; mejor = o; } } if (mejor && dm < 300) { setEdId(mejor.id); avisar(`Elegido: ${mejor.nombre}`); } else avisar('No hay ningún obstáculo cerca de ese punto'); }); };
  const moverAgarre = () => { if (!ed) return; const id = ed.id; pedir(p1 => { const o = OB.current.find(x => x.id === id); if (!o) return; const g = gripCercano(o, p1); avisar(`Agarre: ${g.nombre}. Elige el punto de destino`); pedir(p2 => setObst(l => l.map(x => (x.id === id ? muevePunto(x, g.id, p2) : x)))); }); };
  const mueveDist = (d: V3) => { const L = num(dist); if (!ed || !(L > 0)) return; setObst(l => l.map(x => (x.id === ed.id ? trasladaObst(x, [d[0] * L, d[1] * L, d[2] * L]) : x))); };
  const cambia = (patch: Partial<Obstaculo3d>) => { if (ed) setObst(l => l.map(x => (x.id === ed.id ? { ...x, ...patch } : x))); };
  const zonaEn = () => {
    if (!selTramo) { avisar('Selecciona primero el ducto o componente (árbol o visor 3D)'); return; }
    const z = zonaAlrededor(selTramo as never, zTipo, { detras: Math.max(0, num(zDet) || 0), delante: Math.max(0, num(zDel) || 0), lat: Math.max(0, num(zLat) || 0), sigue: zSigue }, R.current.nObst); if (!z) { avisar('El elemento no tiene longitud'); return; }
    setObst(o => [...o, z]); setUlt(z.grupo ?? null); avisar(`${zTipo === 'montaje' ? 'Zona de montaje' : 'Zona de mantenimiento'} creada alrededor del elemento${zSigue ? ' (lo acompaña al moverlo)' : ''}`);
  };
  const borra = () => { if (!ult) return; setObst(o => o.filter(x => x.grupo !== ult)); setUlt(null); };
  return <div data-testid="bo-barra" style={{ fontSize: 12.5 }}>
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{HERRS.map(h => <Button key={h} size="small" data-testid={`bo-${h}`} appearance={herr === h ? 'primary' : 'secondary'} onClick={() => elige(h)}>{t(NOM_HERR[h])}</Button>)}</div>
    <div style={{ ...fila, border: '1px solid #e2e8f0', borderRadius: 6, padding: 4 }} data-testid="bo-zona-el">
      <b>{t('Zona alrededor del elemento seleccionado')}</b>
      <select data-testid="bo-z-tipo" value={zTipo} onChange={e => setZTipo(e.target.value as 'mantenimiento' | 'montaje')}><option value="mantenimiento">{t('Mantenimiento')}</option><option value="montaje">{t('Montaje')}</option></select>
      <label>{t('Detrás')} <input data-testid="bo-z-det" style={inp} value={zDet} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setZDet(e.target.value)} /></label>
      <label>{t('Delante')} <input data-testid="bo-z-del" style={inp} value={zDel} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setZDel(e.target.value)} /></label>
      <label>{t('Lados')} <input data-testid="bo-z-lat" style={inp} value={zLat} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setZLat(e.target.value)} /></label>
      <label><input type="checkbox" data-testid="bo-z-sigue" checked={zSigue} onChange={e => setZSigue(e.target.checked)} /> {t('Acompaña al elemento')}</label>
      <Button size="small" appearance="primary" data-testid="bo-z-crear" disabled={!selTramo} onClick={zonaEn}>{t('Crear zona')}</Button></div>
    <div style={fila} title="Si en el clic no hay ninguna marca de objeto cerca, el punto se coloca en este plano, ajustado a la rejilla">{t('Plano libre: Z')} <input data-testid="bo-z" style={inp} key={plano.z} defaultValue={String(plano.z)} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => { const z = num(e.target.value); if (Number.isFinite(z)) setPlano({ ...plano, z }); }} /> mm · {t('rejilla')} <input data-testid="bo-paso-rej" style={inp} defaultValue={String(plano.paso)} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => { const v = num(e.target.value); if (v >= 1) setPlano({ ...plano, paso: v }); }} /> mm</div>
    {herr ? <>
      <div style={fila}>{acero && <label>{t('Acero')} <select data-testid="bo-material" value={R.current.p.material} onChange={e => set('material', e.target.value)}>{ACEROS.map(a => <option key={a}>{a}</option>)}</select></label>}
        {(herr === 'plancha' || herr === 'planchaInc' || herr === 'cenefa') && F('esp', 'Espesor mm')}
        {herr === 'refuerzo' && <>{F('almaH', 'Alma alto')}{F('almaE', 'esp.')}{F('alaW', 'Ala ancho')}{F('alaE', 'esp.')}</>}
        {herr === 'perfil' && <>{F('alaW', 'Ancho mm')}{F('alaE', 'Espesor mm')}</>}
        {herr === 'tuberia' && <>{F('d', 'Ø mm')}{F('ais', 'Aislante mm')}</>}
        {(herr === 'bandeja' || herr === 'ducto') && <>{F('ancho', 'Ancho mm')}{F('alto', 'Alto mm')}</>}</div>
      <div style={fila}>{(acero || herr === 'cenefa') && <label><input type="checkbox" data-testid="bo-atr" checked={R.current.p.atravesable} onChange={e => set('atravesable', e.target.checked)} /> {t('Atravesable (penetración estanca)')}</label>}
        <label><input type="checkbox" data-testid="bo-fuego" checked={R.current.p.fuego} onChange={e => set('fuego', e.target.checked)} /> {t('Zona de fuego')}</label>{F('nombre', 'Nombre', 110)}</div>
      <div style={fila}><b>{pts.length}</b> {t('punto(s)')} · {PUNTOS[herr] ? `${t('necesita')} ${PUNTOS[herr]}` : t('poligonal: Intro o «Terminar»')}
        {!PUNTOS[herr] && <Button size="small" data-testid="bo-fin" disabled={pts.length < 2} onClick={fin}>{t('Terminar')}</Button>}
        <Button size="small" data-testid="bo-undo" disabled={!pts.length} onClick={() => { const l = pts.slice(0, -1); R.current.pts = l; setPts(l); pintar(l); }}>{t('Quitar punto')}</Button>
        <Button size="small" data-testid="bo-stop" onClick={para}>{t('Salir (Esc)')}</Button></div>
      <div style={fila}>{t('Siguiente punto a')} <input data-testid="bo-dist" style={inp} value={dist} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setDist(e.target.value)} /> mm {DIRS.map(([n, v]) => <Button key={n} size="small" data-testid={`bo-d${n}`} onClick={() => porDist(v)}>{n}</Button>)}</div>
    </> : <div style={{ ...fila, color: '#555' }}>{t('Elige una herramienta y toma los puntos en el visor (osnap). Los elementos inclinados se representan por su caja envolvente.')}</div>}
    <div style={{ ...fila, borderTop: '1px solid #e2e8f0', paddingTop: 6 }}>{t('Último dibujo')}: <Button size="small" data-testid="bo-del" disabled={!ult} onClick={borra}>{t('Borrar')}</Button>
      <input data-testid="bo-ncop" style={{ ...inp, width: 34 }} value={nCop} onKeyDown={e => e.stopPropagation()} onChange={e => setNCop(e.target.value)} />× {t('cada')} <input data-testid="bo-paso" style={inp} value={paso} onKeyDown={e => e.stopPropagation()} onChange={e => setPaso(e.target.value)} /> mm
      <select data-testid="bo-dcop" value={dCop} onChange={e => setDCop(Number(e.target.value))}>{DIRS.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select><Button size="small" data-testid="bo-copiar" disabled={!ult} onClick={copia}>{t('Copiar')}</Button></div>
  
    <div style={{ ...fila, borderTop: '1px solid #e2e8f0', paddingTop: 6 }}><b>{t('Editar elemento')}</b>
      <select data-testid="bo-ed-sel" value={edId ?? ''} onChange={e => { setEdId(e.target.value || null); }}><option value="">—</option>{obst.map(o => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select>
      <Button size="small" data-testid="bo-ed-3d" onClick={elegirEn3d}>{t('Elegir en el visor')}</Button></div>
    {ed && <div data-testid="bo-ed">
      <div style={fila}><span style={{ width: 11, height: 11, background: '#' + TIPO_OBST[ed.tipo].color.toString(16).padStart(6, '0'), display: 'inline-block', border: '1px solid #334155' }} /><input data-testid="bo-ed-nombre" key={ed.id} style={{ ...inp, width: 160 }} defaultValue={ed.nombre} onKeyDown={e => e.stopPropagation()} onBlur={e => cambia({ nombre: e.target.value })} />
        {ed.material !== undefined && ed.material !== 'Aluminio' && <select data-testid="bo-ed-mat" value={ed.material} onChange={e => cambia({ material: e.target.value })}>{ACEROS.map(a => <option key={a}>{a}</option>)}</select>}
        <label><input type="checkbox" checked={ed.atravesable} onChange={e => cambia({ atravesable: e.target.checked })} /> {t('Atravesable')}</label><label><input type="checkbox" checked={!!ed.fuego} onChange={e => cambia({ fuego: e.target.checked || undefined })} /> {t('Zona de fuego')}</label></div>
      {ed.forma === 'cilindro' && <div style={fila}>Ø <input data-testid="bo-ed-d" key={ed.id + 'd'} style={inp} defaultValue={String(ed.d ?? 100)} onKeyDown={e => e.stopPropagation()} onChange={e => { const v = num(e.target.value); if (v > 0) cambia({ d: v }); }} /> mm · {t('Aislante mm')} <input key={ed.id + 'a'} style={inp} defaultValue={String(ed.ais ?? 0)} onKeyDown={e => e.stopPropagation()} onChange={e => { const v = num(e.target.value); if (v >= 0) cambia({ ais: v || undefined }); }} /></div>}
      <div style={fila}><Button size="small" appearance="primary" data-testid="bo-ed-grip" onClick={moverAgarre}>{t('Mover agarre')}</Button><span style={{ color: '#555' }}>{t('clic en el agarre (cruces verdes) y clic en el destino')}</span></div>
      <div style={fila}>{t('Mover todo')} <input data-testid="bo-ed-dist" style={inp} value={dist} inputMode="decimal" onKeyDown={e => e.stopPropagation()} onChange={e => setDist(e.target.value)} /> mm {DIRS.map(([n, v]) => <Button key={n} size="small" onClick={() => mueveDist(v)}>{n}</Button>)}
        <Button size="small" data-testid="bo-ed-del" onClick={() => { setObst(l => l.filter(x => x.id !== ed.id)); setEdId(null); }}>{t('Borrar elemento')}</Button></div>
    </div>}
  </div>;
}
