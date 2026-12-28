import { useEffect, useMemo, useState } from 'react';
import { AYUDA_VISOR, type BloqueAyuda } from './ayudaVisor';
import { tr, useLang } from '../i18n';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const textoDe = (b: BloqueAyuda): string => b.t === 'p' || b.t === 'nota' ? tr(b.txt) : b.t === 'img' ? tr(b.pie) : b.t === 'pasos' || b.t === 'lista' ? b.items.map(x => tr(x)).join(' ') : [...b.cab, ...b.filas.flat()].map(x => tr(x)).join(' ');
/** Capturas por idioma: `ayuda/<idioma>/nombre.png`; si no existe, se usa la española (`onError` → `ES`). */
const IMG = (n: string, l: string = 'es') => l === 'es' ? `./ayuda/${n}` : `./ayuda/${l}/${n}`;
const alEs = (n: string) => (e: React.SyntheticEvent<HTMLImageElement>) => { const i = e.currentTarget, es = `./ayuda/${n}`; if (!i.src.endsWith(es.slice(1))) i.src = es; };

function Bloque({ b, ampliar }: { b: BloqueAyuda; ampliar: (src: string, pie: string) => void }) {
  if (b.t === 'p') return <p style={{ margin: '8px 0', lineHeight: 1.5 }}>{b.txt}</p>;
  if (b.t === 'nota') return <div style={{ margin: '8px 0', padding: '6px 10px', background: '#fffbeb', border: '1px solid #f59e0b', borderRadius: 4, fontSize: 13 }}>ℹ {b.txt}</div>;
  if (b.t === 'pasos') return <ol style={{ margin: '8px 0', paddingLeft: 22, lineHeight: 1.5 }}>{b.items.map((x, i) => <li key={i} style={{ margin: '3px 0' }}>{x}</li>)}</ol>;
  if (b.t === 'lista') return <ul style={{ margin: '8px 0', paddingLeft: 22, lineHeight: 1.5 }}>{b.items.map((x, i) => <li key={i} style={{ margin: '3px 0' }}>{x}</li>)}</ul>;
  if (b.t === 'tabla') return <table style={{ borderCollapse: 'collapse', margin: '8px 0', fontSize: 13 }}><thead><tr>{b.cab.map(c => <th key={c} style={{ border: '1px solid #cbd5e1', padding: '3px 10px', background: '#f1f5f9', textAlign: 'left' }}>{c}</th>)}</tr></thead><tbody>{b.filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={{ border: '1px solid #cbd5e1', padding: '3px 10px' }}>{c}</td>)}</tr>)}</tbody></table>;
  return <figure style={{ margin: '12px 0' }}><img data-testid="ayuda-img" loading="lazy" src={IMG(b.src, useLang.getState().lang)} onError={alEs(b.src)} alt={b.pie} onClick={() => ampliar(b.src, b.pie)} title="Clic para ampliar" style={{ maxWidth: '100%', border: '1px solid #cbd5e1', borderRadius: 4, cursor: 'zoom-in', background: '#fff' }} /><figcaption style={{ fontSize: 12.5, color: '#475569', marginTop: 3 }}>{b.pie}</figcaption></figure>;
}

/** Ayuda del visor 3D: índice, buscador y secciones con imágenes (traducida al idioma de la interfaz) */
export function AyudaVisor({ onClose }: { onClose: () => void }) {
  const [sel, setSel] = useState(AYUDA_VISOR[0].id), [q, setQ] = useState(''), [zoom, setZoom] = useState<{ src: string; pie: string } | null>(null);
  useEffect(() => { const kd = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.stopPropagation(); e.preventDefault(); if (zoom) setZoom(null); else onClose(); }; window.addEventListener('keydown', kd, true); return () => window.removeEventListener('keydown', kd, true); }, [zoom, onClose]);
  const lang = useLang(st => st.lang), nq = norm(q.trim());
  const visibles = useMemo(() => (nq ? AYUDA_VISOR.filter(s => norm(tr(s.titulo) + ' ' + s.bloques.map(textoDe).join(' ')).includes(nq)) : AYUDA_VISOR), [nq, lang]);
  const activa = nq ? null : AYUDA_VISOR.find(s => s.id === sel) ?? AYUDA_VISOR[0];
  const lista = activa ? [activa] : visibles;
  return <div data-testid="ayuda-visor" onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(15,23,42,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ width: 'min(1100px, 96vw)', height: 'min(86vh, 900px)', background: '#fff', color: '#0f172a', borderRadius: 8, boxShadow: '0 10px 40px rgba(0,0,0,.4)', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontSize: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderBottom: '1px solid #cbd5e1', background: '#f1f5f9' }}>
        <b style={{ fontSize: 16 }}>Ayuda · Visor 3D</b>
        <input data-testid="ayuda-buscar" autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar en la ayuda…" style={{ flex: 1, maxWidth: 360, fontSize: 13, padding: '4px 8px', border: '1px solid #94a3b8', borderRadius: 4 }} />
        {nq && <span style={{ fontSize: 12, color: '#475569' }}>{visibles.length} sección(es)</span>}
        <span style={{ flex: 1 }} /><button data-testid="ayuda-cerrar" onClick={onClose} title="Cerrar (Esc)" style={{ fontSize: 16, border: '1px solid #94a3b8', borderRadius: 4, background: '#fff', cursor: 'pointer', padding: '0 10px' }}>✕</button>
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <nav style={{ width: 250, flex: '0 0 250px', borderRight: '1px solid #cbd5e1', overflowY: 'auto', padding: 6 }}>
          {AYUDA_VISOR.map(s => { const hay = !nq || visibles.includes(s), on = !nq && s.id === sel; return <div key={s.id} data-testid={`ayuda-ind-${s.id}`} onClick={() => { setQ(''); setSel(s.id); }} style={{ padding: '5px 8px', borderRadius: 4, cursor: 'pointer', background: on ? '#2563eb' : undefined, color: on ? '#fff' : hay ? undefined : '#94a3b8', fontWeight: on ? 600 : 400 }}>{s.titulo}</div>; })}
        </nav>
        <div data-testid="ayuda-cuerpo" style={{ flex: 1, overflowY: 'auto', padding: '4px 18px 24px' }}>
          {!lista.length && <p>No hay resultados para «{q}».</p>}
          {lista.map(s => <section key={s.id}><h2 style={{ fontSize: 20, margin: '14px 0 4px', borderBottom: '2px solid #2563eb', paddingBottom: 3 }}>{s.titulo}</h2>{s.bloques.map((b, i) => <Bloque key={i} b={b} ampliar={(src, pie) => setZoom({ src, pie })} />)}</section>)}
        </div>
      </div>
    </div>
    {zoom && <div data-testid="ayuda-zoom" onClick={() => setZoom(null)} style={{ position: 'fixed', inset: 0, zIndex: 3100, background: 'rgba(15,23,42,.8)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out', padding: 16 }}>
      <img src={IMG(zoom.src, useLang.getState().lang)} onError={alEs(zoom.src)} alt={zoom.pie} style={{ maxWidth: '96vw', maxHeight: '88vh', background: '#fff', borderRadius: 4 }} /><div style={{ color: '#fff', marginTop: 8, fontSize: 13, maxWidth: '90vw', textAlign: 'center' }}>{zoom.pie}</div></div>}
  </div>;
}
