// Utilidades compartidas por las fichas del módulo 6 (colores, filas, ampliar, 3D).
import React from 'react';
import { createContext, useContext, useEffect, useRef, Suspense, useMemo, useState } from 'react';
import { Button, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { type CotasCfg } from './FotoCotas';
import { lazyRetry } from './lazyRetry';
import { useConj } from './conjM6';
import { type Escena } from '../engine/escena3d';
import { transicionCircular } from '../engine/components';

// Colores de la hoja: verde = dato manual · violeta = cálculo intermedio · amarillo = medidas finales.
export const C = { in: '#b9e6a5', mid: '#d9c4f0', out: '#fff3a6', head: '#00b0f0' };

export const cell: React.CSSProperties = { padding: '4px 8px', color: '#111', borderBottom: '1px solid rgba(0,0,0,.12)' };

export const fmt = (v: number, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

export const TituloCtx = createContext('');

export const pn = (x: string) => { const v = parseNum(x); return v == null ? NaN : v; };

export const BtnConj = ({ masa }: { masa: number }) => {
  const tit = useContext(TituloCtx); const add = useConj(x => x.add); const [ok, setOk] = useState(false);
  return <button className="no-print" title="Añadir esta masa al conjunto (apartado «Conjunto de componentes»)" data-testid="add-conj" onClick={() => { add(tit, masa); setOk(true); setTimeout(() => setOk(false), 1200); }} style={{ marginRight: 8, fontSize: 12, cursor: 'pointer', border: '1px solid #555', borderRadius: 4, background: '#fff', color: '#111', padding: '0 5px' }}>{ok ? '✓' : '＋ conjunto'}</button>;
};

export const Row = ({ label, color, children, unit, bold }: any) => {
  const m = typeof label === 'string' && /^[mM] · masa/.test(label) && unit === 'kg' && color === C.out && typeof children === 'string' ? pn(children) : NaN;
  return (<tr style={{ background: color, fontWeight: bold ? 700 : 400 }}><td style={cell}>{label}</td><td style={{ ...cell, textAlign: 'right', width: 160 }}>{Number.isFinite(m) && m > 0 && <BtnConj masa={m} />}{children}</td><td style={{ ...cell, textAlign: 'center', width: 60 }}>{unit}</td></tr>);
};

export const field: React.CSSProperties = { width: 140, background: 'transparent', color: '#111', border: 'none', borderBottom: '1px solid #555', textAlign: 'right', fontSize: 16, padding: '2px 0' };


// Vista ampliada: doble clic sobre una tabla la abre en una ventana grande (X o Esc para cerrar).
// El contenido ampliado es el mismo elemento (mismo estado), así que los datos se sincronizan con la tabla origen.
export const Grande = createContext(false);

export const ZOOM = 1.3, BASE_W = 880; // ancho base (px) de la tabla ampliada antes del zoom

export const imgBasis = (g: boolean) => (g ? 'calc(48% - 4px)' : 'calc(31.25% - 4px)');

export const imgBasis2 = (g: boolean) => (g ? 'calc(58% - 4px)' : 'calc(52% - 4px)'); // imagen principal (con cotas) algo mayor

export const imgBasis3 = (g: boolean) => (g ? 'calc(38% - 4px)' : 'calc(44% - 4px)');

export const Visor3D = lazyRetry(() => import('./Visor3D').then(m => ({ default: m.Visor3D })));

/** Fila con checkbox «Ver 3D» al final de cada tabla; el visor three.js se carga solo al activarlo. */
export function Fila3D({ escena, id }: { escena: Escena | null; id: string }) {
  const [abierto, setAbierto] = useState(false);
  const clave = escena ? JSON.stringify(escena) : '';
  const esc = useMemo(() => (escena ? (JSON.parse(clave) as Escena) : null), [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <tr><td colSpan={3} style={{ background: '#fff', padding: '6px 8px' }}>
      <Button appearance="primary" data-testid={'ver3d-' + id} onClick={() => setAbierto(true)}>Ver 3D</Button>
      <Dialog open={abierto} onOpenChange={(_, d) => setAbierto(d.open)}>
        <DialogSurface style={{ maxWidth: '92vw', width: 1000 }}>
          <DialogBody>
            <DialogTitle action={<Button appearance="subtle" aria-label="Cerrar" onClick={() => setAbierto(false)}>✕</Button>}>Vista 3D</DialogTitle>
            <DialogContent>
              {abierto && (esc
                ? <Suspense fallback={<div style={{ padding: 12 }}>Cargando vista 3D…</div>}><Visor3D escena={esc} alto={560} /></Suspense>
                : <div style={{ padding: 8, opacity: 0.7 }}>Introduce los datos del componente para ver el modelo 3D.</div>)}
            </DialogContent>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </td></tr>
  );
}


export function Ampliable({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const surf = useRef<HTMLDivElement | null>(null), inner = useRef<HTMLDivElement | null>(null);
  // Ajusta el zoom para que la tabla ocupe toda la ventana disponible del monitor.
  useEffect(() => {
    if (!open) return;
    const fit = () => {
      const el = inner.current; if (!el) return;
      const H = window.innerHeight * 0.87, Wmax = window.innerWidth * 0.98;
      el.style.zoom = '1';
      const h1 = el.getBoundingClientRect().height; if (!h1) return;
      const z = Math.max(0.6, Math.min(Wmax / (BASE_W + 60), H / h1, 3));
      el.style.zoom = String(z);
      if (surf.current) surf.current.style.width = `${Math.round((BASE_W + 60) * z)}px`;
    };
    const t = setTimeout(fit, 60); window.addEventListener('resize', fit);
    return () => { clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [open]);
  return (
    <>
      <div title="Doble clic para ampliar" style={{ minWidth: 0 }} onDoubleClick={e => { if ((e.target as HTMLElement).closest('input,select,button')) return; setOpen(true); }}>{children}</div>
      <Dialog open={open} onOpenChange={(_, d) => setOpen(d.open)}>
        <DialogSurface ref={surf} style={{ width: 'min(1100px, 98vw)', maxWidth: '98vw', height: '96vh', maxHeight: '96vh', padding: 0, overflow: 'auto', background: '#f3f3f3' }}>
          <DialogBody style={{ display: 'block', position: 'relative' }}>
            <DialogTrigger disableButtonEnhancement><Button appearance="subtle" aria-label="Cerrar" style={{ position: 'absolute', top: 2, right: 6, zIndex: 5, color: '#111', fontSize: 22, minWidth: 40 }}>✕</Button></DialogTrigger>
            <Grande.Provider value={true}><div ref={inner} style={{ zoom: ZOOM, width: BASE_W, margin: '0 auto' }}>{children}</div></Grande.Provider>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
}


export const selJ: React.CSSProperties = { ...field, width: 230 };

export const fotoJ = (children: React.ReactNode) => <tr><td colSpan={3} style={{ background: '#fff', padding: 8 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>{children}</div></td></tr>;

export const notaJ = (t: string) => <tr><td colSpan={3} style={{ ...cell, fontSize: 12 }}>{t}</td></tr>;

export const nd = <span style={{ opacity: 0.5 }}>—</span>;

export const f1 = (x: number | null | undefined, d = 1) => (x == null ? '' : fmt(x, Number.isInteger(x) ? 0 : d));

// ---- Plenum MBB, difusor PKA, rejilla GS23-V y uniones (hojas 22A–22D) ----
export const fotoImg = (src: string, alt: string, w = '48%') => <img loading="lazy" decoding="async" src={`./img/${src}.png`} alt={alt} style={{ flex: `0 1 ${w}`, minWidth: 0, maxWidth: '100%', height: 'auto' }} />;

export const cellT: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };

export const tablaMat = (cab: string[], filas: (string | number)[][]) => (
  <tr><td colSpan={3} style={{ padding: 0 }}>
    <table style={{ borderCollapse: 'collapse', width: '100%' }}>
      <thead><tr>{cab.map(h => <th key={h} style={{ ...cellT, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
      <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={cellT}>{c}</td>)}</tr>)}</tbody>
    </table>
  </td></tr>
);

// ---- Conductos circulares no estancos (NWT): hojas 4A–4G ----
export const selDN = (v: string, set: (s: string) => void, vals: number[]) => <select value={v} onChange={e => set(e.target.value)} style={selJ}>{vals.map(d => <option key={d} value={d}>{d}</option>)}</select>;

export const CODOS_DET: { ang: number; largo: boolean; det: string; num: string; img: string; titulo: string }[] = [
  { ang: 15, largo: false, det: '4D-1', num: '⑤', img: 'nwt-codo-15', titulo: 'CODO DE 15° PARA ESPIROTUBO (DET. 4D-1)' },
  { ang: 30, largo: false, det: '4D-2', num: '⑥', img: 'nwt-codo-30', titulo: 'CODO DE 30° PARA ESPIROTUBO (DET. 4D-2)' },
  { ang: 45, largo: false, det: '4D-3', num: '⑦', img: 'nwt-codo-45', titulo: 'CODO DE 45° PARA ESPIROTUBO (DET. 4D-3)' },
  { ang: 60, largo: false, det: '4D-4', num: '⑧', img: 'nwt-codo-60', titulo: 'CODO DE 60° PARA ESPIROTUBO (DET. 4D-4)' },
  { ang: 90, largo: false, det: '4D-5', num: '⑨', img: 'nwt-codo-90c', titulo: 'CODO DE 90° RADIO CORTO PARA ESPIROTUBO (DET. 4D-5)' },
  { ang: 90, largo: true, det: '4D-6', num: '⑩', img: 'nwt-codo-90l', titulo: 'CODO DE 90° RADIO LARGO PARA ESPIROTUBO (DET. 4D-6)' },
];

// ───────────────────────── 6.2 · Codos ─────────────────────────
export const T = (def: string) => (val: string | null) => val ?? def;

// ───────────────────────── 6.7 · Transiciones fabricadas · codo de dos radios ─────────────────────────
export const COTAS_TR: Record<string, CotasCfg> = {
  circ: { src: './img/trans-circ.png', w: 691, h: 318, fs: 3.2, etq: [{ k: 'D1', x: 40, y: 162, rot: true, t: T('D1') }, { k: 'D2', x: 605, y: 148, rot: true, t: T('D2') }, { k: 'X', x: 512, y: 150, rot: true, t: T('X') }, { k: 'L', x: 298, y: 248, t: T('L') }] },
  rect: { src: './img/trans-rect.png', w: 486, h: 316, fs: 3.0, etq: [{ k: 'A1B1', x: 42, y: 132, rot: true, t: T('A1×B1') }, { k: 'A2B2', x: 434, y: 118, rot: true, t: T('A2×B2') }, { k: 'X', x: 435, y: 195, rot: true, t: T('X') }, { k: 'L', x: 272, y: 257, t: T('L') }] },
  cr: { src: './img/trans-circrect.png', w: 593, h: 275, fs: 3.0, etq: [{ k: 'D1', x: 44, y: 140, rot: true, t: T('D1') }, { k: 'X', x: 452, y: 92, rot: true, t: T('X') }, { k: 'A1B1', x: 530, y: 112, rot: true, t: T('A1×B1') }, { k: 'L', x: 268, y: 231, t: T('L') }] },
  c2r: { src: './img/codo-2r.png', w: 662, h: 424, fs: 3.0, etq: [{ k: 'R2h', x: 27, y: 185, rot: true, t: T('A+R1') }, { k: 'AB', x: 78, y: 115, rot: true, t: T('A×B') }, { k: 'R1', x: 234, y: 277, ang: -28, t: T('R1') }, { k: 'R2', x: 458, y: 237, ang: -22, t: T('R2') }, { k: 'R2b', x: 495, y: 325, t: T('A+R1') }, { k: 'A1B', x: 455, y: 368, t: T('A1×B') }] },
};

export function useFormTr() {
  const g = useContext(Grande);
  const f1 = (n: number | null | undefined, d = 1) => (n == null ? '' : fmt(n, Number.isInteger(n) ? 0 : d));
  const inp = (v: string, set: (s: string) => void, rojo = false, ph = '') => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...field, color: rojo ? '#b00020' : '#111', fontWeight: rojo ? 700 : 400, borderBottom: rojo ? '2px solid #b00020' : field.borderBottom }} />;
  const pos = (s: string) => { const v = parseNum(s); return v != null && v > 0 ? v : null; };
  const avisos = (errores: string[], av: string[]) => <>
    {errores.map((m, i) => <tr key={'e' + i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
    {av.map((m, i) => <tr key={'a' + i}><td colSpan={3} style={{ background: '#fff3cd', color: '#6b4e00', fontWeight: 600, padding: '6px 8px' }}>ⓘ {m}</td></tr>)}
  </>;
  const resTrans = (r: ReturnType<typeof transicionCircular>) => <>
    {r.gen.map(x => <Row key={x.nombre} label={`${x.nombre} · longitud (pendiente ${fmt(x.pend, 1)}°)`} color={C.mid} unit="mm">{fmt(x.largo, 1)}</Row>)}
    <Row label="Sección inicial" color={C.mid} unit="mm²">{r.areaIni != null ? fmt(r.areaIni, 0) : ''}</Row>
    <Row label="Sección final" color={C.mid} unit="mm²">{r.areaFin != null ? fmt(r.areaFin, 0) : ''}</Row>
    <Row label="Relación de secciones final / inicial" color={C.mid} unit="">{r.relArea != null ? fmt(r.relArea, 2) : ''}</Row>
    <Row label="L aplicada (por defecto 150 mm)" color={C.out} bold unit="mm">{f1(r.L)}</Row>
    <Row label="Longitud de la generatriz más larga" color={C.out} bold unit="mm">{f1(r.lGenMax)}</Row>
  </>;
  return { g, f1, inp, pos, avisos, resTrans };
}
