// Barra «Modo de recorte» del visor 3D (adaptada de INV3D): corta la red por planos para ver el interior de los conductos.
//  · Plano (1.er botón): oculta un lado de un plano XY / XZ / YZ; el deslizador de la izquierda lo mueve por la red.
//  · Franja (2.º botón): solo se ve la rodaja entre dos planos (espesor = valor del paso).
//  · M (manual): plano perpendicular al eje; −X oculta lo que queda en −X, +X lo de +X… El deslizador de la derecha es la parte visible (100 % = nada oculto).
//    ⌖ designa en la red el punto por el que pasa el plano (clic sobre un tramo). Las flechas lo mueven el valor del paso.
//  · R invierte el lado oculto. ✕ quita el recorte.
import { useEffect, useRef, useState } from 'react';
import { axOfPlane, coordPlano, manualMpos } from '../engine/clip3d';
import type { ClipTool, ClipDir, ClipPlaneName } from '../engine/clip3d';

const PLANES: ClipPlaneName[] = ['XY', 'XZ', 'YZ'], DIRS: ClipDir[] = ['-x', '+x', '-y', '+y', '-z', '+z'];
const r2 = (x: number) => (Math.round(x * 100) / 100).toFixed(2);
const ArrowL = () => <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden><path d="M1 7l7-6v4h11v4H8v4z" fill="currentColor" /></svg>;
const ArrowR = () => <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden><path d="M19 7l-7-6v4H1v4h11v4z" fill="currentColor" /></svg>;
const Cross = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><circle cx="7" cy="7" r="3.2" /><path d="M7 .5v4M7 9.5v4M.5 7h4M9.5 7h4" /></svg>;
const IcoPlane = () => <svg width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="3.5" y="5.5" width="11" height="5" /><path d="M9 1.5v13" strokeWidth="1.6" /></svg>;
const IcoSlab = () => <svg width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="3.5" y="5.5" width="11" height="5" /><path d="M7 1.5v13M11 1.5v13" strokeWidth="1.4" /></svg>;

export function ClipBar3d({ ct, mn, mx, onChange, picking, onPick, onClose }: { ct: ClipTool; mn: number[]; mx: number[]; onChange: (p: Partial<ClipTool>) => void; picking: boolean; onPick: () => void; onClose: () => void }) {
  const M = ct.mode === 'manual', S = ct.mode === 'slab', cur = coordPlano(ct, mn, mx);
  const [coord, setCoord] = useState(r2(cur)), [stepTxt, setStepTxt] = useState(r2(ct.step)), [pos, setPos] = useState({ x: 240, y: 96 }), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setCoord(r2(cur)); }, [cur]);
  useEffect(() => { setStepTxt(r2(ct.step)); }, [ct.step]);
  const axisLen = Math.max(1e-6, mx[axOfPlane(ct.plane)] - mn[axOfPlane(ct.plane)]);
  /** Modo M: cambia dirección o R manteniendo el plano en el punto designado (o al 100 % si aún no hay punto) */
  const setM = (p: Partial<ClipTool>) => { const nc = { ...ct, ...p }, ax = 'xyz'.indexOf(nc.dir[1]); onChange({ ...p, mpos: nc.ptSet ? manualMpos(nc, mn, mx, p.dir ? nc.pt[ax] : cur) : 1 }); };
  const nudge = (sg: number) => { const d = sg * ct.step; if (M) onChange({ mpos: manualMpos(ct, mn, mx, cur + d) }); else onChange({ pos: Math.min(1, Math.max(0, ct.pos + d / axisLen)) }); };
  const applyCoord = () => { const v = parseFloat(coord.replace(',', '.')); if (!isFinite(v)) { setCoord(r2(cur)); return; } if (M) onChange({ mpos: manualMpos(ct, mn, mx, v) }); else onChange({ pos: Math.min(1, Math.max(0, (v - mn[axOfPlane(ct.plane)]) / axisLen)) }); };
  const grip = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return; e.preventDefault(); const dx = e.clientX - pos.x, dy = e.clientY - pos.y;
    const mv = (ev: PointerEvent) => setPos({ x: Math.min(Math.max(0, ev.clientX - dx), window.innerWidth - el.offsetWidth), y: Math.min(Math.max(0, ev.clientY - dy), window.innerHeight - el.offsetHeight) });
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const B = (on: boolean, dis = false): React.CSSProperties => ({ minWidth: 26, height: 24, padding: '0 4px', font: 'inherit', fontSize: 12, ...(on ? { background: 'Highlight', color: 'HighlightText' } : {}), ...(dis ? { opacity: 0.5 } : {}) });
  const num: React.CSSProperties = { width: 66, height: 22, textAlign: 'center', font: 'inherit', fontSize: 12 };
  const stop = (e: React.KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); };
  return <div ref={ref} data-testid="clipbar3d" onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} role="toolbar" aria-label="Modo de recorte"
    style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 1210, display: 'flex', gap: 8, padding: '4px 8px 4px 4px', background: 'Canvas', color: 'CanvasText', border: '1px solid GrayText', borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,.35)', fontSize: 12 }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
      <div title="Arrastrar la barra" onPointerDown={grip} style={{ width: 5, height: 22, borderLeft: '2px solid GrayText', borderRight: '2px solid GrayText', cursor: 'move' }} />
      <button data-testid="cb3-x" title="Quitar el recorte y cerrar la barra" onClick={onClose} style={{ border: 0, background: 'none', color: '#d0101c', fontWeight: 700, cursor: 'pointer', fontSize: 13, padding: 0 }}>✕</button>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, justifyContent: 'center' }}>
      <div style={{ display: 'flex', gap: 5 }}>
        <button data-testid="cb3-plano" style={B(ct.mode === 'plane')} title="Plano de corte: oculta un lado del plano" onClick={() => onChange({ mode: 'plane' })}><IcoPlane /></button>
        <button data-testid="cb3-franja" style={B(S)} title="Franja: solo se ve la rodaja entre dos planos (espesor = paso)" onClick={() => onChange({ mode: 'slab' })}><IcoSlab /></button>
        <button data-testid="cb3-m" style={B(M)} title="M: plano perpendicular al eje elegido; −X oculta lo que queda en −X. Deslizador derecho al 100 % = nada oculto" onClick={() => { onChange({ mode: 'manual' }); setM({}); }}>M</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <input data-testid="cb3-pos" type="range" min={0} max={1000} disabled={M} value={M ? 0 : Math.round(ct.pos * 1000)} onChange={e => onChange({ pos: +e.target.value / 1000 })} title="Posición del plano a lo largo de la red" style={{ width: 92, margin: 0 }} />
        <span style={{ minWidth: 32, textAlign: 'right' }}>{M ? '0%' : pct(ct.pos)}</span>
      </div>
    </div>
    <div style={{ width: 1, background: 'GrayText', opacity: 0.5 }} />
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <select data-testid="cb3-plane" value={ct.plane} disabled={M} onChange={e => onChange({ plane: e.target.value as ClipPlaneName })} style={{ height: 24, font: 'inherit', fontSize: 12 }}>{PLANES.map(p => <option key={p} value={p}>{p}</option>)}</select>
        {DIRS.map(d => <button key={d} data-testid={`cb3-${d}`} style={B(M && ct.dir === d, !M)} disabled={!M} title={`Ocultar todo lo que queda en ${d.toUpperCase()} del plano`} onClick={() => setM({ dir: d, flip: false })}>{d}</button>)}
        <button data-testid="cb3-R" style={B(ct.flip, S)} disabled={S} title="R: invierte el lado que se oculta" onClick={() => (M ? setM({ flip: !ct.flip }) : onChange({ flip: !ct.flip }))}>R</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <input data-testid="cb3-coord" style={num} value={coord} title="Coordenada del plano en su eje (mm) · Intro aplica" onChange={e => setCoord(e.target.value)} onBlur={applyCoord} onKeyDown={stop} />
        <button data-testid="cb3-pt" style={{ ...B(picking), minWidth: 22, width: 22, padding: 0 }} title="Punto 3D: haz clic en un tramo de la red (Esc cancela)" onClick={onPick}><Cross /></button>
        <button title="Menos: mueve el plano hacia − el valor del paso" onClick={() => nudge(-1)} style={{ border: 0, background: 'none', color: 'LinkText', cursor: 'pointer', padding: '2px 1px' }}><ArrowL /></button>
        <input data-testid="cb3-step" style={num} value={stepTxt} title="Paso de las flechas y espesor de la franja (mm)" onChange={e => setStepTxt(e.target.value)} onBlur={() => { const v = parseFloat(stepTxt.replace(',', '.')); if (v > 0) onChange({ step: v }); else setStepTxt(r2(ct.step)); }} onKeyDown={stop} />
        <button title="Más: mueve el plano hacia + el valor del paso" onClick={() => nudge(1)} style={{ border: 0, background: 'none', color: 'LinkText', cursor: 'pointer', padding: '2px 1px' }}><ArrowR /></button>
        <input data-testid="cb3-mpos" type="range" min={0} max={1000} disabled={!M} value={M ? Math.round(ct.mpos * 1000) : 1000} onChange={e => onChange({ mpos: +e.target.value / 1000 })} title="Modo M: parte visible. 100 % = no se oculta nada" style={{ width: 80, margin: 0 }} />
        <span style={{ minWidth: 32, textAlign: 'right' }}>{M ? pct(ct.mpos) : '100%'}</span>
      </div>
    </div>
    <div style={{ width: 1, background: 'GrayText', opacity: 0.5 }} />
    <div data-testid="cb3-multi" style={{ display: 'flex', flexDirection: 'column', gap: 4, justifyContent: 'center', maxWidth: 230 }}>
      <div style={{ display: 'flex', gap: 5 }}>
        <button data-testid="cb3-add" style={B(false)} title="Añade otro plano de corte (se ve lo que queda del lado visible de todos los planos)" onClick={() => onChange({ extra: [...(ct.extra ?? []), { plane: 'XZ', pos: 0.5, flip: false }] })}>+ Plano</button>
        <button data-testid="cb3-caja" style={B(!!ct.caja)} title="Caja de sección: solo se ve lo que queda dentro de la caja" onClick={() => onChange({ caja: ct.caja ? null : { lo: [0.2, 0.2, 0.2], hi: [0.8, 0.8, 0.8] } })}>Caja</button>
      </div>
      {(ct.extra ?? []).map((e, i) => <div key={i} data-testid={`cb3-ex-${i}`} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <select value={e.plane} onChange={ev => onChange({ extra: (ct.extra ?? []).map((x, j) => (j === i ? { ...x, plane: ev.target.value as ClipPlaneName } : x)) })} style={{ height: 22, font: 'inherit', fontSize: 11 }}>{PLANES.map(q => <option key={q} value={q}>{q}</option>)}</select>
        <input type="range" min={0} max={1000} value={Math.round(e.pos * 1000)} onChange={ev => onChange({ extra: (ct.extra ?? []).map((x, j) => (j === i ? { ...x, pos: +ev.target.value / 1000 } : x)) })} style={{ width: 70, margin: 0 }} />
        <button style={B(e.flip)} title="Invierte el lado oculto" onClick={() => onChange({ extra: (ct.extra ?? []).map((x, j) => (j === i ? { ...x, flip: !x.flip } : x)) })}>R</button>
        <button style={{ ...B(false), color: '#d0101c' }} title="Quitar este plano" onClick={() => onChange({ extra: (ct.extra ?? []).filter((_, j) => j !== i) })}>✕</button>
      </div>)}
      {ct.caja && (['X', 'Y', 'Z'] as const).map((l, ax) => <div key={l} data-testid={`cb3-caja-${l}`} style={{ display: 'flex', gap: 4, alignItems: 'center', fontSize: 11 }}>
        <span style={{ width: 10 }}>{l}</span>
        <input type="range" min={0} max={1000} value={Math.round(ct.caja!.lo[ax] * 1000)} onChange={ev => { const lo = [...ct.caja!.lo] as [number, number, number]; lo[ax] = Math.min(+ev.target.value / 1000, ct.caja!.hi[ax] - 0.01); onChange({ caja: { ...ct.caja!, lo } }); }} style={{ width: 80, margin: 0 }} />
        <input type="range" min={0} max={1000} value={Math.round(ct.caja!.hi[ax] * 1000)} onChange={ev => { const hi = [...ct.caja!.hi] as [number, number, number]; hi[ax] = Math.max(+ev.target.value / 1000, ct.caja!.lo[ax] + 0.01); onChange({ caja: { ...ct.caja!, hi } }); }} style={{ width: 80, margin: 0 }} />
      </div>)}
    </div>
  </div>;
}
