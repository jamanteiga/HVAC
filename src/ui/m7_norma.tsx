import React from 'react';
import { FigMamparo, FigPuntal, FigPuertas, FigEmpot, FigHueco } from './FigM74';
import { FigPletina1, FigPletina2, FigPletinaAlt } from './m7_figpletina';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Input } from '@fluentui/react-components';
import { usePS } from '../calcState';
import * as N from '../engine/penNorma';
import { tuboCompensacion, ESPIRO_DIAMETROS, ESPIRO_AIS, ESPIRO_AC, DUCTO_ESTANCO, espesorEspiro } from '../engine/components';
type CCT = 'sin' | 'ais' | 'ac' | 'est';
const TAB_CCT: Record<CCT, { nom: string; filas: number[][] }> = { sin: { nom: 'Espirotubo sin aislamiento (tabla 4A-2)', filas: ESPIRO_DIAMETROS.map(d => [d, d]) }, ais: { nom: 'Espirotubo aislado (tabla 4S-1)', filas: ESPIRO_AIS }, ac: { nom: 'Espirotubo con aislamiento acústico (tabla 4T-1)', filas: ESPIRO_AC }, est: { nom: 'Circular no espiro, estanco al agua (tabla 4U-2)', filas: DUCTO_ESTANCO } };
import { Hoja, num } from './m6_reg';
import { ConjuntoEstanco, FilasTipoConducto } from './m7_conjunto';
import { C, Fila3D, Row, field, fotoVal, fotoJ, selJ, cellT } from './m6common';
import { escenaRefPrimario, escenaTaladro, escenaHuecoPuerta, escenaPenProximidad } from '../engine/escena3d_b';

const PULSO = '@keyframes pnPulso{0%,100%{box-shadow:0 0 0 0 rgba(255,60,60,.95)}50%{box-shadow:0 0 0 7px rgba(255,60,60,0)}}@keyframes pnParp{0%,100%{opacity:1}50%{opacity:.45}}.pn-mal{animation:pnPulso 1.1s infinite}.pn-mal-svg{animation:pnParp 1.1s infinite}.pn-clic{cursor:pointer}.pn-clic rect{transition:fill .35s}.pn-clic:hover rect,g[data-hl] rect{stroke:#1976d2;stroke-width:2.5}.pn-clic:hover,g[data-hl]{filter:drop-shadow(0 0 4px rgba(25,118,210,.8))}input[data-hl]{outline:3px solid #1976d2!important;box-shadow:0 0 0 5px rgba(25,118,210,.25)!important}tr:has(input[data-hl]){outline:2px solid #1976d2}@keyframes pnOk{0%{filter:drop-shadow(0 0 0 #2e7d32)}30%{filter:drop-shadow(0 0 9px #2e7d32)}100%{filter:none}}.pn-ok{animation:pnOk 1.3s}';
const Estilo = () => <style>{PULSO + '@keyframes pnLatD{0%,100%{opacity:1}50%{opacity:.35}}[data-lat-on]{animation:pnLatD 1.4s ease-in-out infinite}'}</style>;
const irA = (foco: string) => { const el = document.querySelector<HTMLInputElement>(`[data-foco="${foco}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); el.select(); } };
const MAL: React.CSSProperties = { color: '#fff', background: '#d32f2f', border: '2px solid #8b0000', fontWeight: 800, outline: '2px solid #ff5252' };
const setReal = (foco: string, val: string) => { const el = document.querySelector<HTMLInputElement>(`[data-foco="${foco}"]`); if (!el) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, val); el.dispatchEvent(new Event('input', { bubbles: true })); };
const INFO_COTA: Record<string, string> = {
  S: 'Separación entre longitudinales (dato). Referencia para de y dh.', H: 'Canto del refuerzo (dato).', t: 'Espesor t del alma (dato); es también el del anillo de refuerzo.', L: 'Clara del refuerzo (dato); fija las zonas roja, azul y gris.', xt: 'Distancia del origen de L al elemento transversal (dato opcional).',
  X: 'Distancia del centro de la penetración al origen de L (dato).', A: 'Longitud de la penetración (dato). Reglas: A ≤ 2·h y dp ≥ A.', h: 'Altura de la penetración (dato). Máximo: H/2 en zona gris y H/3 en zona azul.',
  D: 'Distancia de la plancha asociada al borde superior de la penetración: D = H − (b + h).', b: 'Distancia del borde inferior de la penetración al ala (calculada por norma).', dp: 'Distancia libre entre penetraciones contiguas: dp ≥ A (calculada).',
  de: 'Distancia del anillo al longitudinal más próximo (calculada; de ≥ s/5, mínimo 60 mm con corbata estanca).', dh: 'Distancia vertical del cierre del longitudinal al borde superior de la penetración (calculada).',
  r: 'Radio mínimo de las esquinas: mayor de D/8 (25 mm) y, con pletina, 0,2·D (calculado).',
};
const hlFig = (foco: string, on: boolean) => document.querySelectorAll(`[data-fig="${foco}"]`).forEach(g => (on ? g.setAttribute('data-hl', '1') : g.removeAttribute('data-hl')));
const inp = (v: string, set: (s: string) => void, ph = '', mal?: string | false, foco?: string) => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" data-foco={foco} onMouseEnter={foco ? () => hlFig(foco, true) : undefined} onMouseLeave={foco ? () => hlFig(foco, false) : undefined} onFocus={foco ? () => hlFig(foco, true) : undefined} onBlur={foco ? () => hlFig(foco, false) : undefined} className={mal ? 'pn-mal' : undefined} style={mal ? { ...field, ...MAL } : field} aria-invalid={mal ? true : undefined} title={mal || undefined} />;
const lista = (items: [string, string][]) => <tr><td colSpan={3} style={{ ...cellT, fontSize: 13 }}>{items.map(([k, t]) => <div key={k} style={{ marginBottom: 6 }}><b>{k}</b> {t}</div>)}</td></tr>;
const aviso = (t: string) => <tr><td colSpan={3} style={{ background: '#fff3cd', color: '#5c4700', fontWeight: 600, padding: '6px 8px' }}>{t}</td></tr>;
const vt = (t: string | undefined, ent = false) => (t ? { t, ent } : undefined);
const nz = (s: string) => { const v = num(s); return v != null ? f(v) : undefined; };
const q = (n: string, v?: string, u = '') => (v != null ? (v.startsWith('≥') ? `${n} ${v}${u}` : `${n} = ${v}${u}`) : undefined);
const vv = (t?: string | null, ent = false) => (t ? { t, ent } : undefined);
const f = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
const ICO: Record<N.Estado, string> = { ok: '✔ cumple', cond: '⚠ condicionado', no: '✖ NO cumple' };
const resumen = (e: N.Estado, ok = 'Cumple todas las comprobaciones', cond = 'Cumple con condiciones (ver avisos)', no = 'NO CUMPLE') => <Row label="Resultado" color={C.out} unit="" bold>{e === 'ok' ? ok : e === 'cond' ? cond : no}</Row>;
const reglas = (rs: N.Regla[]) => <>
  {rs.map(r => <Row key={r.id} label={r.txt} color={C.mid} unit="mm">{`${r.valor} (${r.lim}) ${ICO[r.est]}`}</Row>)}
  {rs.filter(r => r.nota).map(r => aviso(r.nota!))}
</>;
const sel = (v: string, set: (s: string) => void, op: [string, string][], id?: string) => <select data-testid={id} value={v} onChange={e => set(e.target.value)} style={selJ}>{op.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;
const SB = ['₁', '₂', '₃'];
const AZ = '#7ec0ff';
const COL: Record<N.Zona, string> = { roja: '#e53935', azul: '#00bcd4', gris: '#bdbdbd' };

/** Reparto de la clara L en zonas con las penetraciones marcadas. */
function EsquemaL({ tr, L, pens, t }: { tr: N.Tramo[]; L: number; pens: { x?: number; A?: number }[]; t?: number }) {
  const W = 900, k = W / L;
  return <tr><td colSpan={3} style={{ ...cellT, background: '#fff' }}>
    <svg viewBox={`0 0 ${W + 40} 120`} style={{ width: '100%', maxWidth: 900, background: '#fff' }}>
      {tr.map((t, i) => <g key={i}><rect x={20 + t.x0 * k} y={30} width={(t.x1 - t.x0) * k} height={36} fill={COL[t.zona]} stroke="#000" strokeWidth={0.8} />
        <text x={20 + (t.x0 + t.x1) / 2 * k} y={52} textAnchor="middle" fontSize={11} fill="#000">{t.zona}</text></g>)}
      {Array.from({ length: 11 }, (_, i) => <g key={i}><line x1={20 + i * L / 10 * k} x2={20 + i * L / 10 * k} y1={26} y2={70} stroke="#000" strokeWidth={0.5} /><text x={20 + i * L / 10 * k} y={84} textAnchor="middle" fontSize={9}>{f(i * L / 10)}</text></g>)}
      {pens.map((q, i) => q.x != null && q.A ? <g key={i}><rect x={20 + (q.x - q.A / 2) * k} y={36} width={q.A * k} height={24} rx={8} fill="#fff" stroke="#000" strokeWidth={2} /><rect x={20 + (q.x - q.A / 2) * k + Math.max(3, (t ?? 0) * k)} y={36 + 3} width={Math.max(1, q.A * k - 2 * Math.max(3, (t ?? 0) * k))} height={18} rx={5} fill="none" stroke="#000" strokeWidth={1} /><text x={20 + q.x * k} y={106} textAnchor="middle" fontSize={11} fontWeight={700}>{pens.length > 1 ? `${i + 1} · ` : ''}A{i + 1} = {f(q.A)}</text></g> : null)}
      <text x={20} y={16} fontSize={11}>L = {f(L)} mm{t ? ` · anillo de refuerzo de espesor t = ${f(t)} mm (el de la chapa que atraviesa)` : ''}</text>
    </svg></td></tr>;
}

/** Figura de 1–3 penetraciones en el alma de un refuerzo primario, con los valores sobre cada cota (verde: dato; amarillo: calculado). */
interface FigPen { tipo?: 'R' | 'O' | 'C'; A?: string; D?: string; X?: string; e?: string; dp?: string; r?: string; hmax?: string; mX?: string; mA?: string; mH?: string; mDp?: string; pH?: string; pA?: string; pX?: string; tubo?: { De: number; Di: number; e: number; sch?: number; macizo: boolean } }
const figGeom = (n: number) => { const Wp = 150, G = 120, h1 = 190, lf = (i: number) => h1 + i * (Wp + G), fin = lf(n - 1) + Wp, webR = fin + (n === 1 ? Wp + G : 0) + 110; return { Wp, G, h1, lf, cx: (i: number) => lf(i) + Wp / 2, fin, webR, VW: Math.max(webR + 40, 700) }; };
function FigRef({ n, pens, H, L, t, b, S, de, dh, zonas, xt }: { xt?: string; zonas?: { x0: number; x1: number; zona: string }[]; n: number; pens: FigPen[]; H?: string; L?: string; t?: string; b?: string; S?: string; de?: string; dh?: string }) {
  const wrap = React.useRef<HTMLDivElement>(null), malRef = React.useRef<Record<string, string | undefined>>({}), prevMal = React.useRef<Record<string, string | undefined>>({});
  const [ed, setEd] = React.useState<{ name: string; foco: string; orig: string } | null>(null);
  const [pop, setPop] = React.useState<{ name: string; foco?: string; txt: string; x: number; y: number } | null>(null), [okSet, setOkSet] = React.useState<Set<string>>(new Set()), [pv, setPv] = React.useState('');
  /** Edición directa: la etiqueta verde se convierte en una casilla en su sitio (Intro/Tab confirman, Esc devuelve el valor anterior). */
  const editar = (name: string, foco: string) => { const el = document.querySelector<HTMLInputElement>(`[data-foco="${foco}"]`); if (!el) return; setPv(el.value); setEd({ name, foco, orig: el.value }); };
  const abrir = (ev: React.MouseEvent<SVGGElement>, name: string, foco: string | undefined, txt: string) => {
    const r = ev.currentTarget.getBoundingClientRect(), w = wrap.current?.getBoundingClientRect(); if (!w) return;
    const el = foco ? document.querySelector<HTMLInputElement>(`[data-foco="${foco}"]`) : null;
    setPv(el?.value ?? ''); setPop({ name, foco: el ? foco : undefined, txt, x: Math.min(Math.max(r.left - w.left + r.width / 2, 150), Math.max(150, w.width - 150)), y: r.bottom - w.top + 8 });
  };
  React.useEffect(() => { // pasa de rojo a correcto: destello verde
    const nuevos = Object.keys(prevMal.current).filter(k => prevMal.current[k] && !malRef.current[k]);
    prevMal.current = { ...malRef.current };
    if (nuevos.length) { setOkSet(new Set(nuevos)); window.setTimeout(() => setOkSet(new Set()), 1400); }
  });
  const Wp = 150, G = 120, x0 = 100, h1 = 190, yP = 60;
  const Ln = num(L ?? '') ?? 0, nomLf = (i: number) => h1 + i * (Wp + G), webR = nomLf(n - 1) + Wp + (n === 1 ? Wp + G : 0) + 110;
  // A escala: si hay L y X, A de cada penetración, se dibuja con la misma escala que la clara L (coincide con el esquema de zonas).
  const Hn_ = num(H ?? '') ?? 0, bN = num(b ?? '') ?? 0.15 * Hn_, Ds = pens.slice(0, n).map(q => num(q.D ?? ''));
  const xs = pens.slice(0, n).map(q => num(q.X ?? '')), As = pens.slice(0, n).map(q => num(q.A ?? '')), esc = Ln > 0 && xs.every(v => v != null) && As.every(v => v != null && v > 0) && Hn_ > 0 && Ds.every(v => v != null && v > 0);
  const kEsc = (webR - x0) / Ln, wp = (i: number) => (esc ? As[i]! * kEsc : Wp), cx = (i: number) => (esc ? x0 + xs[i]! * kEsc : nomLf(i) + Wp / 2), lf = (i: number) => cx(i) - wp(i) / 2;
  // Vertical a la misma escala que la horizontal: ancho del alma = H·k; el borde inferior de todos los anillos está a b del ala; el superior a D1 de la plancha asociada.
  const yF = esc ? yP + Hn_ * kEsc : 300, yB = esc ? yF - bN * kEsc : 240, yTs = Array.from({ length: n }, (_, i) => (esc ? yB - Ds[i]! * kEsc : 150)), yT = Math.min(...yTs), yX0 = yF + (esc ? 98 : 30);
  const yA = esc ? yF + 26 : 268, hpx = yTs.map(y => yB - y), yDp = esc ? yF + 68 : 218, yDe = Math.min(132, yT - 14), yTm = (i: number) => (esc ? yTs[i] + 10 : 172);
  const gapR = (i: number) => (i < n - 1 ? lf(i + 1) - (lf(i) + wp(i)) : esc ? wp(i) : G), fin = lf(n - 1) + wp(n - 1);
  const stif = esc ? [Math.max(x0 + 12, lf(0) - 35), ...Array.from({ length: n - 1 }, (_, i) => (lf(i) + wp(i) + lf(i + 1)) / 2), Math.min(webR - 12, fin + 35)] : [lf(0) - 55, ...Array.from({ length: n - 1 }, (_, i) => (lf(i) + wp(i) + lf(i + 1)) / 2), fin + 55];
  const estrecho = esc && (Math.min(...Array.from({ length: n }, (_, i) => wp(i))) < 100 || Math.min(...hpx) < 70); // anillos estrechos: r, h máx. y t salen solo en la tabla para que la figura siga legible
  const fs = esc ? Math.min(12, Math.max(9.5, 8 + Math.min(...Array.from({ length: n }, (_, i) => wp(i))) / 30)) : 12;
  const nr = n + (xt != null ? 1 : 0), conLong = !!S, xtOk = xt != null && xt !== '' && num(xt) != null && Ln > 0 && num(xt)! > 0 && num(xt)! < Ln, xtx = xtOk ? x0 + num(xt)! * kEsc : (x0 + webR) / 2;
  const H2 = yX0 + 22 * nr + 58 + (zonas ? 96 : 0), VW = Math.max(webR + 40, 700);
  const tag = (x: number, y: number, name: string, v: string | undefined, ent = false, a: 'm' | 's' | 'e' = 'm', mal?: string, foco?: string, azul = false) => {
    const t = v ? `${name} ${v.startsWith('≥') || v.startsWith('≤') ? v : '= ' + v}` : name, w = t.length * fs * 0.55 + 10, x1 = a === 'm' ? x - w / 2 : a === 's' ? x : x - w;
    if (!azul) malRef.current[name] = mal;
    const inter = !azul;
    return <g data-azul={azul ? name : undefined} data-fig={!azul && foco ? foco : undefined} className={`${mal ? 'pn-mal-svg ' : ''}${inter ? 'pn-clic ' : ''}${!azul && okSet.has(name) ? 'pn-ok' : ''}`}
      onClick={inter && foco ? () => editar(name, foco) : undefined} onMouseEnter={inter && foco ? () => { document.querySelector(`[data-foco="${foco}"]`)?.setAttribute('data-hl', '1'); } : undefined} onMouseLeave={inter && foco ? () => { document.querySelector(`[data-foco="${foco}"]`)?.removeAttribute('data-hl'); } : undefined}>{inter ? <title>{`${t}\n${INFO_COTA[name.replace(/ \(.*\)$/, '').replace(/\d+$/, '')] ?? 'Cota del dibujo.'}\n${mal ? '✗ ' + mal : '✓ Sin incumplimientos'}${foco ? '\nPulsa para editar el valor aquí mismo' : ''}`}</title> : null}<rect x={x1} y={y - 9} width={w} height={18} rx={3} fill={v ? (mal ? '#d32f2f' : azul ? AZ : ent ? C.in : C.out) : '#fff'} stroke={v ? (mal ? '#8b0000' : azul ? '#0d47a1' : '#555') : 'none'} strokeWidth={mal ? 2 : 0.6} />{ed?.name === name && foco ? <foreignObject x={x1 - 6} y={y - 11} width={Math.max(w, 74) + 12} height={22} onClick={e => e.stopPropagation()}><input data-testid="cota-input" autoFocus value={pv} inputMode="decimal" onFocus={e => e.currentTarget.select()} onChange={e => { setPv(e.target.value); setReal(foco, e.target.value); }} onBlur={() => setEd(null)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Tab') setEd(null); else if (e.key === 'Escape') { setReal(foco, ed.orig); setEd(null); } }} style={{ width: '100%', height: 22, boxSizing: 'border-box', fontSize: fs + 1, textAlign: 'center', border: `2px solid ${mal ? '#d32f2f' : '#1976d2'}`, borderRadius: 3, background: '#fff', color: '#000', padding: 0 }} /></foreignObject> : <text x={x1 + w / 2} y={y + 4} textAnchor="middle" fontSize={fs} fontWeight={mal ? 800 : 400} fill={mal ? '#fff' : '#000'}>{t}</text>}</g>;
  };
  const RJ = '#d32f2f';
  const T: React.ReactNode[] = []; // las etiquetas se dibujan al final, por encima de todas las líneas
  // Clave estable por etiqueta (nombre + variante + orden entre las del mismo nombre): si cambia el número de etiquetas, la casilla que se está editando NO se vuelve a crear (se perdía el foco y se autoseleccionaba).
  const cuenta: Record<string, number> = {};
  const clave = (a: Parameters<typeof tag>, v: string) => { const b = `${v}|${a[2]}|${a[8] ? 'p' : ''}`; cuenta[b] = (cuenta[b] ?? 0) + 1; return `${b}#${cuenta[b]}`; };
  const tg = (...a: Parameters<typeof tag>) => { T.push(<g key={clave(a, 'h')}>{tag(...a)}</g>); return null; };
  const tgv = (...a: Parameters<typeof tag>) => { T.push(<g key={clave(a, 'v')} transform={`rotate(-90 ${a[0]} ${a[1]})`}>{tag(...a)}</g>); return null; };
  const wTag = (nm: string, v?: string) => (v ? `${nm} = ${v}` : nm).length * fs * 0.55 + 10;
  const hueco = (i: number) => (i === 0 ? 1e9 : lf(i) - (lf(i - 1) + wp(i - 1))); // hueco libre a la izquierda del anillo i
  const fz = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
  const hd = (xa: number, xb: number, y: number, dash = false, mal = false) => <line x1={xa} x2={xb} y1={y} y2={y} stroke={mal ? RJ : '#000'} strokeWidth={mal ? 2 : 1} strokeDasharray={dash ? '3 3' : undefined} markerStart={`url(#${mal ? 'far' : 'fa'})`} markerEnd={`url(#${mal ? 'far' : 'fa'})`} className={mal ? 'pn-mal-svg' : undefined} />;
  const vd = (x: number, ya: number, yb: number, mal = false) => <line x1={x} x2={x} y1={ya} y2={yb} stroke={mal ? RJ : '#000'} strokeWidth={mal ? 2 : 1} markerStart={`url(#${mal ? 'far' : 'fa'})`} markerEnd={`url(#${mal ? 'far' : 'fa'})`} className={mal ? 'pn-mal-svg' : undefined} />;
  const ln = (x1: number, y1: number, x2: number, y2: number, mal = false) => <line x1={x1} x2={x2} y1={y1} y2={y2} stroke={mal ? RJ : '#000'} strokeWidth={mal ? 1.6 : 0.5} strokeDasharray="3 3" className={mal ? 'pn-mal-svg' : undefined} />;
  const hole = (x: number, dash = false, w = Wp, yt = 150, yb = yB, tipo: 'R' | 'O' | 'C' = 'R', tub?: FigPen['tubo']) => { // rectangular (esquinas redondeadas), oval (extremos semicirculares) o circular
    const hh = yb - yt, m = Math.min(w, hh), cxh = x + w / 2, cyh = (yt + yb) / 2, da = dash ? '5 4' : undefined;
    const cotaTub = !dash && tub && tipo === 'C' ? (() => { const xw = cxh + m / 2 - Math.max(1.5, (m / 2) * (1 - tub.Di / tub.De) / 2); return <g data-testid="cota-tubo"><circle cx={xw} cy={cyh} r={1.8} fill="#000" /><line x1={xw} y1={cyh} x2={xw + 14} y2={cyh} stroke="#000" strokeWidth={0.8} /><text x={xw + 17} y={cyh - 8} fontSize={10.5}>ØDe {f(tub.De)}</text><text x={xw + 17} y={cyh + 4} fontSize={10.5}>ØDi {f(tub.Di)}</text><text x={xw + 17} y={cyh + 16} fontSize={10.5}>e {f(tub.e)}{tub.sch ? ` · Sch ${tub.sch}` : ' · barra'}</text></g>; })() : null;
    const cotaT = !dash && t && !cotaTub ? (() => { const xw = tipo === 'C' ? cxh + m / 2 - 3.5 : x + w - 3.5; return <g data-testid="cota-t-anillo"><circle cx={xw} cy={cyh} r={1.8} fill="#000" /><line x1={xw} y1={cyh} x2={xw + 16} y2={cyh} stroke="#000" strokeWidth={0.8} /><text x={xw + 19} y={cyh + 4} fontSize={11}>t = {t}</text></g>; })() : null;
    if (tipo === 'C') return <g><circle cx={cxh} cy={cyh} r={m / 2} fill="#fff" stroke="#000" strokeWidth={1.6} strokeDasharray={da} /><circle cx={cxh} cy={cyh} r={tub && !dash ? Math.max(2, Math.min(m / 2 - 2, (m / 2) * tub.Di / tub.De)) : Math.max(2, m / 2 - 7)} fill="none" stroke="#000" strokeWidth={1} strokeDasharray={da} />{cotaT}{cotaTub}</g>;
    const r1 = tipo === 'O' ? m / 2 : Math.min(22, w / 4, hh / 4), r2 = tipo === 'O' ? Math.max(2, m / 2 - 7) : Math.min(16, w / 4, hh / 4);
    return <g><rect x={x} y={yt} width={w} height={hh} rx={r1} fill="#fff" stroke="#000" strokeWidth={1.6} strokeDasharray={da} /><rect x={x + 7} y={yt + 7} width={Math.max(4, w - 14)} height={Math.max(4, hh - 14)} rx={r2} fill="none" stroke="#000" strokeWidth={1} strokeDasharray={da} />{cotaT}</g>;
  };
  const ext = (x: number, ya: number, yb: number, mal = false) => ln(x, ya, x, yb, mal);
  const svg = <svg viewBox={`0 0 ${VW} ${H2}`} style={{ width: '100%', maxWidth: 930, background: '#fff', display: 'block' }} data-testid="fig-ref">
    <defs><marker id="fa" viewBox="0 0 10 10" refX="10" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#000" /></marker><marker id="far" viewBox="0 0 10 10" refX="10" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#d32f2f" /></marker></defs>
    <rect x={x0} y={yP} width={webR - x0} height={yF - yP} fill="#fff" stroke="#000" strokeWidth={1.2} />
    <line x1={x0} x2={webR} y1={yP - 5} y2={yP - 5} stroke="#000" strokeWidth={1} /><line x1={x0} x2={webR} y1={yF + 5} y2={yF + 5} stroke="#000" strokeWidth={1} />
    {estrecho && tg(x0 + 70, yP + 22, 't (anillo)', t, true, 'm', undefined, 't')}<text x={webR - 4} y={yP - 12} textAnchor="end" fontSize={11}>Plancha asociada</text><text x={webR - 4} y={yF + 20} textAnchor="end" fontSize={11}>Ala</text>
    {conLong && stif.map((x, i) => <g key={i}><line x1={x} x2={x} y1={yP} y2={96} stroke="#000" strokeWidth={2.2} /><line x1={x - 9} x2={x + 9} y1={96} y2={96} stroke="#000" strokeWidth={2.2} /></g>)}
    {Array.from({ length: n }, (_, i) => <g key={i}>{hole(lf(i), false, wp(i), yTs[i], yB, pens[i]?.tipo, pens[i]?.tubo)}</g>)}
    {n === 1 && hole(lf(0) + wp(0) + gapR(0), true, wp(0), yTs[0], yB, pens[0]?.tipo)}
    {/* S */}
    {conLong && <g>    {ext(stif[0], 40, yP)}{ext(stif[1], 40, yP)}{hd(stif[0], stif[1], 40)}{tg((stif[0] + stif[1]) / 2, 28, 'S', S, true, 'm', undefined, 'S')}</g>}
    {/* H y b */}
    {ext(56, yP - 5, yP - 5)}<line x1={x0} x2={50} y1={yP - 5} y2={yP - 5} stroke="#000" strokeWidth={0.5} strokeDasharray="3 3" /><line x1={x0} x2={50} y1={yF + 5} y2={yF + 5} stroke="#000" strokeWidth={0.5} strokeDasharray="3 3" />
    {vd(56, yP - 5, yF + 5)}{tg(56, (yP + yF) / 2, 'H', H, true, 'm', undefined, 'H')}
    <line x1={lf(0)} x2={144} y1={yB} y2={yB} stroke="#000" strokeWidth={0.5} strokeDasharray="3 3" /><line x1={lf(0)} x2={144} y1={yF} y2={yF} stroke="#000" strokeWidth={0.5} strokeDasharray="3 3" />
    {vd(150, yB, yF)}{tg(150, (yB + yF) / 2, 'b', b)}
    {/* de y dh */}
    {conLong && <g>    {ext(fin, yDe, yT + 40)}{ext(stif[stif.length - 1], 96, yDe + 6)}{hd(fin, stif[stif.length - 1], yDe)}{tg((fin + stif[stif.length - 1]) / 2, yDe, 'de', de, false, 'm')}
    <line x1={fin - 20} x2={stif[stif.length - 1] + 20} y1={yT} y2={yT} stroke="#000" strokeWidth={0.5} strokeDasharray="3 3" /><line x1={stif[stif.length - 1] + 9} x2={stif[stif.length - 1] + 20} y1={96} y2={96} stroke="#000" strokeWidth={0.5} strokeDasharray="3 3" />
    {vd(stif[stif.length - 1] + 14, 96, yT)}{tg(stif[stif.length - 1] + 20, (96 + yT) / 2 - 4, 'dh', dh, false, 's')}</g>}
    {pens.slice(0, n).map((q, i) => <g key={i}>
      {/* D1: de la plancha asociada al borde superior de la penetración (misma línea vertical que h, encadenadas) */}
      {vd(lf(i) - 14, yP, yTs[i])}{tg(lf(i) - 6, Math.min(Math.max(yP + 14, (yP + yTs[i]) / 2), yTs[i] - 11), `D${SB[i]}`, q.e, false, 's')}
      {/* D: altura de la penetración */}
      {ln(lf(i) - 24, yTs[i], lf(i) + 30, yTs[i], !!q.mH)}{ln(lf(i) - 24, yB, lf(i) + 30, yB, !!q.mH)}
      {vd(lf(i) - 14, yTs[i], yB, !!q.mH)}{hueco(i) < wTag(`h${i + 1}`, q.D) + 26 ? <>{tgv(lf(i) - 25, (yTs[i] + yB) / 2, `h${i + 1}`, q.D, true, 'm', q.mH, `h${i + 1}`)}{q.pH && tgv(lf(i) - 46, (yTs[i] + yB) / 2, `h${i + 1}`, q.pH, false, 'm', undefined, undefined, true)}</> : <>{tg(lf(i) - 20, yTm(i), `h${i + 1}`, q.D, true, 'e', q.mH, `h${i + 1}`)}{q.pH && tg(lf(i) - 20, yTm(i) + 22, `h${i + 1}`, q.pH, false, 'e', undefined, undefined, true)}</>}
      {/* A */}
      {ext(lf(i), yB, yA, !!q.mA)}{ext(lf(i) + wp(i), yB, yA, !!q.mA)}{hd(lf(i), lf(i) + wp(i), yA, false, !!q.mA)}{tg(cx(i), yA, `A${i + 1}`, q.A, true, 'm', q.mA, `A${i + 1}`)}{q.pA && tg(cx(i), yA + 21, `A${i + 1}`, q.pA, false, 'm', undefined, undefined, true)}
      {!estrecho && <>{(q.tipo ?? 'R') === 'R' && tg(cx(i), esc ? (yTs[i] + yB) / 2 - 20 : 180, 'r', q.r)}{tg(cx(i), esc ? (yTs[i] + yB) / 2 : 200, `h${i + 1}`, q.hmax)}{i === 0 && tg(cx(0), esc ? (yTs[0] + yB) / 2 + 20 : 220, 't (anillo)', t, true, 'm', undefined, 't')}</>}
      {(i < n - 1 || n === 1) && <g>{ext(lf(i) + wp(i), esc ? yB : yDp - 12, yDp, !!q.mDp)}{ext(lf(i) + wp(i) + gapR(i), esc ? yB : yDp - 12, yDp, !!q.mDp)}{hd(lf(i) + wp(i), lf(i) + wp(i) + gapR(i), yDp, false, !!q.mDp)}{tg(lf(i) + wp(i) + gapR(i) / 2, esc && wTag(`dp${i + 1}`, q.dp) > gapR(i) - 4 ? yDp + 11 : yDp, `dp${i + 1}`, q.dp, false, 'm', q.mDp)}</g>}
      {ext(cx(i), yB, yX0 + 22 * i, !!q.mX)}{hd(x0, cx(i), yX0 + 22 * i, false, !!q.mX)}{tg((x0 + cx(i)) / 2, yX0 + 22 * i, `X${i + 1}`, q.X, true, 'm', q.mX, `X${i + 1}`)}{q.pX && tg(cx(i) + 16, yX0 + 22 * i, `X${i + 1}`, q.pX, false, 's', undefined, undefined, true)}
    </g>)}
    {xt != null && <g data-testid="fig-xt"><line x1={xtx} x2={xtx} y1={yP} y2={yF} stroke="#000" strokeWidth={3} strokeDasharray={xtOk ? undefined : '6 4'} opacity={0.75} /><text x={xtx - 6} y={yP + 14} fontSize={10} textAnchor="end">elemento transversal</text>
      {ext(xtx, yF, yX0 + 22 * n)}{hd(x0, xtx, yX0 + 22 * n)}{tg((x0 + xtx) / 2, yX0 + 22 * n, 'xt', xtOk ? xt : undefined, true, 'm', undefined, 'xt')}</g>}
    {ext(x0, yF, yX0 + 22 + 22 * nr)}{ext(webR, yF, yX0 + 22 + 22 * nr)}{hd(x0, webR, yX0 + 22 + 22 * nr)}{tg((x0 + webR) / 2, yX0 + 22 + 22 * nr, 'L', L, true, 'm', undefined, 'L')}
    {zonas && Ln > 0 && <g data-testid="cotas-zonas">{zonas.map((z, k) => { const xa = x0 + (z.x0 / Ln) * (webR - x0), xb = x0 + (z.x1 / Ln) * (webR - x0), y = yX0 + 22 * nr, col = z.zona === 'roja' ? '#f4b4b0' : z.zona === 'azul' ? '#b3d4f7' : '#dcdcdc', v = fz(z.x1 - z.x0);
      return <g key={k}>{ext(xa, yP, y)}{ext(xb, yP, y)}{hd(xa, xb, y)}<rect x={(xa + xb) / 2 - (v.length * 6.6 + 10) / 2} y={y - 9} width={v.length * 6.6 + 10} height={18} rx={3} fill={col} stroke="#555" strokeWidth={0.6} /><text x={(xa + xb) / 2} y={y + 4} fontSize={11} textAnchor="middle">{v}</text></g>; })}
      <text x={x0 - 8} y={yX0 + 22 * nr + 4} fontSize={10} textAnchor="end">zonas</text></g>}
    {zonas && Ln > 0 && (() => { const yE = yX0 + 22 + 22 * nr + 30, kk = (webR - x0) / Ln, tn = num(t ?? '') ?? 0;
      return <g data-testid="esquema-zonas">
        {zonas.map((z, i) => <g key={i}><rect x={x0 + z.x0 * kk} y={yE} width={(z.x1 - z.x0) * kk} height={36} fill={COL[z.zona as N.Zona]} stroke="#000" strokeWidth={0.8} /><text x={x0 + (z.x0 + z.x1) / 2 * kk} y={yE + 22} textAnchor="middle" fontSize={11}>{z.zona}</text></g>)}
        {Array.from({ length: 11 }, (_, i) => <g key={i}><line x1={x0 + i * Ln / 10 * kk} x2={x0 + i * Ln / 10 * kk} y1={yE - 4} y2={yE + 40} stroke="#000" strokeWidth={0.5} /><text x={x0 + i * Ln / 10 * kk} y={yE + 54} textAnchor="middle" fontSize={9}>{fz(i * Ln / 10)}</text></g>)}
        {pens.map((q, i) => { const xv = num(q.X ?? ''), Av = num(q.A ?? ''); if (xv == null || !Av) return null; const w = Av * kk, xl = x0 + (xv - Av / 2) * kk, g = Math.max(3, tn * kk);
          const tp = q.tipo ?? 'R', Dv = num(q.D ?? '') ?? 0, hh = tp === 'C' ? Math.min(30, Math.max(6, w)) : Math.min(30, Math.max(12, Dv * kk)), yc = yE + 18, gi = Math.min(g, w / 4, hh / 4);
          const anillo = tp === 'C' ? <><circle cx={xl + w / 2} cy={yc} r={hh / 2} fill="#fff" stroke="#000" strokeWidth={2} /><circle cx={xl + w / 2} cy={yc} r={Math.max(0.5, hh / 2 - gi)} fill="#fff" stroke="#000" strokeWidth={1} /></>
            : <><rect x={xl} y={yc - hh / 2} width={w} height={hh} rx={tp === 'O' ? Math.min(w, hh) / 2 : Math.min(8, w / 4, hh / 4)} fill="#fff" stroke="#000" strokeWidth={2} /><rect x={xl + gi} y={yc - hh / 2 + gi} width={Math.max(1, w - 2 * gi)} height={Math.max(1, hh - 2 * gi)} rx={tp === 'O' ? Math.max(0.5, Math.min(w, hh) / 2 - gi) : Math.min(5, w / 4, hh / 4)} fill="#fff" stroke="#000" strokeWidth={1} /></>;
          return <g key={i}>{anillo}<text x={x0 + xv * kk} y={yE + 70} textAnchor="middle" fontSize={11} fontWeight={700}>{`${i + 1} · A${i + 1} = ${Av}`}</text></g>; })}
      </g>; })()}
    {T}
  </svg>;
  const base = pop ? pop.name.replace(/ \(.*\)$/, '').replace(/\d+$/, '') : '', malP = pop ? malRef.current[pop.name] : undefined;
  return <div ref={wrap} data-testid="fig-ref" style={{ position: 'relative' }}>{svg}
    {pop && <div data-testid="pop-cota" role="dialog" style={{ position: 'absolute', left: pop.x, top: pop.y, transform: 'translateX(-50%)', width: 290, zIndex: 30, background: '#fff', color: '#111', border: `2px solid ${malP ? '#d32f2f' : '#1976d2'}`, borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,.25)', padding: '8px 10px', fontSize: 13 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><b style={{ fontSize: 14 }}>{pop.foco ? `${pop.name} = ${pv || '—'}` : pop.txt}</b><button type="button" aria-label="Cerrar" onClick={() => setPop(null)} style={{ border: 'none', background: 'transparent', fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button></div>
      <div style={{ margin: '4px 0' }}>{INFO_COTA[base] ?? 'Cota del dibujo.'}</div>
      {pop.foco && <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '6px 0' }}><label>Valor:</label><input data-testid="pop-input" autoFocus value={pv} inputMode="decimal" onChange={e => { setPv(e.target.value); setReal(pop.foco!, e.target.value); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') setPop(null); }} style={{ ...field, width: 90, border: `2px solid ${malP ? '#d32f2f' : '#2e7d32'}`, background: malP ? '#ffebee' : '#e8f5e9', transition: 'background .3s, border-color .3s' }} /><span style={{ opacity: .7 }}>mm</span></div>}
      <div style={{ fontWeight: 700, color: malP ? '#d32f2f' : '#2e7d32' }}>{malP ? `✗ ${malP}` : '✓ Sin incumplimientos'}</div>
      {pop.foco && <div style={{ marginTop: 6 }}><button type="button" onClick={() => { const f = pop.foco!; setPop(null); irA(f); }} style={{ border: '1px solid #888', borderRadius: 4, background: '#f5f5f5', cursor: 'pointer', padding: '2px 8px' }}>Ir a la tabla</button></div>}
    </div>}
  </div>;
}


/** El generador de la memoria lo registra la ficha 8.2 mientras está abierta; el botón de la barra superior lo llama. */
export const memo82: { fn: null | (() => Promise<string>) } = { fn: null };
export function BotonMemoria82() {
  const [msg, setMsg] = React.useState('');
  const ir = async () => { if (!memo82.fn) return; setMsg('Generando PDF…'); try { setMsg('PDF guardado: ' + await memo82.fn()); } catch { setMsg('No se pudo generar el PDF'); } window.setTimeout(() => setMsg(''), 4500); };
  return <><Button size="small" data-testid="btn-memoria" title="Descarga un PDF con los datos, las reglas aplicadas, el resultado y toda la figura de la ficha" onClick={ir}>Memoria de cálculo (PDF)</Button>{msg && <span style={{ fontSize: 12 }}>{msg}</span>}</>;
}

// ───────────────────────── «Probar b» (ventana aparte): b manual → D₁ = H − (b + h) ─────────────────────────
export function ProbarB() {
  const [abierto, setAbierto] = React.useState(false), [k, setK] = React.useState(0), [bv, setBv] = React.useState('');
  const [caso] = usePS<N.CasoL>('pn.caso', 'A'), [Ls] = usePS('pn.L', ''), [xts] = usePS('pn.xt', ''), [ns] = usePS('pn.n', '1');
  const [H] = usePS('pn.H', ''), [t] = usePS('pn.t', ''), [s] = usePS('pn.s', ''), [t1] = usePS('pn.t1', '');
  const st = [0, 1, 2].map(i => ({ X: usePS(i ? `pn.x${i + 1}` : 'pn.x', '')[0], A: usePS(i ? `pn.A${i + 1}` : 'pn.A', '')[0], D: usePS(i ? `pn.D${i + 1}` : 'pn.D', '')[0] }));
  const n = Math.min(3, Math.max(1, parseInt(ns) || 1)), kk = Math.min(k, n - 1), q = st[kk];
  const Hn = num(H) ?? 0, h = num(q.D) ?? 0, Av = num(q.A) ?? 0, x = num(q.X), L = num(Ls) ?? 0, xt = xts.trim() ? (num(xts) ?? 0) : undefined;
  const tr = N.zonasL(caso, L, xt), zona = tr && x != null && Av > 0 ? N.zonaPenetracion(tr, x, Av) : null;
  const m = N.refuerzoMin({ H: Hn || undefined, t: num(t) ?? undefined, s: num(s) ?? undefined, D: h || undefined, A: Av, zona, t1: num(t1) ?? undefined });
  const pl = m.pletina === 'obligatoria', b1 = pl && m.b1Min ? m.b1Min : 0, bMin = m.bMin ?? 0.15 * Hn;
  const b = num(bv), D1 = b != null ? Hn - b - h : null;
  const R: { t: string; ok: boolean }[] = [];
  if (b != null && D1 != null && Hn > 0 && h > 0) {
    R.push({ t: `b = ${f(b)} mm ${b + 1e-9 >= bMin ? '≥' : '<'} b mín. = 15 % H = ${f(bMin)} mm`, ok: b + 1e-9 >= bMin });
    R.push({ t: `D₁ = H − (b + h) = ${f(Hn)} − (${f(b)} + ${f(h)}) = ${f(D1)} mm ${D1 + 1e-9 >= bMin ? '≥' : '<'} b inicial = ${f(bMin)} mm (D₁ no puede ser menor que el b calculado)`, ok: D1 + 1e-9 >= bMin });
    R.push({ t: `b máx. para que D₁ cumpla = H − h − b inicial = ${f(Hn - h - bMin)} mm`, ok: b <= Hn - h - bMin + 1e-9 });
    if (b1 > 0) R.push({ t: `Pletina b1 = ${f(b1)} mm ${b1 <= Math.min(D1, b) + 1e-9 ? '≤' : '>'} mín(D₁, b) = ${f(Math.min(D1, b))} mm`, ok: b1 <= Math.min(D1, b) + 1e-9 });
  }
  const todoOk = R.length > 0 && R.every(r => r.ok);
  return <>
    <Button size="small" data-testid="btn-probar-b" title="Prueba un valor de b a mano y comprueba si D₁ cumple" onClick={() => { setAbierto(true); if (!bv && Hn > 0) setBv(String(Math.round(bMin * 10) / 10).replace('.', ',')); }}>Probar b</Button>
    <Dialog open={abierto} onOpenChange={(_, d) => setAbierto(d.open)}>
      <DialogSurface><DialogBody><DialogTitle>Probar b</DialogTitle>
        <DialogContent style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {Hn <= 0 || h <= 0 ? <div>Falta H o la altura h de la penetración en la ficha 8.2.</div> : <>
            {n > 1 && <label>Penetración <select data-testid="pb-pen" value={kk} onChange={e => setK(Number(e.target.value))}>{Array.from({ length: n }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}</select></label>}
            <div>H = <b>{f(Hn)}</b> mm · h{kk + 1} = <b>{f(h)}</b> mm · b mín. = <b>{f(bMin)}</b> mm{pl ? ` · pletina b1 = ${f(b1)} mm` : ''}</div>
            <label>b (mm) <Input data-testid="pb-b" autoFocus value={bv} inputMode="decimal" onChange={(_, d) => setBv(d.value)} /></label>
            {R.map((r, i) => <div key={i} style={{ color: r.ok ? '#2e7d32' : '#d32f2f', fontWeight: 600 }}>{r.ok ? '✓' : '✗'} {r.t}</div>)}
            {R.length > 0 && <div data-testid="pb-res" style={{ fontWeight: 700, color: todoOk ? '#2e7d32' : '#d32f2f' }}>{todoOk ? `D₁ = ${f(D1 ?? 0)} mm cumple` : 'No cumple'}</div>}
          </>}
        </DialogContent>
        <DialogActions><Button appearance="primary" onClick={() => setAbierto(false)}>Cerrar</Button></DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
  </>;
}

// ───────────────────────── Refuerzos primarios ─────────────────────────
export function NormaRefuerzos() {
  const [caso, setCaso] = usePS<N.CasoL>('pn.caso', 'A'), [Ls, setL] = usePS('pn.L', ''), [xts, setXt] = usePS('pn.xt', ''), [ns, setN] = usePS('pn.n', '1');
  const [H, setH] = usePS('pn.H', ''), [t, setT] = usePS('pn.t', ''), [s, setS] = usePS('pn.s', ''), [t1, setT1] = usePS('pn.t1', ''), [ed, setEd] = usePS('pn.ed', '1');
  const st = [0, 1, 2].map(i => ({ X: usePS(i ? `pn.x${i + 1}` : 'pn.x', ''), A: usePS(i ? `pn.A${i + 1}` : 'pn.A', ''), D: usePS(i ? `pn.D${i + 1}` : 'pn.D', '') }));
  const [circ] = usePS('pn.circ', '0'), huecoCirc = circ === '1'; // (antiguo, de 6.14.3) solo da el tipo por defecto
  const tpS = [usePS('pn.tipo', ''), usePS('pn.tipo2', ''), usePS('pn.tipo3', '')];
  const tipoDe = (i: number): 'R' | 'O' | 'C' => { const v = tpS[i][0]; return v === 'R' || v === 'O' || v === 'C' ? v : huecoCirc ? 'C' : 'R'; };
  const cctS = [usePS<string>('pn.cct', 'ais'), usePS<string>('pn.cct2', 'ais'), usePS<string>('pn.cct3', 'ais')];
  const dnS = [usePS('pn.dn', ''), usePS('pn.dn2', ''), usePS('pn.dn3', '')]; // Ø nominal del espirotubo de cada penetración circular (tabla 3S-1)
  const NOMT: Record<'R' | 'O' | 'C', string> = { R: 'Rectangular (esquinas redondeadas)', O: 'Oval', C: 'Circular' };
  const dws = [usePS('pn.ducto.ancho', ''), usePS('pn.ducto.ancho2', ''), usePS('pn.ducto.ancho3', '')], dls = [usePS('pn.ducto.alto', ''), usePS('pn.ducto.alto2', ''), usePS('pn.ducto.alto3', '')];
  const ducI = (i: number) => ({ w: num(dws[i][0]) ?? num(dws[0][0]) ?? 0, hh: num(dls[i][0]) ?? num(dls[0][0]) ?? 0 }); // la 2 y la 3 heredan las de la 1 si se dejan vacías // hueco circular (viene de 7.14.3 con ducto circular): no hay esquinas, así que no hay radio r
  const n = Math.min(3, Math.max(1, parseInt(ns) || 1)), L = num(Ls) ?? 0, xt = xts.trim() ? (num(xts) ?? 0) : undefined, Hn = num(H) ?? 0;
  const tr = N.zonasL(caso, L, xt);
  // Contraconducto (tramo que se conecta al anillo): ancho/alto exterior = medida de la penetración − 2·t + 2·e (e = espesor del ducto).
  const tN = num(t) ?? 0, eN = num(ed) ?? 0, cc = (v: number) => (v > 0 && tN > 0 && v - 2 * tN + 2 * eN > 0 ? Math.round((v - 2 * tN + 2 * eN) * 10) / 10 : null);
  const P = st.slice(0, n).map(({ X, A, D }, i) => {
    const tipo = tipoDe(i), circ = tipo === 'C', x = num(X[0]), dnT = circ ? num(dnS[i][0]) ?? 0 : 0, cct: CCT = cctS[i][0] === 'sin' || cctS[i][0] === 'ac' || cctS[i][0] === 'est' ? cctS[i][0] : 'ais', filaC = dnT > 0 ? TAB_CCT[cct].filas.find(r => r[0] === dnT) : undefined, espD = filaC ? (cct === 'sin' ? { ext: Math.round((dnT + 2 * espesorEspiro(dnT)) * 10) / 10, e: espesorEspiro(dnT), int: dnT, D: null as number | null } : cct === 'est' ? { ext: filaC[1], e: filaC[3], int: Math.round((filaC[1] - 2 * filaC[3]) * 10) / 10, D: null as number | null } : { ext: dnT, e: espesorEspiro(dnT), int: Math.round((dnT - 2 * espesorEspiro(dnT)) * 10) / 10, D: filaC[1] as number | null }) : null, tubo = dnT > 0 && tN > 0 ? tuboCompensacion(dnT, tN) : null, tuboDe = tubo && tubo !== 'fuera' && tubo.tubo ? tubo.tubo.De : null, Dn = tuboDe ?? num(D[0]) ?? (circ ? num(A[0]) ?? 0 : 0), Av = circ ? Dn : num(A[0]) ?? 0, zona = tr && x != null && Av > 0 ? N.zonaPenetracion(tr, x, Av) : null, toca = tr && x != null && Av > 0 ? N.zonasTocadas(tr, x, Av) : [];
    const m0 = N.refuerzoMin({ H: num(H) ?? undefined, t: num(t) ?? undefined, s: num(s) ?? undefined, D: Dn || undefined, A: Av, zona, t1: num(t1) ?? undefined });
    const rgC = m0.reglas.filter(r => r.id !== 'A' && r.id !== 'Dmax'), m = circ ? { ...m0, reglas: rgC, est: m0.est == null ? null : rgC.some(r => r.est === 'no') ? 'no' as const : zona === 'azul' ? 'cond' as const : 'ok' as const, Dmax: null, A2D: null } : m0; // circular: las reglas de A y h de las rectangulares no aplican
    const pl = m.pletina === 'obligatoria', b1v = pl && m.b1Min ? m.b1Min : 0, e = m.D1Rec, rEf = tipo !== 'R' ? null : pl ? m.rMinPletina : m.rMin;
    const { w: dW, hh: dA } = ducI(i), dMin = tuboDe != null ? { A: tuboDe, h: tuboDe } : dW > 0 && (circ || dA > 0) && tN > 0 && eN > 0 ? { A: dW + 2 * tN - 2 * eN, h: (circ ? dW : dA) + 2 * tN - 2 * eN } : undefined; // hueco mínimo que deja pasar el ducto: ancho/alto (Ø) + 2t − 2e
    const sA = circ ? (v: string) => { A[1](v); D[1](v); } : A[1], sD = circ ? (v: string) => { A[1](v); D[1](v); } : D[1];
    const cabe = Hn > 0 && Dn > 0 && e != null && e > 0 && b1v <= Math.min(e, m.bMin ?? 0);
    const techo = (v: number) => Math.ceil(v - 1e-9), suelo = (v: number) => Math.floor(v + 1e-9);
    const hMin = Av > 0 ? techo(Av / 2) : null, aMax = Dn > 0 ? suelo(2 * Dn) : null, hTope = m.Dmax != null ? suelo(m.Dmax) : null, aTope = hTope != null ? 2 * hTope : null;
    const malD = m.Dmax != null && Dn > m.Dmax + 1e-9;
    const malA = m.reglas.some(r => r.id === 'A' && r.est === 'no'), sinSol = malA && hTope != null && hMin != null && hMin > hTope;
    const pH = malD ? `≤ ${hTope}` : malA && !sinSol && hMin != null ? `≥ ${hMin}` : undefined, pA = malA ? `≤ ${sinSol ? aTope : aMax}` : undefined;
    const prop = [malD ? `h${i + 1} ≤ ${hTope} mm` : '', malA && !sinSol ? `h${i + 1} ≥ ${hMin} mm (o A${i + 1} ≤ ${aMax} mm)` : '', sinSol ? `no hay h válida en zona ${zona} (h ≥ ${hMin} mm, pero h ≤ ${f(m.Dmax ?? 0)} mm); A${i + 1} ≤ ${aTope} mm` : ''].filter(Boolean).join('; ');
    const mH = malD ? `h${i + 1} = ${f(Dn)} mm supera el máximo ${f(m.Dmax ?? 0)} mm (${zona === 'azul' ? 'zona azul: D ≤ H/3' : 'zona gris: D ≤ H/2'})` : undefined;
    const mA = m.reglas.some(r => r.id === 'A' && r.est === 'no') ? `A${i + 1} = ${f(Av)} mm supera 2·h = ${f(2 * Dn)} mm (A ≤ 2D). Mínimo h${i + 1} = ${techo(Av / 2)} mm, o bien A${i + 1} ≤ ${suelo(2 * Dn)} mm` : zona === 'roja' ? 'Zona roja: inviolable' : undefined;
    const mX = zona === 'roja' ? 'Zona roja: inviolable, la penetración no puede estar aquí' : undefined;
    const alts = circ ? [] : N.alternativasPenetracion({ H: Hn, zona: zona ?? 'azul', A: Av, h: Dn, tipo, ducto: dMin }); // sin zona calculada: la más conservadora (azul)
    const dnMax = tuboDe != null && hTope != null ? Math.max(0, ...TAB_CCT[cct].filas.map(r => r[0]).filter(d => { const tt2 = tuboCompensacion(d, tN || null); return tt2 && tt2 !== 'fuera' && tt2.tubo && tt2.tubo.De <= hTope + 1e-9; })) : 0;
    return { i, tipo, circ, dnT, cct, espD, dnMax, tubo, tuboDe, dMin, dW, dA, sA, sD, alts, X, A, D, x, Av, Dn, zona, toca, malD, mH, mA, mX, hMin, aMax, hTope, aTope, malA, sinSol, pH: tuboDe != null ? undefined : pH, pA: tuboDe != null ? undefined : pA, prop: tuboDe != null ? (malD ? (dnMax > 0 ? `Ø fijado por el tubo pasante: elige Ød ≤ ${dnMax} (ØDe ≤ ${hTope} mm) o pasa la penetración a zona gris` : 'Ø fijado por el tubo pasante: ningún Ød cabe en esta zona; pásala a zona gris') : '') : prop, m, pl, b1v, e, rEf, cabe };
  });
  const [elegido, setElegido] = React.useState<Record<number, number>>({});
  // Circular con espirotubo: A = h = ØDe del tubo pasante de la tabla 3S-1 (DN nominal × espesor t); se mantiene al cambiar DN, t o el tipo.
  const sincTubo = P.map(q => (q.tuboDe != null ? `${q.i}:${q.tuboDe}` : '')).join('|');
  React.useEffect(() => { P.forEach(q => { if (q.tuboDe != null) { const v = String(Math.round(q.tuboDe * 10) / 10); if (q.A[0] !== v || q.D[0] !== v) q.sA(v); } }); }, [sincTubo]); // eslint-disable-line react-hooks/exhaustive-deps
  const vuela = (src: Element | null, dst: Element | null, texto: string, fin: () => void, ancho = 0) => {
    if (!src || !dst) { fin(); return; }
    const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect(), v = document.createElement('div'), w = ancho || a.width, hh = Math.max(a.height, 20);
    v.textContent = texto;
    Object.assign(v.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${w}px`, height: `${hh}px`, background: '#7ec0ff', border: '1px solid #1565c0', borderRadius: '4px', font: 'bold 13px sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: '99999', pointerEvents: 'none', boxShadow: '0 4px 14px rgba(0,0,0,.35)' });
    document.body.appendChild(v);
    const dx = b.left + b.width / 2 - (a.left + w / 2), dy = b.top + b.height / 2 - (a.top + hh / 2);
    const an = v.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 40}px) scale(1.25)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.9)` }], { duration: 1500, easing: 'ease-in-out', fill: 'forwards' });
    an.onfinish = () => { v.remove(); fin(); dst.animate([{ boxShadow: '0 0 0 0 rgba(33,150,243,.9)' }, { boxShadow: '0 0 0 12px rgba(33,150,243,0)' }], { duration: 700 }); };
  };
  const cambiaTipo = (i: number, v: 'R' | 'O' | 'C') => { // al pasar a circular, A y h pasan a ser el mismo diámetro (el mayor de los dos no: se conserva h)
    tpS[i][1](v); const q = P[i];
    if (v === 'C') { const d = q.D[0].trim() ? q.D[0] : q.A[0]; if (d.trim()) { q.A[1](d); q.D[1](d); } }
    else if (q.circ) { const d = num(q.D[0]); if (d != null && d > 0) { q.D[1](String(d)); q.A[1](String(Math.min(Math.round(1.5 * d), Math.floor(2 * d)))); } } // de circular a oval/rectangular: A y h dejan de ser iguales (A = 1,5·h, dentro de A ≤ 2·h)
  };
  const [snap, setSnap] = React.useState<{ X: string[]; A: string[]; D: string[] } | null>(null);
  const [dd, setDd] = React.useState(false), [eDd, setEDd] = React.useState('');
  const restaurar = () => { if (!snap) return; P.forEach(q => { q.X[1](snap.X[q.i]); q.A[1](snap.A[q.i]); q.D[1](snap.D[q.i]); }); setSnap(null); setLatentes([]); document.querySelectorAll('[data-lat-on]').forEach(el => el.removeAttribute('data-lat-on')); };
  // Valores modificados por Adaptar: quedan "latentes" (parpadeo suave) durante 20 s.
  const [latentes, setLatentes] = React.useState<string[]>([]);
  const marca = (k: string) => { setLatentes(l => (l.includes(k) ? l : [...l, k])); window.setTimeout(() => setLatentes(l => l.filter(x => x !== k)), 20000); };
  // Valores calculados (dp, D, r, filas del cálculo…) que cambian por Adaptar: también quedan latentes 20 s.
  const instantanea = () => {
    const m = new Map<Element, string>(), fig = document.querySelector('[data-testid=fig-ref]'); if (!fig) return m;
    fig.querySelectorAll('text').forEach(tx => { const g = tx.parentElement; m.set(g && g.tagName === 'g' && g.querySelectorAll(':scope > rect').length === 1 ? g : tx, tx.textContent ?? ''); });
    fig.closest('table')?.querySelectorAll('tr').forEach(tr => { if (!tr.querySelector('svg')) m.set(tr, tr.textContent ?? ''); });
    return m;
  };
  const marcaDerivados = (antes: Map<Element, string>) => {
    const ahora = instantanea(), els: Element[] = [];
    ahora.forEach((v, el) => { if (antes.has(el) && antes.get(el) !== v) { el.setAttribute('data-lat-on', '1'); els.push(el); } });
    window.setTimeout(() => els.forEach(el => el.removeAttribute('data-lat-on')), 20000);
  };
  const [msgGris, setMsgGris] = React.useState<string | null>(null);
  const memoriaPdf = async () => {
    const { memoria82Pdf } = await import('../io/memoria82'), { useStore } = await import('../store'), d = useStore.getState().project.design as { nombre?: string; codigo?: string }, nowD = new Date();
    const estT = (e: N.Estado | null) => (e === 'ok' ? '✓ Cumple' : e === 'cond' ? '✓ Con condiciones' : e === 'no' ? '✗ No cumple' : '—');
    const m = {
      proyecto: [d.codigo, d.nombre].filter(Boolean).join(' · '), fecha: nowD.toLocaleString('es-ES'), caso: String(caso) + (xts.trim() ? ` (xt = ${xts})` : ''),
      global: estT(est).replace('✓ ', '').replace('✗ No cumple', 'NO CUMPLE').replace('Cumple', 'Cumple todas las comprobaciones'),
      datos: [['H · altura del alma', `${H} mm`], ['t · espesor del alma', `${t} mm`], ['L · longitud del refuerzo', `${Ls} mm`], ['s · separación de longitudinales', s ? `${s} mm` : 'sin longitudinales'], ['t1 · espesor de pletina', t1 ? `${t1} mm` : '—'], ['e · espesor del ducto', `${ed} mm`], ['Nº de penetraciones', String(n)], ['Tipo de cada penetración', P.map(q => `${q.i + 1}: ${NOMT[q.tipo]}`).join(' · ')]] as [string, string][],
      pens: P.map(q => ({ n: q.i + 1, X: q.x != null ? f(q.x) : '—', A: f(q.Av), h: f(q.Dn), zona: q.zona ?? '—', b: q.m.bMin != null ? f(q.m.bMin) : '—', D1: q.e != null ? f(q.e) : '—', hMax: q.m.Dmax != null ? f(q.m.Dmax) : '—', est: estT(q.m.est) })),
      reglas: reglasAll.map(r => ({ txt: r.txt, valor: String(r.valor), lim: String(r.lim), est: r.est === 'ok' ? '✓ ok' : r.est === 'cond' ? '✓ con condiciones' : '✗ no cumple' })),
      avisos: [...P.filter(q => q.mH).map(q => q.mH as string), ...P.filter(q => q.mA).map(q => q.mA as string)],
      svg: document.querySelector<SVGSVGElement>('[data-testid="fig-ref"] svg'), captura: document.querySelector<HTMLElement>('[data-testid="fig-scroll"] > div'),
    };
    return memoria82Pdf(m);
  };
  memo82.fn = memoriaPdf; React.useEffect(() => () => { memo82.fn = null; }, []);
  const [propAb, setPropAb] = React.useState(false);
  const propuesta = React.useMemo(() => propAb && Hn > 0 && L > 0 ? N.proponerSolucion({ H: Hn, L, tr, pens: P.map(q => ({ A: q.Av, h: q.Dn, X: q.x })) }) : [], [propAb, Hn, L, tr, P.map(q => `${q.Av}|${q.Dn}|${q.x}`).join(';')]); // eslint-disable-line
  const aplicarProp = () => {
    const antes = instantanea(); setSnap({ X: P.map(q => q.X[0]), A: P.map(q => q.A[0]), D: P.map(q => q.D[0]) });
    propuesta.forEach(r => { const q = P[r.i], k = r.i + 1, sx = String(Math.round(r.X! * 10) / 10); if (r.X != null && q.x !== r.X) { q.X[1](sx); marca(`X${k}`); } if (q.circ) { const d = Math.min(r.A, r.h); if (d !== q.Dn || d !== q.Av) { q.sD(String(d)); marca(`A${k}`); marca(`h${k}`); } return; } if (r.A !== q.Av) { q.A[1](String(r.A)); marca(`A${k}`); } if (r.h !== q.Dn) { q.D[1](String(r.h)); marca(`h${k}`); } });
    window.setTimeout(() => marcaDerivados(antes), 600); setPropAb(false); setRearmar(true);
  };
  const enGris = () => {
    if (caso === 'B' && L > 0 && !tr) { setMsgGris(`Caso B: xt debe estar entre 0 y L (${Ls}), o déjalo vacío si no hay elemento transversal.`); return; }
    if (!tr || !(L > 0) || P.some(q => !(q.Av > 0))) { setMsgGris('Faltan datos: indica L, el caso del refuerzo y la longitud A de cada penetración.'); return; }
    const r = N.colocarEnGris(P.map(q => q.Av), tr, P.map(q => q.x));
    if (!r.ok) { setMsgGris(`No caben en zona gris con las medidas actuales: solo caben ${r.caben} de ${n}${r.falta > 0 ? ` y faltan ${r.falta} mm` : ''}. No se ha modificado nada. Alguna tendrá que ir en zona azul (avisando a Estructuras) o tendrás que reducir su A.`); return; }
    const antes = instantanea(), btn = document.querySelector('[data-testid=btn-gris]'), cambios: { k: string; v: string; set: (s: string) => void }[] = [];
    P.forEach(q => { if (q.x == null || Math.abs(r.X[q.i] - q.x) > 1e-9) cambios.push({ k: `X${q.i + 1}`, v: String(r.X[q.i]), set: q.X[1] }); });
    if (!cambios.length) { setMsgGris('Las penetraciones ya están dentro de la zona gris, con la separación dp1, dp2… exacta.'); return; }
    setSnap({ X: P.map(q => q.X[0]), A: P.map(q => q.A[0]), D: P.map(q => q.D[0]) });
    window.setTimeout(() => marcaDerivados(antes), 1900);
    cambios.forEach(c => vuela(btn, document.querySelector(`[data-foco="${c.k}"]`), `${c.k} = ${c.v}`, () => { c.set(c.v); marca(c.k); }));
  };
  /** Dimensiones del ducto de cada penetración → medidas del anillo: A = ancho + 2·t − 2·e ; h = alto + 2·t − 2·e (circular: Ø = Ø nominal + 2·t − 2·e, A = h). Después se ajusta a mano. */
  const dimsDucto = () => {
    const e = num(eDd) ?? 0, tt = num(t) ?? 0, r1 = (v: number) => String(Math.round(v * 10) / 10);
    const med = P.map(q => { const { w, hh } = ducI(q.i), wc = q.circ && q.espD ? q.espD.ext : w, ec = q.circ && q.espD ? q.espD.e : e; return q.circ ? (wc > 0 && ec > 0 ? { A: r1(wc + 2 * tt - 2 * ec), h: r1(wc + 2 * tt - 2 * ec) } : null) : (w > 0 && hh > 0 ? { A: r1(w + 2 * tt - 2 * e), h: r1(hh + 2 * tt - 2 * e) } : null); });
    if (!(tt > 0) || P.some(q => !(q.circ && q.espD) && !(e > 0)) || med.some(m => !m)) return;
    const antes = instantanea(); setSnap({ X: P.map(q => q.X[0]), A: P.map(q => q.A[0]), D: P.map(q => q.D[0]) });
    if (eDd !== ed) setEd(eDd);
    P.forEach(q => { const m = med[q.i]!; q.A[1](m.A); q.D[1](m.h); marca(`A${q.i + 1}`); marca(`h${q.i + 1}`); });
    window.setTimeout(() => marcaDerivados(antes), 600); setDd(false); setRearmar(true);
  };
  const adaptar = () => {
    const antes = instantanea();
    window.setTimeout(() => marcaDerivados(antes), 1900);
    const q$ = (c: string) => document.querySelector(c);
    setSnap({ X: P.map(q => q.X[0]), A: P.map(q => q.A[0]), D: P.map(q => q.D[0]) });
    P.forEach(q => {
      const k = q.i + 1, alt = elegido[q.i] != null ? q.alts[elegido[q.i]] : undefined;
      if (pX[q.i] != null) vuela(q$(`[data-azul="X${k}"]`), q$(`[data-foco="X${k}"]`), `X${k} = ${pX[q.i]}`, () => { q.X[1](String(pX[q.i])); marca(`X${k}`); });
      if (alt) {
        // Tamaño elegido: vuela desde su caja hasta el valor de la figura y cambia a la vez la tabla.
        const src = q$(`[data-alt="${q.i}-${elegido[q.i]}"]`);
        if (alt.A !== q.Av) vuela(src, q$(`[data-fig="A${k}"]`), `A = ${alt.A}`, () => { q.sA(String(alt.A)); marca(`A${k}`); });
        if (alt.h !== q.Dn) vuela(src, q$(`[data-fig="h${k}"]`), `h = ${alt.h}`, () => { q.sD(String(alt.h)); marca(`h${k}`); });
        return;
      }
      const nuevaD = q.malD && q.hTope != null ? q.hTope : q.Dn;
      if (q.malD && q.hTope != null) vuela(q$(`[data-azul="h${k}"]`), q$(`[data-foco="h${k}"]`), `h${k} = ${q.hTope}`, () => { q.sD(String(q.hTope)); marca(`h${k}`); });
      if (q.malA) { const val = String(Math.min(q.Av, Math.floor(2 * nuevaD + 1e-9))); vuela(q$(`[data-azul="A${k}"]`), q$(`[data-foco="A${k}"]`), `A${k} = ${val}`, () => { q.A[1](val); marca(`A${k}`); }); }
    });
    setElegido({});
  };
  const m0 = P[0].m, sep = N.separacionPenetraciones(P.map(q => ({ A: q.Av || null, X: q.x }))), colocar = P.every(q => q.x != null);
  const reglasAll = [...P.flatMap(q => q.m.reglas.map(r => ({ ...r, id: `${r.id}${q.i}`, txt: n > 1 ? `Penetración ${q.i + 1}: ${r.txt}` : r.txt }))), ...sep];
  const ests = P.map(q => q.m.est), est: N.Estado | null = reglasAll.some(r => r.est === 'no') || ests.includes('no') ? 'no' : ests.includes(null) ? null : ests.includes('cond') ? 'cond' : 'ok';
  const m1 = P[0], D1v = m1.e;
  const hayRoja = P.some(q => q.zona === 'roja'), todasCaben = P.every(q => q.cabe && q.Av > 0);
  const escena = !hayRoja && todasCaben && (n === 1 || colocar) && sep.every(r => r.est !== 'no') ? escenaRefPrimario({ H: Hn, t: num(t) || 8, tr: tr && colocar ? tr : undefined, pens: P.map(q => ({ A: q.Av, D: q.Dn, D1: Math.round((q.e ?? 0) * 10) / 10, r: q.tipo === 'R' ? q.rEf ?? 25 : q.Dn / 2, x: q.x ?? undefined, zona: (q.zona ?? 'gris') as N.Zona })) }) : null;
  const mq = (nm: string, v: number | null, pre = '') => (v != null ? q(nm, pre + f(v)) : undefined), fv = (v: number | null, pre = '') => (v != null ? pre + f(v) : '');
  const m = m0, D = m1.D[0], A = m1.A[0];
  const sepMal: Record<number, string> = {};
  sep.filter(r => r.est === 'no').forEach(r => { const k = parseInt(r.id.replace(/\D/g, '')); sepMal[k] = r.id.startsWith('ord') ? `X${k + 1} debe ser mayor que X${k}` : `La distancia libre entre las penetraciones ${k} y ${k + 1} (${r.valor} mm) es menor que dp${k} = ${r.lim.replace('≥ ', '')} mm`; });
  const pensXA = P.map(q => ({ A: q.Av, X: q.x ?? 0 })), datosOk = P.every(q => q.x != null && q.Av > 0);
  const pX: (number | null)[] = P.map(() => null);
  if (datosOk && L > 0) {
    P.forEach(q => { if (q.zona === 'roja') pX[q.i] = N.proponerX(pensXA, q.i, L, tr); });
    sep.filter(r => r.est === 'no').forEach(r => { const k = parseInt(r.id.replace(/\D/g, '')); if (pX[k - 1] != null || pX[k] != null) return;
      const a = N.proponerX(pensXA, k - 1, L, tr), b = N.proponerX(pensXA, k, L, tr), da = a == null ? Infinity : Math.abs(a - pensXA[k - 1].X), db = b == null ? Infinity : Math.abs(b - pensXA[k].X);
      if (da <= db && a != null) pX[k - 1] = a; else if (b != null) pX[k] = b; });
    P.forEach(q => { if (pX[q.i] != null && Math.round(pX[q.i]!) === Math.round(pensXA[q.i].X)) pX[q.i] = null; });
  }
  const malK = P.filter(q => q.malD || q.malA).map(q => `${q.i}:${q.Dn}:${q.Av}:${q.m.Dmax}`).join('|'), [visto, setVisto] = React.useState(''), [armado, setArmado] = React.useState('');
  // La ventana solo se abre al salir de una caja de texto (blur), no en cada cifra que se teclea.
  const [rearmar, setRearmar] = React.useState(false);
  React.useEffect(() => { if (rearmar && !dd) { setArmado(malK); setRearmar(false); } }, [rearmar, dd, malK]); // tras cerrar «Dimensiones ducto» se revisa la penetración
  const avisoD = malK !== '' && malK === armado && malK !== visto && !dd && !propAb;
  const sf = (v: number | null, pre = '') => (v != null ? pre + f(v) : undefined);
  return (
    <div onBlur={e => { if (e.target instanceof HTMLInputElement && !e.target.closest('[role=dialog]')) setArmado(malK); }}>
    <Estilo />
    {latentes.length > 0 && <style>{`@keyframes pnLat{0%,100%{box-shadow:0 0 0 0 rgba(255,160,0,.95);background:#ffe082}50%{box-shadow:0 0 0 7px rgba(255,160,0,0);background:#fff8e1}}@keyframes pnLatS{0%,100%{opacity:1}50%{opacity:.35}}${latentes.map(k => `input[data-foco="${k}"]{animation:pnLat 1.4s ease-in-out infinite;color:#000!important}[data-fig="${k}"]{animation:pnLatS 1.4s ease-in-out infinite}`).join('')}`}</style>}
    <Hoja titulo="PENETRACIONES EN REFUERZOS PRIMARIOS (BAOS Y ESLORAS)">
      <tr><td colSpan={3} style={{ ...cellT, background: '#fff', position: 'relative' }}><div style={{ overflowX: 'auto', overflowY: 'hidden' }} data-testid="fig-scroll"><div style={{ minWidth: 760 }}>{P.some(q => q.alts.length > 0) && (() => { const g = figGeom(n); return <div data-testid="alternativas" style={{ position: 'relative', width: '100%', maxWidth: 930, height: 104 }}>
        {P.map(q => q.alts.length > 0 && <div key={q.i} style={{ position: 'absolute', left: `${g.cx(q.i) / g.VW * 100}%`, transform: 'translateX(-50%)', top: 0, minWidth: 138, maxWidth: 250, background: '#f3f8ff', border: '1px solid #1565c0', borderRadius: 6, padding: '3px 6px', fontSize: 12 }}>
          <div style={{ fontWeight: 700, color: '#0d47a1', marginBottom: 2 }}>Penetración {q.i + 1}: tamaños posibles{q.dMin ? ` (ducto ${q.circ ? 'Ø' + f(q.dW) : `${f(q.dW)}×${f(q.dA)}`})` : ''}</div>
          {q.alts.map((a, k) => { const cp = datosOk ? N.anchoCompatible(pensXA.map((p, k) => (pX[k] != null ? { ...p, X: pX[k]! } : p)), q.i, a.A, tr) : { ok: true, motivo: undefined }; const fuera = !!a.fuera, igual = a.A === q.Av && a.h === q.Dn, off = !cp.ok || igual || fuera; return <label key={k} data-alt={`${q.i}-${k}`} title={igual ? 'Coincide con los valores actuales de la tabla' : fuera ? a.nombre : cp.ok ? a.nombre : `No válido: ${cp.motivo}`} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: off ? 'not-allowed' : 'pointer', margin: '1px 0', opacity: off ? 0.55 : 1 }}>
            <input type="checkbox" disabled={off} data-testid={`alt-${q.i}-${k}`} checked={elegido[q.i] === k} onChange={e => setElegido(o => { const r = { ...o }; if (e.target.checked) r[q.i] = k; else delete r[q.i]; return r; })} />
            <span style={{ border: `1px solid ${cp.ok && !fuera || igual ? '#90a4ae' : '#d32f2f'}`, borderRadius: 3, background: '#fff', padding: '0 5px', color: cp.ok && !fuera || igual ? undefined : '#d32f2f', textDecoration: cp.ok && !fuera || igual ? undefined : 'line-through' }}>{cp.ok && !fuera || igual ? '' : '⚠ '}{q.circ ? `Ø ${a.h}` : `A ${a.A} × h ${a.h}`}{igual ? ' (actual)' : ''}</span>{!fuera && <span style={{ fontSize: 10, color: '#546e7a' }}>{a.nombre.replace(/ \(.*\)$/, '')}</span>}</label>; })}
          {q.alts.length > 0 && q.alts.every(a => a.fuera) && q.dMin && <div data-testid={`alt-nota-${q.i}`} title={`El ducto necesita un hueco mínimo de ${f(Math.ceil(q.dMin.A))} × ${f(Math.ceil(q.dMin.h))} (ancho/alto + 2·t − 2·e). En zona ${q.zona ?? 'azul'} la norma admite como máximo h = ${q.m.Dmax != null ? f(Math.floor(q.m.Dmax + 1e-9)) : '—'} (H/${q.zona === 'gris' ? 2 : 3}). ${q.zona === 'gris' ? 'Consulta a Estructuras o reduce el ducto.' : 'Ponla en zona gris (h ≤ H/2) o consulta a Estructuras.'}`} style={{ marginTop: 2, fontSize: 11, color: '#b71c1c' }}>El ducto no cabe (ver detalle: ratón aquí)</div>}
        </div>)}
      </div>; })()}<div data-html2canvas-ignore="true" style={{ position: 'absolute', right: 12, bottom: 10, zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
        <Button data-testid="btn-dims-ducto" onClick={() => { setEDd(ed); setDd(true); }} title="Calcula A y h del anillo de cada penetración a partir del ancho y el alto nominales del ducto rectangular">Dimensiones ducto</Button>
        <Button data-testid="btn-proponer" onClick={() => setPropAb(true)} title="Calcula h, A, X y b que cumplen la norma, lo más cercanos a tus valores">Proponer solución</Button>
        <Button data-testid="btn-gris" onClick={enGris} title="Recoloca las penetraciones (X1, X2, X3…) dentro de la zona gris, si caben">En zona gris</Button>
        <div style={{ display: 'flex', gap: 8, minHeight: 32 }}>
        {snap && <Button data-testid="btn-restaurar" onClick={restaurar} title="Vuelve a los valores que había antes de pulsar Adaptar">Restaurar valores anteriores</Button>}
        {(P.some(q => (q.malD || q.malA) && q.tuboDe == null) || Object.keys(elegido).length > 0 || pX.some(v => v != null)) && <Button appearance="primary" data-testid="btn-adaptar" onClick={adaptar} title="Sustituye los valores en rojo por los propuestos en azul">Adaptar</Button>}</div></div><FigRef n={n} xt={caso === 'B' && xts.trim() ? xts : undefined} zonas={tr ?? undefined} H={nz(H)} L={L > 0 ? f(L) : undefined} t={nz(t)} S={nz(s)} b={sf(m0.bMin)} de={sf(m0.deMin, '≥ ')} dh={sf(m0.dMin, '≥ ')}
        pens={P.map(q => ({ tipo: q.tipo, tubo: q.tubo && q.tubo !== 'fuera' && q.tubo.tubo ? { De: q.tubo.tubo.De, Di: q.tubo.tubo.Di, e: q.tubo.tubo.e, sch: q.tubo.tubo.sch, macizo: q.tubo.tubo.tipo === 'macizo' } : undefined, A: nz(q.circ ? q.D[0] : q.A[0]), D: nz(q.D[0]), X: nz(q.X[0]), e: sf(q.e), dp: sf(q.m.dpMin), r: sf(q.rEf, '≥ '), hmax: Hn > 0 && q.zona !== 'roja' && q.m.Dmax != null ? sf(q.zona === 'azul' ? Hn / 3 : Hn / 2, '≤ ') : sf(q.m.Dmax, '≤ '), mH: q.mH, mA: q.mA, pH: q.pH, pA: q.pA, pX: pX[q.i] != null ? String(pX[q.i]) : undefined, mX: q.mX ?? (q.i > 0 && sepMal[q.i] && sepMal[q.i].startsWith('X') ? sepMal[q.i] : undefined), mDp: sepMal[q.i + 1] && !sepMal[q.i + 1].startsWith('X') ? sepMal[q.i + 1] : undefined }))} />
        {(() => { const g = figGeom(n); return <div data-testid="contraconductos" style={{ position: 'relative', width: '100%', maxWidth: 930, height: 92 }}>
          {P.map(q => { const esp = false, a = cc(q.Av), h = cc(q.Dn); return !q.circ && a != null && h != null && <div key={q.i} data-testid={`cc-${q.i}`} style={{ position: 'absolute', left: `${g.cx(q.i) / g.VW * 100}%`, transform: 'translateX(-50%)', top: -14, minWidth: 138, whiteSpace: 'nowrap', background: '#fff8c4', border: '1px solid #8d8d4a', borderRadius: 6, padding: '3px 6px', fontSize: 12, textAlign: 'center' }}>
            <div style={{ fontWeight: 700 }}>Contraconducto {q.i + 1}</div><div>{q.circ ? `Ø = ${f(h)}` : `Ancho = ${f(a)} · Alto = ${f(h)}`}</div><div style={{ fontSize: 10, color: '#5d4037' }}>exterior, con espesor incluido</div>{esp && q.tubo && q.tubo !== 'fuera' && q.tubo.tubo && <div style={{ fontSize: 10, color: '#5d4037', marginTop: 2 }} data-testid={`cc-tubo-${q.i}`}>Tubo pasante: ØDe {f(q.tubo.tubo.De)} · ØDi {f(q.tubo.tubo.Di)} · e {f(q.tubo.tubo.e)}{q.tubo.tubo.sch ? ` · Sch ${q.tubo.tubo.sch}` : ' · barra hueca'}</div>}<div style={{ fontSize: 11, marginTop: 2 }} data-testid={`cc-int-${q.i}`}>{q.circ ? `Interior Ø = ${f(esp ? q.espD!.int : Math.round((h - 2 * eN) * 10) / 10)}` : `Interior = ${f(Math.round((a - 2 * eN) * 10) / 10)} × ${f(Math.round((h - 2 * eN) * 10) / 10)}`} <span style={{ fontSize: 10, color: '#5d4037' }}>{esp ? '' : '(= interior del anillo)'}</span></div></div>; })}
        </div>; })()}
        </div></div><div style={{ height: 40 }} /></td></tr>
      <Row label="Número de penetraciones" color={C.in} unit="">{sel(ns, setN, [['1', '1'], ['2', '2'], ['3', '3']], 'pn-n')}</Row>
      {P.map(q => <Row key={q.i} label={`Tipo de la penetración ${q.i + 1}`} color={C.in} unit="">{sel(q.tipo, v => cambiaTipo(q.i, v as 'R' | 'O' | 'C'), [['R', NOMT.R], ['O', NOMT.O], ['C', NOMT.C]], `pn-tipo-${q.i + 1}`)}</Row>)}
      {P.filter(q => q.circ).map(q => <React.Fragment key={q.i}><Row label={`Penetración ${q.i + 1} · tipo de conducto circular`} color={C.in} unit="">{sel(q.cct, v => { cctS[q.i][1](v); const lista = TAB_CCT[v as CCT].filas.map(r => String(r[0])); if (!lista.includes(dnS[q.i][0])) dnS[q.i][1](''); }, (Object.keys(TAB_CCT) as CCT[]).map(k => [k, TAB_CCT[k].nom] as [string, string]), `pn-cct-${q.i + 1}`)}</Row>
        <Row label={`Penetración ${q.i + 1} · diámetro del conducto ${q.cct === 'est' ? 'circular' : 'espiro'} ${q.cct === 'sin' ? '(Ød nominal = Øi, interior; tabla 4A-2)' : '(Ød nominal, exterior del ducto)'}`} color={C.in} unit="mm">{sel(dnS[q.i][0], dnS[q.i][1], [['', '— sin elegir (medidas a mano) —'], ...TAB_CCT[q.cct].filas.map(r => [String(r[0]), String(r[0])] as [string, string])], `pn-dn-${q.i + 1}`)}</Row>
        {q.espD && <Row label={`Penetración ${q.i + 1} · e · espesor del conducto${q.cct === 'est' ? ' (tabla 4U-2)' : q.cct === 'sin' ? ' (tabla 4A-2: 0,5 hasta Ø200; 0,8 por encima)' : ' (0,5 hasta Ø200; 0,8 por encima)'}`} color={C.out} unit="mm">{f(q.espD.e)}</Row>}
        {q.espD && q.espD.D != null && <Row label={`Penetración ${q.i + 1} · ØD · diámetro exterior del aislamiento (tabla ${q.cct === 'ac' ? '4T-1' : '4S-1'}; se corta a cada lado de la plancha y no entra en el hueco)`} color={C.out} unit="mm">{f(q.espD.D)}</Row>}
        {q.dnT > 0 && <Row label={`Penetración ${q.i + 1} · tubo pasante (tabla 3S-1, e1 = t)`} color={C.out} unit="" bold>{q.tubo === 'fuera' ? 'e1 = t fuera de tabla (máx. 14,5)' : q.tubo?.tubo ? `ØDe ${f(q.tubo.tubo.De)} · ØDi ${f(q.tubo.tubo.Di)} · e ${f(q.tubo.tubo.e)} mm${q.tubo.tubo.sch ? ` · Sch ${q.tubo.tubo.sch}` : ''} — ${q.tubo.tubo.tipo === 'tubo' ? 'tubo de acero ASTM A-106 Gr. B (ANSI B36.10)' : 'barra hueca de acero ST-52 (SIS 1-2-3)'} · e1 de tabla = ${f(q.tubo.e1Tabla)}` : tN > 0 ? 'Sin tubo en la tabla 3S-1 para ese DN y espesor' : 'Falta t'}</Row>}</React.Fragment>)}
      <FilasTipoConducto n={n} />
      <Row label="Caso del refuerzo" color={C.in} unit="">{sel(caso, v2 => setCaso(v2 as N.CasoL), [['A', 'A · apoyado en dos mamparos o puntales'], ['B', 'B · apoyado en dos mamparos, con elemento transversal'], ['C', 'C · tramo con un elemento transversal en cada extremo'], ['D', 'D · apoyado en un extremo y transversal en el otro']], 'pn-caso')}</Row>
      <Row label={caso === 'C' ? 'L · distancia entre los dos transversales' : caso === 'D' ? 'L · distancia del apoyo al transversal' : 'L · clara del refuerzo'} color={C.in} unit="mm">{inp(Ls, setL, '', false, 'L')}</Row>
      {caso === 'B' && <Row label="xt · distancia del origen de L al elemento transversal (opcional: vacío si no hay)" color={C.in} unit="mm">{inp(xts, setXt, '', false, 'xt')}</Row>}
      {caso === 'B' && L > 0 && !tr && aviso('Caso B: indica xt (entre 0 y L) para calcular las zonas y ver el esquema de zonas bajo la figura.')}
      <Row label="H · canto del refuerzo" color={C.in} unit="mm">{inp(H, setH, '', false, 'H')}</Row>
      <Row label="t · espesor del alma" color={C.in} unit="mm">{sel(t, setT, [...(t === '' || ['6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11.5', '12', '14', '14.5'].includes(t) ? [] : [[t, t.replace('.', ',')]]), ['', '—'], ...['6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11.5', '12', '14', '14.5'].map(v => [v, v.replace('.', ',')])] as [string, string][], 'pn-t')}</Row>
      <Row label="Espesor del ducto (contraconducto)" color={C.in} unit="mm">{sel(ed, setEd, ['0.5', '0.8', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8', '9', '10'].map(v => [v, v.replace('.', ',')] as [string, string]), 'pn-ed')}</Row>
      <Row label="s · separación entre longitudinales (vacío si no aplica)" color={C.in} unit="mm">{inp(s, setS, '', false, 'S')}</Row>
      {P.map(q => <React.Fragment key={q.i}>
        <Row label={`X${q.i + 1} · distancia del centro de la penetración ${q.i + 1} al borde izquierdo`} color={q.mX || sepMal[q.i] ? '#d32f2f' : C.in} unit="mm">{inp(q.X[0], q.X[1], '', q.mX || sepMal[q.i], `X${q.i + 1}`)}</Row>
        <Row label={q.circ ? `A${q.i + 1} · longitud de la penetración ${q.i + 1} (circular: A = h = Ø)` : `A${q.i + 1} · longitud de la penetración ${q.i + 1}${q.tipo === 'O' ? ' (oval: E, largo total)' : ''}`} color={q.mA ? '#d32f2f' : C.in} unit="mm">{inp(q.circ ? q.D[0] : q.A[0], q.sA, "", q.mA, `A${q.i + 1}`)}</Row>
        <Row label={q.circ ? `h${q.i + 1} · diámetro Ø de la penetración ${q.i + 1}` : `h${q.i + 1} · altura de la penetración ${q.i + 1}${q.tipo === 'O' ? ' (oval: F, ancho de la ranura)' : ''}`} color={q.malD ? '#d32f2f' : C.in} unit="mm">{inp(q.D[0], q.sD, '', q.mH, `h${q.i + 1}`)}</Row>
      </React.Fragment>)}
      {P.map(q => q.zona && <Row key={q.i} label={`Zona más restrictiva que toca la penetración ${q.i + 1}`} color={C.mid} unit="">{q.zona === 'roja' ? 'roja · INVIOLABLE' : q.zona === 'azul' ? 'azul · avisar a Estructuras' : 'gris'}</Row>)}
      {reglas(reglasAll)}
      <Row label="b · distancia al ala (b = 15 % H)" color={C.out} unit="mm" bold>{fv(m0.bMin)}</Row>
      {m0.conLongitudinales ? <Row label="de · distancia mínima al longitudinal (de ≥ s/5, mín. 75 mm)" color={C.out} unit="mm" bold>{fv(m0.deMin, '≥ ')}</Row> : <Row label="de · distancia al longitudinal" color={C.mid} unit="">no aplica (sin longitudinales)</Row>}
      {m0.conLongitudinales ? <Row label="d (dh) · distancia al paso del longitudinal (d ≥ 0)" color={C.out} unit="mm" bold>{fv(m0.dMin, '≥ ')}</Row> : <Row label="d (dh) · distancia al paso del longitudinal" color={C.mid} unit="">no aplica (sin longitudinales)</Row>}
      {P.map(q => <React.Fragment key={q.i}>
        {q.hMin != null && <Row label={`h${q.i + 1} mínima para A${q.i + 1} = ${f(q.Av)} (h ≥ A${q.i + 1}/2, redondeada al entero superior)`} color={q.pH && q.pH.startsWith('≥') ? AZ : C.out} unit="mm" bold>{`≥ ${q.hMin}`}</Row>}
        {q.aMax != null && <Row label={`A${q.i + 1} máxima para h${q.i + 1} = ${f(q.Dn)} (A ≤ 2·h${q.i + 1}, redondeada al entero inferior para que cumpla)`} color={q.malA ? AZ : C.out} unit="mm" bold>{`≤ ${q.aMax}`}</Row>}
        {q.m.Dmax != null && <Row label={`h${q.i + 1} máx. (D de la norma): H/2 en zona gris, H/3 en zona azul`} color={q.malD || q.sinSol ? AZ : C.out} unit="mm" bold>{fv(q.m.Dmax, '≤ ')}</Row>}
        {(q.i < n - 1 || n === 1) && <Row label={`dp${q.i + 1} · separación a la penetración contigua (dp${q.i + 1} = A${q.i + 1})`} color={C.out} unit="mm" bold>{fv(q.m.dpMin)}</Row>}
        <Row label={`D${SB[q.i]} = H − (b + h${q.i + 1}) · distancia de la penetración ${q.i + 1} a la plancha asociada`} color={C.mid} unit="mm">{fv(q.e)}</Row>
        {q.tipo !== 'R' ? <Row label={`r${q.i + 1} · radio de las esquinas (${q.circ ? 'hueco circular' : 'hueco oval: extremos semicirculares'}: no aplica)`} color={C.mid} unit="">—</Row> : <Row label={`r${q.i + 1} · radio mínimo de las esquinas${q.pl ? ' (con pletina: mayor de D/8, 25 mm y 0,2·D)' : ' (r ≥ D/8, mín. 25 mm)'}`} color={C.out} unit="mm" bold>{fv(q.rEf, '≥ ')}</Row>}
        {q.m.pletina && <Row label={`Compensación tipo pletina ${q.i + 1}`} color={C.mid} unit="">{q.zona === 'azul' ? 'obligatoria en zona azul' : 'opcional en zona gris'}</Row>}
        <Row label={`b1 · ancho mínimo de la pletina ${q.i + 1}: Sc = b1·t1 ≥ 0,25·h${q.i + 1}·t`} color={C.out} unit="mm" bold>{fv(q.m.b1Min, '≥ ')}</Row>
      </React.Fragment>)}
      <Row label="t1 · espesor de la pletina (≥ t; opcional, por defecto t)" color={C.in} unit="mm">{inp(t1, setT1, fv(m0.t1))}</Row>
      {P.map(q => { const a = cc(q.Av), h = cc(q.Dn); return !q.circ && a != null && h != null && <React.Fragment key={q.i}>
        <>
        <Row label={`Contraconducto ${q.i + 1} · ancho exterior (con el espesor del material incluido) = A${q.i + 1} − 2·t + 2·e`} color={C.out} unit="mm" bold>{f(a)}</Row>
        <Row label={`Contraconducto ${q.i + 1} · alto exterior (con el espesor del material incluido) = h${q.i + 1} − 2·t + 2·e`} color={C.out} unit="mm" bold>{f(h)}</Row></></React.Fragment>; })}
      <ConjuntoEstanco pens={P.map(q => ({ A: q.Av, h: q.Dn, X: q.x ?? null, zona: q.zona, r: q.rEf ?? null }))} t={tN} ed={eN} L={L} H={Hn} />
      {est && resumen(est, 'Cumple', 'Cumple con condiciones: avisar a Estructuras y compensar con pletina', 'NO CUMPLE')}
      {P.map(q => q.toca.includes('azul') && q.toca.includes('gris') && <React.Fragment key={q.i}>{aviso(`Penetración ${q.i + 1}: confluye en zona azul y gris; se aplica el valor más restrictivo (zona azul, h ≤ H/3) y hay que avisar a Estructuras.`)}</React.Fragment>)}
      {P.some(q => q.zona === 'azul') && aviso('Zona azul: se puede tocar, pero hay que avisar a Estructuras para que analicen la penetración.')}
      {m0.conLongitudinales && aviso('Si d < 0 (hasta −30 mm) o de < s/5 (hasta 60 mm), se cierra el paso del longitudinal con corbata estanca.')}
      {P.some(q => !q.zona) && aviso('Para conocer la zona (roja / azul / gris) indica L, X y A de cada penetración. Los valores dp, b, r… se calculan en cuanto tienen sus datos.')}
      {P.map(q => q.Dn > 0 && Hn > 0 && !q.cabe && <React.Fragment key={q.i}>{aviso(`Penetración ${q.i + 1}: no cabe. D${SB[q.i]} = H − (b + h${q.i + 1}) = ${f(q.e ?? 0)} mm${q.b1v ? `, y la pletina (b1 = ${f(q.b1v)} mm) no cabe entre la penetración y el ala o la plancha asociada` : ''}. Reduce h o aumenta H.`)}</React.Fragment>)}
      {P.map(q => q.hMin != null && q.hTope != null && q.hMin > q.hTope && <React.Fragment key={q.i}>{aviso(`Penetración ${q.i + 1}: con A${q.i + 1} = ${f(q.Av)} mm no hay h válida (h ≥ ${q.hMin} mm pero h ≤ ${f(q.m.Dmax ?? 0)} mm en zona ${q.zona}). Para esta zona, A${q.i + 1} debe ser ≤ ${q.aTope} mm.`)}</React.Fragment>)}
      {n > 1 && !colocar && aviso('Indica X de todas las penetraciones para ver el 3D.')}
      <Fila3D id="pnRef" escena={escena} />
      <div data-testid="fig-pletinas" style={{ overflowX: 'auto' }}><div style={{ minWidth: 640 }}>
        {[
          ['Compensación tipo pletina para penetraciones en refuerzos primarios', <FigPletina1 key="p1" V={{ H: vt(q('H', nz(H)), true), S: vt(q('S', nz(s)), true), D1: vt(mq('D₁', D1v)), d: vt(mq('d', m.dMin, '≥ ')), h1: vt(q('h1', nz(D)), true), A1: vt(q('A1', nz(A)), true), de: vt(mq('de', m.deMin, '≥ ')), t: vt(q('t', nz(t)), true), b1: vt(mq('b1', m.b1Min, '≥ ')), t1: vt(mq('t1', m.t1)) }} />],
          ['Compensación tipo pletina con paso redondeado', <FigPletina2 key="p2" V={{ S: vt(q('S', nz(s)), true), H: vt(q('H', nz(H)), true), de: vt(mq('de', m.deMin, '≥ ')), d: vt(mq('d', m.dMin, '≥ ')), h1: vt(q('h1', nz(D)), true), A1: vt(q('A1', nz(A)), true), t1: vt(mq('t1', m.t1)), b1: vt(mq('b1', m.b1Min, '≥ ')) }} />],
          ['Alternativa a las compensaciones tipo pletina para penetraciones en refuerzos primarios', <FigPletinaAlt key="p3" V={{ S: vt(q('S', nz(s)), true), H: vt(q('H', nz(H)), true), d: vt(mq('d', m.dMin, '≥ ')), b: vt(mq('b', m.bMin)) }} />],
        ].map(([cap, fig], i) => <figure key={i} style={{ margin: '8px 0' }}>{fig}<figcaption style={{ textAlign: 'center', fontStyle: 'italic', fontSize: 13, color: '#222' }}>{cap}</figcaption></figure>)}
      </div></div>
      {lista([
        ['Reglas.–', '1) Centrar la penetración entre longitudinales. 2) D ≤ H/2 en zona gris y D ≤ H/3 en zona azul; si la penetración confluye en dos zonas se aplica la más restrictiva (azul) y se avisa (en esta aplicación la altura D de la penetración se llama h1, h2, h3). 3) A ≤ 2·D. 4) dp ≥ A (con varias penetraciones, dp1 = A1 entre la 1 y la 2, dp2 = A2 entre la 2 y la 3, y la distancia libre real (Xi+1 − Xi) − (Ai + Ai+1)/2 debe cumplirlo); de ≥ s/5 (mín. 75 mm). 5) b ≥ 15 % H. 6) d (dh) ≥ 0. 7) r ≥ D/8 (mín. 25 mm). Si se plantean varias posibilidades, se escoge la más conservadora.'],
        ['Compensación.–', 't1 ≥ t. Si d < 0 se cierra el paso del longitudinal con corbata estanca (d mín. = −30 mm). Si de < s/5 se cierra con corbata estanca (de mín. = 60 mm). La pletina compensa el módulo perdido: Sc = 0,25·Sp con Sp = D·t y Sc = b1·t1. Alternativa: pletina mínima 60×6, a 10–20 mm según espesor.'],
        ['Eje neutro.–', 'Es muy recomendable centrar las penetraciones con el eje neutro del refuerzo, que suele coincidir con H/3 medido desde la plancha asociada.'],
        ['Zonas.–', 'A, C y D: rojo en el primer y último L/10, azul en el 2.º y 3.º y en el 8.º y 9.º, gris el resto (en D, más allá del transversal no aplica). B: rojo en los extremos y a L/10 a cada lado del transversal; azul en el L/10 contiguo a cada rojo. Aplica a baos y esloras.'],
      ])}
      {aviso('Zona roja inviolable; zona azul: se puede tocar avisando a Estructuras y con pletina obligatoria (criterio conservador); en gris, opcional. Con pletina, r mínimo = mayor de D/8 (25 mm) y 0,2·D. Los valores dp, b, de, d y r son los que fija la norma, calculados.')}
    </Hoja>
    <Dialog open={dd} onOpenChange={(_, d) => { if (!d.open) setDd(false); }}>
      <DialogSurface data-testid="dlg-dims-ducto"><DialogBody><DialogTitle>Dimensiones del ducto de cada penetración</DialogTitle><DialogContent>
        {(() => { const e = num(eDd) ?? 0, tt = num(t) ?? 0, r1 = (v: number) => Math.round(v * 10) / 10; const campo: React.CSSProperties = { width: 110, padding: '4px 6px', fontSize: 14 };
          const res = P.map(q => { const { w, hh } = ducI(q.i), wc = q.circ && q.espD ? q.espD.ext : w, ec = q.circ && q.espD ? q.espD.e : e; return q.circ ? (wc > 0 && ec > 0 && tt > 0 ? { A: r1(wc + 2 * tt - 2 * ec), h: r1(wc + 2 * tt - 2 * ec) } : null) : (w > 0 && hh > 0 && e > 0 && tt > 0 ? { A: r1(w + 2 * tt - 2 * e), h: r1(hh + 2 * tt - 2 * e) } : null); });
          return <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 10px', alignItems: 'center' }}>
            {P.map(q => <React.Fragment key={q.i}>
              <div style={{ gridColumn: '1 / -1', fontWeight: 700, marginTop: q.i ? 6 : 0 }}>Penetración {q.i + 1} · {NOMT[q.tipo]}</div>
              {q.circ && <><label>Tipo de ducto circular</label><select data-testid={`dd-cct${q.i + 1}`} style={{ ...campo, width: 'auto' }} value={q.cct} onChange={e2 => { cctS[q.i][1](e2.target.value); const lista = TAB_CCT[e2.target.value as CCT].filas.map(r => String(r[0])); if (!lista.includes(dnS[q.i][0])) dnS[q.i][1](''); }}>{(Object.keys(TAB_CCT) as CCT[]).map(k => <option key={k} value={k}>{TAB_CCT[k].nom}</option>)}</select>
                <label>Ød nominal de tabla (mm)</label><select data-testid={`dd-dn${q.i + 1}`} style={campo} value={dnS[q.i][0]} onChange={e2 => dnS[q.i][1](e2.target.value)}><option value="">— medida manual —</option>{TAB_CCT[q.cct].filas.map(r => <option key={r[0]} value={String(r[0])}>{r[0]}</option>)}</select></>}
              {q.circ && q.espD ? <div style={{ gridColumn: '1 / -1', fontSize: 13 }}>Ø exterior del ducto = <b>{q.espD.ext}</b> mm · e = <b>{q.espD.e}</b> mm (de tabla)</div> : <><label>{q.circ ? 'Diámetro nominal del ducto Ø (mm)' : 'Ancho nominal del ducto (mm)'}</label><input data-testid={q.i ? `dd-ancho${q.i + 1}` : 'dd-ancho'} autoFocus={q.i === 0} inputMode="decimal" style={campo} value={dws[q.i][0]} placeholder={q.i ? dws[0][0] : ''} onChange={e2 => dws[q.i][1](e2.target.value)} /></>}
              {!q.circ && <><label>Alto nominal del ducto (mm)</label><input data-testid={q.i ? `dd-alto${q.i + 1}` : 'dd-alto'} inputMode="decimal" style={campo} value={dls[q.i][0]} placeholder={q.i ? dls[0][0] : ''} onChange={e2 => dls[q.i][1](e2.target.value)} /></>}
              {res[q.i] && <div style={{ gridColumn: '1 / -1', fontSize: 13 }}>{q.circ ? <>Ø penetración = <b>{res[q.i]!.A}</b> mm (A = h = Ø nominal + 2·t − 2·e)</> : <><b>A = {res[q.i]!.A}</b> y <b>h = {res[q.i]!.h}</b> mm (A = ancho + 2·t − 2·e)</>}</div>}
            </React.Fragment>)}
            <label>Espesor del ducto e (mm)</label><select data-testid="dd-e" style={campo} value={eDd} onChange={e2 => setEDd(e2.target.value)}><option value="">—</option>{['0.5', '0.8', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8', '9', '10'].map(v => <option key={v} value={v}>{v.replace('.', ',')}</option>)}</select>
            <div style={{ gridColumn: '1 / -1', fontSize: 13 }}>{tt > 0 ? <>t (espesor del alma) = {tt} mm. </> : <b style={{ color: '#d32f2f' }}>Indica antes t · espesor del alma. </b>}Las penetraciones 2 y 3 toman las medidas de la 1 si las dejas vacías. Después ajustas a mano lo que haga falta.</div>
          </div>; })()}
      </DialogContent><DialogActions><Button onClick={() => setDd(false)}>Cancelar</Button><Button appearance="primary" data-testid="dd-ok" disabled={!((num(t) ?? 0) > 0 && P.every(q => { const { w, hh } = ducI(q.i); return q.circ && q.espD ? true : (num(eDd) ?? 0) > 0 && w > 0 && (q.circ || hh > 0); }))} onClick={dimsDucto}>Aceptar</Button></DialogActions></DialogBody></DialogSurface>
    </Dialog>
    <Dialog open={msgGris != null} onOpenChange={(_, d) => { if (!d.open) setMsgGris(null); }}>
      <DialogSurface data-testid="dlg-gris"><DialogBody><DialogTitle>En zona gris</DialogTitle><DialogContent>{msgGris}</DialogContent>
        <DialogActions><Button appearance="primary" onClick={() => setMsgGris(null)}>Entendido</Button></DialogActions></DialogBody></DialogSurface>
    </Dialog>
    <Dialog open={propAb} onOpenChange={(_, d) => setPropAb(d.open)}>
      <DialogSurface><DialogBody><DialogTitle>Proponer solución</DialogTitle>
        <DialogContent style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!(Hn > 0 && L > 0) ? <div>Indica H y L para poder proponer.</div> : <>
            <div style={{ fontSize: 12, color: '#555' }}>Se parte de tus valores y solo se cambia lo necesario: X fuera de zona roja y con la separación dp, h ≤ H/3 (azul) o H/2 (gris), A ≤ 2·h, b = 15 % H y D₁ = H − (b + h) ≥ b. Si h o A bajan, comprueba que el ducto sigue cabiendo.</div>
            {propuesta.map(r => <div key={r.i} data-testid={`prop-${r.i}`} style={{ borderLeft: `4px solid ${r.ok ? '#2e7d32' : '#d32f2f'}`, paddingLeft: 8 }}>
              <b>Penetración {r.i + 1}</b>{r.zona ? ` · zona ${r.zona}` : ''}: X = {f(r.X ?? 0)} · A = {f(r.A)} · h = {f(r.h)} · b = {f(r.b)} · D₁ = {f(r.D1)} mm<br />
              <span style={{ color: r.ok ? '#2e7d32' : '#d32f2f', fontWeight: 600 }}>{r.ok ? (r.cambios.length ? `Cambios: ${r.cambios.join(' · ')}` : '✓ Ya cumple, sin cambios') : `✗ ${r.motivo}`}</span>
            </div>)}
          </>}
        </DialogContent>
        <DialogActions><Button onClick={() => setPropAb(false)}>Cancelar</Button><Button appearance="primary" data-testid="prop-aplicar" disabled={!propuesta.length || propuesta.some(r => !r.ok) || propuesta.every(r => !r.cambios.length)} onClick={aplicarProp}>Aplicar</Button></DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
    <Dialog open={avisoD} modalType="alert" onOpenChange={(_, d) => { if (!d.open) setVisto(malK); }}>
      <DialogSurface data-testid="dlg-regla-D" style={{ border: '3px solid #d32f2f' }}>
        <DialogBody>
          <DialogTitle style={{ color: '#d32f2f' }}>⚠ Penetración fuera de norma</DialogTitle>
          <DialogContent>
            {P.filter(q => q.malD || q.malA).map(q => <div key={q.i} style={{ margin: '8px 0' }}>
              <b>Penetración {q.i + 1}:</b>
              {q.malD && <div>h{q.i + 1} = <b style={{ color: '#d32f2f' }}>{f(q.Dn)} mm</b> supera el máximo de <b>{f(q.m.Dmax ?? 0)} mm</b> ({q.zona === 'azul' ? 'zona azul: D ≤ H/3' : 'zona gris: D ≤ H/2'}{q.toca.includes('azul') && q.toca.includes('gris') ? '; la penetración confluye en zona azul y gris, se aplica la más restrictiva' : ''}).</div>}
              {q.malA && <div>A{q.i + 1} = <b style={{ color: '#d32f2f' }}>{f(q.Av)} mm</b> supera 2·h{q.i + 1} = <b>{f(2 * q.Dn)} mm</b> (A ≤ 2D).</div>}
              <div style={{ background: AZ, border: '1px solid #0d47a1', borderRadius: 4, padding: '3px 8px', marginTop: 4, fontWeight: 600 }}>Propuesta: {q.prop}</div>
            </div>)}
            <p style={{ margin: '6px 0' }}>Los valores incorrectos quedan en rojo y los propuestos en azul, en la figura y en el formulario.</p>
          </DialogContent>
          <DialogActions><Button appearance="primary" onClick={() => setVisto(malK)}>Entendido</Button></DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
    </div>
  );
}

// ───────────────────────── Taladros ─────────────────────────
export function NormaTaladros() {
  const [el, setEl] = usePS<N.ElemT>('pn.tel', 'ala'), [dia, setDia] = usePS('pn.tdia', ''), [c, setC] = usePS('pn.tc', ''), [so, setSo] = usePS('pn.tso', ''), [al, setAl] = usePS('pn.tal', ''), [re, setRe] = usePS('pn.tre', ''), [ra, setRa] = usePS('pn.tra', 'no');
  const ala = el === 'ala';
  const res = N.taladro({ elem: el, dia: num(dia) ?? 0, canto: num(c) ?? 0, soldadura: num(so) ?? undefined, alma: ala ? num(al) ?? undefined : undefined, refuerzo: num(re) ?? undefined, rayada: ra === 'si' });
  const esc = escenaTaladro({ dia: num(dia) ?? 0, canto: num(c) ?? 0, alma: num(al) ?? undefined });
  return (
    <Hoja titulo="TALADROS EN ALAS DE BAOS Y ESLORAS Y EN MARCOS ESTRUCTURALES">
      {fotoJ(fotoVal('pn-tal-alas', 'Taladros en alas de baos y esloras', '75%', [{ x: 74, y: 57, t: q('canto', nz(c)), ent: true }, { x: 86, y: 63, t: q('Ø', nz(dia)), ent: true }]))}
      {fotoJ(fotoVal('pn-tal-ala2', 'Taladros en alas de baos y esloras', '55%', [{ x: 33, y: 4.5, t: q('canto', nz(c)), ent: true }, { x: 58, y: 37, t: q('soldadura', nz(so)), ent: true }, { x: 30, y: 49, t: q('refuerzo', nz(re)), ent: true }, { x: 50, y: 76, t: ala ? q('alma', nz(al)) : undefined, ent: true }, { x: 21, y: 44.5, t: q('Ø', nz(dia)), ent: true }]))}
      {fotoJ(fotoVal('pn-tal-marco', 'Detalle de taladros en marcos estructurales', '75%', [{ x: 58, y: 14, t: q('canto', nz(c)), ent: true }, { x: 96, y: 30, t: q('soldadura', nz(so)), a: 'r', ent: true }, { x: 76, y: 82, t: q('refuerzo', nz(re)), ent: true }, { x: 80, y: 3, t: q('Ø', nz(dia)), ent: true }]))}
      <Row label="Elemento" color={C.in} unit="">{sel(el, v => setEl(v as N.ElemT), [['ala', 'Ala de bao o eslora'], ['marco', 'Marco estructural']], 'pn-tel')}</Row>
      <Row label="Ø · diámetro del taladro" color={C.in} unit="mm">{inp(dia, setDia)}</Row>
      <Row label="Distancia al canto" color={C.in} unit="mm">{inp(c, setC)}</Row>
      <Row label="Distancia a un cordón de soldadura (opcional)" color={C.in} unit="mm">{inp(so, setSo)}</Row>
      {ala && <Row label="Distancia al alma (opcional)" color={C.in} unit="mm">{inp(al, setAl)}</Row>}
      <Row label="Distancia a un refuerzo (opcional)" color={C.in} unit="mm">{inp(re, setRe)}</Row>
      <Row label="¿El taladro cae en la zona rayada de la figura?" color={C.in} unit="">{sel(ra, setRa, [['no', 'No'], ['si', 'Sí']], 'pn-tra')}</Row>
      {res && <>{reglas(res.reglas)}{resumen(res.est)}</>}
      <Fila3D id="pnTal" escena={esc} />
      {lista([
        ['Alas.–', 'Distancia mínima al canto = diámetro del taladro, y siempre ≥ 10 mm. No taladrar a menos de ±20 mm de cordones de soldadura, ni a menos de 20 mm del alma o de un refuerzo.'],
        ['Marcos estructurales.–', 'No taladrar a ±25 mm de una soldadura; dejar libres 30 mm a cada lado de un refuerzo.'],
        ['Zonas rayadas.–', 'Solo se pueden taladrar con una broca de 8 mm como máximo.'],
      ])}
      {aviso('Supuesto: las zonas rayadas se marcan a mano (sí / no) porque las cotas de la figura no son concluyentes; dentro de ellas solo se admite Ø ≤ 8 mm. Las distancias a soldadura y a refuerzo son 20/20 mm en alas y 25/30 mm en marcos, según la figura de cada caso.')}
    </Hoja>
  );
}

// ───────────────────────── Mamparos, cubiertas y forro ─────────────────────────
export function NormaMamparos() {
  const [d1, setD1] = usePS('pn.m.d1', ''), [d2, setD2] = usePS('pn.m.d2', ''), [bo, setBo] = usePS('pn.m.bo', ''), [rf, setRf] = usePS('pn.m.rf', ''), [dp, setDp] = usePS('pn.m.dp', ''), [pu, setPu] = usePS('pn.m.pu', '');
  const [B, setB] = usePS('pn.m.B', ''), [H, setH] = usePS('pn.m.H', ''), [L, setL] = usePS('pn.m.L', ''), [L2, setL2] = usePS('pn.m.L2', ''), [bh, setBh] = usePS('pn.m.bh', ''), [hh, setHh] = usePS('pn.m.hh', '');
  const g = N.mamparoGeneral({ D1: num(d1) ?? 0, D2: num(d2) ?? undefined, borde: num(bo) ?? undefined, refuerzo: num(rf) ?? undefined, dp: num(dp) ?? undefined, puntal: num(pu) ?? undefined });
  const pz = N.puertaZonas(num(B) ?? 0, num(H) ?? 0), em = N.empotramiento(num(L) ?? 0, num(L2) ?? undefined), og = N.orificioGrande(num(bh) ?? 0, num(hh) ?? 0);
  const eG = num(d1) ? escenaPenProximidad({ cfg: 'refuerzo', e: 8, D: num(d1)!, d: num(rf) || 50 }) : null;
  return (
    <Hoja titulo="PENETRACIONES EN MAMPAROS, CUBIERTAS Y FORRO · PUERTAS · HUECOS · PUNTALES">
      {fotoJ(<div style={{ width: '75%', maxWidth: '100%' }}><FigMamparo v={{ D1: vv(nz(d1), true), D2: vv(nz(d2), true), borde: vv(nz(bo), true), refuerzo: vv(nz(rf), true), dp: vv(nz(dp), true) }} /></div>)}
      <Row label="D1 · diámetro de la penetración" color={C.in} unit="mm">{inp(d1, setD1)}</Row>
      <Row label="D2 · diámetro de la penetración contigua (opcional)" color={C.in} unit="mm">{inp(d2, setD2)}</Row>
      <Row label="Distancia al borde (forro, cubierta o mamparo)" color={C.in} unit="mm">{inp(bo, setBo)}</Row>
      <Row label="Distancia al refuerzo" color={C.in} unit="mm">{inp(rf, setRf)}</Row>
      <Row label="dp · distancia a la penetración contigua" color={C.in} unit="mm">{inp(dp, setDp)}</Row>
      <Row label="Distancia al puntal (opcional)" color={C.in} unit="mm">{inp(pu, setPu)}</Row>
      {g && g.reglas.length > 0 && <>{reglas(g.reglas)}{resumen(g.est)}</>}
      <Fila3D id="pnMamp" escena={eG} />
      {lista([['Norma general.–', 'Franjas de 150 mm junto al forro, cubierta o mamparo y de 50 mm a cada lado de los refuerzos; dp (mín.) = D; 200 mm mínimo al borde del puntal. Prevalecerán las zonas definidas en los reglamentos de la sociedad de clasificación, si existen.']])}

      {fotoJ(<div style={{ width: '60%', maxWidth: '100%' }}><FigPuntal v={{ dist: vv(nz(pu), true) }} /></div>)}

      {fotoJ(<div style={{ width: '70%', maxWidth: '100%' }}><FigPuertas v={{ B: vv(nz(B), true), H: vv(nz(H), true), L: pz ? vv(f(pz.L)) : undefined, P: pz ? vv(f(pz.P)) : undefined }} /></div>)}
      <Row label="B · ancho del hueco de puerta o acceso" color={C.in} unit="mm">{inp(B, setB)}</Row>
      <Row label="H · alto del hueco" color={C.in} unit="mm">{inp(H, setH)}</Row>
      {pz && <><Row label="L · banda junto al hueco" color={C.out} unit="mm" bold>{f(pz.L)}</Row><Row label="P · banda en las esquinas" color={C.out} unit="mm" bold>{f(pz.P)}</Row></>}
      <Fila3D id="pnPuerta" escena={escenaHuecoPuerta({ B: num(B) ?? 0, H: num(H) ?? 0 })} />
      {lista([['Puertas.–', 'Huecos B × H hasta 800 × 2000: L = 150 mm, P = 300 mm. Por encima de 800 × 2000: L = 250 mm, P = 500 mm.']])}

      {fotoJ(<div style={{ width: '75%', maxWidth: '100%' }}><FigEmpot v={{ l20a: vv(em && f(em.l20)), l20b: vv(em && f(em.l20)), l10: vv(em && f(em.l10)), l210: vv(em && em.l210 != null ? f(em.l210) : undefined), l210b: vv(em && em.l210 != null ? f(em.l210) : undefined) }} /></div>)}
      <Row label="L · clara del refuerzo" color={C.in} unit="mm">{inp(L, setL)}</Row>
      <Row label="L2 · clara contigua (opcional)" color={C.in} unit="mm">{inp(L2, setL2)}</Row>
      {em && <><Row label="L/20" color={C.out} unit="mm" bold>{f(em.l20)}</Row><Row label="L/10" color={C.out} unit="mm" bold>{f(em.l10)}</Row>{em.l210 != null && <Row label="L2/10" color={C.out} unit="mm" bold>{f(em.l210)}</Row>}</>}

      {fotoJ(<div style={{ width: '90%', maxWidth: '100%' }}><FigHueco v={{ B: vv(nz(bh), true), H: vv(nz(hh), true), b2: vv(og && f(og.b2)), b4: vv(og && f(og.b4)), b8: vv(og && f(og.b8)) }} /></div>)}
      <Row label="B · dimensión mayor del orificio" color={C.in} unit="mm">{inp(bh, setBh)}</Row>
      <Row label="H · dimensión de referencia" color={C.in} unit="mm">{inp(hh, setHh)}</Row>
      {og && <><Row label="Zona" color={C.out} unit="" bold>{og.zona === 'baja' ? 'H ≤ B/2' : og.zona === 'dos' ? 'Zona 2: B/2 < H < B' : 'Zona 1: H ≥ B'}</Row><Row label="B/2 · B/4 · B/8" color={C.out} unit="mm" bold>{`${f(og.b2)} · ${f(og.b4)} · ${f(og.b8)}`}</Row></>}
      <Fila3D id="pnHueco" escena={escenaHuecoPuerta({ B: num(bh) ?? 0, H: num(hh) ?? 0 })} />
      {aviso('Supuestos: puertas, 800 × 2000 exactos se tratan como «hasta» (L = 150, P = 300) y basta una dimensión mayor para pasar a L = 250. En orificios grandes y empotramientos solo se calculan las cotas de la figura (L2 es dato tuyo); las comprobaciones dependen de las zonas rayadas de la figura.')}
    </Hoja>
  );
}

// ───────────────────────── Uniones de planchas ─────────────────────────
export function NormaUniones() {
  const [dist, setDist] = usePS('pn.u.d', ''), [sg, setSg] = usePS('pn.u.s', ''), [tu, setTu] = usePS('pn.u.t', ''), [Dd, setDd] = usePS('pn.u.D', '');
  const r = dist.trim() === '' ? null : N.unionPlanchas({ dist: num(dist) ?? NaN, sigma: num(sg) ?? undefined, tubo: num(tu) ?? undefined });
  const esc = num(Dd) ? escenaPenProximidad({ cfg: 'union', e: 10, D: num(Dd)!, d: Math.max(num(dist) ?? 40, 5) }) : null;
  return (
    <Hoja titulo="PENETRACIONES EN LA PROXIMIDAD DE JUNTAS SOLDADAS (UNIONES DE PLANCHAS)">
      {fotoJ(fotoVal('pn-union', 'Uniones de planchas', '85%', [{ x: 95, y: 35, t: q('dist.', nz(dist)), a: 'r', ent: true }, { x: r?.zona === 1 ? 24 : r?.zona === 2 ? 33 : 50, y: r?.zona === 1 ? 21 : r?.zona === 2 ? 34 : 52, t: r ? `zona ${r.zona}` : undefined }, { x: 45, y: 8, t: q('σ', nz(sg), ' MPa'), ent: true }, { x: 45, y: 15, t: q('tubo', nz(tu)), ent: true }]))}
      <Row label="Distancia libre del borde del paso a la unión (≤ 0 si la cruza)" color={C.in} unit="mm">{inp(dist, setDist)}</Row>
      <Row label="σ VON MISES en la zona (opcional)" color={C.in} unit="MPa">{inp(sg, setSg)}</Row>
      <Row label="Espesor del tubo soldado (opcional)" color={C.in} unit="mm">{inp(tu, setTu)}</Row>
      <Row label="ØD del paso (opcional, solo 3D)" color={C.in} unit="mm">{inp(Dd, setDd)}</Row>
      {r && <><Row label="Zona" color={C.out} unit="" bold>{`${r.zona} · ${ICO[r.est]}`}</Row>{aviso(r.txt)}</>}
      <Fila3D id="pnUnion" escena={esc} />
      {lista([['Franja de 40 mm.–', 'En la zona de los 40 mm alrededor de la unión, la penetración está autorizada (*) si los esfuerzos (VON MISES) son menores de 120 MPa o si el tubo soldado tiene un espesor igual o mayor a 6 mm.']])}
      {aviso('Supuestos: más de 40 mm = zona 1 libre; entre 0 y 40 mm = zona 2 condicionada; si toca o cruza la unión = zona 3, no permitida (la nota (**) de la figura no tiene texto en la norma).')}
    </Hoja>
  );
}
