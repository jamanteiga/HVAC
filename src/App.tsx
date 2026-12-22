import { Suspense, useEffect, useState } from 'react';
import { FluentProvider, Tab, TabList, Text, Dropdown, Option, Button, Input } from '@fluentui/react-components';
import { Home24Regular, Home24Filled, DataBarVertical24Regular, DataBarVertical24Filled, Document24Regular, Document24Filled, Database24Regular, Database24Filled, Flash24Filled, Flash24Regular, Scales24Filled, Scales24Regular, bundleIcon } from '@fluentui/react-icons';
import { backupToFile, restoreFromFile, revisarImportacion } from './io/file';
import './history';
import { BarraSuperior } from './ui/BarraSuperior';
import { undo, redo } from './history';
import { useNav } from './nav';
const Module0 = lazyRetry(() => import('./ui/Module0').then(m => ({ default: m.Module0 })));
const Module1 = lazyRetry(() => import('./ui/Module1').then(m => ({ default: m.Module1 })));
const Module2 = lazyRetry(() => import('./ui/Module2').then(m => ({ default: m.Module2 })));
const Module3d = lazyRetry(() => import('./ui/Module3d').then(m => ({ default: m.Module3d })));
const Module3 = lazyRetry(() => import('./ui/Module3').then(m => ({ default: m.Module3 })));
const Module4 = lazyRetry(() => import('./ui/Module4').then(m => ({ default: m.Module4 })));
const Module5 = lazyRetry(() => import('./ui/Module5').then(m => ({ default: m.Module5 })));
import { SECCIONES, buscarSecciones } from './ui/seccionesM6';
import { numVista } from './ui/numVista';
import { lazyRetry } from './ui/lazyRetry';
const Module6 = lazyRetry(() => import('./ui/Module6').then(m => ({ default: m.Module6 })));
import { M7_SUBS } from './ui/m7subs';
const Module7 = lazyRetry(() => import('./ui/Module7').then(m => ({ default: m.Module7 })));
const Module8 = lazyRetry(() => import('./ui/Module8').then(m => ({ default: m.Module8 })));
const Module9 = lazyRetry(() => import('./ui/Module9').then(m => ({ default: m.Module9 })));
const Module10 = lazyRetry(() => import('./ui/Module10').then(m => ({ default: m.Module10 })));
import { CopiaAuto } from './ui/CopiaAuto';
import { useStore, useSave, hayCambiosSinArchivo } from './store';
import { PALETTES, ThemeId, applyPalette, fluentTheme, useUi } from './theme';
import { LANGS, Lang, tr, useLang } from './i18n';
import { Personalizar } from './ui/Personalizar';
import { Idioma } from './ui/Idioma';

const I1 = bundleIcon(Home24Filled, Home24Regular), I2 = bundleIcon(DataBarVertical24Filled, DataBarVertical24Regular), I3 = bundleIcon(Document24Filled, Document24Regular), I4 = bundleIcon(Database24Filled, Database24Regular), I5 = bundleIcon(Flash24Filled, Flash24Regular), I6 = bundleIcon(Scales24Filled, Scales24Regular);

const SOLO6 = import.meta.env.MODE === 'solo6'; // versión PWA de solo el apartado 6

export default function App() {
  useEffect(() => { // Mayús + ← / → : apartado anterior / siguiente (no actúa mientras se escribe en una casilla)
    const h = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      const el = e.target as HTMLElement | null; if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === 'ArrowLeft' ? useNav.getState().atras() : useNav.getState().adelante()) e.preventDefault();
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);
  const m = useNav(x => x.module), setM = useNav(x => x.setModule); const [open6, setOpen6] = useState(SOLO6); const [cerr, setCerr] = useState<string[]>([]); useEffect(() => { setCerr(c => (c.includes(m) ? c.filter(z => z !== m) : c)); }, [m]); const [q6, setQ6] = useState(''); const res6 = buscarSecciones(q6);
  useEffect(() => { if (SOLO6 && !m.startsWith('6')) setM('6'); }, [m, setM]);
  // PWA del apartado 6 en móvil: el menú es un panel que se abre con ☰ y se cierra al elegir una ficha.
  const [estrecho, setEstrecho] = useState(() => window.innerWidth < 800); const [navAbierto, setNavAbierto] = useState(false); const [barraMas, setBarraMas] = useState(false);
  useEffect(() => { const f = () => setEstrecho(window.innerWidth < 800); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  useEffect(() => { const sec = SECCIONES.find(x => x.num === m); if (m !== '6' && !sec?.conHijos) setNavAbierto(false); }, [m]);
  useEffect(() => { if (m.startsWith('6')) setOpen6(true); }, [m]); const d = useStore(s => s.project.design);
  const { theme, setTheme, custom } = useUi(); const { lang, setLang } = useLang(); const project = useStore(s => s.project); const setProject = useStore(s => s.setProject); const [bmsg, setBmsg] = useState<{ ok: boolean; t: string } | null>(null);
  const aviso = (ok: boolean, t: string) => { setBmsg({ ok, t }); setTimeout(() => setBmsg(null), 8000); };
  const [navW, setNavW] = useState<number>(() => { try { const v = Number(localStorage.getItem('hvac.navW')); return v >= 120 && v <= 420 ? v : 190; } catch { return 190; } });
  const arrastrarNav = (e: React.MouseEvent) => {
    e.preventDefault(); const x0 = e.clientX, w0 = navW; let w = w0;
    const mv = (ev: MouseEvent) => { w = Math.max(120, Math.min(420, w0 + ev.clientX - x0)); setNavW(w); };
    const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); document.body.style.cursor = ''; try { localStorage.setItem('hvac.navW', String(Math.round(w))); } catch { /* */ } };
    document.body.style.cursor = 'col-resize'; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  };
  useEffect(() => applyPalette(theme, custom), [theme, custom]);
  // Deshacer/rehacer global (no interfiere con el deshacer propio de los campos de texto) y aviso al cerrar con cambios sin copia en archivo.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const t = e.target as HTMLElement | null; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    };
    const bye = (e: BeforeUnloadEvent) => { if (hayCambiosSinArchivo()) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('keydown', key); window.addEventListener('beforeunload', bye);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('beforeunload', bye); };
  }, []);
  return (
    <FluentProvider theme={fluentTheme(theme, custom)} style={{ height: '100%', background: 'var(--bg)', color: 'var(--text)' }}>
      <div style={{ display: 'flex', height: '100%' }}>
        <nav className="no-print hvac-nav" style={{ width: estrecho ? 'min(85vw, 320px)' : navW, flex: `0 0 ${estrecho ? 0 : navW}px`, overflowX: 'hidden', overflowY: 'auto', padding: '14px 8px', display: estrecho && !navAbierto ? 'none' : 'flex', flexDirection: 'column', gap: 12, background: 'var(--nav)', borderRight: '1px solid var(--border)', ...(estrecho ? { position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 30, boxShadow: '4px 0 16px rgba(0,0,0,.3)' } : {}) }}><style>{`.hvac-nav [role=tab][aria-selected=true]{background:#0f6cbd !important;border-radius:6px}.hvac-nav [role=tab][aria-selected=true] *{color:#fff !important;fill:#fff !important}.hvac-nav [role=tab][aria-selected=true]::after{display:none !important}.hvac-nav [role=tab][aria-selected=true]:hover{background:#115ea3 !important}`}</style>
          <div style={{ padding: '4px 12px' }}><div style={{ fontSize: 20, fontWeight: 700, letterSpacing: .3 }}>HVAC</div><Text size={200} style={{ color: 'var(--subtle)' }}>Ventilación</Text></div>
          {open6 && <Input size="small" placeholder="Buscar componente (ej. PRA, 22C, brida)…" value={q6} onChange={(_, d) => setQ6(d.value)} contentAfter={q6 ? <span role="button" style={{ cursor: 'pointer' }} onClick={() => setQ6('')}>✕</span> : undefined} data-testid="buscar6" />}
          <TabList vertical selectedValue={m} onTabSelect={(_, x) => { const v = x.value as string; if (v.startsWith('6.') && SECCIONES.find(z => z.num === v)?.conHijos && m === v) { setCerr(c => (c.includes(v) ? c.filter(z => z !== v) : [...c, v])); return; } if (v === '7') { setOpen6(false); setM('7'); return; } if (v === '6') { if (m === '6') setOpen6(o => !o); else { setOpen6(true); setM('6'); } } else { if (!v.startsWith('6')) setOpen6(false); setM(v); } }} size="large">
            {!SOLO6 && <Tab value="0" icon={<I3 />}>0 · Datos importantes</Tab>}
            {!SOLO6 && <Tab value="1" icon={<I1 />}>1 · Datos de diseño</Tab>}
            {!SOLO6 && <Tab value="2" icon={<I2 />}>2 · Ductos 2D</Tab>}
            {!SOLO6 && <Tab value="D3" icon={<I2 />}>3 · Ductos 3D</Tab>}
            {!SOLO6 && <Tab value="3" icon={<I3 />}>4 · Reportes</Tab>}
            {!SOLO6 && <Tab value="4" icon={<I4 />}>5 · Proyectos</Tab>}
            {!SOLO6 && <Tab value="5" icon={<I5 />}>6 · Dimensionado rápido</Tab>}
            <Tab value="6" icon={<I6 />} style={m.startsWith('6') ? { fontWeight: 700 } : undefined}>7 · Componentes {open6 ? '▾' : '▸'}</Tab>
            {open6 && q6.trim() && (res6.length ? res6.map(x => <Tab key={'b' + x.sub} value={x.num} style={{ marginLeft: 20, justifyContent: 'flex-start', textAlign: 'left', fontSize: 13 }}>{`${numVista(x.num)} · ${x.titulo}`}</Tab>) : <Text size={200} style={{ color: 'var(--subtle)', marginLeft: 20 }}>Sin resultados</Text>)}
            {!q6.trim() && SECCIONES.map(x => open6 && (!x.padre || ((m === x.padre || m.startsWith(x.padre + '.')) && !cerr.includes(x.padre))) && <Tab key={x.sub} value={x.num} style={{ marginLeft: 20 + 28 * x.nivel, justifyContent: 'flex-start', textAlign: 'left', fontSize: x.nivel ? 13 : undefined }}>{`${numVista(x.num)} · ${x.titulo}`}{x.conHijos ? ((m === x.num || m.startsWith(x.num + '.')) && !cerr.includes(x.num) ? ' ▾' : ' ▸') : ''}</Tab>)}
            {!SOLO6 && <Tab value="7" icon={<I6 />} style={m.startsWith('7') ? { fontWeight: 700, justifyContent: 'flex-start', textAlign: 'left' } : { justifyContent: 'flex-start', textAlign: 'left' }}>8 · Penetración estructural {m.startsWith('7') ? '▾' : '▸'}</Tab>}
            {!SOLO6 && m.startsWith('7') && M7_SUBS.map(([k, n]) => <Tab key={k} value={k} style={{ marginLeft: 20, justifyContent: 'flex-start', textAlign: 'left', fontSize: 13 }}>{`${numVista(k)} · ${n}`}</Tab>)}
            {!SOLO6 && <Tab value="8" icon={<I6 />}>9 · Pesos de conductos</Tab>}
            {!SOLO6 && <Tab value="9" icon={<I6 />}>10 · Cálculos especiales</Tab>}
            {!SOLO6 && <Tab value="10" icon={<I3 />}>11 · Red de conductos (beta)</Tab>}
          </TabList>
          <div style={{ marginTop: 'auto', padding: '0 8px' }}>
            <Text size={200} style={{ color: 'var(--subtle)' }}>Visualización</Text>
            <Dropdown style={{ width: '100%', minWidth: 0 }} value={tr(PALETTES[theme].name, lang)} selectedOptions={[theme]} onOptionSelect={(_, o) => setTheme(o.optionValue as ThemeId)} data-testid="sel-tema">
              {(Object.keys(PALETTES) as ThemeId[]).map(k => <Option key={k} value={k}>{PALETTES[k].name}</Option>)}
            </Dropdown>
            <Personalizar />
          </div>
        </nav>
        {estrecho && navAbierto && <div onClick={() => setNavAbierto(false)} style={{ position: 'fixed', inset: 0, zIndex: 20, background: 'rgba(0,0,0,.25)' }} />}
        {!estrecho && <div onMouseDown={arrastrarNav} onDoubleClick={() => { setNavW(190); try { localStorage.removeItem('hvac.navW'); } catch { /* */ } }} title="Arrastra para cambiar el ancho del menú (doble clic: ancho original)" style={{ flex: '0 0 6px', cursor: 'col-resize', marginLeft: -3, zIndex: 5 }} />}
        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', padding: 16, gap: 10 }}>
          <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {estrecho && <Button size="small" appearance="primary" aria-label="Menú" onClick={() => setNavAbierto(true)}>☰ Menú</Button>}
            <Text weight="semibold" size={500}>{d.nombre || 'Proyecto sin nombre'}</Text>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', maxWidth: '100%', minWidth: 0 }}>
              <BarraSuperior />
              {bmsg && <Text size={200} style={{ color: bmsg.ok ? 'var(--subtle)' : 'var(--err)' }}>{bmsg.t}</Text>}
              {estrecho && <Button size="small" aria-label="Más opciones" data-testid="barra-mas" onClick={() => setBarraMas(v => !v)}>{barraMas ? '✕' : '⋯'}</Button>}
              {(!estrecho || barraMas) && <>
              {!SOLO6 && <Button size="small" appearance="primary" title="Guarda en un .json todo lo de los módulos 0 a 9 (no incluye el módulo 10)" onClick={async () => { try { const n = await backupToFile(project); if (n) aviso(true, tr(`Backup guardado: ${n}`)); } catch (e: any) { aviso(false, e.message || String(e)); } }}>Backup (.json)</Button>}
              {!SOLO6 && <CopiaAuto />}{!SOLO6 && <Button size="small" title="Restaura un backup .json: sustituye todos los datos actuales" onClick={async () => { try { const r = await restoreFromFile(); if (!r) return; if (!(await revisarImportacion(r, useStore.getState().project, true))) return; setProject(r.project); useSave.getState().markFile(r.project); aviso(true, tr(`Restaurado: ${r.name}`)); } catch (e: any) { aviso(false, e.message || String(e)); } }}>Restaurar backup</Button>}
              <Idioma />
              </>}
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 0 }}><Suspense fallback={<div style={{ padding: 16, color: 'var(--subtle)' }}>Cargando…</div>}>{m === '0' && <Module0 />}{m === '1' && <Module1 />}{m === '2' && <Module2 />}{m === 'D3' && <Module3d />}{m === '3' && <Module3 />}{m === '4' && <Module4 />}{m === '5' && <Module5 />}{m.startsWith('6') && <Module6 sub={m === '6' ? 'portada' : (SECCIONES.find(x => x.num === m)?.sub ?? 'bridas')} ir={n => { setOpen6(true); setM(n); }} />}{m.startsWith('7') && <Module7 sub={m} />}{m === '8' && <Module8 />}{m === '9' && <Module9 />}{m === '10' && <Module10 />}</Suspense></div>
        </main>
      </div>
    </FluentProvider>
  );
}
