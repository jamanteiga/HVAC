// Utilidades compartidas por las fichas del módulo 6 (colores, filas, ampliar, 3D).
import { useMontaje } from './montaje3d';
import React from 'react';
const SOLO6 = import.meta.env.MODE === 'solo6'; // PWA del apartado 6: exportar a INV3D y plano PDF desactivados
import { createContext, useContext, useEffect, useRef, Suspense, useMemo, useState } from 'react';
import { Button, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { type CotasCfg } from './FotoCotas';
import { lazyRetry } from './lazyRetry';
import { useConj } from './conjM6';
import { type Escena } from '../engine/escena3d';
import { transicionCircular } from '../engine/components';
import { usePS } from '../calcState';
import { CRITERIOS_VEL } from '../engine/quick';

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
  return (<tr data-rol={color === C.in ? 'in' : color === C.mid ? 'mid' : color === C.out ? 'out' : undefined} style={{ background: color, fontWeight: bold ? 700 : 400 }}><td style={cell}>{label}</td><td style={{ ...cell, textAlign: 'right', width: 160 }}>{Number.isFinite(m) && m > 0 && <BtnConj masa={m} />}{children}</td><td style={{ ...cell, textAlign: 'center', width: 60 }}>{unit}</td></tr>);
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
/** Indica si la nota del modelo 3D avisa de una simplificación, aproximación o elemento no modelado. */
export const limitacionModelo = (e: Escena | null): boolean => !!e?.nota && /aproxim|esquem|simplific|no se (modela|representa|incluye|dibuja)|orientativ|referencia/i.test(e.nota);
export function Fila3D({ escena, id, inv3d }: { escena: Escena | null; id: string; /** especificación del generador de INV3D (pieza paramétrica); sin ella se envía la geometría */ inv3d?: Record<string, unknown> | null }) {
  const [abierto, setAbierto] = useState(false);
  const movil = typeof window !== 'undefined' && window.innerWidth < 800;
  const titulo = useContext(TituloCtx);
  const [env, setEnv] = useState('');
  const fila = useRef<HTMLTableRowElement>(null);
  const datosFicha = () => {
    const tabla = fila.current?.closest('table');
    const tit = (tabla?.querySelector('thead th')?.textContent ?? titulo ?? id).trim();
    return { tit };
  };
  const planoDxf = async () => {
    if (!escena) return; const { tit } = datosFicha(); setEnv('Generando DXF…');
    try { const { planoDxf: f } = await import('../io/plano2d'); const n = await f(escena, { titulo: tit, ficha: id }); setEnv('DXF guardado: ' + n); } catch { setEnv('No se pudo generar el DXF'); }
    setTimeout(() => setEnv(''), 4500);
  };
  const exportar = async () => {
    const { tit } = datosFicha();
    const { enviarAInv3d } = await import('../io/inv3d');
    const r = await enviarAInv3d({ titulo: tit, escena: escena ?? undefined, spiro: inv3d ?? undefined });
    setEnv(r === 'tab' ? 'Enviado a INV3D ✓' : 'Abriendo INV3D…'); setTimeout(() => setEnv(''), 3500);
  };
  const [fmtP, setFmtP] = useState<'a4' | 'a3'>('a4'), [vistasP, setVistasP] = useState<'todas' | 'alzpl' | 'orto'>('todas');
  const plano = async () => {
    if (!escena) return; const { tit } = datosFicha();
    setEnv('Generando plano…');
    try { const { planoPdf } = await import('../io/plano2d'); const n = await planoPdf(escena, { titulo: tit, ficha: id, nota: escena.nota, formato: fmtP, vistas: vistasP }); setEnv('Plano guardado: ' + n); }
    catch { setEnv('No se pudo generar el plano'); }
    setTimeout(() => setEnv(''), 4500);
  };
  const clave = escena ? JSON.stringify(escena) : '';
  const esc = useMemo(() => (escena ? (JSON.parse(clave) as Escena) : null), [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (abierto && esc) (window as unknown as { __escena3d?: Escena }).__escena3d = esc; }, [abierto, esc]); // lo usa el generador de miniaturas animadas
  return (
    <tr ref={fila}><td colSpan={3} style={{ background: '#fff', padding: '6px 8px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
      <Button appearance="primary" data-testid={'ver3d-' + id} onClick={() => setAbierto(true)}>Ver 3D</Button>
      <Button className="no-print" data-testid={'inv3d-' + id} disabled={SOLO6 || (!escena && !inv3d)} title={SOLO6 ? 'No disponible en la versión PWA' : inv3d ? 'Crea el componente en INV3D como pieza paramétrica (con sus bocas para unirlo en un ensamblaje). Si INV3D está abierto en otra pestaña se inserta en el documento activo; si no, se abre.' : 'Crea el componente en INV3D como pieza (geometría de esta ficha). Si INV3D está abierto en otra pestaña se inserta en el documento activo; si no, se abre.'} onClick={() => void exportar()}>Exportar a INV3D</Button>
      <Button className="no-print" data-testid={'plano2d-' + id} disabled={SOLO6 || !escena} title={SOLO6 ? 'No disponible en la versión PWA' : "Descarga un PDF A4 con alzado, perfil, planta e isométrica acotados de este componente (generado desde el modelo 3D)."} onClick={() => void plano()}>Plano 2D (PDF)</Button>
      <select className="no-print" data-testid={'plano-fmt-' + id} aria-label="Formato del plano" title="Formato de hoja" value={fmtP} onChange={e => setFmtP(e.target.value as 'a4' | 'a3')} style={{ padding: '3px 4px' }}><option value="a4">A4</option><option value="a3">A3</option></select>
      <select className="no-print" data-testid={'plano-vistas-' + id} aria-label="Vistas del plano" title="Vistas incluidas en la hoja" value={vistasP} onChange={e => setVistasP(e.target.value as 'todas' | 'alzpl' | 'orto')} style={{ padding: '3px 4px' }}><option value="todas">4 vistas</option><option value="orto">Alzado, perfil y planta</option><option value="alzpl">Alzado y planta</option></select>
      <select className="no-print" data-testid={'modelo-' + id} aria-label="Exportar modelo 3D" title="Descarga el modelo 3D (mm→m, Y arriba) para otros programas" disabled={!escena} value="" onChange={e => { const f = e.target.value; e.target.value = ''; if (!escena || !f) return; const tit = titulo || datosFicha().tit; setEnv('Generando modelo…'); void (f === 'step' || f === 'stepm' ? import('../io/step').then(m => m.exportarStep(escena, tit, f === 'step' ? 'pieza' : 'montaje')) : import('../io/glb').then(m => (f === 'glb' ? m.exportarGlb : m.exportarObj)(escena, tit))).then(n => setEnv('Modelo guardado: ' + n)).catch(() => setEnv('No se pudo exportar el modelo')).finally(() => setTimeout(() => setEnv(''), 4500)); }} style={{ padding: '3px 4px' }}><option value="">Exportar 3D…</option><option value="glb">glTF binario (.glb)</option><option value="obj">Wavefront (.obj)</option><option value="step">STEP – pieza (.step)</option><option value="stepm">STEP – montaje por piezas (.step)</option></select>
      <Button className="no-print" data-testid={'dxf-' + id} disabled={!escena} title="Descarga un DXF (mm, escala 1:1) con alzado, perfil y planta, con capas VISIBLE, OCULTA, COTAS y TEXTO." onClick={() => void planoDxf()}>Plano DXF</Button>
      <Button className="no-print" data-testid={'addmontaje-' + id} disabled={!escena} title="Añade esta pieza al montaje 3D (apartado «Montaje 3D de fichas»), donde se alinea con otras por sus ejes." onClick={() => { if (!escena) return; const { tit } = datosFicha(); useMontaje.getState().add(tit, JSON.parse(JSON.stringify(escena))); setEnv(`Añadido al montaje (${useMontaje.getState().items.length})`); setTimeout(() => setEnv(''), 3500); }}>Añadir al montaje 3D</Button>
      {env && <span style={{ color: '#107c10', fontWeight: 600 }}>{env}</span>}
      {limitacionModelo(escena) && <span className="no-print" data-testid={'aprox-' + id} title={escena?.nota} style={{ border: '1px solid #8a6d00', background: '#fff3cd', color: '#5c4700', borderRadius: 10, padding: '1px 8px', fontSize: 12, fontWeight: 600 }}>{'Modelo aproximado'}</span>}
      </div>
      <Dialog open={abierto} onOpenChange={(_, d) => setAbierto(d.open)}>
        <DialogSurface style={movil ? { maxWidth: '100vw', width: '100vw', height: '100dvh', maxHeight: '100dvh', margin: 0, borderRadius: 0, padding: 8, boxSizing: 'border-box' } : { maxWidth: '92vw', width: 1000 }}>
          <DialogBody>
            <DialogTitle action={<Button appearance="subtle" aria-label="Cerrar" onClick={() => setAbierto(false)}>✕</Button>}>Vista 3D</DialogTitle>
            <DialogContent>
              {abierto && (esc
                ? <Suspense fallback={<div style={{ padding: 12 }}>Cargando vista 3D…</div>}><Visor3D escena={esc} alto={movil ? Math.max(280, window.innerHeight - 250) : 560} /></Suspense>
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

/** Figura con valores superpuestos: `vals` en % de la imagen (x, y; a = anclaje: l / r; in = dato manual, si no resultado) y `leg` como etiquetas arriba a la izquierda. */
export interface ValFig { x: number; y: number; t?: string | null | false; a?: 'l' | 'r'; ent?: boolean }
export const fotoVal = (src: string, alt: string, w = '48%', vals: ValFig[] = [], leg: (string | null | false | undefined)[] = []) => {
  const chip: React.CSSProperties = { border: '1px solid #222', borderRadius: 4, padding: '0 5px', fontSize: 13, fontWeight: 700, color: '#000', whiteSpace: 'nowrap', lineHeight: '19px' };
  const L = leg.filter(Boolean) as string[];
  return <div style={{ position: 'relative', flex: `0 1 ${w}`, minWidth: 0, maxWidth: '100%' }}>
    <img loading="lazy" decoding="async" src={`./img/${src}.png`} alt={alt} style={{ width: '100%', height: 'auto', display: 'block' }} />
    {vals.filter(v => v.t).map((v, i) => <span key={i} data-testid="fig-val" style={{ ...chip, position: 'absolute', left: `${v.x}%`, top: `${v.y}%`, transform: `translate(${v.a === 'r' ? '-100%' : v.a === 'l' ? '0' : '-50%'}, -50%)`, background: v.ent ? C.in : C.out }}>{v.t}</span>)}
    {L.length > 0 && <div style={{ position: 'absolute', left: 4, top: 4, display: 'flex', flexWrap: 'wrap', gap: 3, maxWidth: '96%' }}>{L.map((t, i) => <span key={i} data-testid="fig-val" style={{ ...chip, background: C.out }}>{t}</span>)}</div>}
  </div>;
};

export const cellT: React.CSSProperties = { border: '1px solid #c9ced3', padding: '4px 8px', fontSize: 14, background: '#fff', color: '#111' };

export const tablaMat = (cab0: string[], filas0: (string | number)[][]) => {
  // el código COPIC no se muestra: se descartan las columnas «COPIC» (y las cabeceras «… · COPIC» pasan a ser solo el nombre)
  const ocultas = cab0.map((h, i) => (/^COPIC$/.test(h) ? i : -1)).filter(i => i >= 0), cab1 = cab0.filter((_, i) => !ocultas.includes(i)), filas = filas0.map(f => f.filter((_, i) => !ocultas.includes(i)));
  const codigoPrimero = cab1.length > 1 && / · COPIC$/.test(cab1[0]), cab = codigoPrimero ? [`${cab1[0].replace(/ · COPIC$/, '')} · ${cab1[1]}`, ...cab1.slice(2)] : cab1;
  return (
  <tr><td colSpan={3} style={{ padding: 0 }}>
    <table style={{ borderCollapse: 'collapse', width: '100%' }}>
      <thead><tr>{cab.map(h => <th key={h} style={{ ...cellT, background: C.head, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
      <tbody>{filas.map((f, i) => <tr key={i}>{f.slice(codigoPrimero ? 1 : 0).map((c, j) => <td key={j} style={cellT}>{c}</td>)}</tr>)}</tbody>
    </table>
  </td></tr>
  );
};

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

// ---- Fichas que deben caber en una sola pantalla (sin scroll vertical) ----
const CSS_UNA = `@media screen{
table.una-cols{display:block;width:100%}
table.una-cols>thead,table.una-cols>thead>tr,table.una-cols>thead th{display:block;width:100%;box-sizing:border-box}
table.una-cols>tbody{display:flex;flex-flow:column wrap;align-content:flex-start;height:var(--una-h);column-gap:8px;--pw:calc(var(--una-h)*var(--pf,.66) + 16px)}
table.una-cols>tbody>tr{display:grid;grid-template-columns:minmax(0,1fr) 150px 50px;width:calc((100% - var(--pw) - 16px)/2);box-sizing:border-box}
table.una-cols>tbody>tr>td[colspan]{grid-column:1/-1}
table.una-cols>tbody>tr>td>input,table.una-cols>tbody>tr>td>select{width:130px!important}
table.una-cols>tbody>tr>td:nth-child(2){width:auto!important}
table.una-cols>tbody>tr>td:nth-child(3){width:auto!important}
table.una-cols>tbody>tr:has(img){grid-template-columns:minmax(0,1fr);width:var(--pw)}
table.una-cols.una-sin-img>tbody{--pw:-8px}
table.una-cols>tbody>tr[data-una-img]{height:calc(var(--una-h) - var(--una-top,0px));align-content:start}
table.una-cols>tbody>tr:has(img)>td>div{display:flex!important;flex-wrap:wrap}
table.una-cols>tbody>tr:has(img)>td>div>*{width:calc(100% / var(--pn,1) - 8px)!important;max-width:none!important;flex:none!important}
.m6-una>div{max-width:none!important}
table.una-sup{display:block;width:100%}
table.una-sup>thead,table.una-sup>thead>tr,table.una-sup>thead th{display:block;width:100%;box-sizing:border-box}
table.una-sup>tbody{display:block;column-count:2;column-gap:8px}
table.una-sup>tbody>tr{display:grid;grid-template-columns:minmax(0,1fr) var(--vc,150px) 50px;width:100%;box-sizing:border-box;break-inside:avoid}
table.una-sup>tbody>tr>td[colspan]{grid-column:1/-1}
table.una-sup>tbody>tr>td>input,table.una-sup>tbody>tr>td>select{width:130px!important}
table.una-sup>tbody>tr>td:nth-child(2),table.una-sup>tbody>tr>td:nth-child(3){width:auto!important}
table.una-sup>tbody>tr:has(img),table.una-sup>tbody>tr.una-ancho{column-span:all;grid-template-columns:minmax(0,1fr)}
table.una-sup>tbody>tr:has(img)>td>div{display:flex!important;justify-content:center}
table.una-sup>tbody>tr:has(img)>td>div>*{width:calc(100% * var(--sf,1) - 8px)!important;max-width:none!important;flex:none!important}
}
@media print{.m6-una>div{zoom:1!important}table.una-cols,table.una-sup{display:table}}`;
/** Ajusta la ficha al alto de la ventana: si no cabe en una columna la reparte en dos y, si aún no cabe, reduce el zoom (mínimo 0,55). */
export function UnaPagina({ activo, children, imgArriba = false, minZoom = 0.55, minSf = 0.4 }: { activo: boolean; children: React.ReactNode; /** imagen grande arriba y el resto de filas en dos columnas debajo, sin columna lateral */ imgArriba?: boolean; /** con imgArriba: zoom y ancho relativo de las imágenes por debajo de los cuales no se reduce más (si no cabe, aparece el scroll vertical) */ minZoom?: number; minSf?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!activo) return;
    const root = ref.current!; let raf = 0;
    const scroller = (() => { let p = root.parentElement; while (p) { const o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') return p; p = p.parentElement; } return document.documentElement; })();
    const fit = () => {
      const box = root.querySelector(':scope > div') as HTMLElement | null, tb = root.querySelector('table'), body = tb?.tBodies[0];
      if (!box || !tb || !body) return;
      tb.classList.remove('una-cols', 'una-sup'); box.style.zoom = '1'; body.style.removeProperty('--una-h'); body.style.removeProperty('--sf'); body.style.removeProperty('--vc');
      if (window.innerWidth < 1100) return;
      const top = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const avail = scroller.clientHeight - top - 10;
      if (box.getBoundingClientRect().height <= avail) return; // ya cabe
      if (imgArriba) { // imagen arriba (lo más grande posible) y filas en dos columnas debajo; si no cabe, se reduce el zoom
        tb.classList.add('una-sup'); let ok = false;
        for (let z = 1; z >= minZoom - 1e-9 && !ok; z = Math.round((z - 0.05) * 100) / 100) {
          box.style.zoom = String(z);
          for (const vc of ['150px', 'minmax(150px, 42%)']) { // columna de valores más ancha: los textos largos no se parten en muchas líneas
            body.style.setProperty('--vc', vc);
            for (let f = 1; f >= minSf - 1e-9 && !ok; f = Math.round((f - 0.05) * 100) / 100) { body.style.setProperty('--sf', String(f)); ok = box.getBoundingClientRect().height <= avail; }
            if (ok) break;
          }
        }
        if (!ok) { box.style.zoom = String(minZoom); body.style.setProperty('--sf', String(minSf)); body.style.setProperty('--vc', 'minmax(150px, 42%)'); }
        return;
      }
      tb.classList.add('una-cols'); body.style.setProperty('--una-h', 'auto');
      // la imagen ocupa por completo su columna: ningún campo del formulario queda debajo de ella
      body.querySelectorAll('[data-una-img]').forEach(e => e.removeAttribute('data-una-img')); body.style.removeProperty('--una-top');
      const imgTr = Array.from(body.rows).find(r => r.querySelector('img'));
      tb.classList.toggle('una-sin-img', !imgTr);
      if (imgTr) { imgTr.setAttribute('data-una-img', ''); let top = 0; for (const r of Array.from(body.rows)) { if (r === imgTr) break; top += r.getBoundingClientRect().height; } body.style.setProperty('--una-top', `${top}px`); }
      const extra = Math.max(0, box.getBoundingClientRect().height - body.getBoundingClientRect().height);
      const cabe = () => body.scrollWidth <= body.clientWidth + 2 && body.scrollHeight <= body.clientHeight + 2;
      let ok = false;
      for (let z = 1; z >= 0.55 && !ok; z = Math.round((z - 0.05) * 100) / 100) {
        box.style.zoom = String(z); body.style.setProperty('--una-h', `${Math.max(150, avail / z - extra)}px`);
        for (const [n, f0, f1] of [[1, 0.66, 0.35], [2, 1.0, 0.6]]) for (let f = f0; f >= f1 && !ok; f -= 0.06) { body.style.setProperty('--pn', String(n)); body.style.setProperty('--pf', String(f)); ok = cabe(); }
      }
    };
    const plan = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    const mo = new MutationObserver(plan); mo.observe(root, { childList: true, subtree: true, characterData: true });
    root.addEventListener('load', plan, true); window.addEventListener('resize', plan); plan();
    return () => { cancelAnimationFrame(raf); mo.disconnect(); root.removeEventListener('load', plan, true); window.removeEventListener('resize', plan); };
  }, [activo, imgArriba, minZoom, minSf]);
  return <div ref={ref} className={activo ? 'm6-una' : undefined}>{activo && <style>{CSS_UNA}</style>}{children}</div>;
}

// ---- Comprobación de la velocidad en el terminal (criterios de diseño 5.4.0.1) ----
/** Evalúa una velocidad (m/s) frente a un criterio: supera el máximo, por debajo del mínimo o cumple. */
export function evalVel(v: number | null, nombre: string, sinMin = false): string {
  const c = CRITERIOS_VEL.find(x => x.name === nombre);
  if (v == null || !c) return '';
  if (v > c.vMax + 1e-9) return `NO CUMPLE: supera ${c.vMax} m/s`;
  if (!sinMin && v < c.vMin - 1e-9) return `Por debajo del rango (${c.vMin} a ${c.vMax} m/s)`;
  return 'Cumple';
}
export const CRIT_DIF = 'Cerca de un difusor de aire', CRIT_EXT = 'Cerca de la boquilla de extracción', CRIT_VEN = 'Entrada/salida de ventiladores (área libre)';
const inpV: React.CSSProperties = { font: 'inherit', width: 110, textAlign: 'right', padding: '2px 4px' };
/** Filas de comprobación: criterio (desplegable) + resultado. Si se da `area` (m²) añade el caudal Q y calcula v; si se da `v`, usa esa velocidad. */
export function FilasVelTerminal({ k, def, area, v: vIn, etiqueta = 'conducto de conexión', sinMin = false }: { sinMin?: boolean; k: string; def: string; area?: number | null; v?: number | null; etiqueta?: string }) {
  const [crit, setCrit] = usePS(k + '.crit', def), [qs, setQ] = usePS(k + '.q', '');
  const q = parseNum(qs), v = vIn !== undefined ? vIn : (q != null && area ? q / 3600 / area : null);
  const c = CRITERIOS_VEL.find(x => x.name === crit) ?? CRITERIOS_VEL.find(x => x.name === def)!;
  const res = evalVel(v, c.name, sinMin);
  return (<>
    <Row label="Criterio de velocidad (5.4.0.1)" color={C.in} unit="m/s"><select value={c.name} onChange={e => setCrit(e.target.value)} style={{ ...inpV, width: 'auto', maxWidth: 360 }}>{CRITERIOS_VEL.map(x => <option key={x.name} value={x.name}>{x.name}</option>)}</select></Row>
    {vIn === undefined && <Row label="Q · caudal del terminal (opcional, para comprobar la velocidad)" color={C.in} unit="m³/h"><input value={qs} onChange={e => setQ(e.target.value)} inputMode="decimal" style={inpV} /></Row>}
    {vIn === undefined && <Row label={`v · velocidad en el ${etiqueta}`} color={C.mid} unit="m/s">{v == null ? '' : v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Row>}
    <Row label={`Comprobación v ≤ ${c.vMax} m/s${c.vMin > 0 ? ` (rango ${c.vMin} a ${c.vMax})` : ''}`} color={C.out} unit="" bold>{res}</Row>
  </>);
}
