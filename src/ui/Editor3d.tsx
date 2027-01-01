import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useStore, newDuct } from '../store';
import { chaflan45 } from '../engine/ruta3d';
import { riteMin, AJUSTES3D, esSoloCodo, perfil3d } from '../engine/ductos3d';
import { bomSpools, bomExcel, bomFilas, BOM_CAB, colisiones3d, auditar3d, informePdf, redParaInv3d, perdidaExcel } from './informes3d';
import { normalizarDuctos } from '../engine/ducts';
import { sigueAncla } from '../engine/dibujoObst3d';
import { BarraRed3d, redNuevo, redCerrar, redGuardar } from './BarraRed3d';
import { bloqueActual } from '../io/redDuctos3d';
import { comprobarLinea } from '../engine/comprobar3d';
import { planLongComp, integridad3d, vecinosLongComp } from '../engine/longComp3d';
import { interferencias3d } from '../engine/interferencias3d';
import { VentanaInterferencias } from './Interferencias3d';
import { VentanaGiroPivote } from './GiroPivote3d';
import { BarraObst3d } from './BarraObst3d';
import { VentanaToma } from './TomaLateral3d';
import { Ico3d, IcoPieza } from './iconos3d';
import { Ductos3dPanel, FONDO0 } from './Ductos3dPanel';
import type { Api3d, ColorPor, ModoVis, FiltroSel, Fondo3d } from './Ductos3dPanel';
import { PRESETS } from './geo3d';
import { conectar, autoconectar, alEnchufar, hayWebHID } from './spacemouse';
import type { Conexion } from './spacemouse';
import type { Preset } from './geo3d';
import { ClipBar3d } from './ClipBar3d';
import { crearOps } from './opsDuctos';
import { DIRS, AIRES, infoAire, nomenclatura, nombreServicio, layout3d, dirPorDefecto, validar, raizDe, giroRama, vectorAE, aeDeVector, comoEje, ejeCercano } from '../engine/ductos3d';
import { ejesArrastre, longHasta, planUnir } from '../engine/ductos3dEdit';
import { catalogoComp, filtraComp, motivoNoInsertar, diamDeFila } from '../engine/ductos3dComp';
import { tipoBaseDeFila } from '../engine/componentesLinea';
import { TIPOS } from '../engine/compat';
import { FichasDialog } from './FichasDialog';
import type { CompItem } from '../engine/ductos3dComp';
import { calcDuct } from '../engine/ducts';
import { calcularSpoolsLim, JUNTA_MM } from '../engine/spools3d';
import { rutasOrtogonales } from '../engine/ruta3d';
import type { Tramo3d } from '../engine/ductos3d';
import { piezas3d } from '../engine/ductos3dPiezas';
import { opcionesNodo, ejesGiro, textoGiro, textoSentido, arbolRueda } from '../engine/ductos3dNodo';
import type { AccionRueda } from '../engine/ductos3dNodo';
import { RuedaNodo } from './RuedaNodo';
import { ESPIRO_DIAMETROS, espesorEspiro, espiroSup, espiroSerie, PEN_THK } from '../engine/components';
import { unionesBridadas, tornilleriaDe, materialUnion } from '../engine/bridas3d';
import { Calculo3dPanel, type DatosFila } from './Calculo3dPanel';
import { VentanaObstaculos, VentanaRuta, VentanaHolgura } from './RutaAuto3d';
const AyudaVisor = lazy(() => import('./AyudaVisor').then(m => ({ default: m.AyudaVisor })));
import { holguras, type Obstaculo3d, type V3 as V3o } from '../engine/obstaculos3d';
import { resumenRed, distanciasMinimas } from '../engine/resumenRed3d';
import { perdidaRed, desglosePerdida, tablaPerdida, filaPerdidaXls, CAB_PERDIDA } from '../engine/perdida3d';
import { faltaAcceso, pendientes } from '../engine/mantenimientoPendiente3d';
import { Mas3dPanel, guardaRed3d, useLocal, type MedidaG } from './Mas3dPanel';
import { COLOR_FAB } from '../engine/mejoras3d';
import { aIfc, aStep, puntosDeArchivo, distARef } from '../io/stepIfc';
import { SECCIONES, buscarSecciones } from './seccionesM6';
import { evalExpr } from '../engine/expr';
import { SNAPS_TODOS, SNAP_NOMBRE, posicionSobreEje, type GeoRes, type SnapTipo } from '../engine/snap3d';
import { infoPieza, planMoverPieza, type PiezaSel, type RefPieza } from '../engine/moverPieza3d';
import { CLIP0, axOfPlane, manualMpos, planosRecorte } from '../engine/clip3d';
import type { ClipTool } from '../engine/clip3d';
import { esCirc, descendientes, moverRama, dhDeLinea } from '../engine/ducts';
import type { ModoMover } from '../engine/ducts';
import { DuctDialog } from './DuctDialog';
import { PaletaComp3d } from './PaletaComp3d';
import { guardarEstructura3d, alRecibirInsertar3d } from './sync3d';
import { fondoRej, ductoDeRejilla, type CfgRejilla } from '../engine/rejImp';
import { comprobacionesExtra, cambiosTrasBorrarSalida, anguloEntre, distanciaMin, planAlinear, planDistribuir, planGiroLibre, parcheProps, segsRama, type Eje3, type CampoProp } from '../engine/edicion3d';
import { estadoFicha, itemsDeFicha, itemGenerico, arbolFichas, nivelComponentes } from './fichas3d';
interface PropioComp { sub?: string; id: string; nombre: string; kind: string; familia: string; ficha: string; copic?: string; masa?: number | null; largo: number }
import type { NodoFicha } from './fichas3d';
import type { DuctRow, Dir3, TipoAire } from '../engine/types';

const C = 'ducts3d' as const, VACIO: DuctRow[] = [];
const NOM_PIEZA: Record<string, string> = { brIni: 'Brida / contrabrida del inicio', junta: 'Junta', tor: 'Tornillería de la unión', brFin: 'Brida del final', tor1: 'Tornillería (inicio)', tor2: 'Tornillería (final)' };
const NOM_PEN: Record<string, string> = { tor1: 'Tornillería (inicio)', tor2: 'Tornillería (final)', anillo: 'Anillo de la penetración', br1: 'Brida del anillo (inicio)', ju1: 'Junta (inicio)', bd1: 'Brida del ducto (inicio)', br2: 'Brida del anillo (final)', ju2: 'Junta (final)', bd2: 'Brida del ducto (final)' };
const ORDEN_PEN = ['bd1', 'ju1', 'br1', 'tor1', 'anillo', 'tor2', 'br2', 'ju2', 'bd2'];
const recC = (): string[] => { try { const v = JSON.parse(localStorage.getItem('hvac.d3.compRec') ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; } };
const guardaRec = (c: string) => { try { localStorage.setItem('hvac.d3.compRec', JSON.stringify([c, ...recC().filter(x => x !== c)].slice(0, 8))); } catch { /* sin almacenamiento */ } };
const SelEsp = ({ valor, onCambia, tid, estilo, aislado }: { valor: string; onCambia: (v: string) => void; tid: string; estilo?: React.CSSProperties; aislado?: boolean | null }) => <select data-testid={tid} value={espiroSerie(aislado).includes(Number(valor)) ? valor : ''} onChange={e => onCambia(e.target.value)} style={estilo}>{!espiroSerie(aislado).includes(Number(valor)) && <option value="">—</option>}{espiroSerie(aislado).map(d => <option key={d} value={d}>{`Ø${d} · e=${espesorEspiro(d)} mm`}</option>)}</select>;
const FORMAS: NonNullable<DuctRow['forma']>[] = ['Circular', 'Circular-espiro', 'Rectangular', 'Oval'];
/** Órdenes del visor con su atajo por defecto (formato «Ctrl+Alt+Shift+tecla», tecla en minúscula) */
/** Órdenes adicionales que solo salen en el buscador (Ctrl+K) */
export const EXTRA: [string, string, string][] = [['ayuda', 'Ayuda del visor 3D (manual con imágenes)', ''], ['ajuste', 'Ajustar extremos del tramo (1 / 2, + / −)', ''], ['spools', 'Spools: lista, bridas e isométrico', ''], ['mas', 'Más: uniones, codos, producción, revisiones, vistas, exportar', ''], ['vista', 'Vista: fondo, material, explosionada…', ''], ['avisos', 'Avisos', ''], ['captura', 'Captura / animación', ''], ['historial', 'Historial', ''], ['explosion', 'Vista explosionada de spools (activar/desactivar)', ''], ['bom', 'Lista de materiales por spool', ''], ['revision', 'Revisión: colisiones, datos que faltan, informe PDF', ''], ['lote', 'Edición en lote de los tramos seleccionados', ''], ['rama', 'Rama: derivación en el tubo, Ø, tipo, aislamiento RITE', ''], ['ruta', 'Ruta automática desde el final del tramo', '']];
export const ORDENES: [string, string, string][] = [
  ['ramal', 'Ramal', 'r'], ['cont', 'Continuación', 'c'], ['bif', 'Bifurcación', 'b'], ['trif', 'Trifurcación', 't'], ['principal', 'Línea principal', 'p'], ['repetir', 'Repetir tramo', 'e'], ['copiar', 'Copiar rama', 'Ctrl+c'], ['pegar', 'Pegar rama', 'Ctrl+v'],
  ['editar', 'Editar tramo', 'Enter'], ['invertir', 'Invertir flecha del aire', 'i'], ['eliminar', 'Eliminar tramo', 'Delete'], ['dibujar', 'Dibujar ramal', 'd'], ['angulo', 'Ángulo: ortogonal / libre', 'l'], ['partir', 'Partir tramo', 'x'], ['comp', 'Añadir componente al final del tramo', 'k'], ['unir', 'Unir tramos', 'u'], ['recortar', 'Recortar / extender hasta otro tramo', 'q'], ['arrastrar', 'Arrastrar tramo', 'w'], ['medir', 'Medir', 'm'], ['mover', 'Mover / girar rama', 'g'],
  ['encajar', 'Ajustar', 'Home'], ['planta', 'Vista en planta', '1'], ['alzado', 'Vista de alzado', '2'], ['perfil', 'Vista de perfil', '3'], ['iso', 'Vista isométrica', '4'], ['zoomsel', 'Zoom selección', 'f'], ['zoom', 'Zoom (T todo · V ventana · F selección)', 'z'], ['normal', 'Normal a', 'n'], ['vant', 'Vista anterior', 'Alt+ArrowLeft'], ['vsig', 'Vista siguiente', 'Alt+ArrowRight'],
  ['geoPunto', 'Seleccionar punto (osnap: extremo, medio, centro, cuadrante)', 'Shift+p'], ['geoVertice', 'Seleccionar vértice', 'Shift+v'], ['geoArista', 'Seleccionar arista', 'Shift+g'], ['geoCara', 'Seleccionar cara', 'Shift+f'], ['obstaculos', 'Obstáculos (estructura, cenefa, tuberías…)', 'Shift+o'], ['trazadoAuto', 'Trazado automático de ductos', 'Shift+t'], ['holgura50', 'Revisión de holgura de 50 mm', 'Shift+h'], ['tomaLateral', 'Toma lateral (ramal a 30/45/60/90° desde una cara)', 'Shift+l'], ['girarPivote', 'Girar ducto sobre un punto', 'Shift+r'], ['interferencias', 'Interferencias', 'Shift+i'], ['dibujarObst', 'Dibujar obstáculos (estructura, tuberías, bandejas…)', 'Shift+b'], ['moverPieza', 'Mover pieza (componente o brida) a lo largo de la línea', 'Shift+m'],
  ['nota', 'Añadir nota de revisión', 'o'], ['notas', 'Lista de notas', ''], ['matriz', 'Matriz / simetría', ''],
  ['nuevoRed', 'Nuevo (red de ductos)', 'Ctrl+n'], ['cerrarRed', 'Cerrar (red de ductos)', ''], ['guardarRed', 'Guardar (red de ductos)', 'Ctrl+g'],
  ['arbol', 'Mostrar / ocultar árbol', 'a'], ['deshacer', 'Deshacer', 'Ctrl+z'], ['rehacer', 'Rehacer', 'Ctrl+y'], ['cancelar', 'Cancelar / quitar selección', 'Escape'],
];
const ATAJOS0: Record<string, string> = Object.fromEntries(ORDENES.map(([id, , k]) => [id, k]));
const teclaDe = (e: KeyboardEvent) => { if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return ''; return [e.ctrlKey || e.metaKey ? 'Ctrl' : '', e.altKey ? 'Alt' : '', e.shiftKey ? 'Shift' : '', e.key.length === 1 ? e.key.toLowerCase() : e.key].filter(Boolean).join('+'); };
const NOMBRES: Record<string, string> = { Enter: 'Intro', Delete: 'Supr', Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ' ': 'Espacio', Backspace: 'Retroceso' };
const nombreTecla = (k: string) => k ? k.split('+').map(x => NOMBRES[x] ?? (x.length === 1 ? x.toUpperCase() : x)).join('+') : '—';
const num = (t: string) => { const n = Number(t.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const fmtQ = (q: number) => String(Math.round(q * 100) / 100);

// Controles nativos del sistema operativo (aspecto y colores del sistema)
type BProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { appearance?: string; size?: string; [k: string]: unknown };
function Button({ appearance, size, children, style, icon, ...r }: BProps & { icon?: React.ReactNode }) {
  return <button type="button" {...r} style={{ padding: size === 'small' ? '2px 8px' : '4px 14px', font: 'inherit', fontSize: 12, ...(icon ? { display: 'inline-flex', alignItems: 'center', gap: 5 } : {}), ...(appearance === 'primary' ? { background: 'Highlight', color: 'HighlightText' } : {}), ...style }}>{icon}{children}</button>;
}
const Subtitle2 = ({ children }: { children: React.ReactNode }) => <div style={{ fontWeight: 700, fontSize: 15 }}>{children}</div>;
const Text = ({ children, size, style }: { children: React.ReactNode; size?: number; style?: React.CSSProperties }) => <span style={{ fontSize: size === 100 ? 11 : size === 200 ? 12 : 13, ...style }}>{children}</span>;

/** Coloca un menú contextual sin que se corte: si no cabe por abajo (o por la derecha) se abre hacia arriba (o hacia la izquierda) del puntero; si tampoco cabe, se pega al borde. */
function ajustaMenu(el: HTMLElement | null, mx: number, my: number) {
  if (!el) return; const h = el.offsetHeight, w = el.offsetWidth, H = window.innerHeight, W = window.innerWidth, m = 4;
  const y = my + h <= H - m ? my : my - h >= m ? my - h : Math.max(m, H - h - m), x = mx + w <= W - m ? mx : mx - w >= m ? mx - w : Math.max(m, W - w - m);
  el.style.top = `${y}px`; el.style.left = `${x}px`; el.style.maxHeight = `${H - 2 * m}px`; el.style.overflowY = 'auto';
}
/** Estilo del árbol de estructura: mismo fondo que el visor (color, degradado o foto) y texto claro u oscuro según su luminosidad. */
function estiloFondoArbol(f: Fondo3d): React.CSSProperties {
  const lum = (h: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); if (!m) return 1; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const L = f.c2 ? (lum(f.c1) + lum(f.c2)) / 2 : lum(f.c1), oscuro = L < 0.5, st: React.CSSProperties = { color: oscuro ? '#fff' : '#111', textShadow: 'none' };
  if (f.img) { st.backgroundImage = `url(${f.img})`; st.backgroundSize = f.ajuste === 'estirar' ? '100% 100%' : f.ajuste === 'ajustar' ? 'contain' : 'cover'; st.backgroundPosition = 'center'; st.backgroundColor = f.c1; return st; }
  st.background = !f.c2 ? f.c1 : f.dir === 'rad' ? `radial-gradient(${f.c1}, ${f.c2})` : f.dir === 'h' ? `linear-gradient(to right, ${f.c1}, ${f.c2})` : `linear-gradient(${f.c1}, ${f.c2})`;
  return st;
}
/** Ventana emergente movible (sin fondo oscuro): se arrastra por la barra de título y se cierra con Aceptar. */
const pilaFlot: symbol[] = [];
/** Ventanas que se recuerdan abiertas entre sesiones (las modales o que dependen de una selección no). */
const VENT_PERS = ['vista', 'avisos', 'spools', 'notas', 'mas', 'calc', 'marcas', 'angulos', 'alinear', 'pincel', 'variantes', 'selec', 'geo', 'movpz', 'obst', 'ruta', 'holg', 'toma', 'barraObst', 'girarPiv', 'interf', 'raton', 'atajos', 'bom', 'revision', 'compLinea'];
const autorNota = () => { try { return localStorage.getItem('hvac.d3.autor') || ''; } catch { return ''; } };
interface Variante { id: string; nombre: string; fecha: string; filas: DuctRow[] }
const leeVariantes = (): Variante[] => { try { return JSON.parse(localStorage.getItem('hvac.d3.variantes') || '[]'); } catch { return []; } };
const guardaVariantes = (v: Variante[]) => { try { localStorage.setItem('hvac.d3.variantes', JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
function Flotante({ id, titulo, x, y, ancho = 320, onClose, children, extra }: { id: string; titulo: string; x: number; y: number; ancho?: number; onClose: () => void; children: React.ReactNode; extra?: React.ReactNode }) {
  const [pos, setPosS] = useState(() => { try { const g = JSON.parse(localStorage.getItem('hvac.d3.vpos') || '{}')[id]; if (g && typeof g.x === 'number') return { x: Math.max(0, Math.min(g.x, window.innerWidth - 120)), y: Math.max(0, Math.min(g.y, window.innerHeight - 40)) }; } catch { /* sin guardado */ } return { x: Math.max(0, Math.min(x, window.innerWidth - ancho - 8)), y }; }), setPos = (p: { x: number; y: number }) => { setPosS(p); try { const o = JSON.parse(localStorage.getItem('hvac.d3.vpos') || '{}'); o[id] = p; localStorage.setItem('hvac.d3.vpos', JSON.stringify(o)); } catch { /* sin almacenamiento */ } }, ref = useRef<HTMLDivElement>(null), cierra = useRef(onClose); cierra.current = onClose;
  useEffect(() => { // Escape cierra la ventana flotante más reciente (como Aceptar)
    const me = Symbol(id); pilaFlot.push(me);
    const kd = (e: KeyboardEvent) => { if (e.key !== 'Escape' || pilaFlot[pilaFlot.length - 1] !== me || (e.target as HTMLElement | null)?.closest?.('[data-noesc]')) return; e.stopPropagation(); e.preventDefault(); cierra.current(); };
    window.addEventListener('keydown', kd, true);
    return () => { window.removeEventListener('keydown', kd, true); const i = pilaFlot.indexOf(me); if (i >= 0) pilaFlot.splice(i, 1); };
  }, [id]);
  const arrastrar = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return; const el = e.currentTarget; el.setPointerCapture(e.pointerId); const dx = e.clientX - pos.x, dy = e.clientY - pos.y;
    const mv = (ev: PointerEvent) => setPos({ x: Math.min(Math.max(ev.clientX - dx, 0), window.innerWidth - 120), y: Math.min(Math.max(ev.clientY - dy, 0), window.innerHeight - 40) });
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  };
  return <div ref={ref} data-testid={id} onPointerDown={e => e.stopPropagation()} style={{ position: 'fixed', left: pos.x, top: pos.y, width: ancho, maxHeight: `calc(100vh - ${pos.y}px - 10px)`, display: 'flex', flexDirection: 'column', zIndex: 1200, background: 'Canvas', color: 'CanvasText', border: '1px solid GrayText', borderRadius: 4, boxShadow: '0 6px 22px rgba(0,0,0,.4)', fontSize: 12 }}>
    <div data-testid={`${id}-barra`} onPointerDown={arrastrar} title="Arrastra para mover la ventana" style={{ cursor: 'move', padding: '5px 10px', fontWeight: 700, background: 'ButtonFace', color: 'ButtonText', borderBottom: '1px solid GrayText', borderRadius: '4px 4px 0 0', userSelect: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><span>{titulo}</span><button type="button" data-testid={`${id}-x`} title="Cerrar (Esc)" onClick={onClose} style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: 14, lineHeight: 1 }}>✕</button></div>
    <div style={{ padding: '6px 10px', overflow: 'auto', flex: 1 }}>{children}</div>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, padding: '6px 10px', borderTop: '1px solid GrayText' }}>{extra}<Button size="small" data-testid={`${id}-ok`} appearance="primary" onClick={onClose} icon={<Ico3d id="ok" size={16} />}>Aceptar</Button></div>
  </div>;
}
/** Barra personalizada (estilo AutoCAD): botones de la barra de herramientas reunidos en una ventanita movible. Clic derecho en un botón lo quita. */
function BarraPers({ b, reg, onMove, onDel, onQuita, onSuelta }: { b: { id: string; nombre: string; x: number; y: number; cmds: string[] }; reg: Record<string, { txt: string; tip: string; fn: () => void; dis: boolean }>; onMove: (x: number, y: number) => void; onDel: () => void; onQuita: (c: string) => void; onSuelta: (c: string) => void }) {
  const arrastrar = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return; const el = e.currentTarget; el.setPointerCapture(e.pointerId); const dx = e.clientX - b.x, dy = e.clientY - b.y;
    const mv = (ev: PointerEvent) => onMove(Math.min(Math.max(ev.clientX - dx, 0), window.innerWidth - 80), Math.min(Math.max(ev.clientY - dy, 0), window.innerHeight - 30));
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  };
  return <div data-testid={`bp-${b.id}`} onPointerDown={e => e.stopPropagation()} onDragOver={e => { if (e.dataTransfer.types.includes('text/hvac-cmd')) { e.preventDefault(); e.stopPropagation(); } }} onDrop={e => { const c = e.dataTransfer.getData('text/hvac-cmd'); if (c) { e.preventDefault(); e.stopPropagation(); onSuelta(c); } }}
    style={{ position: 'fixed', left: b.x, top: b.y, zIndex: 1150, maxWidth: 420, background: 'Canvas', color: 'CanvasText', border: '1px solid GrayText', borderRadius: 5, boxShadow: '0 4px 14px rgba(0,0,0,.3)' }}>
    <div onPointerDown={arrastrar} title="Arrastra para mover la barra" style={{ cursor: 'move', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 6px', fontSize: 11, background: 'ButtonFace', color: 'ButtonText', borderBottom: '1px solid GrayText', borderRadius: '4px 4px 0 0', userSelect: 'none' }}>{b.nombre}<button type="button" data-testid={`bp-${b.id}-x`} title="Cerrar la barra (se vuelve a mostrar con «Mostrar barras» en la barra de herramientas)" onClick={onDel} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit' }}>✕</button></div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, padding: 4 }}>{b.cmds.map(c => { const r = reg[c]; return r ? <Button key={c} size="small" data-testid={`bp-btn-${c}`} icon={<Ico3d id={c} size={16} />} disabled={r.dis} title={`${r.tip} · clic derecho: quitar de la barra`} onClick={r.fn} onContextMenu={(e: React.MouseEvent) => { e.preventDefault(); onQuita(c); }} style={{ minWidth: 0, padding: '3px 8px', fontSize: 12 }}>{r.txt}</Button> : null; })}</div>
  </div>;
}
const fila: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }, lab: React.CSSProperties = { width: 104, flexShrink: 0 };

/** Pregunta el sentido (y, si es principal, el punto de origen XYZ) al crear un nodo en Ductos 3D. */
export function DialogoDir3d({ r, principal, dirIni, xyzIni, onOk, onSaltar, titulo, vIni, vPadre }: { /** sentido del tramo del que cuelga el ramal: sus dos sentidos (en su misma línea) no se ofrecen */ vPadre?: readonly number[] | null; /** sentido libre de partida: se conserva si no se cambia el sentido */ vIni?: [number, number, number] | null; titulo?: string; r: DuctRow; principal: boolean; dirIni: Dir3; xyzIni: [number, number, number]; onOk: (p: Partial<DuctRow>) => void; onSaltar: () => void }) {
  const [dir, setDir] = useState<Dir3>(() => { const ok = vPadre ? ejesGiro(vPadre).map(e => e.d) : null; return !ok || ok.includes(dirIni) ? dirIni : ok[0] ?? dirIni; }); const [xyz, setXyz] = useState(xyzIni.map(String)); const [lon, setLon] = useState(String(r.longitud ?? 1000));
  const n0 = (t: string) => { const n = num(t); return Number.isFinite(n) ? n : 0; };
  // Tipo de conducto y medidas (solo en una línea principal nueva); el espirotubo se elige de su lista de diámetros, con su espesor
  const [forma, setForma] = useState<NonNullable<DuctRow['forma']>>(r.forma ?? 'Circular'), [dm, setDm] = useState(String(r.fDiam ?? 200)), [an, setAn] = useState(String(r.fAncho ?? 300)), [al, setAl] = useState(String(r.fAlto ?? 200)), [esp, setEsp] = useState(String(r.espesor3d ?? 1)), [aireF, setAireF] = useState<TipoAire>(r.aire ?? 'impulsion');
  const circF = forma === 'Circular' || forma === 'Circular-espiro', espiroF = forma === 'Circular-espiro', dmEsp = ESPIRO_DIAMETROS.includes(n0(dm)) ? n0(dm) : ESPIRO_DIAMETROS[0];
  const medidas = (): Partial<DuctRow> => !principal ? {} : { forma, aire: aireF, ...(circF ? { fDiam: espiroF ? dmEsp : n0(dm) > 0 ? n0(dm) : 200 } : { fAncho: n0(an) > 0 ? n0(an) : 300, fAlto: n0(al) > 0 ? n0(al) : 200 }), ...(espiroF ? {} : { espesor3d: n0(esp) > 0 ? n0(esp) : 1 }) };
  const ok = () => onOk({ dir, ...(dir === dirIni ? (vIni ? { dirV: vIni } : {}) : { dirV: null }), longitud: n0(lon) > 0 ? n0(lon) : 1000, ...(principal ? { x0: n0(xyz[0]), y0: n0(xyz[1]), z0: n0(xyz[2]) } : {}), ...medidas() });
  const inp: React.CSSProperties = { width: 90, padding: '3px 6px', fontSize: 13 };
  return <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} data-testid="dlg-dir3d"
    onKeyDown={e => { if (e.key === 'Escape') onSaltar(); else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') ok(); }}>
    <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 10, padding: 16, width: 460, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>{titulo ?? (principal ? 'Nueva línea principal' : r.continuaDe ? 'Nueva continuación' : 'Nuevo ramal')} {r.codigo}</Subtitle2>
      {principal && <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>Punto de origen (mm)</b>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>{['X', 'Y', 'Z'].map((n, i) => <label key={n} style={{ fontSize: 13 }}>{n} <input inputMode="decimal" data-testid={`d3-${n}`} style={inp} value={xyz[i]} onChange={e => setXyz(o => o.map((v, k) => (k === i ? e.target.value : v)))} /></label>)}</div></div>}
      {principal && <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>Tipo de aire</b>
        <div style={{ marginTop: 4 }}><select data-testid="d3-aire" value={aireF} onChange={e => setAireF(e.target.value as TipoAire)} style={{ fontSize: 13, padding: '3px 4px', fontWeight: 700, color: '#' + infoAire(aireF).color.toString(16).padStart(6, '0') }}>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></div></div>}
      {principal && <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>Tipo de conducto y medidas</b>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4, alignItems: 'center' }}>
          <select data-testid="d3-forma" value={forma} onChange={e => setForma(e.target.value as typeof forma)} style={{ fontSize: 13, padding: '3px 4px' }}>{FORMAS.map(f => <option key={f} value={f}>{f}</option>)}</select>
          {espiroF ? <select data-testid="d3-diam" value={dmEsp} onChange={e => setDm(e.target.value)} style={{ fontSize: 13, padding: '3px 4px' }}>{ESPIRO_DIAMETROS.map(d => <option key={d} value={d}>{`Ø${d} · e=${espesorEspiro(d)} mm`}</option>)}</select>
            : circF ? <label style={{ fontSize: 13 }}>Ø <input inputMode="decimal" data-testid="d3-diam" style={inp} value={dm} onChange={e => setDm(e.target.value)} /> mm</label>
            : <><label style={{ fontSize: 13 }}>Ancho <input inputMode="decimal" data-testid="d3-ancho" style={{ ...inp, width: 70 }} value={an} onChange={e => setAn(e.target.value)} /></label><label style={{ fontSize: 13 }}>Alto <input inputMode="decimal" data-testid="d3-alto" style={{ ...inp, width: 70 }} value={al} onChange={e => setAl(e.target.value)} /></label> mm</>}
          {!espiroF && <label style={{ fontSize: 13 }} title="Espesor de chapa">e <input inputMode="decimal" data-testid="d3-esp" style={{ ...inp, width: 56 }} value={esp} onChange={e => setEsp(e.target.value)} /> mm</label>}
        </div></div>}
      <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>¿Hacia dónde va?</b>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 4 }}>{DIRS.map(x => { const off = !!vPadre && !ejesGiro(vPadre).some(e => e.d === x.d); return <Button key={x.d} data-testid={`d3-dir-${x.d}`} disabled={off} title={off ? 'Va en la misma línea del tramo del que sale' : undefined} appearance={dir === x.d ? 'primary' : 'secondary'} onClick={() => setDir(x.d)}>{x.nombre}</Button>; })}</div></div>
      <label style={{ fontSize: 13, display: 'block', margin: '10px 0' }}>Longitud del tramo (mm) <input inputMode="decimal" data-testid="d3-long" style={inp} value={lon} onChange={e => setLon(e.target.value)} /></label>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><Button onClick={onSaltar} icon={<Ico3d id="historial" size={16} />}>Más tarde</Button><Button appearance="primary" data-testid="d3-ok" onClick={ok} icon={<Ico3d id="ok" size={16} />}>Aceptar</Button></div>
    </div>
  </div>;
}

/** Casilla numérica que confirma al salir o con Intro (Esc devuelve el valor anterior). */
function Campo({ id, etiqueta, valor, onCommit, unidad = 'mm', ayuda, neg }: { id: string; etiqueta: string; valor: number | null | undefined; onCommit: (v: number) => void; unidad?: string; ayuda?: string; neg?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const confirmar = () => { const el = ref.current; if (!el) return; const v = num(el.value); if (Number.isFinite(v) && (neg || v >= 0) && v !== valor) onCommit(v); else el.value = valor != null ? String(valor) : ''; };
  return <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, margin: '3px 0' }} title={ayuda}>
    <span style={{ width: 92 }}>{etiqueta}</span>
    <input ref={ref} key={`${id}-${valor ?? ''}`} data-testid={`ed3-${id}`} defaultValue={valor != null ? String(valor) : ''} placeholder={['diam', 'ancho', 'alto'].includes(id) ? 'def. 200' : ''} inputMode="decimal" style={{ width: 84, padding: '2px 6px', fontSize: 12 }}
      onBlur={confirmar} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); else if (e.key === 'Escape') { (e.target as HTMLInputElement).value = valor != null ? String(valor) : ''; (e.target as HTMLInputElement).blur(); } }} />
    <span style={{ color: '#666' }}>{unidad}</span>
  </label>;
}


/** Visor 3D con edición: crear ramales, continuaciones, bifurcaciones y trifurcaciones desde la barra superior; el tramo seleccionado se edita en una ventana emergente movible.
 *  Todo se escribe en la misma tabla de Ductos 3D (store), de modo que la tabla del apartado 3 y cualquier otra ventana lo ven al instante. */
export function Editor3d() {
  const D = useStore(s => s.project[C]) ?? VACIO, selUid = useStore(s => s.selected[C]), update = useStore(s => s.update), setSelected = useStore(s => s.setSelected);
  const [ajuste, setAjuste] = useState(0), [cola, setCola] = useState<string[]>([]);
  const avisoOps = useRef<(m: string) => void>(() => {}), ops = useMemo(() => crearOps(C, uid => setCola(c => [...c, uid]), m => avisoOps.current(m)), []);
  const [radioKDef, setRadioKDef] = useLocal<number>('hvac.d3.radioK', 1); AJUSTES3D.radioK = radioKDef > 0 ? radioKDef : 1;
  const lay = useMemo(() => layout3d(D), [D, radioKDef]), tramos = useMemo(() => [...lay.values()], [lay]), avisos = useMemo(() => [...validar(D, lay), ...comprobacionesExtra(D, lay)], [D, lay]), avisosSet = useMemo(() => new Set(avisos.filter(a => a.tipo !== 'abierto').map(a => a.uid)), [avisos]);
  const [limSp, setLimSp] = useState<{ maxL: string; maxP: string }>(() => { try { return { maxL: '1500', maxP: '80', ...JSON.parse(localStorage.getItem('hvac.d3.spoolLim') || '{}') }; } catch { return { maxL: '1500', maxP: '80' }; } });
  const guardaLim = (l: { maxL: string; maxP: string }) => { setLimSp(l); try { localStorage.setItem('hvac.d3.spoolLim', JSON.stringify(l)); } catch { /* sin almacenamiento */ } };
  const Dact = useMemo(() => D.filter(r => !r.inactivo), [D]), inactivosBase = useMemo(() => new Set(D.filter(r => r.inactivo).map(r => r.uid)), [D]);
  const spl = useMemo(() => calcularSpoolsLim(Dact, lay, { maxL: Math.max(0, num(limSp.maxL) || 0), maxP: Math.max(0, num(limSp.maxP) || 0) }), [Dact, lay, limSp]);
  // Estado de cada tramo frente al ØDh del diagrama y la velocidad (los mismos criterios y colores que la tabla): rojo no cumple, azul de acuerdo a Cliente
  const diseno = useStore(s => s.project.design);
  const calcs = useMemo(() => { const m = new Map<string, ReturnType<typeof calcDuct>>(); for (const r of D) { if (r.comp) continue; try { m.set(r.uid, calcDuct(r, diseno)); } catch { /* fila sin datos */ } } return m; }, [D, diseno]);
  const estados = useMemo(() => { const m = new Map<string, 'rojo' | 'azul'>(); for (const [u, c] of calcs) { const vOk = Number.isFinite(c.velTeor), alta = vOk && c.state === 'high'; if (c.dhOk === false || (alta && c.dhOk !== true)) m.set(u, 'rojo'); else if (alta && c.dhOk === true) m.set(u, 'azul'); } return m; }, [calcs]);
  const flechasMal = useMemo(() => new Set(avisos.filter(a => a.tipo === 'flecha').map(a => a.uid)), [avisos]);
  // Rótulo: nomenclatura, caudal entre paréntesis (sin unidades; por defecto m³/h), clase de aire y (!) si la flecha es incongruente
  const etq = useMemo(() => new Map(D.map(r => [r.uid, `${r.linea || r.codigo || ''}${r.eCaudal != null ? ` (${fmtQ(r.eCaudal)})` : ''} ${flechasMal.has(r.uid) ? '(!)' : ''}`.trim()])), [D, flechasMal]);
  const [malla, setMalla] = useState('25'), [verMalla, setVerMalla] = useState(true), paso = verMalla ? Math.max(0, Number(malla.replace(',', '.')) || 0) : 0;
  const tSel = selUid ? lay.get(selUid) : undefined, sel = D.find(r => r.uid === selUid), principal = !!sel && !sel.padre && !sel.continuaDe;
  const apiRef = useRef<Api3d | null>(null), opsSil = useMemo(() => crearOps(C, () => {}), []), copiado = useRef<string | null>(null);
  useEffect(() => { const t = window.setTimeout(() => { const n = opsSil.migraPenetraciones(); if (n) avisar(`${n} penetración${n === 1 ? '' : 'es'} antigua${n === 1 ? '' : 's'} convertida${n === 1 ? '' : 's'} en piezas en línea (cada brida, junta y anillo se selecciona por separado)`); }, 1500); return () => window.clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [multi, setMulti] = useState<Set<string>>(new Set()), [prop, setProp] = useState(false), [modo, setModo] = useState<'normal' | 'dibujo' | 'medir' | 'punto' | 'nota' | 'partir' | 'recortar' | 'arrastrar'>('normal'), [angulo, setAngulo] = useState<'orto' | '60' | '45' | '30' | '15' | '5' | 'libre'>('orto'), [recA, setRecA] = useState<string | null>(null), [aviso3, setAviso3] = useState(''), [cotas, setCotas] = useState(false), [arbol, setArbol] = useState(true);
  const [calcErr, setCalcErr] = useState(false), [msgAtajo, setMsgAtajo] = useState(''), [captura, setCaptura] = useState<string | null>(null), [barraFlot, setBarraFlot] = useState(false), [tomaPick, setTomaPick] = useState<{ uid: string; cara: '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z'; d: number; n: number } | null>(null), [paletaAb, setPaletaAb] = useState(() => { try { return localStorage.getItem('hvac.d3.paletaAb') !== '0'; } catch { return true; } }), [paletaModo, setPaletaModoS] = useState<'flot' | 'fijo'>(() => { try { return localStorage.getItem('hvac.d3.paleta') === 'flot' ? 'flot' : 'fijo'; } catch { return 'fijo'; } }), [iman, setIman] = useState(''), dragFicha = useRef<NodoFicha | null>(null), [pasoAj, setPasoAj] = useState({ a: '10', b: '10' }), [fichaAb, setFichaAb] = useState(false), [calcRes, setCalcRes] = useState(''), [win, setWin] = useState(() => { const b = { edit: false, vista: false, avisos: false, mover: false, captura: false, historial: false, atajos: false, raton: false, spools: false, notas: false, matriz: false, buscar: false, bom: false, revision: false, compLinea: false, lote: false, mas: false, calc: false, cad: false, variantes: false, selec: false, geo: false, movpz: false, obst: false, ruta: false, holg: false, toma: false, barraObst: false, girarPiv: false, interf: false, guardar: false, ajuste: false, cpv: false, marcas: false, pincel: false, angulos: false, alinear: false, giro: false }; try { const g = JSON.parse(localStorage.getItem('hvac.d3.ventanas') || '[]') as string[]; for (const k of g) if (VENT_PERS.includes(k) && k in b) (b as Record<string, boolean>)[k] = true; } catch { /* sin guardado */ } return b; }), [clip, setClip] = useState<ClipTool | null>(null), [mont, setMont] = useState<{ n: number; play: boolean } | null>(null), [varsV, setVarsV] = useState(0), [refPts, setRefPts] = useState<number[] | null>(null), [refInfo, setRefInfo] = useState({ nombre: '', holg: '50' }), [refRes, setRefRes] = useState<{ uid: string; libre: number }[] | null>(null), [planoM, setPlanoM] = useState({ eje: 'Z' as 'X' | 'Y' | 'Z', val: '0' }), [fSel, setFSel] = useState({ forma: '', diam: '', aire: '', linea: '', bloque: '', tipo: '', modo: 'reemplazar' as 'reemplazar' | 'sumar' | 'quitar' }), [nomVar, setNomVar] = useState('');
  useEffect(() => { try { localStorage.setItem('hvac.d3.ventanas', JSON.stringify(VENT_PERS.filter(k => (win as Record<string, boolean>)[k]))); } catch { /* sin almacenamiento */ } }, [win]);
  const [colorPor, setColorPor] = useState<ColorPor>('aire'), [fLinea, setFLinea] = useState(''), [fAire, setFAire] = useState(''), [fModo, setFModo] = useState<'atenuar' | 'ocultar'>('atenuar'), [opac, setOpac] = useState(1);
  const [prog, setProg] = useState<number | null>(null), ocupadoSp = useRef(false), prevLong = useRef<Map<string, string> | null>(null), pendSp = useRef(new Map<string, string>()), timerSp = useRef(0);
  // Si hay spooleado hecho y cambia lo que lo condiciona (longitud o medidas de un ducto, componentes insertados o quitados, tramos añadidos o borrados, por cualquier vía), se rehace el spooleado de las líneas afectadas (solo de ellas)
  const snapD = (rows: DuctRow[]) => new Map(rows.map(x => [x.uid, `${x.longitud ?? ''}|${x.fDiam ?? ''}|${x.fAncho ?? ''}|${x.fAlto ?? ''}|${x.comp?.kind ?? ''}|${x.inactivo ? 1 : 0}`] as [string, string]));
  /** Ejecuta una operación sobre el spooleado hecha por el usuario (quitarlo) sin que se dispare el recálculo automático. */
  const sinRespool = <T,>(fn: () => T): T => { ocupadoSp.current = true; try { return fn(); } finally { ocupadoSp.current = false; prevLong.current = snapD(useStore.getState().project[C] ?? VACIO); } };
  useEffect(() => {
    const act = snapD(D), ant = prevLong.current; prevLong.current = act;
    if (!ant || ocupadoSp.current) return;
    const cambiados = D.filter(x => (ant.has(x.uid) ? ant.get(x.uid) !== act.get(x.uid) : !(x.spoolAuto || x.spoolAutoIni))), quitados = [...ant.keys()].some(u => !act.has(u));
    if (quitados) for (const y of D) if (y.spoolAuto || y.spoolAutoIni) cambiados.push(y);
    if (!cambiados.length) return;
    const raices = new Map<string, string>(); for (const x of cambiados) { const rz = raizDe(D, x.uid); if (rz && D.some(y => y.spoolAuto || y.spoolAutoIni) && [rz.uid, ...descendientes(D, rz.uid)].some(u => { const y = D.find(z => z.uid === u); return y?.spoolAuto || y?.spoolAutoIni; })) raices.set(rz.uid, rz.linea || rz.codigo || ''); }
    if (!raices.size) return;
    raices.forEach((v, k) => pendSp.current.set(k, v)); window.clearTimeout(timerSp.current);
    timerSp.current = window.setTimeout(() => {
      const raices = new Map(pendSp.current); pendSp.current.clear(); ocupadoSp.current = true; const sel0 = useStore.getState().selected[C], msgs: string[] = [];
      try { for (const [u, nom] of raices) { const r = opsSil.respoolLinea(u, { maxL: Math.max(0, num(limSp.maxL) || 0), maxP: Math.max(0, num(limSp.maxP) || 0) }); msgs.push(typeof r === 'string' ? `${nom}: ${r}` : `${nom}: ${r.n} brida${r.n === 1 ? '' : 's'}`); } useStore.getState().setSelected(C, sel0 ?? null); }
      finally { ocupadoSp.current = false; prevLong.current = snapD(useStore.getState().project[C] ?? VACIO); }
      avisar(`Spooleado recalculado (${msgs.join(' · ')})`);
    }, 700);
  }, [D]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Spoolear mostrando una ventana con la barra de avance (cada brida cede el control al navegador para repintar). */
  const [cede, setCede] = useState<{ uid: string; mm: number; it?: CompItem } | null>(null);
  const [confSp, setConfSp] = useState(false), [manual, setManual] = useState(false), [expSp, setExpSp] = useState(false), [montAb, setMontAb] = useState(false), [accAb, setAccAb] = useState(false), [resSp, setResSp0] = useState<{ ok: boolean; txt: string } | null>(null), [popSp, setPopSp] = useState<{ ok: boolean; txt: string } | null>(null);
  /** Resultado del spooleado: queda en la ventana Spools y además sale en una ventana emergente (éxito o fallo). */
  const setResSp = (v: { ok: boolean; txt: string } | null) => { setResSp0(v); if (v) setPopSp(v); };
  const spooleaConBarra = async () => {
    setConfSp(false); setResSp(null); ocupadoSp.current = true; setProg(0);
    try {
      const g = opsSil.spoolearGen({ maxL: Math.max(0, num(limSp.maxL) || 0), maxP: Math.max(0, num(limSp.maxP) || 0) });
      let r = g.next(); while (!r.done) { setProg(r.value); await new Promise(res => setTimeout(res, 30)); r = g.next(); } setProg(100); await new Promise(res => setTimeout(res, 250));
      const m = r.value, txt = typeof m === 'string' ? m : `Spoolear: ${m.n} brida${m.n === 1 ? '' : 's'} insertada${m.n === 1 ? '' : 's'}`; setResSp({ ok: typeof m !== 'string' && m.n > 0 && !m.pend, txt: typeof m === 'string' ? `No se ha insertado ninguna brida: ${m}` : m.n > 0 ? `${m.pend ? 'Spooleado parcial' : 'Spooleado correcto'}: ${m.n} brida${m.n === 1 ? '' : 's'} insertada${m.n === 1 ? '' : 's'}.${m.pend ? ` Quedan ${m.pend} corte${m.pend === 1 ? '' : 's'} sin hacer: algún tramo es demasiado corto para partirlo (mín. 100 mm por parte).` : ''}` : 'No se ha insertado ninguna brida.' }); avisar(txt);
    } catch (e) { const txt = `El spooleado ha fallado: ${(e as Error).message}`; setResSp({ ok: false, txt }); avisar(txt); }
    finally { ocupadoSp.current = false; prevLong.current = snapD(useStore.getState().project[C] ?? VACIO); setProg(null); }
  };
  const [busca, setBusca] = useState(''), [explosion, setExplosion] = useState(0), [explEje, setExplEje] = useState<'radial' | 'X' | 'Y' | 'Z'>('radial'), [explGuias, setExplGuias] = useState(true), [etqSpool, setEtqSpool] = useState(false), [holg, setHolg] = useState('25'), [marcCol, setMarcCol] = useState<Set<string>>(new Set()), [lote, setLote] = useState({ d: '', a: '', h: '', aire: '', aislado: '', ais: '' });
  const inactivos = useMemo(() => { if (!mont) return inactivosBase; const o = new Set(inactivosBase); spl.spools.forEach((sp, i) => { if (i >= mont.n) for (const u of sp.uids) o.add(u.split('#')[0]); }); return o; }, [inactivosBase, mont, spl]);
  useEffect(() => { if (!mont?.play) return; const t = setTimeout(() => setMont(m => (m ? (m.n >= spl.spools.length ? { ...m, play: false } : { ...m, n: m.n + 1 }) : m)), 900); return () => clearTimeout(t); }, [mont, spl.spools.length]);
  const bom = useMemo(() => (win.bom || win.revision ? bomSpools(spl.D2, spl.lay2, spl) : null), [win.bom, win.revision, spl]);
  const colis = useMemo(() => (win.revision ? colisiones3d(D, lay, Math.max(0, num(holg) || 0)) : []), [win.revision, D, lay, holg]);
  const audit = useMemo(() => (win.revision ? auditar3d(D) : []), [win.revision, D]);
  const [libreAcc, setLibreAcc] = useState('500'), [pendMin, setPendMin] = useState('');
  const pend = useMemo(() => (win.revision ? pendientes(D, lay, num(pendMin) || 0) : null), [win.revision, D, lay, pendMin]);
  const [umbralDist, setUmbralDist] = useState('100'), resRed = useMemo(() => (win.revision ? resumenRed(D, lay) : null), [win.revision, D, lay]);
  const lineasResumen = useMemo(() => { if (!resRed) return []; const cod = (u: string) => D.find(r => r.uid === u)?.codigo ?? u;
    return [`Tramos: ${resRed.tramos} · longitud total ${resRed.longitudM} m · codos ${resRed.codos} · reductores ${resRed.reductores} · derivaciones ${resRed.derivaciones} · pantalones ${resRed.pantalones}`, ...(bom ? [`Chapa de los tubos: ${Math.round(bom.tubo.reduce((a, t) => a + t.kg, 0))} kg · aislamiento ${bom.aislM2} m² · juntas ${bom.juntas}`] : []),
      resRed.vMax ? `Velocidad máxima ${resRed.vMax.v.toFixed(1)} m/s (${cod(resRed.vMax.uid)}) · mínima ${resRed.vMin!.v.toFixed(1)} m/s (${cod(resRed.vMin!.uid)}) · caudal máximo en un tramo ${Math.round(resRed.qMax!.q)} m³/h` : 'Ningún tramo tiene caudal: no se pueden calcular velocidades',
      ...(resRed.sinCaudal ? [`${resRed.sinCaudal} tramos sin caudal`] : [])]; }, [resRed, bom, D]);
  const [flujo, setFlujo] = useState(false), velocidades = useMemo(() => { const m = new Map<string, number>(); if (flujo || colorPor === 'vel') for (const r of D) { const t = lay.get(r.uid); if (t && r.eCaudal) m.set(r.uid, r.eCaudal / 3600 / ((t.forma === 'circ' ? Math.PI * t.d * t.d / 4 : t.a * t.h) / 1e6)); } return m; }, [flujo, colorPor, D, lay]);
  // Pérdida de carga: SOLO informativa (lectura pura; no escribe en el proyecto ni la usa ningún otro cálculo)
  const perdida = useMemo(() => { if (!win.revision && colorPor !== 'perdida') return null; const pr = useStore.getState().project; return perdidaRed(D, lay, { tC: pr.design.tIntVerano, presionPa: pr.design.presion }, pr.accessories, pr.materials); }, [win.revision, colorPor, D, lay]);
  const desg = useMemo(() => (perdida?.critica ? desglosePerdida(perdida) : null), [perdida]);
  const valoresColor = useMemo(() => { if (colorPor === 'perdida') return new Map([...(perdida?.tramos ?? [])].map(([u, p]) => [u, p.acum] as [string, number])); if (colorPor === 'vel') return velocidades; const m = new Map<string, number>(); if (colorPor === 'caudal') for (const r of D) if (r.eCaudal) m.set(r.uid, r.eCaudal); return m; }, [colorPor, velocidades, D, perdida]);
  const [medidasG, setMedidasG] = useLocal<MedidaG[]>('hvac.d3.medidas', []), [fabColor, setFabColor] = useState(false);
  // Selección geométrica (vértice / arista / cara / punto con osnap) y mover piezas
  const [geoModo, setGeoModo] = useState<null | 'punto' | 'vertice' | 'arista' | 'cara'>(null), [geoSnaps, setGeoSnaps] = useState<SnapTipo[]>(['extremo', 'medio', 'centro', 'cuadrante']), [geoUso, setGeoUso] = useState<'info' | 'medir' | 'mover'>('info'), [geoUlt, setGeoUlt] = useState<GeoRes | null>(null), [geoA, setGeoA] = useState<GeoRes | null>(null);
  const [aireSub, setAireSub] = useState(false), [, setCotaV] = useState(0);
  const [obst, setObstRaw] = useLocal<Obstaculo3d[]>('hvac.d3.obstaculos', []), [pickCb, setPickCb] = useState<{ f: (p: V3o) => void } | null>(null);
  const [soloLinea, setSoloLinea] = useState(true);
  const compr = useMemo(() => (win.compLinea ? comprobarLinea(D, obst, soloLinea ? selUid : null, lay) : []), [win.compLinea, D, obst, soloLinea, selUid, lay]); // eslint-disable-line react-hooks/exhaustive-deps
  (window as unknown as Record<string, unknown>).__d3Pick = (p: V3o) => { if (pickCb) { const f = pickCb.f; setPickCb(null); f(p); } }; // gancho de pruebas
  const [plano, setPlano] = useState<{ z: number; paso: number }>({ z: 0, paso: 100 });
  const pedir = (f: (p: V3o) => void) => { setPickCb({ f }); setGeoUso('info'); setGeoA(null); setGeoModo('punto'); setWin(w => ({ ...w, geo: true })); avisar('Elige el punto en el visor (osnap)'); };
  const holgLista = useMemo(() => (obst.length ? holguras(D, lay, obst, 50) : []), [D, lay, obst]);
  const accesoLista = useMemo(() => (win.revision ? faltaAcceso(D, lay, obst, num(libreAcc) || 0) : []), [win.revision, D, lay, obst, libreAcc]);
  const distMin = useMemo(() => (win.revision ? distanciasMinimas(D, lay, obst, num(umbralDist) || 0) : []), [win.revision, D, lay, obst, umbralDist]);
  const [holgInt, setHolgInt] = useState('0'), interf = useMemo(() => interferencias3d(D, lay, obst, num(holgInt) || 0), [D, lay, obst, holgInt]);
  const holgPend = useMemo(() => new Set(holgLista.filter(i => !D.find(r => r.uid === i.uid)?.holgura50).map(i => i.uid)).size, [holgLista, D]);
  const latentes = useMemo(() => new Map(Array.from(new Set(holgLista.map(i => i.uid))).map(u => [u, D.find(r => r.uid === u)?.holgura50 ? 'ok' as const : 'pend' as const])), [holgLista, D]);
  const [mp, setMp] = useState<{ ref: RefPieza; paso: string; dist: string; sep: string }>({ ref: 'inicio', paso: '50', dist: '0', sep: '0' });
  const activaGeo = (m: 'punto' | 'vertice' | 'arista' | 'cara', uso: 'info' | 'medir' | 'mover' = 'info') => { setGeoUso(uso); setGeoA(null); setGeoModo(o => (o === m && uso === 'info' ? null : m)); setWin(w => ({ ...w, geo: true })); };
  const marcados = useMemo(() => { const m = new Map<string, number>(); if (fabColor) for (const r of D) m.set(r.uid, COLOR_FAB[r.fab ?? 'pendiente']); marcCol.forEach(u => m.set(u, 0xff6d00)); return m; }, [marcCol, fabColor, D]);
  const etqs = useMemo(() => { if (!etqSpool) return undefined; const m = new Map<string, { s: [number, number, number]; n: number }>(); for (const t of spl.lay2.values()) { const k = spl.spoolDe.get(t.uid); if (!k) continue; const a = m.get(k) ?? { s: [0, 0, 0], n: 0 }; for (let i = 0; i < 3; i++) a.s[i] += (t.p0[i] + t.p1[i]) / 2; a.n++; m.set(k, a); } return [...m].map(([k, a]) => ({ txt: k, p: [a.s[0] / a.n, a.s[1] / a.n, a.s[2] / a.n + 120] as [number, number, number] })); }, [etqSpool, spl]);
  const [fondo, setFondo] = useState<Fondo3d>(() => { try { return JSON.parse(localStorage.getItem('hvac.fondo3d') || '') as Fondo3d; } catch { return FONDO0; } }); useEffect(() => { try { localStorage.setItem('hvac.fondo3d', JSON.stringify(fondo)); } catch { /* imagen demasiado grande */ } }, [fondo]);
  const [modoVis, setModoVis] = useState<ModoVis>('sombreado-aristas'), [material, setMaterial] = useState<Preset>('galv'), [aislante, setAislante] = useState(true), [parpadeo, setParpadeo] = useState(true), [sombras, setSombras] = useState(false), [ao, setAo] = useState(false), [piezas, setPiezas] = useState(true), [detalle, setDetalle] = useState<'auto' | 'alto' | 'bajo'>('auto'), [filtroSel, setFiltroSel] = useState<FiltroSel>('todo');
  const [gizmo, setGizmo] = useState(false), [dm, setDm] = useState(['0', '0', '0']), [anchoHD, setAnchoHD] = useState('3840'), [animando, setAnimando] = useState(false), [grabar, setGrabar] = useState(false), [hv, setHv] = useState(0);
  const raiz = sel ? raizDe(D, sel.uid) : undefined, gizmoProp = useMemo(() => (gizmo && raiz ? { uid: raiz.uid, p: [raiz.x0 ?? 0, raiz.y0 ?? 0, raiz.z0 ?? 0] as [number, number, number] } : null), [gizmo, raiz?.uid, raiz?.x0, raiz?.y0, raiz?.z0]); // eslint-disable-line react-hooks/exhaustive-deps
  const descarga = async (url: string, nombre: string) => { if (url.startsWith('data:')) url = URL.createObjectURL(await (await fetch(url)).blob()); const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); };
  const lineas = useMemo(() => [...new Set(D.map(r => r.linea || '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), [D]);
  const ext = useMemo(() => { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (const t of tramos) for (const p of [t.p0, t.p1]) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } return tramos.length ? { mn: mn.map(v => v - 150), mx: mx.map(v => v + 150) } : { mn: [0, 0, 0], mx: [1000, 1000, 1000] }; }, [tramos]);
  const planos = useMemo(() => planosRecorte(clip, ext.mn, ext.mx), [clip, ext]);
  const set = (patch: Partial<DuctRow>) => { if (sel) update(C, sel.uid, patch); };
  const clic = (uid: string, m?: boolean) => { { const rr = D.find(x => x.uid === uid); if (rr?.linea && congeladas.includes(rr.linea)) { avisar(`La línea ${rr.linea} está congelada: descongélala (clic derecho) para editarla`); return; } } if (m) setMulti(o => { const n = new Set(o.size ? o : selUid ? [selUid] : []); if (n.has(uid)) n.delete(uid); else n.add(uid); return n; }); else setMulti(new Set()); setSelected(C, uid); };
  // Historial (deshacer / rehacer): instantáneas de la tabla de Ductos 3D; los cambios seguidos en menos de 0,4 s cuentan como uno
  const hist = useRef({ u: [] as DuctRow[][], r: [] as DuctRow[][], ult: useStore.getState().project[C] ?? VACIO, t: 0, skip: false });
  useEffect(() => useStore.subscribe(st => {
    const rows = st.project[C] ?? VACIO, h = hist.current; if (rows === h.ult) return;
    if (!h.skip) { const now = Date.now(); if (now - h.t > 400 || !h.u.length) { h.u.push(h.ult); if (h.u.length > 100) h.u.shift(); } h.r.length = 0; h.t = now; }
    h.skip = false; h.ult = rows; setHv(n => n + 1);
  }), []);
  // Los obstáculos también entran en el historial: cada instantánea de filas lleva asociada la lista de obstáculos de ese momento
  const obstRef = useRef(obst); obstRef.current = obst; const obstDe = useRef(new WeakMap<DuctRow[], Obstaculo3d[]>());
  useEffect(() => useStore.subscribe(st => { const rows = st.project[C]; if (rows && !obstDe.current.has(rows)) obstDe.current.set(rows, obstRef.current); }), []);
  const setObst = (f: Obstaculo3d[] | ((o: Obstaculo3d[]) => Obstaculo3d[])) => {
    const nuevo = typeof f === 'function' ? f(obstRef.current) : f, rows = useStore.getState().project[C] ?? VACIO; if (nuevo === obstRef.current) return;
    if (!obstDe.current.has(rows)) obstDe.current.set(rows, obstRef.current);
    obstRef.current = nuevo; setObstRaw(nuevo); useStore.getState().replaceRows(C, [...rows]); // instantánea nueva: Deshacer vuelve a los obstáculos anteriores
  };
  // zonas ancladas a un elemento: siguen su traslación (sin crear paso de deshacer; al deshacer el elemento vuelve y la zona con él)
  useEffect(() => { const n = sigueAncla(obstRef.current, lay); if (n !== obstRef.current) { obstRef.current = n; setObstRaw(n); } }, [lay]); // eslint-disable-line react-hooks/exhaustive-deps
  const aplicaObst = (rows: DuctRow[]) => { const o = obstDe.current.get(rows); if (o) { obstRef.current = o; setObstRaw(o); } };
  const deshacer = () => { const h = hist.current; if (!h.u.length) return; const prev = h.u.pop()!; h.r.push(h.ult); aplicaObst(prev); h.skip = true; useStore.getState().replaceRows(C, prev); h.skip = false; h.t = 0; };
  const rehacer = () => { const h = hist.current; if (!h.r.length) return; const nx = h.r.pop()!; h.u.push(h.ult); aplicaObst(nx); h.skip = true; useStore.getState().replaceRows(C, nx); h.skip = false; h.t = 0; };
  /** Pasos del historial: [anteriores…, actual, …rehacer]; se salta a cualquiera de ellos */
  const pasos = () => { const h = hist.current; return [...h.u, h.ult, ...[...h.r].reverse()]; };
  const irPaso = (j: number) => { const h = hist.current, todo = pasos(); if (j < 0 || j >= todo.length || j === h.u.length) return; h.u = todo.slice(0, j); h.r = todo.slice(j + 1).reverse(); aplicaObst(todo[j]); h.skip = true; useStore.getState().replaceRows(C, todo[j]); h.skip = false; h.t = 0; };
  const resumen = (a: DuctRow[], b: DuctRow[]) => { const ma = new Map(a.map(r => [r.uid, r])); let nuevos = 0, camb = 0; for (const r of b) { const o = ma.get(r.uid); if (!o) nuevos++; else if (o !== r) camb++; } const quit = a.filter(r => !b.some(x => x.uid === r.uid)).length; return [nuevos && `+${nuevos} tramo${nuevos > 1 ? 's' : ''}`, quit && `−${quit} tramo${quit > 1 ? 's' : ''}`, camb && `${camb} modificado${camb > 1 ? 's' : ''}`].filter(Boolean).join(', ') || 'sin cambios'; };
  // Tramos a los que se aplican los cambios de tipo, medidas, espesor y aire: la selección múltiple y, si se quiere, todo lo que cuelga de ellos
  const objetivos = useMemo(() => { const base = multi.size > 1 ? [...multi].filter(u => D.some(r => r.uid === u)) : sel ? [sel.uid] : [], o = new Set(base); if (prop) base.forEach(u => descendientes(D, u).forEach(x => o.add(x))); return [...o]; }, [multi, sel, prop, D]);
  // el tipo de aire se fija en la línea principal y pasa a todo lo unido a ella
  const setT = (patch: Partial<DuctRow>, solo?: (r: DuctRow) => boolean) => { const q: Record<string, Record<string, unknown>> = {}; for (const u of objetivos) { const r = D.find(x => x.uid === u); if (r && (!solo || solo(r))) q[patch.aire ? (raizDe(D, u)?.uid ?? u) : u] = patch; } if (Object.keys(q).length) useStore.getState().patchMany(C, q); };
  const cambiarForma = (forma: NonNullable<DuctRow['forma']>, fila: DuctRow | undefined = sel) => {
    if (!fila) return; const sel = fila, set = (p: Partial<DuctRow>) => update(C, fila.uid, p); const circ = forma === 'Circular' || forma === 'Circular-espiro', patch: Partial<DuctRow> = { forma };
    if (circ && sel.fDiam == null) patch.fDiam = (sel.eDiam ?? Math.max(sel.fAncho ?? 0, sel.fAlto ?? 0, sel.eAncho ?? 0, sel.eAlto ?? 0)) || 200;
    if (forma === 'Circular-espiro') { const d0 = patch.fDiam ?? sel.fDiam; if (d0 != null && !espiroSerie(sel.aislado).includes(d0)) patch.fDiam = espiroSup(d0, sel.aislado); }
    if (!circ && sel.fAncho == null && sel.fAlto == null) { patch.fAncho = sel.eAncho ?? sel.fDiam ?? sel.eDiam ?? 200; patch.fAlto = sel.eAlto ?? sel.fDiam ?? sel.eDiam ?? 200; }
    set(patch);
  };
  const cambiarFormaT = (forma: NonNullable<DuctRow['forma']>) => objetivos.forEach(u => cambiarForma(forma, (useStore.getState().project[C] ?? VACIO).find(r => r.uid === u)));
  const circ = !!sel && (sel.forma ? esCirc(sel) : !((sel.fAlto ?? sel.eAlto) != null && (sel.fAncho ?? sel.eAncho) != null));
  const [menu, setMenu] = useState<{ uid: string; x: number; y: number; sub?: boolean; hov?: boolean } | null>(null), [dlg, setDlg] = useState<{ enIni?: boolean; uid: string; k: 'editar' | 'sentido' | 'mover' | 'partir' | 'comp' | 'codo' | 'trans' | 'deriv' | 'ruta' | 'rama'; /** tipo de derivación */ t?: '45' | '90' | 'cono'; /** apartado que se abre ya desplegado en el selector de componentes */ ini?: string; /** distancia inicial de partida (mm desde el inicio) */ d?: number } | null>(null);
  const unionesMap = useMemo(() => new Map(unionesBridadas(D, lay).map(u => [u.b, u] as const)), [D, lay]);
  const [menuV, setMenuV] = useState<{ x: number; y: number } | null>(null);
  // Nodo imantado seleccionado (inicio de una línea principal o final de un tramo) y su menú de inserción
  const [rueda, setRueda] = useState<{ uid: string; x: number; y: number } | null>(null), [nodoSel, setNodoSel] = useState<{ uid: string; inicio: boolean; p: [number, number, number] } | null>(null), [nodoPop, setNodoPop] = useState<{ x: number; y: number } | null>(null);
  const filaMenu = menu ? D.find(r => r.uid === menu.uid) : undefined;
  useEffect(() => { if (!menu) setAireSub(false); }, [menu]);
  /** Ventana movible "Eliminar": elemento (deja el resto en su sitio) o tramo completo (con lo que cuelga). */
  const [elim, setElim] = useState<{ uid: string } | null>(null);
  const [piezaPen, setPiezaPen] = useState<{ uid: string; id: string } | null>(null);
  /** Quita por separado una pieza de una penetración (anillo, brida del anillo, junta o brida del ducto) */
  const quitadas = (r: DuctRow): string[] => (r.comp?.pen ? r.comp.pen.quita ?? [] : r.pzQuita ?? []);
  const poneQuita = (r: DuctRow, lista: string[]) => { if (r.comp?.pen) update(C, r.uid, { comp: { ...r.comp, pen: { ...r.comp.pen, quita: lista } } }); else update(C, r.uid, { pzQuita: lista }); };
  const quitaPiezaPen = (uid: string, id: string) => { const r = D.find(x => x.uid === uid); if (!r) return; poneQuita(r, [...new Set([...quitadas(r), id])]); setPiezaPen(null); avisar(`${NOM_PEN[id] ?? NOM_PIEZA[id] ?? id} eliminada (se puede restaurar desde el árbol)`); };
  useEffect(() => { if (piezaPen && piezaPen.uid !== selUid) setPiezaPen(null); }, [selUid]); // eslint-disable-line react-hooks/exhaustive-deps
  const eliminar = (r: DuctRow) => { if (piezaPen && piezaPen.uid === r.uid && !quitadas(r).includes(piezaPen.id)) { quitaPiezaPen(r.uid, piezaPen.id); return; } setElim({ uid: r.uid }); };
  /** Al borrar una de las dos salidas de una bifurcación, la que queda se endereza como continuación recta (si no, la salida en ángulo se convertiría en un codo). */
  const enderezaBifurcacion = (padreUid: string | null | undefined) => {
    const st = useStore.getState(); for (const c of cambiosTrasBorrarSalida(st.project[C] ?? VACIO, padreUid)) { st.update(C, c.uid, c.patch); if (c.aviso) avisar(c.aviso); }
  };
  const elimElemento = (r: DuctRow) => {
    const st = useStore.getState(), rows = st.project[C] ?? VACIO, L = layout3d(rows);
    // Los hijos (ramales/continuaciones) pasan a líneas independientes en su posición actual, para poder recolocarlos después
    rows.filter(h => h.padre === r.uid || h.continuaDe === r.uid).forEach(h => {
      const t = L.get(h.uid); if (!t) return;
      st.update(C, h.uid, { padre: null, continuaDe: null, x0: Math.round(t.p0[0]), y0: Math.round(t.p0[1]), z0: Math.round(t.p0[2]), dir: t.dir, dirV: t.libre ? t.v : null });
    });
    st.remove(C, r.uid); enderezaBifurcacion(r.padre); st.setSelected(C, null); setElim(null);
  };
  const elimTramo = (r: DuctRow) => { const st = useStore.getState(); [...descendientes(D, r.uid), r.uid].forEach(u => st.remove(C, u)); enderezaBifurcacion(r.padre); st.setSelected(C, null); setElim(null); };
  /** Continuación con otro tipo de conducto: crea la continuación y le pone el tipo elegido (con medidas por defecto si no las tiene). */
  const contConTipo = (b: DuctRow, forma: NonNullable<DuctRow['forma']>) => {
    const antes = new Set((useStore.getState().project[C] ?? VACIO).map(r => r.uid)); ops.continuacion(b);
    const n = (useStore.getState().project[C] ?? VACIO).find(r => !antes.has(r.uid)); if (n) cambiarForma(forma, n);
  };
  const r0 = cola.length ? D.find(x => x.uid === cola[0]) : undefined;
  if (cola.length && !r0) queueMicrotask(() => setCola(c => c.slice(1)));
  const nuevaPrincipal = () => { const antes = new Set((useStore.getState().project[C] ?? VACIO).map(r => r.uid)); useStore.getState().add(C, null); const n = (useStore.getState().project[C] ?? VACIO).find(r => !antes.has(r.uid)); if (n) { if (!n.bloque && bloqueActual()) useStore.getState().update(C, n.uid, { bloque: bloqueActual() }); setSelected(C, n.uid); setCola(c => [...c, n.uid]); } };
  const repetir = (b: DuctRow) => { opsSil.continuacion(b); const n = useStore.getState().selected[C]; if (n) update(C, n, { dir: lay.get(b.uid)?.dir ?? b.dir, dirV: lay.get(b.uid)?.libre ? lay.get(b.uid)!.v : null, longitud: b.longitud, fDiam: b.fDiam, fAncho: b.fAncho, fAlto: b.fAlto, espesor3d: b.espesor3d, aire: b.aire, aireInv: b.aireInv }); };
  const onDibujo = (i: { uid: string | null; dir: Dir3; long: number; v?: [number, number, number] | null }) => { const b = D.find(r => r.uid === i.uid); if (!b) return; opsSil.ramal(b); const n = useStore.getState().selected[C]; if (n) update(C, n, { dir: i.dir, dirV: i.v ?? null, longitud: i.long }); };
  // Avisos breves sobre el área gráfica, partir / unir / recortar / arrastrar
  const tAviso = useRef(0), avisar = (m: string) => { setAviso3(m); window.clearTimeout(tAviso.current); tAviso.current = window.setTimeout(() => setAviso3(''), 12000); }; avisoOps.current = avisar;
  useEffect(() => { if (modo !== 'recortar') setRecA(null); }, [modo]);
  const partir = (uid: string, d: number) => { const m = opsSil.partir(uid, d, true); if (m) avisar(m); else { avisar(`Tramo partido a ${Math.round(d)} mm del inicio`); setModo('normal'); } };
  const insertarComp = (uid: string, it: CompItem) => { const m = opsSil.insertarComp(uid, it); if (m) avisar(m); else { guardaRec(it.clave); avisar(`${it.nombre} añadido al final del tramo (L ${Math.round(it.largo)} mm)`); } return m; };
  const accionNodo = (r: DuctRow, id: string) => {
    if (id === 'ramal') ops.ramalAuto(r); else if (id === 'cont') ops.continuacion(r); else if (id === 'te') ops.te(r); else if (id === 'bif') ops.bifurcar(r); else if (id === 'cruz') ops.trifurcar(r);
    else if (id === 'd45' || id === 'd90' || id === 'dcono') setDlg({ uid: r.uid, k: 'deriv', t: id === 'd45' ? '45' : id === 'd90' ? '90' : 'cono' });
    else if (id === 'codo') setDlg({ uid: r.uid, k: 'codo' }); else if (id === 'trans') setDlg({ uid: r.uid, k: 'trans' }); else if (id === 'ruta') setDlg({ uid: r.uid, k: 'ruta' }); else if (id === 'comp') setDlg({ uid: r.uid, k: 'comp' }); else if (id === 'brida') setDlg({ uid: r.uid, k: 'comp', ini: 'bridas' }); else if (id === 'pen') setDlg({ uid: r.uid, k: 'comp', ini: 'penetraciones' });
  };
  const accionRueda = (r: DuctRow, a: AccionRueda) => {
    if (a.id === 'ficha') { const n = [...arbolFichas().flatMap(t => (t.hijos.length ? t.hijos : [t])), ...propiosNodos].find(x => x.sub === a.clave); if (n) colocaFicha(n, { uid: r.uid, modo: 'fin', d: 0 }); }
    else if (a.id === 'rec') { const it = catalogoComp(r).find(i => i.clave === a.clave); if (it) insertarComp(r.uid, it); }
    else if (a.id === 'codo' && a.hacia) { const m = opsSil.codo(r.uid, a.ang!, a.hacia); avisar(m ?? `Codo de ${a.ang}° añadido`); }
    else if ((a.id === 'd45' || a.id === 'd90' || a.id === 'dcono') && a.hacia) { const m = opsSil.derivar(r.uid, a.id === 'd45' ? '45' : a.id === 'd90' ? '90' : 'cono', a.hacia); avisar(m ?? 'Derivación añadida'); }
    else accionNodo(r, a.id);
  };
  const unir = (uid: string) => { const m = opsSil.unir(uid); avisar(m ?? 'Tramos unidos'); };
  const onPick = (uid: string, mm: number) => {
    if (modo === 'partir') { setModo('normal'); setSelected(C, uid); setDlg({ uid, k: 'partir', d: mm }); return; }
    if (modo !== 'recortar') return;
    if (!recA) { setRecA(uid); setSelected(C, uid); return; }
    if (uid === recA) { avisar('Elige otro tramo como límite'); return; }
    const A = lay.get(recA), B = lay.get(uid), r = A && B ? longHasta(A, B) : null;
    if (!r) { avisar('No se puede: los tramos son paralelos o el límite queda detrás del origen del tramo'); setRecA(null); return; }
    update(C, recA, { longitud: r.long }); setSelected(C, recA); setRecA(null); setModo('normal');
    avisar(r.dist > 1 ? `Final llevado al punto más cercano (los ejes no se cortan: quedan a ${Math.round(r.dist)} mm). Longitud ${r.long} mm` : `Final llevado al eje del otro tramo: longitud ${r.long} mm`);
  };
  const onArrastre = (uid: string, k: number, delta: number) => { const m = opsSil.arrastrar(uid, k, delta); avisar(m ?? `Tramo desplazado ${'XYZ'[k]} ${delta > 0 ? '+' : ''}${delta} mm`); };
  const ayuda = modo === 'partir' ? 'Punto 3D: haz clic en el punto del tramo donde quieres partirlo (paso 25 mm) · Esc: salir' : modo === 'recortar' ? (recA ? 'Recortar / extender: ahora haz clic en el tramo hasta cuyo eje debe llegar · Esc: salir' : 'Recortar / extender: haz clic en el tramo que quieres alargar o acortar (se mueve su final) · Esc: salir') : modo === 'arrastrar' ? 'Arrastrar tramo: arrastra el tramo en perpendicular; los vecinos se estiran · Shift: plano vertical · Esc: salir' : null;
  const copiar = () => { if (sel) copiado.current = sel.uid; };
  const pegar = () => { if (copiado.current && (useStore.getState().project[C] ?? VACIO).some(r => r.uid === copiado.current)) opsSil.copiarRama(copiado.current, { dy: 500 }); };
  const espejo = () => { if (sel) opsSil.copiarRama(sel.uid, { espejo: true }); };
  const invertir = (uid: string) => { const r = (useStore.getState().project[C] ?? VACIO).find(x => x.uid === uid); if (r) update(C, uid, { aireInv: !r.aireInv }); };
  const pdf = async () => {
    const img = apiRef.current?.captura() ?? null, cv = document.querySelector('[data-testid=ductos3d-canvas] canvas') as HTMLCanvasElement | null, { exportarVisor3d } = await import('../io/exportaVisor3d');
    exportarVisor3d({ proyecto: String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? ''), imagen: img, filas: D, tramos: lay, avisos, ancho: cv?.width ?? 4, alto: cv?.height ?? 3 });
  };
  const onPunto = (p: [number, number, number]) => {
    if (!clip) return; if (clip.mode === 'manual') { const ax = 'xyz'.indexOf(clip.dir[1]); setClip({ ...clip, pt: p, ptSet: true, mpos: manualMpos(clip, ext.mn, ext.mx, p[ax]) }); }
    else { const ax = axOfPlane(clip.plane), L = Math.max(1e-6, ext.mx[ax] - ext.mn[ax]); setClip({ ...clip, pt: p, pos: Math.min(1, Math.max(0, (p[ax] - ext.mn[ax]) / L)) }); }
    setModo('normal');
  };
  // Órdenes del visor y sus atajos (personalizables; se guardan en este navegador)
  const [atajos, setAtajos] = useState<Record<string, string>>(() => { try { return { ...ATAJOS0, ...JSON.parse(localStorage.getItem('hvac.d3.atajos') || '{}') }; } catch { return { ...ATAJOS0 }; } });
  const guardaAtajos = (a: Record<string, string>) => { setAtajos(a); try { localStorage.setItem('hvac.d3.atajos', JSON.stringify(a)); } catch { /* sin almacenamiento */ } };
  // Ratón 3D (SpaceMouse): giro, desplazamiento y zoom; botón izquierdo = Ajustar, derecho = isométrica
  const [zoomInv, setZoomInv] = useState(() => { try { return localStorage.getItem('hvac.d3.zoomInv') === '1'; } catch { return false; } });
  const [raton, setRaton] = useState<string | null>(null), [ratonMsg, setRatonMsg] = useState(''), [sensRaton, setSensRaton] = useState(1), sensRef = useRef(1), conRef = useRef<Conexion | null>(null); sensRef.current = sensRaton;
  const enlaza = (c: Conexion | null) => { conRef.current = c; setRaton(c?.nombre ?? null); };
  const cbRaton = () => [(v: number[]) => apiRef.current?.espacio(v, sensRef.current), (m: number) => { if (m & 1) setAjuste(n => n + 1); else if (m & 2) apiRef.current?.vista('iso'); }, () => enlaza(null)] as const;
  useEffect(() => {
    let vivo = true, ocupado = false; const intenta = () => { if (ocupado || conRef.current) return; ocupado = true; void autoconectar(...cbRaton()).then(c => { if (c && vivo && !conRef.current) enlaza(c); else c?.cerrar(); }).finally(() => { ocupado = false; }); };
    intenta(); const off = alEnchufar(intenta); // al abrir, al enchufarlo y al volver a la ventana
    return () => { vivo = false; off(); conRef.current?.cerrar(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const conectaRaton = async () => { setRatonMsg(''); try { conRef.current?.cerrar(); enlaza(await conectar(...cbRaton())); } catch (e) { setRatonMsg((e as Error).message || 'No se pudo abrir el dispositivo (cierra el controlador 3DxWare o ábrelo en modo exclusivo).'); } };
  // Notas de revisión ancladas a los tramos (se guardan en la propia fila, así que viajan con el proyecto y con el historial)
  const [notaSel, setNotaSel] = useState<string | null>(null), [fNotas, setFNotas] = useState<'todas' | 'abiertas' | 'resueltas'>('todas');
  const notasAll = useMemo(() => { let n = 0; return D.flatMap(r => (r.notas ?? []).map(x => { const t = lay.get(r.uid); n++; return { ...x, uid: r.uid, n, p: (t ? [0, 1, 2].map(k => t.p0[k] + (t.p1[k] - t.p0[k]) * x.t) : [0, 0, 0]) as [number, number, number] }; })); }, [D, lay]);
  const [capaNueva, setCapaNueva] = useState('Revisión'), [capasOc, setCapasOc] = useState<string[]>([]), [fAutor, setFAutor] = useState('');
  const capasNotas = useMemo(() => [...new Set(['Revisión', 'Interferencia', 'Montaje', 'Cálculo', ...notasAll.map(x => x.capa ?? 'Revisión')])], [notasAll]);
  const notasVis = useMemo(() => notasAll.filter(x => !capasOc.includes(x.capa ?? 'Revisión')), [notasAll, capasOc]);
  const notaAct = notaSel ? notasAll.find(x => x.id === notaSel) : undefined;
  const setNota = (id: string, patch: Partial<{ texto: string; estado: 'abierta' | 'resuelta'; autor: string; capa: string; resuelta: string }>) => { const u = notasAll.find(x => x.id === id)?.uid, r = u ? D.find(x => x.uid === u) : undefined; if (r) update(C, r.uid, { notas: (r.notas ?? []).map(x => (x.id === id ? { ...x, ...patch } : x)) }); };
  const quitaNota = (id: string) => { const u = notasAll.find(x => x.id === id)?.uid, r = u ? D.find(x => x.uid === u) : undefined; if (r) update(C, r.uid, { notas: (r.notas ?? []).filter(x => x.id !== id) }); setNotaSel(null); };
  const creaNota = (uid: string, t: number) => { const r = D.find(x => x.uid === uid); if (!r) return; const id = `n${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`; update(C, uid, { notas: [...(r.notas ?? []), { id, t, texto: '', estado: 'abierta' as const, fecha: new Date().toISOString().slice(0, 16).replace('T', ' '), autor: autorNota(), capa: capaNueva }] }); setNotaSel(id); setModo('normal'); };
  const irANotaSolo = (id: string) => setNotaSel(id);
  const irANota = (id: string) => { const n = notasAll.find(x => x.id === id); if (!n) return; setNotaSel(id); setSelected(C, n.uid); setMulti(new Set()); setTimeout(() => apiRef.current?.zoomSel(), 60); };
  // Matriz de copias y simetría respecto a un plano
  const [mx, setMx] = useState({ n: '3', dx: '0', dy: '1000', dz: '0', eje: 'y' as 'x' | 'y' | 'z', pos: '0' });
  const creaMatriz = () => { if (!sel || !raiz) return; const n = Math.max(1, Math.min(50, Math.round(num(mx.n)))), d = [mx.dx, mx.dy, mx.dz].map(num); if (!Number.isFinite(n) || d.some(v => !Number.isFinite(v))) return; for (let i = 1; i <= n; i++) opsSil.copiarRama(raiz.uid, { dx: d[0] * i, dy: d[1] * i, dz: d[2] * i }); };
  const creaSimetria = () => { if (!raiz) return; const pos = num(mx.pos); if (Number.isFinite(pos)) opsSil.copiarRama(raiz.uid, { plano: { eje: mx.eje, pos } }); };
  const ke = (id: string) => nombreTecla(atajos[id] ?? '');
  /** Pieza que se puede mover: el componente seleccionado o la brida del final del tramo seleccionado */
  const piezaSel: PiezaSel | null = sel ? (sel.comp ? { tipo: 'comp', uid: sel.uid } : sel.bridaFin ? { tipo: 'brida', uid: sel.uid } : null) : null;
  const infoMov = piezaSel ? infoPieza(D, lay, piezaSel, mp.ref) : null;
  const mueve = (delta: number, motivo = '') => {
    if (!piezaSel) { avisar('Selecciona un componente (o un tramo con brida en el final) para moverlo'); return; } if (!Number.isFinite(delta)) { avisar('Escribe un desplazamiento válido'); return; }
    const plan = planMoverPieza(D, lay, piezaSel, delta, mp.ref), m = opsSil.moverPieza(piezaSel, delta, mp.ref);
    avisar(m ?? `Pieza movida ${delta > 0 ? '+' : ''}${fmtQ(delta)} mm${motivo}${typeof plan === 'object' && plan.aviso ? ` · ${plan.aviso}` : ''}`);
  };
  const alGeo = (r: GeoRes) => {
    if (pickCb) { const f = pickCb.f; setPickCb(null); setGeoModo(null); f(r.p as V3o); avisar(`Punto tomado: ${fmtQ(r.p[0])}, ${fmtQ(r.p[1])}, ${fmtQ(r.p[2])}`); return; }
    setGeoUlt(r); const c3 = (p: number[]) => `X ${fmtQ(p[0])}  Y ${fmtQ(p[1])}  Z ${fmtQ(p[2])}`;
    if (geoUso === 'medir') {
      if (!geoA) { setGeoA(r); avisar(`Punto A: ${c3(r.p)} — elige el punto B`); return; }
      const d = Math.hypot(r.p[0] - geoA.p[0], r.p[1] - geoA.p[1], r.p[2] - geoA.p[2]); setMedidasG(o => [...o, { id: `${Date.now().toString(36)}${o.length}`, a: geoA.p as [number, number, number], b: r.p as [number, number, number], nota: '' }]); setGeoA(null); avisar(`Distancia ${fmtQ(d)} mm  (ΔX ${fmtQ(r.p[0] - geoA.p[0])}, ΔY ${fmtQ(r.p[1] - geoA.p[1])}, ΔZ ${fmtQ(r.p[2] - geoA.p[2])})`); return;
    }
    if (geoUso === 'mover') {
      if (!piezaSel || !infoMov || typeof infoMov === 'string') { avisar(typeof infoMov === 'string' ? infoMov : 'Selecciona la pieza que quieres mover'); return; }
      const sp = posicionSobreEje(r, infoMov.eje.o, infoMov.eje.u); if (typeof sp === 'string') { avisar(sp); return; }
      const sep = num(mp.sep) || 0, delta = Math.round((sp + sep - infoMov.pos) * 100) / 100; mueve(delta, ` hasta «${r.txt.split(' · ')[0]}»`); setGeoModo(null); setGeoUso('info'); return;
    }
    avisar(`${r.txt} — ${c3(r.p)}${r.extra ? ` · ${r.extra}` : ''}`);
  };
  const ordenes: Record<string, { sel?: boolean; f: () => void }> = {
    ajuste: { sel: true, f: () => setWin(w => ({ ...w, ajuste: true })) },
    geoPunto: { f: () => activaGeo('punto') }, geoVertice: { f: () => activaGeo('vertice') }, geoArista: { f: () => activaGeo('arista') }, geoCara: { f: () => activaGeo('cara') }, moverPieza: { f: () => setWin(w => ({ ...w, movpz: !w.movpz })) }, obstaculos: { f: () => setWin(w => ({ ...w, obst: !w.obst })) }, trazadoAuto: { f: () => setWin(w => ({ ...w, ruta: !w.ruta })) }, tomaLateral: { f: () => setWin(w => ({ ...w, toma: !w.toma })) }, dibujarObst: { f: () => setWin(w => ({ ...w, barraObst: !w.barraObst })) }, girarPivote: { f: () => setWin(w => ({ ...w, girarPiv: !w.girarPiv })) }, interferencias: { f: () => setWin(w => ({ ...w, interf: !w.interf })) }, holgura50: { f: () => setWin(w => ({ ...w, holg: !w.holg })) },
    cancelar: { f: () => { setPickCb(null); setGeoModo(null); setGeoUso('info'); setGeoA(null); setNodoPop(null); setModo('normal'); setMenu(null); setMulti(new Set()); setRecA(null); } },
    dibujar: { f: () => setModo(m => (m === 'dibujo' ? 'normal' : 'dibujo')) }, angulo: { f: () => setAngulo(a => (a === 'orto' ? '60' : a === '60' ? '45' : a === '45' ? '30' : a === '30' ? '15' : a === '15' ? '5' : a === '5' ? 'libre' : 'orto')) },
    partir: { sel: true, f: () => sel && setDlg({ uid: sel.uid, k: 'partir' }) }, comp: { sel: true, f: () => { if (!sel) return; setNodoPop(null); setDlg({ uid: sel.uid, k: 'comp' }); } }, unir: { sel: true, f: () => sel && unir(sel.uid) }, recortar: { f: () => setModo(m => (m === 'recortar' ? 'normal' : 'recortar')) }, arrastrar: { f: () => setModo(m => (m === 'arrastrar' ? 'normal' : 'arrastrar')) }, medir: { f: () => setModo(m => (m === 'medir' ? 'normal' : 'medir')) },
    principal: { f: nuevaPrincipal }, normal: { f: () => apiRef.current?.normalA() }, mover: { f: () => setGizmo(g => !g) }, zoomsel: { f: () => apiRef.current?.zoomSel() }, zoom: { f: () => setZoomCmd('menu') }, encajar: { f: () => setAjuste(n => n + 1) },
    planta: { f: () => apiRef.current?.vista('planta') }, alzado: { f: () => apiRef.current?.vista('alzado') }, perfil: { f: () => apiRef.current?.vista('perfil') }, iso: { f: () => apiRef.current?.vista('iso') },
    spools: { f: () => setWin(w => ({ ...w, spools: true })) }, vista: { f: () => setWin(w => ({ ...w, vista: true })) }, avisos: { f: () => setWin(w => ({ ...w, avisos: true })) }, captura: { f: () => setWin(w => ({ ...w, captura: true })) }, historial: { f: () => setWin(w => ({ ...w, historial: true })) }, explosion: { f: () => setExplosion(x => (x > 0 ? 0 : 0.8)) },
    bom: { f: () => setWin(w => ({ ...w, bom: true })) }, revision: { f: () => setWin(w => ({ ...w, revision: true })) }, lote: { f: () => setWin(w => ({ ...w, lote: true })) }, mas: { f: () => setWin(w => ({ ...w, mas: true })) },
    rama: { sel: true, f: () => sel && setDlg({ uid: sel.uid, k: 'rama' }) }, ruta: { sel: true, f: () => sel && setDlg({ uid: sel.uid, k: 'ruta' }) },
    nota: { f: () => setModo(m => (m === 'nota' ? 'normal' : 'nota')) }, notas: { f: () => setWin(w => ({ ...w, notas: !w.notas })) }, matriz: { sel: true, f: () => setWin(w => ({ ...w, matriz: !w.matriz })) },
    vant: { f: () => apiRef.current?.anterior() }, vsig: { f: () => apiRef.current?.siguiente() }, arbol: { f: () => setArbol(a => !a) },
    nuevoRed: { f: () => void redNuevo(avisar) }, cerrarRed: { f: () => void redCerrar(avisar) }, guardarRed: { f: () => void redGuardar(avisar) },
    deshacer: { f: deshacer }, rehacer: { f: rehacer }, copiar: { f: copiar }, pegar: { f: pegar },
    ramal: { sel: true, f: () => sel && ops.ramalAuto(sel) }, cont: { sel: true, f: () => sel && ops.continuacion(sel) }, bif: { sel: true, f: () => sel && ops.bifurcar(sel) }, trif: { sel: true, f: () => sel && ops.trifurcar(sel) },
    repetir: { sel: true, f: () => sel && repetir(sel) }, invertir: { sel: true, f: () => sel && invertir(sel.uid) }, editar: { sel: true, f: () => setWin(w => ({ ...w, edit: true })) }, eliminar: { sel: true, f: () => sel && eliminar(sel) },
  };
  /** Barras personalizadas (estilo AutoCAD): se arrastra un botón de la barra a la zona gráfica y se crea una barra flotante; se guardan en el navegador y se exportan/importan como .cpv. */
  type BarraP = { id: string; nombre: string; x: number; y: number; cmds: string[]; /** cerrada con la X: no se borra, se puede volver a mostrar */ oculta?: boolean };
  const [barrasP, setBarrasP] = useLocal<BarraP[]>('hvac.d3.barrasP', []);
  const sueltaCmd = (id: string, x: number, y: number, enBarra?: string) => {
    if (!regTb.current[id]) return;
    if (enBarra) { setBarrasP(b => b.map(q => (q.id === enBarra && !q.cmds.includes(id) ? { ...q, cmds: [...q.cmds, id] } : q))); return; }
    setBarrasP(b => [...b, { id: `${Date.now().toString(36)}`, nombre: `Barra ${b.length + 1}`, x: Math.max(0, x - 20), y: Math.max(0, y - 14), cmds: [id] }]); avisar('Barra personalizada creada: arrastra más botones sobre ella; clic derecho en un botón lo quita');
  };
  const exportaCpv = () => { const cfg = { cpv: 1, barras: barrasP, atajos, paletaModo, propios, variantes: leeVariantes(), obstaculos: obst }; const u = URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 1)], { type: 'application/json' })); const a = document.createElement('a'); a.href = u; a.download = 'visor.cpv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); avisar('Configuración guardada en visor.cpv'); };
  const importaCpv = async (f: File) => { try { const c = JSON.parse(await f.text()); if (c?.cpv !== 1) throw new Error('formato'); if (Array.isArray(c.barras)) setBarrasP(c.barras); if (c.atajos && typeof c.atajos === 'object') guardaAtajos({ ...ATAJOS0, ...c.atajos }); if (c.paletaModo === 'flot' || c.paletaModo === 'fijo') setPaletaModo(c.paletaModo); if (Array.isArray(c.propios)) guardaPropios(c.propios); if (Array.isArray(c.variantes)) { guardaVariantes(c.variantes); setVarsV(v => v + 1); } if (Array.isArray(c.obstaculos)) setObst(c.obstaculos); if (Array.isArray(c.ductos3d) && c.ductos3d.length) { useStore.getState().replaceRows(C, normalizarDuctos(c.ductos3d as DuctRow[]) as DuctRow[]); } avisar(`Configuración cargada de ${f.name}`); } catch { avisar('El archivo no es una configuración .cpv válida'); } };
  /** Marcadores de vista 1-9: Alt+Mayús+n guarda la vista actual, Alt+n vuelve a ella. */
  const [marcas, setMarcas] = useLocal<({ p: [number, number, number]; t: [number, number, number] } | null)[]>('hvac.d3.marcas', Array(9).fill(null));
  const guardaMarca = (i: number) => { const c = apiRef.current?.getCam(); if (!c) return; setMarcas(m => Array.from({ length: 9 }, (_, k) => (k === i ? c : m[k] ?? null))); avisar(`Marcador de vista ${i + 1} guardado`); };
  const irMarca = (i: number) => { const m = marcas[i]; if (!m) { avisar(`El marcador ${i + 1} está vacío: Alt+Mayús+${i + 1} guarda la vista actual`); return; } apiRef.current?.setCam(m); avisar(`Marcador de vista ${i + 1}`); };
  /** Líneas congeladas: no se pueden seleccionar ni editar hasta descongelarlas. */
  const [congeladas, setCongeladas] = useLocal<string[]>('hvac.d3.congeladas', []);
  const aislaLinea = (linea: string, modo: 'ocultar' | 'atenuar') => { setFLinea(linea); setFAire(''); setFModo(modo); avisar(`Línea ${linea}: ${modo === 'ocultar' ? 'aislada (el resto oculto)' : 'resto atenuado'}`); };
  const aislaAire = (a: string, modo: 'ocultar' | 'atenuar') => { setFAire(a); setFLinea(''); setFModo(modo); avisar(`Sistema ${infoAire(a as TipoAire).nombre}: ${modo === 'ocultar' ? 'aislado' : 'resto atenuado'}`); };
  const verTodo = () => { setFLinea(''); setFAire(''); avisar('Todas las líneas visibles'); };
  /** Edición directa: alinear / distribuir ramas, girar una rama con la rueda de ángulo y copiar propiedades. */
  const [alin, setAlin] = useState<{ eje: Eje3; modo: 'min' | 'centro' | 'max' }>({ eje: 'x', modo: 'min' }), [giro, setGiro] = useState<{ eje: Eje3; ang: string }>({ eje: 'z', ang: '15' });
  const [pinc, setPinc] = useState<{ fuente: string | null; campos: CampoProp[] }>({ fuente: null, campos: ['seccion', 'aislamiento'] });
  const elegidos = (): string[] => [...new Set([...(selUid ? [selUid] : []), ...multi])];
  const aplicaParches = (p: Record<string, Partial<DuctRow>>, txt: string) => {
    const f0 = useStore.getState().project[C] as DuctRow[], antes = new Set(colisiones3d(f0, layout3d(f0), 0).filter(c => c.libre < 0).map(c => [c.a, c.b].sort().join('|')));
    for (const [u, q] of Object.entries(p)) update(C, u, q);
    const f1 = useStore.getState().project[C] as DuctRow[], nuevas = colisiones3d(f1, layout3d(f1), 0).filter(c => c.libre < 0 && !antes.has([c.a, c.b].sort().join('|')));
    avisar(nuevas.length ? `${txt} · ⚠ ${nuevas.length} interferencia${nuevas.length === 1 ? '' : 's'} nueva${nuevas.length === 1 ? '' : 's'} (${nuevas[0].texto})` : txt);
  };
  const alinear = (dist: boolean) => { const p = dist ? planDistribuir(D, lay, elegidos(), alin.eje) : planAlinear(D, lay, elegidos(), alin.eje, alin.modo); if (typeof p === 'string') { avisar(p); return; } const n = Object.keys(p).length; if (!n) { avisar('Ya estaban alineadas'); return; } aplicaParches(p, `${dist ? 'Distribuidas' : 'Alineadas'} ${n} línea${n === 1 ? '' : 's'}`); };
  const planGiro = () => (sel ? planGiroLibre(D, lay, sel.uid, giro.eje, num(giro.ang)) : 'Selecciona un tramo');
  const aplicaGiro = () => { const p = planGiro(); if (typeof p === 'string') { avisar(p); return; } aplicaParches(p, `Rama girada ${num(giro.ang)}° alrededor de ${giro.eje.toUpperCase()}`); };
  const aplicaPincel = () => { const o = D.find(x => x.uid === pinc.fuente); if (!o) { avisar('Primero toma las propiedades de un tramo'); return; } const dest = elegidos().filter(u => u !== o.uid && !D.find(x => x.uid === u)?.comp); if (!dest.length) { avisar('Selecciona los tramos de destino (Ctrl+clic para varios)'); return; }
    const q = parcheProps(o, pinc.campos), p: Record<string, Partial<DuctRow>> = {}; for (const u of dest) p[u] = q;
    if (pinc.campos.includes('aire')) for (const u of dest) { const rz = raizDe(D, u); if (rz) p[rz.uid] = { ...(p[rz.uid] ?? {}), aire: o.aire }; }
    aplicaParches(p, `Propiedades copiadas a ${dest.length} tramo${dest.length === 1 ? '' : 's'}`); };
  // vistas previas en el 3D: giro de rama y matriz lineal
  useEffect(() => {
    const api = apiRef.current; if (!api) return;
    if (win.giro && sel) { const p = planGiro(); if (typeof p !== 'string') { const G = D.map(r => (p[r.uid] ? { ...r, ...p[r.uid] } : r)); api.previaSegs(segsRama(G, layout3d(G), sel.uid)); return () => api.previaSegs(null); } }
    if (win.matriz && raiz) { const n = Math.max(1, Math.min(50, Math.round(num(mx.n)))), d = [mx.dx, mx.dy, mx.dz].map(num); if (Number.isFinite(n) && d.every(Number.isFinite)) { const base = segsRama(D, lay, raiz.uid), segs: [number[], number[]][] = []; for (let i = 1; i <= n; i++) for (const [a, b] of base) segs.push([[a[0] + d[0] * i, a[1] + d[1] * i, a[2] + d[2] * i], [b[0] + d[0] * i, b[1] + d[1] * i, b[2] + d[2] * i]]); api.previaSegs(segs); return () => api.previaSegs(null); } }
    api.previaSegs(null);
  }, [win.giro, win.matriz, giro, mx, selUid, D]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Zoom estilo AutoCAD: Z, y después T (todo), V (ventana, se dibuja en la zona gráfica) o F (selección). */
  const [zoomCmd, setZoomCmd] = useState<null | 'menu' | 'ventana'>(null), [zRect, setZRect] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const acc = useRef<(e: KeyboardEvent) => void>(() => {});
  acc.current = e => {
    const t = e.target as HTMLElement; if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable || captura || document.querySelector('[role=dialog],[data-testid=dlg-dir3d],[data-testid=dlg-mover3d],[data-testid=dlg-comp3d],[data-testid=dlg-partir3d],[data-testid=dlg-codo3d],[data-testid=dlg-trans3d],[data-testid=rueda3d]')) return;
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey)) { e.preventDefault(); setBusca(''); setWin(w => ({ ...w, buscar: !w.buscar })); return; }
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-9]$/.test(e.code)) { e.preventDefault(); const i = Number(e.code.slice(5)) - 1; if (e.shiftKey) guardaMarca(i); else irMarca(i); return; }
    if (zoomCmd) { const kk = e.key.toLowerCase(); if (zoomCmd === 'menu' && !e.ctrlKey && !e.metaKey && !e.altKey && ['t', 'v', 'f'].includes(kk)) { e.preventDefault(); if (kk === 't') { setAjuste(n => n + 1); setZoomCmd(null); } else if (kk === 'f') { apiRef.current?.zoomSel(); setZoomCmd(null); } else setZoomCmd('ventana'); return; } if (e.key === 'Escape') { e.preventDefault(); setZoomCmd(null); setZRect(null); return; } if (e.key.length === 1 || e.key === 'Enter') { e.preventDefault(); return; } }
    const k = teclaDe(e); if (!k) return; const id = Object.keys(atajos).find(x => atajos[x] === k) ?? (k === 'Ctrl+Shift+Z' ? 'rehacer' : k === 'Backspace' ? 'eliminar' : undefined); if (!id || !ordenes[id]) return;
    if (ordenes[id].sel && !sel) return; e.preventDefault(); ordenes[id].f();
  };
  useEffect(() => { const f = (e: KeyboardEvent) => acc.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  const regTb = useRef<Record<string, { txt: string; tip: string; fn: () => void; dis: boolean }>>({});
  const tb = (id: string, txt: string, tip: string, fn: () => void, on = false, dis = false) => { regTb.current[id] = { txt, tip, fn, dis }; return <Button size="small" draggable onDragStart={(e: React.DragEvent) => { e.dataTransfer.setData('text/hvac-cmd', id); e.dataTransfer.setData('text/plain', txt); e.dataTransfer.effectAllowed = 'copy'; }} data-testid={`tb3-${id}`} appearance={on ? 'primary' : 'secondary'} title={tip} disabled={dis} onClick={fn} style={{ height: 'auto', minWidth: 62, padding: '3px 5px' }}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, opacity: dis ? 0.45 : 1 }}><Ico3d id={id} /><span style={{ fontSize: 10.5, lineHeight: '12px', whiteSpace: 'normal', textAlign: 'center', maxWidth: 74 }}>{txt}</span></span></Button>; };
  const cr = (id: string, txt: string, tip: string, fn: (b: DuctRow) => void) => tb(id, txt, tip, () => sel && fn(sel), false, !sel);
  // Árbol de especificaciones estilo CATIA: raíz, nodos con líneas de unión, casillas +/− y un icono por tramo
  const [plegados, setPlegados] = useState<Set<string>>(new Set());
  // Componentes de cada tramo, en orden de aguas arriba a aguas abajo, numerados «código-n» (codo o reducción de entrada, bridas, tubo, puntos y piezas de derivación)
  const pzA = piezas3d([...lay.values()]);
  /** Cota editada: no se admite una longitud con la que un codo ya no cabe (sin codo el ducto queda abierto y descolocado) */
  /** Cambia la longitud de un componente (damper, junta, reducción…) y readapta el resto del ducto: los tramos rectos contiguos (anterior y siguiente) ceden o recuperan esa longitud a partes iguales para que la línea no se alargue ni se acorte. Devuelve true si lo ha resuelto (aplicado o rechazado). */
  const longComp = (r: DuctRow, mm: number, modo?: string, forzar = false): boolean => {
    const pl = planLongComp(D, r.uid, mm, modo, forzar);
    if (pl.elegir) { setCede({ uid: r.uid, mm }); return true; } // dos vecinos: se pregunta cuál cede
    if (pl.error) { avisar(pl.error); setCotaV(v => v + 1); return true; }
    for (const [u, l] of Object.entries(pl.nuevo)) update(C, u, { longitud: l });
    if (pl.aviso) avisar(pl.aviso);
    return true;
  };
  const cotaLong = (u: string, mm: number) => {
    { const rr = D.find(x => x.uid === u); if (rr?.comp && longComp(rr, mm, undefined, true)) return; }
    const antes = piezas3d(Array.from(layout3d(D).values())).codos.length, con = (m: number) => piezas3d(Array.from(layout3d(D.map(r => (r.uid === u ? { ...r, longitud: m } : r))).values())).codos.length;
    if (con(mm) >= antes) { update(C, u, { longitud: mm }); return; }
    let min = mm; while (min < 20000 && con(min) < antes) min += 10;
    avisar(`Longitud no admitida: con ${Math.round(mm)} mm el codo no cabe en el tramo ${D.find(r => r.uid === u)?.codigo ?? ''}. Mínimo ≈ ${min} mm (o reduce la sección / usa un codo de radio menor)`);
    setCotaV(v => v + 1);
  };
  const nomBr = (sub: string) => (SECCIONES.find(x => x.sub === sub)?.titulo ?? sub).replace(/^Brida /, '').replace(/ para .*/, '');
  /** Piezas sueltas de un tramo, tal como se ven en pantalla: cada una se selecciona y se elimina por separado */
  const piezasDe = (r: DuctRow): { id: string; txt: string }[] => {
    if (r.comp?.pen) return ORDEN_PEN.map(id => ({ id, txt: NOM_PEN[id] }));
    const o: { id: string; txt: string }[] = [], un = unionesMap.get(r.uid);
    if (r.bridaIni) o.push({ id: 'brIni', txt: `Brida ${nomBr(r.bridaIni)}` }); else if (un) o.push({ id: 'brIni', txt: `Contrabrida ${nomBr(un.caraB.sub)}` });
    if (un) { const q = tornilleriaDe(un.caraB, 3); o.push({ id: 'junta', txt: `Junta de goma con tela 3 mm` }, { id: 'tor', txt: `Tornillería ${q.m}×${q.largo} · tuercas · 2 arandelas (${q.n} ud)` }); }
    if (r.bridaFin) o.push({ id: 'brFin', txt: `Brida ${nomBr(r.bridaFin)}` });
    return o;
  };
  /** Pieza del árbol (codo, reducción, tubo, componente…) elegida por separado dentro de un tramo: se marca en el 3D. */
  const [subSel, setSubSel] = useState<{ uid: string; i: number } | null>(null);
  useEffect(() => { if (subSel && subSel.uid !== selUid) { setSubSel(null); apiRef.current?.marcaPieza(null); } }, [selUid]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Posición (mm) y radio de marca de cada pieza que lista `compsDe`, en el mismo orden. */
  const compsPos = (r: DuctRow): ({ p: [number, number, number]; rad: number } | null)[] => {
    const t = lay.get(r.uid), L: ({ p: [number, number, number]; rad: number } | null)[] = [], med = (a: readonly number[], b: readonly number[]): [number, number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], tam = t ? (t.forma === 'circ' ? t.d : Math.max(t.a, t.h)) : 200;
    for (const c of pzA.codos) if (c.uid === r.uid) { const th = c.theta / 2, k = c.R * Math.sin(th), h = c.R * (1 - Math.cos(th)); L.push({ p: [c.a[0] + c.uA[0] * k + c.n[0] * h, c.a[1] + c.uA[1] * k + c.n[1] * h, c.a[2] + c.uA[2] * k + c.n[2] * h], rad: Math.max(120, tam * 0.6) }); }
    for (const q of pzA.reductores) if (q.uid === r.uid) L.push({ p: med(q.p0, q.p1), rad: Math.max(120, tam * 0.6) });
    for (const q of pzA.derivs) if (q.uid === r.uid) L.push({ p: [q.p0[0], q.p0[1], q.p0[2]], rad: Math.max(120, tam * 0.6) });
    for (const q of pzA.pantalones) if (q.uid === r.uid) L.push({ p: [q.p0[0], q.p0[1], q.p0[2]], rad: Math.max(120, tam * 0.6) });
    if (r.comp || !esSoloCodo(r)) L.push(t ? { p: med(t.p0, t.p1), rad: Math.max(120, tam * 0.6) } : null);
    for (const q of [...(r.puntos ?? [])].sort((x, y) => x.d - y.d)) L.push(t && t.long > 0 ? { p: [t.p0[0] + t.v[0] * q.d, t.p0[1] + t.v[1] * q.d, t.p0[2] + t.v[2] * q.d], rad: 100 } : null);
    return L;
  };
  const compsDe = (r: DuctRow): string[] => { const t = lay.get(r.uid), L: string[] = [], dm = (x: { forma: string; d: number; a: number; h: number }) => (x.forma === 'circ' ? `Ø${x.d}` : `${x.a}x${x.h}`);
    for (const c of pzA.codos) if (c.uid === r.uid) L.push(`Codo ${Math.round(c.theta * 180 / Math.PI)}°${c.tipo === 'recto' ? ' (tramos rectos)' : c.tipo === 'dosRadios' ? ' (dos radios)' : ''}`);
    for (const q of pzA.reductores) if (q.uid === r.uid) L.push(`Reducción ${dm(q.A)} → ${dm(q.B)}`);
    for (const q of pzA.derivs) if (q.uid === r.uid) L.push(`Derivación ${q.tipo === 'zapato' ? 'zapato' : 'en T con radio'}`);
    for (const q of pzA.pantalones) if (q.uid === r.uid) L.push('Pantalón');
    if (r.comp || !esSoloCodo(r)) L.push(r.comp ? `Componente: ${r.comp.nombre}` : `Tubo ${t ? dm(t) : ''}${t ? ` · ${Math.round(t.long)} mm` : ''}`);
    for (const q of [...(r.puntos ?? [])].sort((x, y) => x.d - y.d)) L.push(`${q.nombre} (a ${Math.round(q.d)} mm)`);
    // unión circular sin brida con su continuación: remaches de Ø4 cada ~150 mm de perímetro (solo se cuentan, no se dibujan)
    if (!r.bridaFin && t?.forma === 'circ' && D.some(x => x.continuaDe === r.uid)) L.push(`Remaches Ø4 (${Math.max(4, Math.ceil(Math.PI * t.d / 150))} ud)`);
    // unión embridada con el tramo siguiente: junta y un juego de tornillería por taladro (tornillo, tuerca y 2 arandelas)
    return L; };
  /** Alarga (d>0) o encoge (d<0) un lado del tramo seleccionado (1 = inicio, 2 = final). Si el cambio hace que se corte con otro elemento, se deshace. */
  const ajustaLado = (lado: 1 | 2, d: number) => {
    if (!sel || !Number.isFinite(d) || !d) return; const f0 = useStore.getState().project[C] as DuctRow[], r = f0.find(x => x.uid === sel.uid), t = lay.get(sel.uid); if (!r || !t) return;
    const cont = f0.find(x => x.continuaDe === r.uid), prev = r.continuaDe ? f0.find(x => x.uid === r.continuaDe) : undefined, minDe = (x: DuctRow) => (x.forma === 'Circular-espiro' ? 80 : 100), MIN = minDe(r), L = r.longitud ?? t.long;
    const cambios: { uid: string; antes: Partial<DuctRow>; despues: Partial<DuctRow> }[] = [], pon = (x: DuctRow, p: Partial<DuctRow>) => { const antes: Partial<DuctRow> = {}; for (const k of Object.keys(p) as (keyof DuctRow)[]) (antes as Record<string, unknown>)[k] = x[k]; cambios.push({ uid: x.uid, antes, despues: p }); };
    if (lado === 2) {
      if (L + d < MIN) { avisar(`El tramo no puede quedar a menos de ${MIN} mm`); return; }
      pon(r, { longitud: L + d });
      if (cont) { const Lc = cont.longitud ?? lay.get(cont.uid)?.long ?? 0; if (Lc - d < minDe(cont)) { avisar(`El tramo siguiente (${cont.codigo ?? ''}) no puede quedar a menos de ${minDe(cont)} mm`); return; } pon(cont, { longitud: Lc - d }); }
    } else {
      if (L + d < MIN) { avisar(`El tramo no puede quedar a menos de ${MIN} mm`); return; }
      if (prev) { const Lp = prev.longitud ?? lay.get(prev.uid)?.long ?? 0; if (Lp - d < minDe(prev)) { avisar(`El tramo anterior (${prev.codigo ?? ''}) no puede quedar a menos de ${minDe(prev)} mm`); return; } pon(r, { longitud: L + d }); pon(prev, { longitud: Lp - d }); }
      else if (!r.padre) pon(r, { longitud: L + d, x0: Math.round((r.x0 ?? 0) - t.v[0] * d), y0: Math.round((r.y0 ?? 0) - t.v[1] * d), z0: Math.round((r.z0 ?? 0) - t.v[2] * d) });
      else { avisar('El inicio de un ramal nace del final de su tramo padre: ajusta el padre o usa Mover'); return; }
    }
    const antesC = new Set(colisiones3d(f0, lay, 0).filter(c => c.libre < 0).map(c => [c.a, c.b].sort().join('|')));
    for (const c of cambios) update(C, c.uid, c.despues);
    const f1 = useStore.getState().project[C] as DuctRow[], nuevas = colisiones3d(f1, layout3d(f1), 0).filter(c => c.libre < 0 && !antesC.has([c.a, c.b].sort().join('|')));
    if (nuevas.length) { for (const c of cambios) update(C, c.uid, c.antes); avisar(`No se realiza: el tramo ${lado === 1 ? 'por el lado 1' : 'por el lado 2'} cortaría con otro elemento (${nuevas[0].texto})`); return; }
    avisar(`Lado ${lado}: ${d > 0 ? 'alargado' : 'encogido'} ${Math.abs(d)} mm · longitud ${L + d} mm`);
  };
  useEffect(() => { try { localStorage.setItem('hvac.d3.paletaAb', paletaAb ? '1' : '0'); } catch { /* */ } }, [paletaAb]);
  const setPaletaModo = (m: 'flot' | 'fijo') => { setPaletaModoS(m); try { localStorage.setItem('hvac.d3.paleta', m); } catch { /* */ } };
  /** Dónde se imantaría una ficha soltada sobre el tramo señalado: al inicio, al final o a un punto del tubo. */
  /** Aviso (no bloquea) si la pieza queda pegada a un codo, derivación, pantalón o a otro componente: dist. < 150 mm. */
  const proximidad = (im: { uid: string; modo: 'ini' | 'fin' | 'medio'; d: number }): string | null => {
    const row = D.find(x => x.uid === im.uid), t = lay.get(im.uid); if (!row || !t) return null; const L = t.long, d0 = im.modo === 'ini' ? 0 : im.d, d1 = L - d0;
    const elem = (uid: string): { nombre: string; esComp: boolean } | null => { const r = D.find(x => x.uid === uid); if (!r) return null; if (r.comp) return { nombre: r.comp.nombre, esComp: true }; if (pzA.codos.some(c => c.uid === uid)) return { nombre: 'un codo', esComp: false }; if (pzA.derivs.some(q => q.uid === uid) || pzA.pantalones.some(q => q.uid === uid)) return { nombre: 'una derivación', esComp: false }; return null; };
    const ini = elem(row.uid), fin = (() => { const s2 = D.find(x => x.continuaDe === row.uid); const e = s2 ? elem(s2.uid) : null; if (e) return e; const rm = D.find(x => x.padre === row.uid && x.deriv); return rm ? { nombre: 'una derivación', esComp: false } : null; })();
    const av: string[] = [];
    if (ini && !(ini.esComp && d0 === 0) && d0 < 150 && !(row.comp && im.modo === 'ini')) av.push(`queda a ${Math.round(d0)} mm de ${ini.nombre} del inicio`);
    if (fin && !(fin.esComp && d1 === 0) && d1 < 150) av.push(`queda a ${Math.round(d1)} mm de ${fin.nombre} del final`);
    return av.length ? av.join('; ') : null;
  };
  const imanDe = (h: { uid: string; d: number; long: number; p: [number, number, number] }, n: NodoFicha, cota?: { mm: number; desde: 'ini' | 'fin' }) => {
    const r = D.find(x => x.uid === h.uid), t = lay.get(h.uid); if (!r || !t) return null;
    const L = h.long, minP = r.forma === 'Circular-espiro' ? 80 : 100, thr = Math.min(250, 0.2 * L), punto = n.col?.t === 'punto';
    let modo: 'ini' | 'fin' | 'medio' = 'medio', d = Math.round(h.d / 10) * 10;
    if (!punto) { if (L < 2 * minP || h.d >= L - thr) modo = 'fin'; else if (h.d <= thr) modo = 'ini'; }
    if (cota) { d = Math.max(0, Math.min(L, cota.desde === 'ini' ? cota.mm : L - cota.mm)); modo = d <= 0.5 ? 'ini' : d >= L - 0.5 ? 'fin' : 'medio'; if (modo === 'ini') d = 0; else if (modo === 'fin') d = L; }
    else if (modo === 'medio') d = Math.max(punto ? 50 : minP, Math.min(L - (punto ? 50 : minP), d)); else d = modo === 'fin' ? L : 0;
    const p = [0, 1, 2].map(k => t.p0[k] + (t.p1[k] - t.p0[k]) * (d / L)) as [number, number, number], rad = (t.forma === 'circ' ? t.d : Math.max(t.a, t.h)) * 0.35 + 30;
    const mot = motivoColoca(n, { uid: h.uid, modo, d }), prox = mot ? null : proximidad({ uid: h.uid, modo, d });
    return { uid: h.uid, modo, d, p, rad, texto: `${n.titulo} → ${modo === 'fin' ? 'final' : modo === 'ini' ? 'inicio' : `${d} mm del inicio`} del tramo ${r.codigo ?? ''}${r.linea ? ` (${r.linea})` : ''}${mot ? ` · ✗ ${mot}` : prox ? ` · ⚠ ${prox}` : ''}`, mot };
  };
  /** Longitud de la pieza «Te» que se aloja entre dos ductos: la anchura del tramo, entre 200 y 600 mm. */
  const largoTe = (r: DuctRow) => { const w = r.forma === 'Circular' || r.forma === 'Circular-espiro' ? (r.fDiam ?? r.eDiam ?? 200) : Math.max(r.fAncho ?? r.eAncho ?? 200, r.fAlto ?? r.eAlto ?? 200); return Math.min(600, Math.max(200, Math.ceil(w / 50) * 50)); };
  /** ¿Se puede colocar la ficha donde se ha imantado? Devuelve el motivo si no (la pieza «vuelve» al sitio de donde se arrastró). */
  const motivoColoca = (n: NodoFicha, im: { uid: string; modo: 'ini' | 'fin' | 'medio'; d: number }): string | null => {
    const col = n.col; if (!col) return 'Esta entrada no se coloca arrastrando'; const row = D.find(x => x.uid === im.uid), t = lay.get(im.uid); if (!row || !t) return 'No existe el tramo';
    if (col.t === 'punto') return null;
    const circ = row.forma === 'Circular' || row.forma === 'Circular-espiro', minP = row.forma === 'Circular-espiro' ? 80 : 100;
    if (im.modo === 'ini' && !row.continuaDe && !(col.t === 'brida' && !row.padre)) return 'El inicio de una línea principal o de un ramal solo admite bridas y puntos';
    if (col.t === 'accion' && col.id === 'codo' && im.modo === 'medio' && !circ) return 'Un codo no se puede insertar en mitad de un conducto rectangular u oval; ponlo en un extremo';
    if (col.t === 'brida') { const e = estadoFicha(n, tipoBaseDeFila(row), diamDeFila(row), []); return e.ok ? null : e.motivo ?? 'No vale para este tramo'; }
    const base = im.modo === 'ini' && row.continuaDe ? D.find(x => x.uid === row.continuaDe) ?? row : row;
    let largo = 0;
    { const e = estadoFicha(n, tipoBaseDeFila(base), diamDeFila(base), catalogoComp(base)); if (!e.ok) return e.motivo ?? 'No existe para este tramo'; } // coherencia: la ficha debe servir al tipo y forma del ducto
    if (col.t === 'accion' && col.id === 'trans') { const rc = perfil3d(base).forma !== 'circ'; if (n.sub === 'transRect' && !rc) return 'La transición rectangular es para un tramo rectangular; este tramo es circular (usa «circular-rectangular»)'; if (n.sub === 'transCirc' && rc) return 'La transición circular es para un tramo circular; este tramo es rectangular (usa «circular-rectangular»)'; }
    if (col.t === 'linea' || col.t === 'generica') {
      const it = col.t === 'generica' ? itemDe(n, col.largo) : itemsDeFicha(col, catalogoComp(base))[0];
      if (!it) return estadoFicha(n, tipoBaseDeFila(base), diamDeFila(base), catalogoComp(base)).motivo ?? 'No existe para este tramo';
      const mot = motivoNoInsertar(D, base.uid, it); if (mot) return mot; largo = it.largo;
    } else if (col.t === 'accion' && (col.id === 'd45' || col.id === 'd90' || col.id === 'dcono')) largo = largoTe(base);
    if (!largo) return null;
    // hueco: ambos ductos ceden longitud
    const L = t.long;
    if (im.modo === 'medio') { const cap = Math.max(0, L - 2 * minP); if (cap < largo) return `No hay longitud suficiente en el tramo para alojar la pieza (${largo} mm; disponibles ${cap} mm)`; return null; }
    const h = opsSil.huecoEntre(D, base.uid); if (h && h.cap < largo) return `No hay longitud suficiente en los dos ductos para alojar la pieza (${largo} mm; disponibles ${h.cap} mm)`;
    return null;
  };
  /** Coloca una ficha del apartado «Componentes» en el tramo, según donde se haya imantado (la pieza hereda el tipo, medidas y aire del tramo). */
  const [propios, setPropios] = useState<PropioComp[]>(() => { try { return JSON.parse(localStorage.getItem('hvac.d3.propios') || '[]'); } catch { return []; } });
  const guardaPropios = (p: PropioComp[]) => { setPropios(p); try { localStorage.setItem('hvac.d3.propios', JSON.stringify(p)); } catch { /* sin almacenamiento */ } };
  const itemDe = (n: NodoFicha, largo: number): CompItem => { const pr = n.sub.startsWith('propio:') ? propios.find(x => 'propio:' + x.id === n.sub) : undefined; return pr ? { clave: `propio:${pr.id}`, kind: pr.kind as CompItem['kind'], familia: pr.familia, nombre: pr.nombre, detalle: 'biblioteca propia', largo: pr.largo, dSal: null, ficha: pr.ficha, copic: pr.copic ?? '', masa: pr.masa ?? null, avisos: [], cierra: false } : itemGenerico(n, largo); };
  const propioDeSel = () => { if (!sel?.comp) { avisar('Selecciona un componente colocado (damper, válvula, junta…) para guardarlo en tu biblioteca'); return; } const t = lay.get(sel.uid), nombre = (window.prompt('Nombre del componente propio', sel.comp.nombre) ?? '').trim(); if (!nombre) return; guardaPropios([...propios, { id: Date.now().toString(36), nombre, kind: sel.comp.kind, familia: sel.comp.ficha, ficha: sel.comp.ficha, sub: sel.comp.sub, copic: sel.comp.copic, masa: sel.comp.masa ?? null, largo: Math.round(t?.long ?? sel.longitud ?? 300) }]); avisar(`«${nombre}» guardado en Mis componentes`); };
  const propiosNodos: NodoFicha[] = propios.map(x => ({ sub: 'propio:' + x.id, titulo: x.nombre, num: '', top: 'propios', hijos: [], col: { t: 'generica', largo: x.largo } }));
  /** Apartado de Componentes (módulo 6 → «7» en el menú) de un componente colocado: el guardado al insertarlo o, si falta, el que mejor coincide con su nombre */
  const subDeComp = (r: DuctRow): string | null => { const c = r.comp; if (!c) return null; if (c.sub && SECCIONES.some(x => x.sub === c.sub)) return c.sub; const b = buscarSecciones(c.nombre).filter(x => !x.conHijos); return (b[0] ?? buscarSecciones(c.nombre.split(' ').slice(0, 2).join(' '))[0])?.sub ?? null; };
  const verFicha = (r: DuctRow) => { const sub = subDeComp(r); if (!sub) { avisar('Este componente no tiene ficha asociada en Componentes'); return; } const q = new URLSearchParams({ ficha: sub }), t = lay.get(r.uid); const rect = r.forma === 'Rectangular' || r.forma === 'Oval';
    const d = r.fDiam ?? r.eDiam, a = r.fAlto ?? r.eAlto ?? t?.h, b = r.fAncho ?? r.eAncho ?? t?.a; if (!rect && d != null) q.set('d', String(d)); else if (rect && a != null && b != null) { q.set('a', String(a)); q.set('b', String(b)); } else if (t?.forma === 'circ') q.set('d', String(t.d));
    const w = window.open(`${location.href.split('#')[0]}#${q.toString()}`, '_blank'); if (!w) avisar('El navegador ha bloqueado la nueva pestaña: permite las ventanas emergentes para este sitio'); };
  /** Si la ficha admite varias piezas (p. ej. reducciones a distintos Ø), se propone la más próxima por debajo del Ø del tramo (no la más pequeña de la serie). */
  const elige = (its: CompItem[], d: number | null) => { if (its.length > 1 && d != null && its.every(i => i.kind === 'reduccion' && i.dSal != null)) { const m = its.filter(i => i.dSal! < d).sort((a, b) => b.dSal! - a.dSal!)[0]; if (m) return m; } return its[0]; };
  const colocaFicha = (n: NodoFicha, im: { uid: string; modo: 'ini' | 'fin' | 'medio'; d: number }) => {
    const col = n.col; if (!col) return; const f = () => useStore.getState().project[C] as DuctRow[]; let uid = im.uid;
    const row0 = f().find(x => x.uid === uid); if (!row0) return;
    const mot0 = motivoColoca(n, im); if (mot0) { avisar(mot0); return; }
    if (col.t === 'punto' && col.cat === 'pen') {
      if (im.modo === 'ini') { if (!row0.continuaDe) { avisar('Una penetración no se puede poner en el inicio de una línea: marca un punto del tramo o su final'); return; } uid = row0.continuaDe; }
      const Lr = lay.get(uid)?.long ?? 0, m = opsSil.insertarPen(uid, im.modo === 'medio' && im.d < Lr - 0.5 ? im.d : null, null, n.sub, n.titulo, window.confirm('Bridas de la penetración:\n\nAceptar = ESTANCAS (tipo 2, según 7.14.3)\nCancelar = NO ESTANCAS (tipo 1)')); avisar(m ?? `${n.titulo} insertada${im.modo === 'medio' ? ` a ${im.d} mm del inicio, hacia el final` : ''}: puedes seguir con un ducto desde su brida`); return;
    }
    if (col.t === 'punto') { const m = opsSil.punto(uid, { cat: col.cat, sub: n.sub, nombre: n.titulo, d: im.d, e1: null }); avisar(m ?? `${n.titulo} añadido a ${im.d} mm del inicio`); return; }
    if (n.sub === 'rejImp') {
      if (im.modo !== 'fin') { avisar('La rejilla cierra el ducto: suéltala sobre el extremo final del tramo'); return; }
      if (f().some(x => x.continuaDe === uid)) { avisar('Ese tramo continúa con otro: la rejilla solo va en el extremo final de una línea'); return; }
      const cf = rejCfg.current; if (!cf) { avisar('Rejilla circular o sin configurar: elige en 7.8.6 una rejilla rectangular y pulsa «Insertar en 3D»'); return; }
      if (row0.forma !== 'Rectangular') { avisar('La rejilla rectangular solo se acopla a un ducto rectangular'); return; }
      const dc = ductoDeRejilla(cf.L, cf.H), a = row0.eAncho ?? row0.fAncho, b = row0.eAlto ?? row0.fAlto;
      if (a == null || b == null || Math.abs(a - dc.a) > 1 || Math.abs(b - dc.b) > 1) { avisar(`${cf.des}: el ducto debe medir ${dc.a}×${dc.b} mm (7,5 mm de holgura interior por cara); este tramo mide ${a ?? '—'}×${b ?? '—'}`); return; }
      const it0: CompItem = { clave: 'gen:rejImp', kind: 'terminal', familia: 'Difusores y rejillas', nombre: cf.des, detalle: `${cf.L}×${cf.H}`, largo: fondoRej(cf.comp), dSal: null, ficha: 'Rejillas de impulsión', copic: '', masa: null, avisos: [], cierra: true };
      const mot1 = motivoNoInsertar(f(), uid, it0); if (mot1) { avisar(mot1); return; }
      const mr = opsSil.insertarCompHueco(uid, it0); if (mr) { avisar(mr); return; }
      const nu = useStore.getState().selected[C], rn = (useStore.getState().project[C] as DuctRow[]).find(x => x.uid === nu);
      if (rn?.comp) update(C, rn.uid, { comp: { ...rn.comp, sub: 'rejImp', rej: cf } }); avisar(`${cf.des} colocada al final del ducto ${dc.a}×${dc.b}`); return;
    }
    if (im.modo === 'ini') {
      if (col.t === 'brida' && !row0.padre && !row0.continuaDe) { const m = opsSil.brida(uid, n.sub, false); avisar(m ?? 'Brida puesta en el inicio'); return; }
      if (row0.continuaDe) uid = row0.continuaDe; else { avisar('El inicio de una línea principal o de un ramal solo admite bridas (línea principal) y puntos; suéltalo hacia el final'); return; }
    } else if (im.modo === 'medio') { const m = opsSil.partir(uid, im.d, true); if (m) { avisar(m); return; } }
    const row = f().find(x => x.uid === uid); if (!row) return;
    if (col.t === 'brida') { const m = opsSil.brida(uid, n.sub, true); avisar(m ?? 'Brida puesta'); return; }
    if (col.t === 'accion' && (col.id === 'd45' || col.id === 'd90' || col.id === 'dcono') && f().some(x => x.continuaDe === uid)) { // te entre dos ductos: ambos reducen su longitud
      const m = opsSil.insertarCompHueco(uid, { ...itemGenerico(n, largoTe(row)), nombre: 'Te' });
      if (m) { avisar(m); return; }
      const nu = useStore.getState().selected[C]; if (nu) setDlg({ uid: nu, k: 'deriv', t: col.id === 'd45' ? '45' : col.id === 'd90' ? '90' : 'cono' }); return;
    }
    if (col.t === 'accion') {
      if (col.id === 'cont') ops.continuacion(row); else if (col.id === 'codo') setDlg({ uid, k: 'codo', d: col.ang }); else if (col.id === 'trans') setDlg({ uid, k: 'trans', ini: n.sub }); else setDlg({ uid, k: 'deriv', t: col.id === 'd45' ? '45' : col.id === 'd90' ? '90' : 'cono' }); return;
    }
    const tipo = tipoBaseDeFila(row), cat = catalogoComp(row), it = col.t === 'generica' ? itemDe(n, col.largo) : elige(itemsDeFicha(col, cat), diamDeFila(row));
    if (!it) { avisar(estadoFicha(n, tipo, diamDeFila(row), cat).motivo ?? 'No existe para este tramo'); return; }
    const mot = motivoNoInsertar(f(), uid, it); if (mot) { avisar(mot); return; }
    const mh = opsSil.insertarCompHueco(uid, it); if (mh) avisar(mh); else { const nu = useStore.getState().selected[C], rn = (useStore.getState().project[C] as DuctRow[]).find(x => x.uid === nu); if (rn?.comp && !rn.comp.sub) update(C, rn.uid, { comp: { ...rn.comp, sub: n.sub.startsWith('propio:') ? propios.find(x => 'propio:' + x.id === n.sub)?.sub : n.sub } }); }
  };
  const rejCfg = useRef<CfgRejilla | null>(null);
  const [pendiente, setPendiente] = useState<NodoFicha | null>(null), [cotaIns, setCotaIns] = useState<{ mm: string; desde: 'ini' | 'fin' }>({ mm: '', desde: 'ini' });
  const [cambiaC, setCambiaC] = useState<{ uid: string; q: string } | null>(null);
  /** Candidatos para cambiar un componente: los del catálogo de su línea con la misma sección (sin reducciones, transiciones ni penetraciones). */
  const candidatosCambio = (c: DuctRow): CompItem[] => { const lv = vecinosLongComp(D, c.uid, lay), base = lv.ant ?? lv.sig ?? c, d = diamDeFila(c); return catalogoComp(base).filter(i => i.kind !== 'reduccion' && i.kind !== 'transicion' && (i.dSal == null || i.dSal === d) && i.clave !== (c.comp?.sub ? 'gen:' + c.comp.sub : '')); };
  const cambiaPor = (c: DuctRow, it: CompItem) => {
    const pl = planLongComp(D, c.uid, it.largo, undefined, true); if (pl.error) { avisar(pl.error); return; }
    const m0 = opsSil.cambiarComp(c.uid, it, true); if (m0) { avisar(m0); return; } // solo valida
    if (pl.elegir) { setCambiaC(null); setCede({ uid: c.uid, mm: it.largo, it }); return; }
    const m = opsSil.cambiarComp(c.uid, it); if (m) { avisar(m); return; }
    for (const [u, l] of Object.entries(pl.nuevo)) update(C, u, { longitud: l });
    setCambiaC(null); setSelected(C, c.uid); avisar(`${c.comp?.nombre} cambiado por ${it.nombre}${pl.aviso ? ` · ${pl.aviso}` : ''}`);
  };
  const [libre, setLibre] = useState<{ on: boolean; z: string; paso: string; dir: Dir3; x: string; y: string }>({ on: false, z: '0', paso: '10', dir: '+X', x: '', y: '' });
  const num0 = (t: string, def: number) => { const v = Number(t.replace(',', '.')); return t.trim() !== '' && isFinite(v) ? v : def; };
  /** Coloca el componente «suelto» en el espacio (línea independiente); toma tipo y medidas del tramo seleccionado (o del último). */
  const libreOk = (n: NodoFicha) => n.col?.t === 'linea' || n.col?.t === 'generica' || n.col?.t === 'brida' || (n.col?.t === 'punto' && n.col.cat !== 'pen'); // las acciones (codo, derivación, transición) y la penetración calculada van sobre un tramo
  const colocaLibre = (n: NodoFicha, pos: [number, number, number]) => {
    const col = n.col; if (!col || !libreOk(n)) { avisar('Este elemento solo se coloca sobre un tramo (no admite posición libre)'); return; }
    // Sin ningún ducto en el proyecto (o solo con componentes), el componente abre una línea principal con un ducto de referencia por defecto (circular Ø200, sin guardarlo).
    const ref = (selUid && D.find(x => x.uid === selUid && !x.comp)) || [...D].reverse().find(x => !x.comp) || [...D].reverse()[0] || ({ ...newDuct(), forma: 'Circular', fDiam: 200, eDiam: 200 } as DuctRow); if (!ref) { avisar('Selecciona antes un tramo de referencia: de él toma el tipo de ducto y las medidas'); return; }
    const cat = catalogoComp(ref), it = col.t === 'generica' ? itemDe(n, col.largo) : col.t === 'brida' || col.t === 'punto' ? itemDe(n, col.t === 'brida' ? 60 : 100) : col.t === 'linea' ? elige(itemsDeFicha(col, cat), diamDeFila(ref)) : null;
    if (!it) { avisar(estadoFicha(n, tipoBaseDeFila(ref), diamDeFila(ref), cat).motivo ?? 'No existe para el tramo de referencia'); return; }
    const m = opsSil.insertarCompLibre(ref.uid, it, pos, libre.dir, {}, ref); avisar(m ?? `${n.titulo} colocado en X ${pos[0]} · Y ${pos[1]} · Z ${pos[2]} (línea independiente; usa «Mover pieza (G)» para ajustarlo)`);
  };
  const cotaDe = (): { mm: number; desde: 'ini' | 'fin' } | undefined => { const v = Number(cotaIns.mm.replace(',', '.')); return cotaIns.mm.trim() !== '' && isFinite(v) && v >= 0 ? { mm: v, desde: cotaIns.desde } : undefined; };
  useEffect(() => { alRecibirInsertar3d((sub, cfg) => { if (sub === 'rejImp') rejCfg.current = (cfg as CfgRejilla | null | undefined) ?? null; const n = [...arbolFichas().flatMap(t => (t.hijos.length ? t.hijos : [t]))].find(x => x.sub === sub); if (n?.col) { setPendiente(n); avisar(`«${n.titulo}»: haz clic sobre el tramo donde colocarla; sigue activa para colocar más (Esc termina)`); } }); return () => alRecibirInsertar3d(null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!pendiente) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPendiente(null); apiRef.current?.fantasma(null); setIman(''); avisar('Inserción terminada'); } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [pendiente]); // eslint-disable-line react-hooks/exhaustive-deps
  const aniadeAlFinal = (n: NodoFicha) => { if (!sel) { avisar('Selecciona un tramo para poner el componente al final'); return; } colocaFicha(n, { uid: sel.uid, modo: n.col?.t === 'punto' ? 'medio' : 'fin', d: n.col?.t === 'punto' ? Math.round(lay.get(sel.uid)?.long ?? 1000) : 0 }); };
  const [fant, setFant] = useState<{ x: number; y: number; txt: string; vuelve: boolean } | null>(null), origenDrag = useRef<{ x: number; y: number } | null>(null), rechazado = useRef(false);
  /** Inicio/fin del arrastre de una ficha: la pieza que se ve es propia (sigue al ratón y, si no se puede insertar, vuelve «en el aire» al sitio de origen). */
  const arrastraFicha = (n: NodoFicha | null, ev?: React.DragEvent<HTMLElement>) => {
    dragFicha.current = n;
    if (n && ev) { const r = ev.currentTarget.getBoundingClientRect(); origenDrag.current = { x: r.left + 24, y: r.top + r.height / 2 }; rechazado.current = false; const im = new Image(); im.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; ev.dataTransfer.setDragImage(im, 0, 0); setFant({ x: ev.clientX, y: ev.clientY, txt: n.titulo, vuelve: false }); return; }
    apiRef.current?.fantasma(null); setIman('');
    if (rechazado.current) { window.setTimeout(() => setFant(null), 500); } else setFant(null);
  };
  useEffect(() => { const f = (e: DragEvent) => { if (!dragFicha.current || rechazado.current) return; setFant(p => (p ? { ...p, x: e.clientX, y: e.clientY } : p)); }; window.addEventListener('dragover', f, true); return () => window.removeEventListener('dragover', f, true); }, []);
  const refPal = sel ?? D[0], tipoPal = refPal ? tipoBaseDeFila(refPal) : ('circular' as ReturnType<typeof tipoBaseDeFila>), catPal = refPal ? catalogoComp(refPal) : [];
  const calcularTramo = (r: DuctRow) => {
    const q = r.eCaudal ?? 0, circ = esCirc(r), d = r.fDiam ?? r.eDiam ?? 0, a = r.fAncho ?? r.eAncho ?? 0, h = r.fAlto ?? r.eAlto ?? 0;
    const err: string[] = [], av: string[] = [];
    if (r.eCaudal != null && !(q > 0)) err.push('El caudal debe ser mayor que 0');
    if (circ) { if (!(d > 0)) err.push('Falta el Ø (debe ser mayor que 0)'); else if (d < 50) av.push(`Ø${d} mm muy pequeño (mínimo habitual 80 mm)`); if (r.forma === 'Circular-espiro' && d > 0 && !espiroSerie(r.aislado).includes(d)) err.push(`Ø${d} no existe en espirotubo${r.aislado ? ' aislado (tabla 4S-1)' : ''} (serie: ${espiroSerie(r.aislado).join(', ')})`); }
    else { if (!(a > 0) || !(h > 0)) err.push('Faltan el ancho o el alto (deben ser mayores que 0)'); else { const rel = Math.max(a, h) / Math.min(a, h); if (rel > 3.5) err.push(`Relación de lados ${rel.toFixed(2)} > 3,5 (máximo permitido)`); if (Math.min(a, h) < 100) av.push('Lado menor de 100 mm'); } }
    if (!(r.longitud && r.longitud > 0)) err.push('Longitud nula o sin definir'); else if (r.longitud < (r.forma === 'Circular-espiro' ? 80 : 100) && !r.comp) err.push(`Longitud ${r.longitud} mm menor que el tramo mínimo (${r.forma === 'Circular-espiro' ? 80 : 100} mm)`);
    for (const x of validar(D, lay).filter(x => x.uid === r.uid && x.tipo !== 'medidas')) err.push(x.texto);
    const A = circ ? Math.PI * (d / 1000) ** 2 / 4 : (a / 1000) * (h / 1000), dh = circ ? d : a + h > 0 ? (2 * a * h) / (a + h) : 0;
    if (!q || !A) { err.unshift('Faltan el caudal o las medidas para calcular'); }
    const v = A > 0 ? q / 3600 / A : 0, vt = r.velTeorica, dd = r.dhDiagrama ?? dhDeLinea(r.linea);
    if (v > 25) av.push(`Velocidad muy alta (${v.toFixed(1)} m/s)`);
    const cuerpo = !q || !A ? [] : [`Velocidad: ${v.toFixed(2)} m/s${vt ? ` (teórica ${vt} m/s · ${Math.abs(v - vt) / vt <= 0.1 ? 'conforme ±10 %' : 'fuera de ±10 %'})` : ''}`, `Ø hidráulico: ${dh.toFixed(0)} mm${dd ? ` (diagrama ${dd} mm · ${Math.abs(dh - dd) / dd <= 0.1 ? 'conforme ±10 %' : 'fuera de ±10 %'})` : ''}`];
    const txt = [...err.map(e => `⛔ ${e}`), ...av.map(e => `⚠ ${e}`), ...cuerpo].join('\n');
    setCalcRes(txt); setCalcErr(err.length > 0); avisar(`Tramo ${r.codigo ?? ''} ${r.linea ?? ''}: ${err.length ? `${err.length} error(es): ` : ''}${txt.replace(/\n/g, ' · ')}`);
  };
  const tHov = useRef(0), hoverMenu = (uid: string, el: HTMLElement) => { window.clearTimeout(tHov.current); tHov.current = window.setTimeout(() => { const b = el.getBoundingClientRect(); if (!multi.has(uid)) clic(uid); setMenu({ uid, x: b.right + 4, y: b.top, hov: true }); }, 450); }, hoverFuera = () => window.clearTimeout(tHov.current), abrirEdicion = (uid: string) => { window.clearTimeout(tHov.current); clic(uid); setMenu(null); setWin(w => ({ ...w, edit: true })); };
  const arb = (() => { const hijos = new Map<string, DuctRow[]>(); const raices: DuctRow[] = []; for (const r of D) { const e = r.continuaDe || r.padre; if (e && D.some(x => x.uid === e)) { const a = hijos.get(e); if (a) a.push(r); else hijos.set(e, [r]); } else raices.push(r); }
    const caja = (pleg: boolean | null, f?: () => void) => <span onClick={f} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 13, height: 13, fontSize: 12, fontWeight: 700, borderRadius: 7, border: pleg === null ? 'none' : '1px solid #e0e0e0', background: pleg === null ? 'transparent' : 'linear-gradient(#cfd0d6,#8d8f9a)', color: '#10123a', cursor: pleg === null ? 'default' : 'pointer', marginRight: 4, flexShrink: 0, textShadow: 'none', lineHeight: 1 }}>{pleg === null ? '' : pleg ? '+' : '−'}</span>;
    const fl = (r: DuctRow, vis: Set<string>): React.ReactNode => { if (vis.has(r.uid)) return null; vis.add(r.uid); const on = r.uid === selUid || multi.has(r.uid), av = avisosSet.has(r.uid), hs = hijos.get(r.uid) ?? [], pleg = plegados.has(r.uid), ai = infoAire(r.aire), cps = compsDe(r);
      return <div key={r.uid}>
        <div data-testid={`arb-${r.uid}`} onClick={e => clic(r.uid, e.ctrlKey || e.metaKey)} onDoubleClick={() => abrirEdicion(r.uid)} onContextMenu={e => { e.preventDefault(); if (!multi.has(r.uid)) clic(r.uid); else setSelected(C, r.uid); setMenu({ uid: r.uid, x: e.clientX, y: e.clientY }); }} title={av ? 'Tiene avisos' : undefined} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: 13, whiteSpace: 'nowrap', padding: '1px 0' }}>
          <span style={{ width: 8, borderTop: '1px solid #cfd8dc', marginRight: 2, flexShrink: 0 }} />{caja(hs.length || cps.length ? pleg : null, () => setPlegados(o => { const n = new Set(o); if (n.has(r.uid)) n.delete(r.uid); else n.add(r.uid); return n; }))}
          <input type="checkbox" data-testid={`arb-act-${r.uid}`} checked={!r.inactivo} title="Línea activa (desmarcada: no entra en el spooleado; Ctrl+clic = solo este tramo)" onClick={e => e.stopPropagation()} onChange={() => { }} onClickCapture={e => { e.stopPropagation(); const nuevo = !!r.inactivo ? false : true, st = useStore.getState(); const us = e.ctrlKey || e.metaKey ? [r.uid] : [r.uid, ...descendientes(D, r.uid)]; us.forEach(u => st.update(C, u, { inactivo: nuevo })); }} style={{ margin: '0 4px 0 0', flexShrink: 0, cursor: 'pointer' }} />
          <svg width="20" height="20" viewBox="0 0 20 20" style={{ marginRight: 5, flexShrink: 0 }}><title>{ai.nombre}</title><rect x="1" y="1" width="18" height="18" rx="2" fill="#dfe6f5" opacity="0.9" />{r.comp ? <><rect x="4" y="5" width="12" height="10" fill="#0d9488" stroke="#10123a" /><path d="M10 5v10" stroke="#fff" /></> : <><path d="M2 8h16v6H2z" fill={`#${ai.color.toString(16).padStart(6, '0')}`} stroke="#10123a" />{r.continuaDe ? <path d="M12 8v6" stroke="#10123a" /> : <path d="M6 8v-4h4" fill="none" stroke="#10123a" />}</>}</svg>
          <span style={{ padding: '0 4px', borderRadius: 3, textShadow: on ? 'none' : undefined, background: on ? 'Highlight' : undefined, color: on ? 'HighlightText' : av ? '#ff8a80' : '#fff', outline: on ? undefined : undefined }}>{r.linea || r.codigo}{r.linea && r.codigo ? ` · ${r.codigo}` : ''} <span style={{ opacity: 0.65 }}>{ai.abr}</span>{r.comp && <span title={`Componente de ficha: ${r.comp.nombre}`} style={{ marginLeft: 6, padding: '0 5px', borderRadius: 8, fontSize: 11, background: '#0d9488', color: '#fff' }}>{r.comp.nombre}</span>}</span>
        </div>
        {!pleg && <div style={{ marginLeft: 6, paddingLeft: 8, borderLeft: '1px solid #cfd8dc' }}>
          {cps.map((x, i) => { const onS = subSel?.uid === r.uid && subSel.i === i; return <div key={i} data-testid={`arb-comp-${r.uid}-${i + 1}`} onClick={() => { clic(r.uid, false); setSubSel({ uid: r.uid, i }); const q = compsPos(r)[i]; apiRef.current?.marcaPieza(q ? q.p : null); if (q) avisar(`${(r.codigo || r.linea || '') + '-' + (i + 1)} · ${x} · X ${Math.round(q.p[0])} · Y ${Math.round(q.p[1])} · Z ${Math.round(q.p[2])}`); }} onDoubleClick={() => abrirEdicion(r.uid)} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: 12, whiteSpace: 'nowrap', opacity: onS ? 1 : 0.85, paddingLeft: 4, background: onS ? 'Highlight' : undefined, color: onS ? 'HighlightText' : undefined, borderRadius: 3 }}><span style={{ width: 8, borderTop: '1px solid #cfd8dc', marginRight: 4, flexShrink: 0 }} /><b style={{ marginRight: 5 }}>{(r.codigo || r.linea || '') + '-' + (i + 1)}</b><IcoPieza txt={x} />{x}</div>; })}
          {piezasDe(r).map(({ id, txt }) => { const q = quitadas(r).includes(id), on2 = piezaPen?.uid === r.uid && piezaPen.id === id;
            return <div key={id} data-testid={`arb-pen-${r.uid}-${id}`} onClick={() => { clic(r.uid, false); setPiezaPen(q ? null : { uid: r.uid, id }); }} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12, whiteSpace: 'nowrap', paddingLeft: 12, opacity: q ? 0.45 : 0.9, textDecoration: q ? 'line-through' : undefined, background: on2 ? 'Highlight' : undefined, color: on2 ? 'HighlightText' : undefined }}>
              <span style={{ width: 8, borderTop: '1px solid #cfd8dc', flexShrink: 0 }} /><IcoPieza txt={txt} />{txt}
              <span title={q ? 'Restaurar' : 'Eliminar esta pieza'} style={{ marginLeft: 'auto', color: q ? '#0d9488' : '#c62828' }} onClick={e => { e.stopPropagation(); if (q) poneQuita(r, quitadas(r).filter(x => x !== id)); else quitaPiezaPen(r.uid, id); }}>{q ? '↺' : '✕'}</span></div>; })}
          {hs.map(h => fl(h, vis))}</div>}
      </div>; };
    const vis = new Set<string>(); const sub = raices.map(r => fl(r, vis)); const rootPleg = plegados.has('#raiz');
    return <div style={{ fontSize: 12 }}>
      <div onContextMenu={e => { e.preventDefault(); setMenuV({ x: e.clientX, y: e.clientY }); }} style={{ display: 'flex', alignItems: 'center', fontWeight: 700 }}>{caja(rootPleg, () => setPlegados(o => { const n = new Set(o); if (n.has('#raiz')) n.delete('#raiz'); else n.add('#raiz'); return n; }))}<svg width="20" height="20" viewBox="0 0 20 20" style={{ marginRight: 5 }}><circle cx="10" cy="10" r="7" fill="#4fc3f7" stroke="#10123a" strokeWidth="2" strokeDasharray="3 1.5" /><circle cx="10" cy="10" r="3" fill="#fff" stroke="#10123a" /></svg>Red de ductos 3D</div>
      {!rootPleg && <div style={{ marginLeft: 6, paddingLeft: 8, borderLeft: '1px solid #cfd8dc' }}>{sub.length ? sub : <div style={{ opacity: 0.6, fontStyle: 'italic' }}>(vacía)</div>}</div>}
    </div>; })();
  const nom = sel ? nomenclatura(sel.linea) : null;
  /** Tooltip del tramo bajo el puntero: toda su información, con coordenadas de inicio y final y longitud */
  const info = (uid: string): string[] => {
    const r = D.find(x => x.uid === uid), t = lay.get(uid); if (!r || !t) return [];
    const n = nomenclatura(r.linea), f = (p: number[]) => p.map(v => Math.round(v * 10) / 10).join(', '), dim = t.forma === 'circ' ? `Ø${t.d}` : `${t.a} x ${t.h}`;
    const ae = aeDeVector(t.v), dirTxt = t.libre ? `Libre · acimut ${Math.round(ae.az * 10) / 10}° · elevación ${Math.round(ae.el * 10) / 10}°` : DIRS.find(x => x.d === t.dir)?.nombre ?? t.dir, ai = infoAire(r.aire);
    return [`Tramo ${r.codigo ?? ''}${r.linea ? ` · ${r.linea}` : ''}`, `${principalDe(r)} · ${r.forma ?? 'Circular'} ${dim} mm · e=${t.pared} mm`, `Aire: ${ai.nombre}${r.aireInv ? ' (flecha invertida)' : ''}${n.servicio ? ` · ${nombreServicio(n.servicio)}` : ''}`,
      ...(r.bridaIni ? [`Brida en el inicio: ${r.bridaIni}`] : []), ...(r.bridaFin ? [`Brida en el final: ${r.bridaFin}`] : []), ...(r.puntos ?? []).map(q => `${q.nombre} a ${Math.round(q.d)} mm del inicio${q.e1 ? ` (e1 ${q.e1} mm)` : ''}`), ...(r.deriv ? [`Derivación ${r.deriv === 'cono' ? 'cónica' : r.deriv + '°'}`] : []), ...(r.comp ? [`Componente: ${r.comp.nombre}${r.comp.copic ? ` · COPIC ${r.comp.copic}` : ''}${r.comp.masa != null ? ` · ${r.comp.masa} kg` : ''}`] : []), `Caudal: ${r.eCaudal != null ? `${fmtQ(r.eCaudal)} m³/h` : '—'}`, `Sentido: ${dirTxt}`, `Inicio (X, Y, Z): ${f(t.p0)}`, `Final (X, Y, Z): ${f(t.p1)}`, `Longitud: ${Math.round(t.long * 10) / 10} mm`,
      ...(() => { const c = calcs.get(uid); if (!c) return []; const f = (x: number | null, d = 1) => (x == null ? '—' : x.toLocaleString('es-ES', { maximumFractionDigits: d })); return [`V calculada ${f(c.velForan)} m/s · teórica ${f(c.velTeor)} m/s · ØDh calculado ${f(c.dEq, 0)} mm${r.dhDiagrama ? ` (diagrama ${f(r.dhDiagrama, 0)})` : ''}${estados.get(uid) === 'rojo' ? ' ← NO CUMPLE' : estados.get(uid) === 'azul' ? ' ← de acuerdo a Cliente' : ''}`]; })(),
      ...(r.aislado ? [`Aislado: ${t.ais ?? 30} mm`] : []),
      ...avisos.filter(a => a.uid === uid).map(a => `⚠ ${a.texto}`)];
  };
  const principalDe = (r: DuctRow) => (!r.padre && !r.continuaDe ? 'Línea principal' : r.continuaDe ? 'Continuación' : 'Ramal');
  useEffect(() => { // Escape cierra el diálogo abierto (no bloquean el 3D, así que puede no tener el foco)
    const kd = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; const l = document.querySelectorAll('[data-testid^="dlg-"]'), el = l[l.length - 1]; if (!el || el.contains(e.target as Node)) return; e.stopPropagation(); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); };
    window.addEventListener('keydown', kd, true); return () => window.removeEventListener('keydown', kd, true);
  }, []);
  useEffect(() => { useStore.getState().patchMany(C, {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- al abrir, unifica el tipo de aire de cada línea con el de su principal
  const [menuVistas, setMenuVistas] = useState(false);
  const barraJsx = <>
    <div data-testid="tb3-crear" style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      <BarraRed3d avisar={avisar} />
      {tb('ajuste', 'Ajustar extremos', 'Alarga o encoge el tramo seleccionado por el lado 1 (inicio) o el 2 (final), sin chocar con otros elementos', () => setWin(w => ({ ...w, ajuste: !w.ajuste })), win.ajuste, !sel)}
      {barrasP.some(b => b.oculta) && tb('barrasoc', `Mostrar barras (${barrasP.filter(b => b.oculta).length})`, 'Vuelve a mostrar las barras de herramientas personalizadas que cerraste con la X', () => setBarrasP(o => o.map(q => ({ ...q, oculta: false }))), false)}
      {tb('paleta', 'Componentes', 'Paleta de componentes del apartado 7 (flotante o fija): se arrastran al ducto y se imantan al tramo', () => setPaletaAb(v => !v), paletaAb)}
      {tb('flot', barraFlot ? 'Acoplar barra' : 'Barra flotante', 'Saca la barra de herramientas a una ventana flotante que se mueve por toda la pantalla (y la vuelve a acoplar)', () => setBarraFlot(v => !v), barraFlot)}
      {tb('variantes', 'Configuraciones', 'Guarda y conmuta variantes de la red (opción A / opción B)', () => setWin(w => ({ ...w, variantes: !w.variantes })), win.variantes)}
      {tb('geo', 'Vértice / arista / cara / osnap', 'Herramientas de selección geométrica: vértice (Shift+V), arista (Shift+G), cara (Shift+F) y punto con osnap (Shift+P): extremo, punto medio, centro, cuadrante, cercano', () => setWin(w => ({ ...w, geo: !w.geo })), win.geo || !!geoModo)}
      {tb('obst', 'Obstáculos', 'Estructura, cubierta, cenefa, tuberías, bandejas y equipos que el trazado automático debe respetar (Shift+O)', () => setWin(w => ({ ...w, obst: !w.obst })), win.obst)}
      {tb('ruta', 'Trazado auto', 'Trazado automático de un ducto entre origen y destino con 3 alternativas (Shift+T)', () => setWin(w => ({ ...w, ruta: !w.ruta })), win.ruta)}
      {tb('barraObst', 'Dibujar obstáculos', 'Barra flotante para dibujar estructura (AH36/DH36), refuerzos, cenefa, tuberías, bandejas, otros ductos y equipos directamente en el 3D (Shift+B)', () => setWin(w => ({ ...w, barraObst: !w.barraObst })), win.barraObst)}
      {(() => { const ig = integridad3d(D); return ig.length ? <span data-testid="ed3-integridad" title={ig.slice(0, 12).map(f => f.texto).join('\n')} style={{ color: '#b45309', fontWeight: 700, fontSize: 12.5, cursor: 'help' }}>⚠ Integridad: {ig.length}</span> : null; })()}
      {tb('interf', `Interferencias${interf.length ? ` (${interf.length})` : ''}`, 'Detecta automáticamente choques entre ductos y con obstáculos (Shift+I)', () => setWin(w => ({ ...w, interf: !w.interf })), win.interf)}
      {tb('girarPiv', 'Girar sobre punto', 'Gira el ducto (y lo que cuelga de él) alrededor del centro de un extremo o de una cara, de un vértice o de un cuadrante de arista circular (Shift+R)', () => setWin(w => ({ ...w, girarPiv: !w.girarPiv })), win.girarPiv)}
      {tb('toma', 'Toma lateral', 'Ramal a 30/45/60/90° desde el punto medio de una cara del tramo (Shift+L); con un ramal de toma seleccionado, lo edita', () => setWin(w => ({ ...w, toma: !w.toma })), win.toma)}
      {tb('holg', `Holgura 50${holgPend ? ` (${holgPend})` : ''}`, 'Tramos a menos de 50 mm de un obstáculo: visto bueno del diseñador (Shift+H)', () => setWin(w => ({ ...w, holg: !w.holg })), win.holg)}
      {tb('movpz', 'Mover pieza', 'Desliza un componente o una brida a lo largo de su línea: por distancia o hasta un punto, vértice, arista o cara elegidos (Shift+M)', () => setWin(w => ({ ...w, movpz: !w.movpz })), win.movpz, !piezaSel)}
      {tb('selec', 'Selección avanzada', 'Selecciona por filtros (tipo, forma, medida, aire, línea, bloque), similares o invierte la selección', () => setWin(w => ({ ...w, selec: !w.selec })), win.selec)}
      {tb('cad', 'IFC · STEP · referencia', 'Exporta a IFC4 / STEP e importa una referencia (estructura) para comprobar holguras', () => setWin(w => ({ ...w, cad: !w.cad })), win.cad)}
      {tb('angulos', 'Medir entre tramos', 'Ángulo y distancia mínima entre dos tramos seleccionados', () => setWin(w => ({ ...w, angulos: !w.angulos })), win.angulos)}
      {tb('alinear', 'Alinear / distribuir', 'Alinea o reparte varias líneas por su caja envolvente', () => setWin(w => ({ ...w, alinear: !w.alinear })), win.alinear)}
      {tb('giro', 'Girar rama', 'Gira la rama con una rueda de ángulo libre y vista previa', () => setWin(w => ({ ...w, giro: !w.giro })), win.giro, !sel)}
      {tb('pincel', 'Copiar propiedades', 'Copia sección, aislamiento, espesor, aire o línea de un tramo a otros', () => setWin(w => ({ ...w, pincel: !w.pincel })), win.pincel)}
      {tb('marcas', 'Marcadores de vista', 'Guarda hasta 9 vistas y vuelve a ellas (Alt+1…9)', () => setWin(w => ({ ...w, marcas: !w.marcas })), win.marcas)}
      {tb('vertodo', 'Mostrar todo', 'Quita el aislamiento o atenuado de líneas y sistemas', verTodo, !!(fLinea || fAire))}
      {tb('cpv', 'Configuración (.cpv)', 'Guardar o cargar la configuración personal del visor: barras personalizadas, atajos y paleta', () => setWin(w => ({ ...w, cpv: !w.cpv })), win.cpv)}
      {tb('guardar-est', 'Guardar estructura', 'Guarda la estructura de ductos en la tabla «Ductos 3D» del proyecto', () => { void guardarEstructura3d().then(avisar); })}
      {tb('guardar3d', 'Guardar 3D', 'Guarda el 3D: imagen PNG, glTF, OBJ, DXF 3D o IFC', () => setWin(w => ({ ...w, guardar: !w.guardar })), win.guardar)}
      {cr('ramal', `Ramal (${ke('ramal')})`, 'Nuevo ramal que sale del final del tramo seleccionado', b => ops.ramalAuto(b))}
      {cr('cont', `Continuación (${ke('cont')})`, 'Mismo tramo en otra zona, a continuación', b => ops.continuacion(b))}
      {cr('bif', `Bifurcación (${ke('bif')})`, 'Ducto rectangular: instala una Te (continuación y un ramal a 90°). Circular: continuación y dos ramales que se reparten el caudal', b => ops.bifurcar(b))}
      {cr('trif', `Trifurcación (${ke('trif')})`, 'Dos ramales y una continuación, caudal a tercios', b => ops.trifurcar(b))}
      {tb('principal', `Línea principal (${ke('principal')})`, 'Nueva línea principal', nuevaPrincipal)}
      <span style={{ width: 8 }} />
      {cr('rep', `Repetir tramo (${ke('repetir')})`, 'Otro tramo igual a continuación, con mismo sentido, longitud, medidas y aire', b => repetir(b))}
      {cr('copiar', `Copiar rama (${ke('copiar')})`, 'Copia el tramo con todo lo que cuelga de él', () => copiar())}
      {tb('pegar', `Pegar (${ke('pegar')})`, 'Pega la rama copiada como línea principal desplazada 500 mm', pegar)}
      {cr('espejo', 'Duplicar en espejo', 'Copia la rama simétrica respecto al plano XZ (Y → −Y)', () => espejo())}
      <span style={{ width: 8 }} />
      {cr('editar', `Editar tramo (${ke('editar')})`, 'Abre la ventana de edición del tramo (también doble clic sobre el tramo)', () => setWin(w => ({ ...w, edit: true })))}
      {cr('invertir', `Invertir flecha (${ke('invertir')})`, 'Invierte el sentido de la flecha del aire (también doble clic sobre la flecha)', b => invertir(b.uid))}
    </div>
    <div data-testid="tb3" style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {tb('encajar', 'Ajustar', 'Encuadra toda la red en la pantalla', () => setAjuste(n => n + 1))}
      <span style={{ position: 'relative', display: 'inline-block' }}>
        <Button size="small" data-testid="tb3-vistas" title="Vistas: planta, alzado, perfil e isométrica" onClick={() => setMenuVistas(v => !v)} appearance={menuVistas ? 'primary' : 'secondary'} style={{ height: 'auto', minWidth: 62, padding: '3px 5px' }}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}><Ico3d id="vistas" /><span style={{ fontSize: 10.5, lineHeight: '12px' }}>Vistas ▾</span></span></Button>
        {menuVistas && <div data-testid="tb3-vistas-menu" onClick={() => setMenuVistas(false)} style={{ position: 'absolute', top: '100%', left: 0, zIndex: 50, display: 'flex', gap: 4, padding: 4, background: '#fff', border: '1px solid #888', borderRadius: 4, boxShadow: '0 4px 12px rgba(0,0,0,.3)' }}>
          {tb('planta', `Planta (${ke('planta')})`, 'Vista en planta', () => apiRef.current?.vista('planta'))}{tb('alzado', `Alzado (${ke('alzado')})`, 'Vista de alzado', () => apiRef.current?.vista('alzado'))}{tb('perfil', `Perfil (${ke('perfil')})`, 'Vista de perfil', () => apiRef.current?.vista('perfil'))}{tb('iso', `Iso (${ke('iso')})`, 'Vista isométrica', () => apiRef.current?.vista('iso'))}
        </div>}
      </span>
      {tb('zoom', `Zoom (${ke('zoom')})`, 'Zoom como en AutoCAD: T todo, V ventana, F selección', () => setZoomCmd('menu'), zoomCmd != null)}
      {tb('zoomsel', `Zoom selección (${ke('zoomsel')})`, 'Encuadra el tramo seleccionado', () => apiRef.current?.zoomSel(), false, !sel)}
      {tb('normal', `Normal a (${ke('normal')})`, 'Vista perpendicular al tramo seleccionado (otra pulsación: la cara contraria)', () => apiRef.current?.normalA(), false, !sel)}{tb('vant', '◀ Vista', 'Vista anterior', () => apiRef.current?.anterior())}{tb('vsig', 'Vista ▶', 'Vista siguiente', () => apiRef.current?.siguiente())}
      {tb('dibujo', `Dibujar (${ke('dibujar')})`, 'Arrastra desde un tramo para crear un ramal con sentido y longitud (Shift: plano vertical). Con el ratón sobre el visor, teclea la longitud para precisarla: Tab pasa a acimut y elevación, Intro aplica', () => setModo(m => (m === 'dibujo' ? 'normal' : 'dibujo')), modo === 'dibujo')}
      <label title={`Ángulo al dibujar y al arrastrar el extremo de un tramo (${ke('angulo')} cambia): en cualquier sentido (proa, popa, babor, estribor, arriba, abajo) con pasos de 90°, 60°, 45°, 30° o 15°; libre admite cualquier ángulo`} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12 }}>Ángulo<select data-testid="tb3-angulo" value={angulo} onChange={e => setAngulo(e.target.value as typeof angulo)} style={{ fontSize: 12 }}><option value="orto">Ortogonal · 90°</option><option value="60">Pasos de 60°</option><option value="45">Pasos de 45°</option><option value="30">Pasos de 30°</option><option value="15">Pasos de 15°</option><option value="5">Pasos de 5°</option><option value="libre">Libre · sin paso</option></select></label>
      {cr('partir', `Partir (${ke('partir')})`, 'Parte el tramo seleccionado: abre una ventana con el punto medio por defecto, deslizador, distancias exactas y selección de un punto 3D', b => setDlg({ uid: b.uid, k: 'partir' }))}
      {cr('unir', `Unir (${ke('unir')})`, 'Une el tramo con su continuación (o con el anterior si es continuación) si son colineales y de igual sección', b => unir(b.uid))}
      {tb('recortar', `Recortar / extender (${ke('recortar')})`, 'Lleva el final de un tramo hasta el eje de otro: lo recorta si se pasa y lo extiende si no llega', () => setModo(m => (m === 'recortar' ? 'normal' : 'recortar')), modo === 'recortar')}
      {tb('arrastrar', `Arrastrar tramo (${ke('arrastrar')})`, 'Desplaza el cuerpo de un tramo en perpendicular: el tramo anterior se alarga o acorta y los siguientes paralelos se estiran', () => setModo(m => (m === 'arrastrar' ? 'normal' : 'arrastrar')), modo === 'arrastrar')}
      {tb('medir', `Medir (${ke('medir')})`, 'Mide la distancia entre dos puntos', () => setModo(m => (m === 'medir' ? 'normal' : 'medir')), modo === 'medir')}
      {tb('cotas', 'Cotas', 'Muestra la longitud de cada tramo, editable', () => setCotas(c => !c), cotas)}
      {tb('corte', 'Corte', 'Modo de recorte: oculta un lado de un plano para ver el interior', () => { setClip(c => (c ? null : { ...CLIP0 })); setModo('normal'); }, !!clip)}
      {tb('vista', 'Vista…', 'Malla, color, filtros y transparencia', () => setWin(w => ({ ...w, vista: !w.vista })), win.vista)}
      {tb('avisos', `Avisos (${avisos.length})`, 'Lista de avisos de la red', () => setWin(w => ({ ...w, avisos: !w.avisos })), win.avisos)}
      {tb('mover', `Mover (${ke('mover')})`, 'Manipulador para mover la línea principal del tramo seleccionado, con valores numéricos y giros de 90°', () => { setGizmo(g => !g); setWin(w => ({ ...w, mover: !gizmo })); }, gizmo, !sel)}
      {tb('captura', 'Captura / Animar', 'Captura de alta resolución y animación de cámara (órbita o recorrido), con vídeo opcional', () => setWin(w => ({ ...w, captura: !w.captura })), win.captura)}
      {tb('raton3d', `Ratón 3D${raton ? ' ●' : ''}`, 'Conectar un ratón 3D (SpaceMouse) y ajustar su sensibilidad', () => setWin(w => ({ ...w, raton: !w.raton })), win.raton)}
      {tb('nota', `Nota (${ke('nota')})`, 'Añade una nota de revisión anclada a un punto de un tramo', () => setModo(m => (m === 'nota' ? 'normal' : 'nota')), modo === 'nota')}
      {tb('notas', `Notas (${notasAll.filter(x => x.estado === 'abierta').length}/${notasAll.length})`, 'Lista de notas: abiertas / total', () => setWin(w => ({ ...w, notas: !w.notas })), win.notas)}
      {tb('matriz', 'Matriz / simetría', 'Copia la rama seleccionada en matriz o simétrica respecto a un plano', () => setWin(w => ({ ...w, matriz: !w.matriz })), win.matriz, !sel)}
      {tb('ayuda', 'Ayuda', 'Manual del visor 3D con imágenes: primeros pasos, dibujo, trazado automático, spools…', () => setManual(true))}
      {tb('atajos', 'Atajos…', 'Personalizar los atajos de teclado del visor', () => setWin(w => ({ ...w, atajos: !w.atajos })), win.atajos)}
      {tb('historial', 'Historial', 'Lista de cambios: salta a cualquier paso anterior', () => setWin(w => ({ ...w, historial: !w.historial })), win.historial)}
      {tb('undo', '↶ Deshacer', `${ke('deshacer')}`, deshacer)}{tb('redo', '↷ Rehacer', `${ke('rehacer')}`, rehacer)}
      {tb('bom', 'Materiales', 'Lista de materiales por spool y total (Excel / PDF)', () => setWin(w => ({ ...w, bom: !w.bom })), win.bom)}
      {tb('compLinea', 'Comprobar línea', 'Revisa la línea del tramo seleccionado (o toda la red): componentes compatibles con su ducto, uniones entre tipos distintos, avisos del trazado y accesos de mantenimiento', () => setWin(w => ({ ...w, compLinea: !w.compLinea })), win.compLinea)}
      {tb('revision', 'Revisión', 'Colisiones, datos que faltan e informe de revisión en PDF', () => setWin(w => ({ ...w, revision: !w.revision })), win.revision)}
      {tb('calc', 'Cálculo rápido', 'Calcula el Ø o las medidas de un ducto para un caudal y una velocidad dados', () => setWin(w => ({ ...w, calc: !w.calc })), win.calc)}
      {tb('mas', 'Más', 'Uniones, codos, sugerencias, producción, revisiones, vistas y exportación DXF/IFC/glTF/OBJ', () => setWin(w => ({ ...w, mas: !w.mas })), win.mas)}
      {tb('lote', 'Edición en lote', 'Cambia Ø, aire o aislamiento de todos los tramos seleccionados', () => setWin(w => ({ ...w, lote: !w.lote })), win.lote)}
      {tb('spools', `Spools (${spl.spools.length})`, 'Parte la red en spools por bridas y componentes: lista, color por spool e isométrico PDF/DXF', () => setWin(w => ({ ...w, spools: !w.spools })), win.spools)}
      {tb('pdf', 'PDF 3D', 'Exporta la vista actual con leyenda y la tabla de tramos', pdf)}
    </div>
  </>;
  return <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, gap: 4, background: 'Canvas', color: 'CanvasText', colorScheme: 'light dark', font: '12px system-ui, "Segoe UI", sans-serif' }}>
    <style>{'[data-testid^="dlg-"] > * { pointer-events: auto; }'}</style>
    {barraFlot ? <Flotante id="ed3-barra" titulo="Barra de herramientas (arrastra para mover)" x={80} y={140} ancho={Math.min(760, window.innerWidth - 40)} onClose={() => setBarraFlot(false)}>{barraJsx}</Flotante> : barraJsx}
    <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 6 }}>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, position: 'relative', cursor: pendiente ? 'crosshair' : undefined }} onPointerMove={e => { if (!pendiente) return; if (libre.on) { const p = apiRef.current?.sondeaPlano(e.clientX, e.clientY, num0(libre.z, 0), num0(libre.paso, 10)); apiRef.current?.fantasma(p ?? null, 120); setIman(p ? `${pendiente.titulo} → libre en X ${p[0]} · Y ${p[1]} · Z ${p[2]}` : ''); return; } const h = apiRef.current?.sondea(e.clientX, e.clientY), im = h ? imanDe(h, pendiente, cotaDe()) : null; apiRef.current?.fantasma(im && !im.mot ? im.p : null, im?.rad); setIman(im?.texto ?? ''); }} onClickCapture={e => { if (!pendiente || (e.target as HTMLElement).closest?.('[data-testid="ins-barra"]')) return; e.stopPropagation(); e.preventDefault(); if (libre.on) { const p = apiRef.current?.sondeaPlano(e.clientX, e.clientY, num0(libre.z, 0), num0(libre.paso, 10)); if (p) colocaLibre(pendiente, p); else avisar('Haz clic dentro del visor (Esc termina)'); return; } const h = apiRef.current?.sondea(e.clientX, e.clientY), im = h ? imanDe(h, pendiente, cotaDe()) : null; if (!im) { avisar('Haz clic sobre un tramo del ducto (Esc termina)'); return; } const n = pendiente; if (n.col?.t === 'accion') { setPendiente(null); apiRef.current?.fantasma(null); setIman(''); } colocaFicha(n, im); const pr = im.mot ? null : proximidad(im); if (pr) avisar(`Colocado, pero ${pr}`); }} onDragOver={e => { if (!dragFicha.current && e.dataTransfer.types.includes('text/hvac-cmd')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; return; } const n = dragFicha.current; if (!n) return; if (rechazado.current) { e.dataTransfer.dropEffect = 'none'; return; } e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; const h = apiRef.current?.sondea(e.clientX, e.clientY), im = h ? imanDe(h, n) : null; const mot = im ? motivoColoca(n, im) : null;
          if (im && mot) { rechazado.current = true; apiRef.current?.fantasma(null); setIman(''); avisar(`No se puede insertar: ${mot}`); const o = origenDrag.current; if (o) setFant(p => (p ? { ...p, x: o.x, y: o.y, vuelve: true } : p)); e.dataTransfer.dropEffect = 'none'; return; }
          if (!im && libreOk(n)) { const pl = apiRef.current?.sondeaPlano(e.clientX, e.clientY, num0(libre.z, 0), num0(libre.paso, 10)); apiRef.current?.fantasma(pl ?? null, 120); setIman(pl ? `${n.titulo} → libre en X ${pl[0]} · Y ${pl[1]} · Z ${pl[2]}` : ''); return; } // fuera de los tramos: se deja en el espacio
          apiRef.current?.fantasma(im ? im.p : null, im?.rad); setIman(im?.texto ?? ''); }}
        onDragLeave={e => { if (e.currentTarget.contains(e.relatedTarget as Node)) return; apiRef.current?.fantasma(null); setIman(''); }}
        onDrop={e => { const cid = e.dataTransfer.getData('text/hvac-cmd'); if (!dragFicha.current && cid) { e.preventDefault(); sueltaCmd(cid, e.clientX, e.clientY); return; } const n = dragFicha.current; apiRef.current?.fantasma(null); setIman(''); if (!n) return; e.preventDefault(); const h = apiRef.current?.sondea(e.clientX, e.clientY), im = h ? imanDe(h, n) : null; dragFicha.current = null; if (!im) { if (!libreOk(n)) { avisar('Este elemento (codo, derivación, transición, penetración…) se coloca sobre un tramo del ducto'); return; } const pl = apiRef.current?.sondeaPlano(e.clientX, e.clientY, num0(libre.z, 0), num0(libre.paso, 10)); if (pl) colocaLibre(n, pl); else avisar('Suelta el componente dentro del visor'); return; } colocaFicha(n, im); }}>{pendiente && <div data-testid="ins-barra" style={{ position: 'absolute', left: '50%', top: 8, transform: 'translateX(-50%)', zIndex: 8, width: 'max-content', maxWidth: '96%', flexWrap: 'wrap', background: 'Canvas', color: 'CanvasText', border: '1px solid #0d9488', borderRadius: 6, padding: '5px 10px', fontSize: 12.5, boxShadow: '0 4px 14px rgba(0,0,0,.3)', display: 'flex', gap: 8, alignItems: 'center' }}><b>Colocando «{pendiente.titulo}»</b><label style={{ display: 'flex', gap: 3, alignItems: 'center' }}><input type="checkbox" data-testid="ins-libre" checked={libre.on} onChange={e => setLibre(l => ({ ...l, on: e.target.checked }))} />Libre</label>{libre.on ? <><span>Z</span><input data-testid="ins-z" inputMode="decimal" style={{ width: 54, fontSize: 12, padding: '2px 4px' }} value={libre.z} onChange={e => setLibre(l => ({ ...l, z: e.target.value }))} /><span>paso</span><input data-testid="ins-paso" inputMode="decimal" style={{ width: 40, fontSize: 12, padding: '2px 4px' }} value={libre.paso} onChange={e => setLibre(l => ({ ...l, paso: e.target.value }))} /><span>eje</span><select data-testid="ins-dir" value={libre.dir} onChange={e => setLibre(l => ({ ...l, dir: e.target.value as Dir3 }))}>{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select><span>X</span><input data-testid="ins-x" inputMode="decimal" placeholder="clic" style={{ width: 62, fontSize: 12, padding: '2px 4px' }} value={libre.x} onChange={e => setLibre(l => ({ ...l, x: e.target.value }))} /><span>Y</span><input data-testid="ins-y" inputMode="decimal" placeholder="clic" style={{ width: 62, fontSize: 12, padding: '2px 4px' }} value={libre.y} onChange={e => setLibre(l => ({ ...l, y: e.target.value }))} /><button data-testid="ins-xyz" style={{ cursor: 'pointer' }} onClick={() => { if (libre.x.trim() === '' || libre.y.trim() === '') { avisar('Escribe X e Y, o haz clic en el visor'); return; } colocaLibre(pendiente, [num0(libre.x, 0), num0(libre.y, 0), num0(libre.z, 0)]); }}>Colocar en X,Y,Z</button></> : <><span>cota</span><input data-testid="ins-cota" inputMode="decimal" placeholder="libre" style={{ width: 62, fontSize: 12, padding: '2px 4px' }} value={cotaIns.mm} onChange={e => setCotaIns(c => ({ ...c, mm: e.target.value }))} /><span>mm desde el</span><select data-testid="ins-desde" value={cotaIns.desde} onChange={e => setCotaIns(c => ({ ...c, desde: e.target.value as 'ini' | 'fin' }))}><option value="ini">inicio</option><option value="fin">final</option></select><span style={{ color: '#666' }}>del tramo que pulses</span></>}<span style={{ color: '#666' }}>· se repite hasta Esc</span><button data-testid="ins-fin" style={{ cursor: 'pointer' }} onClick={() => { setPendiente(null); apiRef.current?.fantasma(null); setIman(''); avisar('Inserción terminada'); }}>Terminar</button></div>}{arbol && <div data-testid="ed3-arbol" style={{ position: 'absolute', left: 10, top: 10, zIndex: 6, minWidth: 170, maxWidth: 300, overflow: 'visible', pointerEvents: 'none' }}><div data-testid="ed3-arbol-caja" style={{ pointerEvents: 'auto', width: 'fit-content', zoom: 1.3, color: estiloFondoArbol(fondo).color, background: 'transparent', border: 'none', padding: '6px 10px 6px 6px', boxShadow: 'none' }}>{arb}</div></div>}<Ductos3dPanel tramos={tramos} etiquetas={etq} seleccionado={selUid ?? null} seleccionados={multi.size > 1 ? multi : undefined} onSelect={clic} onClicPunto={(u, p, txt) => avisar(`${D.find(x => x.uid === u)?.codigo ?? ''} · ${txt} — X ${fmtQ(p[0])}  Y ${fmtQ(p[1])}  Z ${fmtQ(p[2])}`)} onPieza={(u, id) => setPiezaPen(id ? { uid: u, id } : null)} piezaSel={piezaPen} ajustar={ajuste} malla={paso} onContext={(uid, x, y) => setMenu({ uid, x, y })} onContextVacio={(x, y) => setMenuV({ x, y })}
        obstaculos={obst} latentes={latentes} geo={geoModo ? { modo: geoModo, snaps: geoSnaps, libre: pickCb ? plano : null } : null} onGeo={alGeo} flujo={flujo} velocidades={velocidades} valores={valoresColor} uniones={unionesMap} onMedida={(a, b) => setMedidasG(o => [...o, { id: `${Date.now().toString(36)}${o.length}`, a, b, nota: '' }])} colorPor={colorPor} spoolDe={spl.spoolDe} estados={estados} parpadeo={parpadeo} inactivos={inactivos} fondo={fondo} explosion={explosion} referencia={refPts} explosionEje={explEje} explosionGuias={explGuias} etiquetasSpool={etqs} marcados={marcados} filtro={{ linea: fLinea, aire: fAire, modo: fModo }} opac={opac} planos={planos} cotas={cotas} onLong={cotaLong} modo={modo} angulo={angulo === 'orto' ? null : angulo === 'libre' ? 0 : Number(angulo)} onPick={onPick} onArrastre={onArrastre} ejesArr={uid => ejesArrastre(D, lay, uid)} ayuda={ayuda} onDibujo={onDibujo} nodoSel={nodoSel} onNodoClick={(uid, inicio, p, x, y) => { setSelected(C, uid); setMulti(new Set()); setMenu(null); setMenuV(null); setNodoSel({ uid, inicio, p }); setNodoPop({ x, y }); }} onNodoRueda={(uid, inicio, p, x, y) => { setSelected(C, uid); setMulti(new Set()); setMenu(null); setMenuV(null); setNodoSel({ uid, inicio, p }); if (inicio) setNodoPop({ x, y }); else setRueda({ uid, x, y }); }} avisos={avisosSet} apiRef={apiRef}
        flechasMal={flechasMal} notas={notasVis} onNota={irANotaSolo} onNotaCrear={(u, t) => creaNota(u, t)} onNodo={(u, d, l, v) => update(C, u, { dir: d, dirV: v ?? null, longitud: l })} modoVis={modoVis} selCaja onTomaPick={win.toma ? (uid, cara, d) => setTomaPick({ uid, cara, d, n: Date.now() }) : undefined} material={material} aislante={aislante} sombras={sombras} ao={ao} piezas={piezas} detalle={detalle} filtroSel={filtroSel} gizmo={gizmoProp} onMoverRaiz={(u, p) => update(C, u, { x0: p[0], y0: p[1], z0: p[2] })} onAnimaFin={b => { setAnimando(false); if (b) descarga(URL.createObjectURL(b), 'recorrido_ductos3d.webm'); }}
        onCaja={(uids, add) => { if (!uids.length) { if (!add) { setMulti(new Set()); } return; } const n = new Set(add ? [...multi, ...(selUid ? [selUid] : []), ...uids] : uids); setMulti(n); setSelected(C, uids[uids.length - 1]); }} info={info} onFlecha={invertir} onEditar={uid => { setSelected(C, uid); setWin(w => ({ ...w, edit: true })); }} onPunto={onPunto} />{zoomCmd === 'ventana' && <div data-testid="zoom-ventana" style={{ position: 'absolute', inset: 0, zIndex: 9, cursor: 'crosshair' }}
          onPointerDown={e => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setZRect({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY }); }}
          onPointerMove={e => setZRect(r => (r ? { ...r, x1: e.clientX, y1: e.clientY } : r))}
          onPointerUp={e => { const r = zRect; setZRect(null); setZoomCmd(null); if (r && Math.abs(e.clientX - r.x0) > 6 && Math.abs(e.clientY - r.y0) > 6) apiRef.current?.zoomVentana(r.x0, r.y0, e.clientX, e.clientY); }}>
          {zRect && <div style={{ position: 'fixed', left: Math.min(zRect.x0, zRect.x1), top: Math.min(zRect.y0, zRect.y1), width: Math.abs(zRect.x1 - zRect.x0), height: Math.abs(zRect.y1 - zRect.y0), border: '1px dashed #0d9488', background: 'rgba(13,148,136,.12)', pointerEvents: 'none' }} />}</div>}<div data-testid="msg3d" onClick={() => setAviso3('')} title={aviso3 ? 'Clic para limpiar' : ''} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 8, minHeight: 22, display: 'flex', alignItems: 'center', gap: 8, background: aviso3 ? 'rgba(30,30,30,.94)' : 'rgba(255,255,255,.88)', color: aviso3 ? '#fff' : '#334155', fontSize: 12.5, padding: '3px 10px', borderTop: '1px solid #94a3b8', cursor: aviso3 ? 'pointer' : 'default', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{zoomCmd === 'menu' ? 'ZOOM: T = todo · V = ventana · F = selección · Esc = cancelar' : zoomCmd === 'ventana' ? 'ZOOM ventana: arrastra un rectángulo en la zona gráfica · Esc = cancelar' : iman ? `🧲 Imán: ${iman} · suelta para colocar` : aviso3 ? `ⓘ ${aviso3}` : modo === 'dibujo' ? 'Dibujo: clic para fijar el punto · Tab: siguiente campo · Intro: aplicar · Esc: cancelar' : modo === 'medir' ? 'Medir: clic en dos puntos' : modo === 'partir' ? 'Partir: clic sobre el tramo donde cortar' : modo === 'punto' ? 'Clic en un punto del modelo' : sel ? `Tramo ${sel.codigo ?? ''} ${sel.linea ?? ''} seleccionado · Intro: editar · Supr: eliminar · clic derecho: más órdenes` : 'Listo · clic en un tramo para seleccionarlo · Ctrl+K: buscar orden'}</div></div>
      {barrasP.filter(b => !b.oculta).map(b => <BarraPers key={b.id} b={b} reg={regTb.current} onMove={(x, y) => setBarrasP(o => o.map(q => (q.id === b.id ? { ...q, x, y } : q)))} onDel={() => setBarrasP(o => o.map(q => (q.id === b.id ? { ...q, oculta: true } : q)))} onQuita={c => setBarrasP(o => o.map(q => (q.id === b.id ? { ...q, cmds: q.cmds.filter(x => x !== c) } : q)).filter(q => q.cmds.length))} onSuelta={c => sueltaCmd(c, 0, 0, b.id)} />)}
      {win.variantes && <Flotante id="ed3-variantes" titulo="Configuraciones (variantes de la red)" x={window.innerWidth - 400} y={140} ancho={380} onClose={() => setWin(w => ({ ...w, variantes: false }))}>
        {(() => { void varsV; const V = leeVariantes(), tot = (f: DuctRow[]) => f.filter(r => !r.comp).reduce((a, r) => a + (r.longitud ?? 0), 0);
          const guarda = (nombre: string, id?: string) => { const n = nombre.trim(); if (!n) { avisar('Escribe un nombre para la configuración'); return; } const fila: Variante = { id: id ?? Date.now().toString(36), nombre: n, fecha: new Date().toISOString().slice(0, 16).replace('T', ' '), filas: JSON.parse(JSON.stringify(D)) }; guardaVariantes(id ? V.map(x => (x.id === id ? fila : x)) : [...V, fila]); setVarsV(x => x + 1); setNomVar(''); avisar(`Configuración «${n}» guardada (${D.length} elementos)`); };
          const activa = (v: Variante) => { guardaVariantes([...V.filter(x => x.id !== 'auto'), { id: 'auto', nombre: '(estado anterior al último cambio)', fecha: new Date().toISOString().slice(0, 16).replace('T', ' '), filas: JSON.parse(JSON.stringify(D)) }]); useStore.getState().replaceRows(C, JSON.parse(JSON.stringify(v.filas))); setVarsV(x => x + 1); avisar(`Configuración «${v.nombre}» activada; la anterior queda en «estado anterior»`); };
          return <><div style={{ display: 'flex', gap: 6, marginBottom: 6 }}><input data-testid="var-nombre" value={nomVar} placeholder="Nombre: opción A, trazado por cubierta…" onChange={e => setNomVar(e.target.value)} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter') guarda(nomVar); }} style={{ flex: 1, fontSize: 12 }} /><Button size="small" data-testid="var-guardar" onClick={() => guarda(nomVar)} icon={<Ico3d id="redGuardar" size={16} />}>Guardar actual</Button></div>
            <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}><thead><tr style={{ textAlign: 'left' }}><th>Nombre</th><th>Elem.</th><th>Long. m</th><th /></tr></thead><tbody>
              {V.map(v => <tr key={v.id} data-testid={`var-${v.id}`}><td title={v.fecha}>{v.nombre}</td><td>{v.filas.length}{v.filas.length !== D.length ? ` (${v.filas.length - D.length > 0 ? '+' : ''}${v.filas.length - D.length})` : ''}</td><td>{(tot(v.filas) / 1000).toFixed(1)}</td>
                <td style={{ whiteSpace: 'nowrap' }}><Button size="small" data-testid={`var-act-${v.id}`} onClick={() => activa(v)} icon={<Ico3d id="ok" size={16} />}>Activar</Button><Button size="small" title="Sobrescribe esta configuración con el estado actual" disabled={v.id === 'auto'} onClick={() => guarda(v.nombre, v.id)}>↻</Button><Button size="small" onClick={() => { guardaVariantes(V.filter(x => x.id !== v.id)); setVarsV(x => x + 1); }}>✕</Button></td></tr>)}</tbody></table>
            {!V.length && <Text size={200}>Guarda aquí la red actual y prueba otra opción de trazado; podrás volver con «Activar». Actual: {D.length} elementos · {(tot(D) / 1000).toFixed(1)} m.</Text>}</>; })()}
      </Flotante>}
      {win.geo && <Flotante id="ed3-geo" titulo="Vértice · arista · cara · osnap" x={window.innerWidth - 380} y={130} ancho={360} onClose={() => { setWin(w => ({ ...w, geo: false })); setGeoModo(null); setGeoUso('info'); setGeoA(null); }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {([['punto', 'Punto (osnap)', 'Shift+P'], ['vertice', 'Vértice', 'Shift+V'], ['arista', 'Arista', 'Shift+G'], ['cara', 'Cara', 'Shift+F']] as const).map(([m, n, k]) => <Button key={m} size="small" data-testid={`geo-${m}`} appearance={geoModo === m ? 'primary' : 'secondary'} title={`${n} (${k})`} onClick={() => activaGeo(m)} icon={<Ico3d id="geo" size={16} />}>{n}</Button>)}
          <Button size="small" data-testid="geo-off" onClick={() => { setGeoModo(null); setGeoUso('info'); setGeoA(null); }} icon={<Ico3d id="apagar" size={16} />}>Apagar</Button>
        </div>
        <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 600 }}>Marcas de objeto (osnap)</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', fontSize: 12.5 }}>
          {SNAPS_TODOS.map(t => <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 4 }}><input type="checkbox" data-testid={`geo-snap-${t}`} checked={geoSnaps.includes(t)} onChange={e => setGeoSnaps(o => (e.target.checked ? [...o, t] : o.filter(x => x !== t)))} />{{ extremo: '□', medio: '△', centro: '○', cuadrante: '◇', cercano: '⌛' }[t]} {SNAP_NOMBRE[t]}</label>)}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center' }}>
          <Button size="small" data-testid="geo-medir" appearance={geoUso === 'medir' ? 'primary' : 'secondary'} onClick={() => { if (geoUso === 'medir') { setGeoUso('info'); setGeoA(null); } else { setGeoUso('medir'); setGeoA(null); setGeoModo(m => m ?? 'punto'); } }} icon={<Ico3d id="medir" size={16} />}>Medir entre dos puntos</Button>
          <span style={{ fontSize: 12 }}>{geoUso === 'medir' ? (geoA ? 'Elige el punto B' : 'Elige el punto A') : ''}</span>
        </div>
        <div data-testid="geo-ult" style={{ marginTop: 8, fontSize: 12.5, borderTop: '1px solid GrayText', paddingTop: 6 }}>
          {geoUlt ? <><b>{geoUlt.txt}</b><div>X {fmtQ(geoUlt.p[0])} · Y {fmtQ(geoUlt.p[1])} · Z {fmtQ(geoUlt.p[2])}</div>{geoUlt.dir && <div>{geoUlt.modo === 'cara' ? 'Normal' : 'Sentido'}: ({geoUlt.dir.map(v => fmtQ(v)).join(', ')})</div>}{geoUlt.extra && <div>{geoUlt.extra}</div>}</> : <Text size={200}>Activa una herramienta y haz clic sobre el modelo. Con el puntero cerca aparece la marca y su descripción.</Text>}
        </div>
        <Text size={100} style={{ display: 'block', opacity: 0.75, marginTop: 6 }}>Shift+G arista · Shift+V vértice · Shift+F cara · Shift+P punto · Esc cancela.</Text>
      </Flotante>}
      {win.obst && <Flotante id="ed3-obst" titulo="Obstáculos del trazado" x={window.innerWidth - 400} y={120} ancho={380} onClose={() => setWin(w => ({ ...w, obst: false }))}><VentanaObstaculos obst={obst} setObst={setObst} pedir={pedir} enfoca={o => apiRef.current?.irA([o.a[0] - (o.b[0] + 1), o.a[1] - o.b[1] - 1, 1500])} /></Flotante>}
      {win.ruta && <Flotante id="ed3-ruta" titulo="Trazado automático" x={window.innerWidth - 440} y={100} ancho={420} onClose={() => { setWin(w => ({ ...w, ruta: false })); apiRef.current?.previaSegs(null); }}><VentanaRuta D={D} lay={lay} obst={obst} selUid={sel?.uid ?? null} pedir={pedir} rutas={(g, m) => apiRef.current?.previaRutas(g, m)} previa={(sg, c) => apiRef.current?.previaSegs(sg, c)} avisar={avisar} /></Flotante>}
      {win.barraObst && <Flotante id="ed3-barraobst" titulo="Dibujar obstáculos" x={window.innerWidth - 520} y={90} ancho={500} onClose={() => { setWin(w => ({ ...w, barraObst: false })); setPickCb(null); setGeoModo(null); apiRef.current?.previaSegs(null); }}><BarraObst3d selTramo={tSel ?? null} obst={obst} setObst={setObst} pedir={pedir} cancela={() => { setPickCb(null); setGeoModo(null); }} plano={plano} setPlano={setPlano} previa={(sg, c) => apiRef.current?.previaSegs(sg, c)} avisar={avisar} /></Flotante>}
      {win.girarPiv && <Flotante id="ed3-girapiv" titulo="Girar sobre un punto" x={window.innerWidth - 480} y={100} ancho={440} onClose={() => { setWin(w => ({ ...w, girarPiv: false })); setPickCb(null); setGeoModo(null); apiRef.current?.previaSegs(null); }}><VentanaGiroPivote D={D} lay={lay} selUid={selUid} pedir={pedir} previa={(sg, c) => apiRef.current?.previaSegs(sg, c)} avisar={avisar} /></Flotante>}
      {win.interf && <Flotante id="ed3-interf" titulo="Interferencias" x={window.innerWidth - 480} y={120} ancho={440} onClose={() => setWin(w => ({ ...w, interf: false }))}><VentanaInterferencias lista={interf} holg={holgInt} setHolg={setHolgInt} onSel={us => { setSelected(C, us[0]); avisar(`Seleccionado ${us.map(u => D.find(r => r.uid === u)?.codigo ?? u).join(' y ')}`); }} /></Flotante>}
      {win.toma && <Flotante id="ed3-toma" titulo="Toma lateral" x={window.innerWidth - 460} y={110} ancho={400} onClose={() => setWin(w => ({ ...w, toma: false }))}><VentanaToma D={D} lay={lay} selUid={selUid} onSel={u => setSelected(C, u)} pick={tomaPick} /></Flotante>}
      {win.holg && <Flotante id="ed3-holg" titulo="Holgura mínima de 50 mm" x={window.innerWidth - 460} y={140} ancho={440} onClose={() => setWin(w => ({ ...w, holg: false }))}><VentanaHolgura lista={holgLista} D={D} onSel={u => setSelected(C, u)} /></Flotante>}
      {win.movpz && <Flotante id="ed3-movpz" titulo="Mover pieza" x={window.innerWidth - 380} y={170} ancho={360} onClose={() => setWin(w => ({ ...w, movpz: false }))}>
        {!piezaSel || !infoMov ? <Text size={200}>Selecciona un componente (damper, junta, válvula…) o un tramo con brida en el final.</Text> : typeof infoMov === 'string' ? <Text size={200}>{infoMov}</Text> : <>
          <div data-testid="mp-pieza" style={{ fontSize: 12.5 }}><b>{piezaSel.tipo === 'comp' ? (sel?.comp?.nombre ?? sel?.linea ?? 'Componente') : `Brida del final (${sel?.bridaFin})`}</b> · {sel?.codigo}<div style={{ opacity: 0.8 }}>Se desliza a lo largo de la línea; los tramos de al lado compensan su longitud.</div></div>
          {piezaSel.tipo === 'comp' && <label style={fila}><span style={lab}>Referencia</span><select data-testid="mp-ref" value={mp.ref} onChange={e => setMp(o => ({ ...o, ref: e.target.value as RefPieza }))} style={{ fontSize: 12 }}><option value="inicio">Inicio de la pieza</option><option value="centro">Centro de la pieza</option><option value="fin">Final de la pieza</option></select></label>}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontSize: 12.5 }}>
            <Button size="small" data-testid="mp-menos" title="Hacia el inicio de la línea" onClick={() => mueve(-(num(mp.paso) || 0))}>◀ −</Button>
            <input data-testid="mp-paso" value={mp.paso} inputMode="decimal" onChange={e => setMp(o => ({ ...o, paso: e.target.value }))} onKeyDown={e => e.stopPropagation()} style={{ width: 60, fontSize: 12 }} /> mm
            <Button size="small" data-testid="mp-mas" title="Hacia el final de la línea" onClick={() => mueve(num(mp.paso) || 0)}>+ ▶</Button>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, fontSize: 12.5 }}>Desplazar
            <input data-testid="mp-dist" value={mp.dist} inputMode="decimal" onChange={e => setMp(o => ({ ...o, dist: e.target.value }))} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter') mueve(num(mp.dist)); }} style={{ width: 80, fontSize: 12 }} /> mm
            <Button size="small" appearance="primary" data-testid="mp-aplicar" onClick={() => mueve(num(mp.dist))} icon={<Ico3d id="movpz" size={16} />}>Mover</Button></div>
          <div style={{ marginTop: 10, fontSize: 12.5, fontWeight: 600 }}>Llevar la referencia hasta…</div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
            {([['punto', 'Un punto (osnap)'], ['vertice', 'Un vértice'], ['arista', 'Una arista'], ['cara', 'Una cara']] as const).map(([m, n]) => <Button key={m} size="small" data-testid={`mp-${m}`} appearance={geoUso === 'mover' && geoModo === m ? 'primary' : 'secondary'} onClick={() => activaGeo(m, 'mover')} icon={<Ico3d id="geo" size={16} />}>{n}</Button>)}
          </div>
          <label style={{ ...fila, marginTop: 6 }}><span style={lab}>Separación</span><input data-testid="mp-sep" value={mp.sep} inputMode="decimal" onChange={e => setMp(o => ({ ...o, sep: e.target.value }))} onKeyDown={e => e.stopPropagation()} style={{ width: 80, fontSize: 12 }} /> mm (a partir de lo elegido, sobre el eje)</label>
          <Text size={100} style={{ display: 'block', opacity: 0.75, marginTop: 6 }}>Posición actual de la referencia: {fmtQ(infoMov.pos)} mm desde el inicio del tramo anterior. Al elegir un punto, vértice o arista se proyecta sobre el eje de la línea; con una cara, se corta el eje con su plano.</Text>
        </>}
      </Flotante>}
      {win.selec && <Flotante id="ed3-selec" titulo="Selección avanzada" x={window.innerWidth - 360} y={150} ancho={340} onClose={() => setWin(w => ({ ...w, selec: false }))}>
        {(() => { const opts = (f: (r: DuctRow) => string | null | undefined) => [...new Set(D.map(f).filter((x): x is string => !!x))].sort(); const diamTxt = (r: DuctRow) => (r.forma === 'Rectangular' || r.forma === 'Oval' ? ((r.fAncho ?? r.eAncho) != null ? `${r.fAncho ?? r.eAncho}x${r.fAlto ?? r.eAlto}` : null) : ((r.fDiam ?? r.eDiam) != null ? `Ø${r.fDiam ?? r.eDiam}` : null));
          const coin = (r: DuctRow) => !r.inactivo && (!fSel.forma || r.forma === fSel.forma) && (!fSel.diam || diamTxt(r) === fSel.diam) && (!fSel.aire || r.aire === fSel.aire) && (!fSel.linea || r.linea === fSel.linea) && (!fSel.bloque || r.bloque === fSel.bloque) && (!fSel.tipo || (fSel.tipo === 'tramo' ? !r.comp : fSel.tipo === 'comp' ? !!r.comp : r.comp?.kind === fSel.tipo));
          const aplica = () => { const n = D.filter(coin).map(r => r.uid), act = new Set([...multi, ...(selUid ? [selUid] : [])]); const res = fSel.modo === 'reemplazar' ? new Set(n) : fSel.modo === 'sumar' ? new Set([...act, ...n]) : new Set([...act].filter(u => !n.includes(u))); setMulti(res); if (res.size) setSelected(C, [...res][0]); avisar(`${res.size} elemento${res.size === 1 ? '' : 's'} seleccionado${res.size === 1 ? '' : 's'}`); };
          const sel1 = (k: keyof typeof fSel, lab2: string, vals: string[]) => <label style={fila}><span style={lab}>{lab2}</span><select data-testid={`sel-${k}`} value={fSel[k]} onChange={e => setFSel(o => ({ ...o, [k]: e.target.value }))} style={{ fontSize: 12 }}><option value="">(cualquiera)</option>{vals.map(v => <option key={v} value={v}>{v}</option>)}</select></label>;
          return <>
            {sel1('tipo', 'Tipo', ['tramo', 'comp', ...opts(r => r.comp?.kind)])}{sel1('forma', 'Forma', opts(r => r.forma))}{sel1('diam', 'Medida', opts(diamTxt))}{sel1('aire', 'Tipo de aire', opts(r => r.aire))}{sel1('linea', 'Línea', opts(r => r.linea))}{sel1('bloque', 'Bloque', opts(r => r.bloque))}
            <label style={fila}><span style={lab}>Operación</span><select data-testid="sel-modo" value={fSel.modo} onChange={e => setFSel(o => ({ ...o, modo: e.target.value as 'reemplazar' | 'sumar' | 'quitar' }))} style={{ fontSize: 12 }}><option value="reemplazar">Reemplazar selección</option><option value="sumar">Añadir a la selección</option><option value="quitar">Quitar de la selección</option></select></label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
              <Button size="small" appearance="primary" data-testid="sel-aplicar" onClick={aplica} icon={<Ico3d id="selec" size={16} />}>Seleccionar ({D.filter(coin).length})</Button>
              <Button size="small" data-testid="sel-similar" disabled={!sel} title="Selecciona los elementos de la misma forma, medida y tipo de aire que el seleccionado" onClick={() => { if (!sel) return; const f = { forma: sel.forma ?? '', diam: diamTxt(sel) ?? '', aire: sel.aire ?? '', linea: '', bloque: '', tipo: sel.comp ? sel.comp.kind : 'tramo' }; const n = D.filter(r => !r.inactivo && (!f.forma || r.forma === f.forma) && (!f.diam || diamTxt(r) === f.diam) && (!f.aire || r.aire === f.aire) && (f.tipo === 'tramo' ? !r.comp : r.comp?.kind === f.tipo)).map(r => r.uid); setMulti(new Set(n)); avisar(`${n.length} similares seleccionados`); }} icon={<Ico3d id="similar" size={16} />}>Seleccionar similar</Button>
              <Button size="small" data-testid="sel-invertir" onClick={() => { const act = new Set([...multi, ...(selUid ? [selUid] : [])]), n = D.filter(r => !r.inactivo && !act.has(r.uid)).map(r => r.uid); setMulti(new Set(n)); if (n.length) setSelected(C, n[0]); avisar(`Selección invertida: ${n.length}`); }} icon={<Ico3d id="invertir" size={16} />}>Invertir</Button>
              <Button size="small" data-testid="sel-ninguno" onClick={() => setMulti(new Set())} icon={<Ico3d id="ninguno" size={16} />}>Ninguno</Button></div></>; })()}
        <Text size={100} style={{ display: 'block', opacity: 0.75, marginTop: 6 }}>Ventana de selección en el gráfico: Mayús + arrastrar (de derecha a izquierda = cruzada, toca los tramos; de izquierda a derecha = los que quedan dentro).</Text>
      </Flotante>}
      {win.cad && <Flotante id="ed3-cad" titulo="Intercambio CAD: IFC · STEP · referencia" x={window.innerWidth - 400} y={130} ancho={380} onClose={() => setWin(w => ({ ...w, cad: false }))}>
        {(() => { const proy = String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? '') || 'ductos3d', act = D.filter(r => !r.inactivo), nombre = proy.replace(/[^\w.-]+/g, '_');
          const baja = (txt: string, ext: string, mime: string) => { void descarga(URL.createObjectURL(new Blob([txt], { type: mime })), `${nombre}.${ext}`); avisar(`${nombre}.${ext} descargado (${act.length} elementos)`); };
          const comprueba = () => { if (!refPts) return; const h = evalExpr(refInfo.holg.replace(',', '.')) ?? 50, o = act.map(r => { const t = lay.get(r.uid); return t ? { uid: r.uid, libre: Math.round(distARef(t.p0, t.p1, Math.max(t.forma === 'circ' ? t.d : t.a, t.forma === 'circ' ? t.d : t.h) / 2, refPts).libre) } : null; }).filter((x): x is { uid: string; libre: number } => !!x && x.libre < h).sort((a, b) => a.libre - b.libre); setRefRes(o); avisar(o.length ? `${o.length} tramo(s) a menos de ${h} mm de la referencia` : `Ningún tramo a menos de ${h} mm de la referencia`); };
          return <>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Exportar el modelo</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><Button size="small" data-testid="cad-ifc" disabled={!act.length} title="IFC4: cada tramo es un IfcDuctSegment con sólido extruido (Revit, Navisworks, BIMvision…)" onClick={() => baja(aIfc(act, lay, proy), 'ifc', 'application/x-step')} icon={<Ico3d id="ifc" size={16} />}>IFC4</Button>
              <Button size="small" data-testid="cad-step" disabled={!act.length} title="STEP AP214: sólidos facetados (círculo de 24 lados), se abre en cualquier CAD" onClick={() => baja(aStep(act, lay, proy), 'stp', 'application/step')} icon={<Ico3d id="step" size={16} />}>STEP (.stp)</Button></div>
            <div style={{ fontWeight: 700, margin: '10px 0 4px' }}>Referencia (estructura, equipos…)</div>
            <input type="file" data-testid="cad-ref" accept=".obj,.ifc,.stp,.step,.ply,.xyz,.txt,.csv" style={{ fontSize: 12, maxWidth: 340 }} onChange={async e => { const fl = e.target.files?.[0]; if (!fl) return; const p = puntosDeArchivo(await fl.text(), fl.name); setRefPts(p.length ? p : null); setRefRes(null); setRefInfo(o => ({ ...o, nombre: fl.name })); avisar(p.length ? `${fl.name}: ${p.length / 3} puntos de referencia` : `${fl.name}: no se han encontrado puntos`); e.target.value = ''; }} />
            {refPts && <div data-testid="cad-ref-info" style={{ fontSize: 12, marginTop: 4 }}>{refInfo.nombre} · {refPts.length / 3} puntos <Button size="small" data-testid="cad-ref-quitar" onClick={() => { setRefPts(null); setRefRes(null); }} icon={<Ico3d id="quitar" size={16} />}>Quitar</Button></div>}
            {refPts && <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, fontSize: 12 }}>Holgura mínima <input data-testid="cad-holg" value={refInfo.holg} inputMode="decimal" onChange={e => setRefInfo(o => ({ ...o, holg: e.target.value }))} onKeyDown={e => e.stopPropagation()} style={{ width: 60, fontSize: 12 }} /> mm <Button size="small" data-testid="cad-comprobar" onClick={comprueba} icon={<Ico3d id="interf" size={16} />}>Comprobar</Button></div>}
            {refRes && <div data-testid="cad-res" style={{ maxHeight: 180, overflow: 'auto', marginTop: 4, fontSize: 12 }}>{refRes.map(x => <div key={x.uid} onClick={() => setSelected(C, x.uid)} style={{ cursor: 'pointer', color: x.libre < 0 ? '#c62828' : undefined }}>Tramo {D.find(r => r.uid === x.uid)?.codigo}: {x.libre < 0 ? `interfiere ${-x.libre} mm` : `${x.libre} mm libres`}</div>)}{!refRes.length && <i>Todo cumple la holgura.</i>}</div>}
            <Text size={100} style={{ display: 'block', opacity: 0.75, marginTop: 8 }}>La referencia se carga como nube de puntos (OBJ: vértices; IFC/STEP: puntos del archivo en sus coordenadas locales, aproximado; PLY ASCII y XYZ/CSV). Usa las mismas coordenadas que el modelo (mm, X proa, Y babor, Z arriba). No se guarda en el proyecto.</Text></>; })()}
      </Flotante>}
      {win.angulos && <Flotante id="ed3-angulos" titulo="Medir entre tramos" x={window.innerWidth - 350} y={150} ancho={330} onClose={() => setWin(w => ({ ...w, angulos: false }))}>
        {(() => { const u = elegidos().slice(0, 6), ts = u.map(x => lay.get(x)).filter((t): t is NonNullable<typeof t> => !!t); if (ts.length < 2) return <Text size={200}>Selecciona dos tramos (clic y Ctrl+clic) para ver el ángulo entre ellos y la distancia mínima.</Text>;
          const cod = (x: string) => D.find(r => r.uid === x)?.codigo ?? ''; const pares: [typeof ts[0], typeof ts[0]][] = []; for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) pares.push([ts[i], ts[j]]);
          return <table data-testid="ang-tabla" style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse' }}><thead><tr style={{ textAlign: 'left' }}><th>Par</th><th>Ángulo</th><th>Entre rectas</th><th>Entre ejes</th><th>Libre</th></tr></thead><tbody>
            {pares.map(([a, b]) => { const g = anguloEntre(a, b), d = distanciaMin(a, b); return <tr key={a.uid + b.uid} onClick={() => setSelected(C, b.uid)} style={{ cursor: 'pointer' }}><td>{cod(a.uid)} – {cod(b.uid)}</td><td>{g.entre}°</td><td>{g.recta}°</td><td>{d.ejes} mm</td><td style={{ color: d.libre < 0 ? '#c62828' : undefined }}>{d.libre} mm</td></tr>; })}</tbody></table>; })()}
        {(() => { const ts = elegidos().map(x => lay.get(x)).filter((t): t is NonNullable<typeof t> => !!t); const ax = 'XYZ'.indexOf(planoM.eje), v = evalExpr(planoM.val.replace(',', '.')); const rd = (t: typeof ts[0]) => Math.max(t.forma === 'circ' ? t.d : t.a, t.forma === 'circ' ? t.d : t.h) / 2;
          return <div data-testid="ang-plano" style={{ marginTop: 8, borderTop: '1px solid GrayText', paddingTop: 6 }}><div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12 }}><b>Distancia a un plano</b>
            <select data-testid="ang-plano-eje" value={planoM.eje} onChange={e => setPlanoM(o => ({ ...o, eje: e.target.value as 'X' | 'Y' | 'Z' }))} style={{ fontSize: 12 }}><option value="X">X =</option><option value="Y">Y =</option><option value="Z">Z =</option></select>
            <input data-testid="ang-plano-val" value={planoM.val} inputMode="decimal" onChange={e => setPlanoM(o => ({ ...o, val: e.target.value }))} onKeyDown={e => e.stopPropagation()} style={{ width: 80, fontSize: 12 }} /> mm</div>
            {v == null || !ts.length ? <Text size={100}>Selecciona tramos y escribe la cota del plano.</Text> : <table style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse', marginTop: 4 }}><thead><tr style={{ textAlign: 'left' }}><th>Tramo</th><th>Eje</th><th>Libre</th><th>Δ extremos</th></tr></thead><tbody>
              {ts.map(t => { const a = t.p0[ax] - v, b = t.p1[ax] - v, cruza = a * b < 0, dEje = cruza ? 0 : Math.min(Math.abs(a), Math.abs(b)), libre = dEje - (cruza ? 0 : rd(t)); return <tr key={t.uid}><td>{D.find(r => r.uid === t.uid)?.codigo}</td><td>{Math.round(dEje * 10) / 10}</td><td style={{ color: cruza || libre < 0 ? '#c62828' : undefined }}>{cruza ? 'cruza' : `${Math.round(libre * 10) / 10}`}</td><td>{Math.round(a * 10) / 10} / {Math.round(b * 10) / 10}</td></tr>; })}</tbody></table>}</div>; })()}
        <Text size={100} style={{ display: 'block', opacity: 0.75, marginTop: 6 }}>Ángulo: entre los sentidos del aire. «Libre» = distancia entre superficies (negativa = interferencia).</Text>
      </Flotante>}
      {win.alinear && <Flotante id="ed3-alinear" titulo="Alinear y distribuir" x={window.innerWidth - 330} y={150} ancho={300} onClose={() => setWin(w => ({ ...w, alinear: false }))}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>Elige varias líneas con Ctrl+clic (la primera es la referencia). Se mueve la línea principal con toda su rama.</div>
        <label style={fila}><span style={lab}>Eje</span><select data-testid="al-eje" value={alin.eje} onChange={e => setAlin({ ...alin, eje: e.target.value as Eje3 })} style={{ fontSize: 12 }}><option value="x">X (proa +)</option><option value="y">Y (babor +)</option><option value="z">Z (arriba +)</option></select></label>
        <label style={fila}><span style={lab}>Alinear por</span><select data-testid="al-modo" value={alin.modo} onChange={e => setAlin({ ...alin, modo: e.target.value as 'min' | 'centro' | 'max' })} style={{ fontSize: 12 }}><option value="min">Mínimo (popa / estribor / abajo)</option><option value="centro">Centro</option><option value="max">Máximo (proa / babor / arriba)</option></select></label>
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}><Button size="small" appearance="primary" data-testid="al-alinear" onClick={() => alinear(false)} icon={<Ico3d id="alinear" size={16} />}>Alinear</Button><Button size="small" data-testid="al-distribuir" onClick={() => alinear(true)} icon={<Ico3d id="distribuir" size={16} />}>Distribuir (≥3)</Button></div>
      </Flotante>}
      {win.giro && <Flotante id="ed3-giro" titulo="Girar rama (rueda de ángulo)" x={window.innerWidth - 330} y={150} ancho={300} onClose={() => setWin(w => ({ ...w, giro: false }))}>
        {!sel ? <Text size={200}>Selecciona un tramo: se gira la rama completa de su línea principal, desde su origen.</Text> : <>
          <label style={fila}><span style={lab}>Eje</span><select data-testid="gi-eje" value={giro.eje} onChange={e => setGiro({ ...giro, eje: e.target.value as Eje3 })} style={{ fontSize: 12 }}><option value="z">Z (vertical)</option><option value="x">X (proa)</option><option value="y">Y (babor)</option></select></label>
          <svg data-testid="gi-rueda" width={150} height={150} viewBox="-75 -75 150 150" style={{ display: 'block', margin: '6px auto', cursor: 'pointer', touchAction: 'none' }}
            onPointerDown={e => { (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId); const mv = (ev: React.PointerEvent<SVGSVGElement> | PointerEvent, el: SVGSVGElement) => { const r = el.getBoundingClientRect(), a = Math.atan2(-(ev.clientY - r.top - r.height / 2), ev.clientX - r.left - r.width / 2) * 180 / Math.PI; const st = ev.shiftKey ? 1 : 5; setGiro(g => ({ ...g, ang: String(Math.round(a / st) * st) })); }; const el = e.currentTarget as SVGSVGElement; mv(e, el); const m2 = (ev: PointerEvent) => mv(ev, el), up = () => { el.removeEventListener('pointermove', m2); el.removeEventListener('pointerup', up); }; el.addEventListener('pointermove', m2); el.addEventListener('pointerup', up); }}>
            <circle r={66} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} />
            {Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180, l = i % 6 === 0 ? 10 : 5; return <line key={i} x1={Math.cos(a) * 66} y1={-Math.sin(a) * 66} x2={Math.cos(a) * (66 - l)} y2={-Math.sin(a) * (66 - l)} stroke="currentColor" strokeOpacity={0.6} />; })}
            <line x1={0} y1={0} x2={Math.cos((num(giro.ang) || 0) * Math.PI / 180) * 62} y2={-Math.sin((num(giro.ang) || 0) * Math.PI / 180) * 62} stroke="#d946ef" strokeWidth={3} /><circle r={4} fill="#d946ef" />
          </svg>
          <label style={fila}><span style={lab}>Ángulo (°)</span><input inputMode="decimal" data-testid="gi-ang" value={giro.ang} onChange={e => setGiro({ ...giro, ang: e.target.value })} style={{ width: 80, fontSize: 12 }} /></label>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', margin: '4px 0' }}>{[-90, -45, -15, 15, 45, 90].map(a => <Button key={a} size="small" onClick={() => setGiro({ ...giro, ang: String(a) })}>{a > 0 ? '+' : ''}{a}°</Button>)}</div>
          <Text size={100} style={{ display: 'block', opacity: 0.75 }}>La vista previa (línea magenta) muestra el resultado antes de aplicar. Mayús al arrastrar: paso de 1°.</Text>
          <div style={{ marginTop: 6 }}><Button size="small" appearance="primary" data-testid="gi-aplicar" onClick={aplicaGiro} icon={<Ico3d id="giro" size={16} />}>Aplicar giro</Button></div></>}
      </Flotante>}
      {win.pincel && <Flotante id="ed3-pincel" titulo="Copiar propiedades (pincel)" x={window.innerWidth - 330} y={150} ancho={300} onClose={() => setWin(w => ({ ...w, pincel: false }))}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>1) Selecciona el tramo origen y pulsa «Tomar». 2) Selecciona los destinos (Ctrl+clic) y pulsa «Aplicar».</div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}><Button size="small" data-testid="pi-tomar" disabled={!sel} onClick={() => { if (sel) { setPinc(p => ({ ...p, fuente: sel.uid })); avisar(`Propiedades tomadas del tramo ${sel.codigo}`); } }} icon={<Ico3d id="pincel" size={16} />}>Tomar del seleccionado</Button><span style={{ fontSize: 12 }}>{pinc.fuente ? `Origen: ${D.find(x => x.uid === pinc.fuente)?.codigo ?? '—'}` : 'Sin origen'}</span></div>
        {([['seccion', 'Sección (forma y medidas)'], ['aislamiento', 'Aislamiento'], ['espesor', 'Espesor de chapa'], ['aire', 'Tipo de aire (de toda la línea)'], ['linea', 'Nº de línea']] as [CampoProp, string][]).map(([c, t]) => <label key={c} style={fila}><input type="checkbox" data-testid={`pi-${c}`} checked={pinc.campos.includes(c)} onChange={e => setPinc(p => ({ ...p, campos: e.target.checked ? [...p.campos, c] : p.campos.filter(x => x !== c) }))} />{t}</label>)}
        <div style={{ marginTop: 6 }}><Button size="small" appearance="primary" data-testid="pi-aplicar" disabled={!pinc.fuente} onClick={aplicaPincel} icon={<Ico3d id="pegar" size={16} />}>Aplicar a la selección</Button></div>
      </Flotante>}
      {win.marcas && <Flotante id="ed3-marcas" titulo="Marcadores de vista" x={window.innerWidth - 300} y={120} ancho={270} onClose={() => setWin(w => ({ ...w, marcas: false }))}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>Alt+n va al marcador n · Alt+Mayús+n guarda la vista actual en él.</div>
        {marcas.map((m, i) => <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '2px 0', fontSize: 12.5 }}><span style={{ width: 70 }}>Marcador {i + 1}</span><Button size="small" data-testid={`marca-ir-${i + 1}`} disabled={!m} onClick={() => irMarca(i)} icon={<Ico3d id="marcaIr" size={16} />}>Ir</Button><Button size="small" data-testid={`marca-gu-${i + 1}`} onClick={() => guardaMarca(i)} icon={<Ico3d id="marcas" size={16} />}>Guardar aquí</Button></div>)}
      </Flotante>}
      {win.cpv && <Flotante id="ed3-cpv" titulo="Configuración personal del visor (.cpv)" x={200} y={140} ancho={360} onClose={() => setWin(w => ({ ...w, cpv: false }))}>
        <div style={{ fontSize: 12, marginBottom: 8 }}>Guarda tus barras personalizadas, los atajos de teclado y el modo de la paleta en un archivo <b>.cpv</b>, o carga uno. Para crear una barra, arrastra un botón de la barra de herramientas a la zona gráfica.</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Button size="small" data-testid="cpv-guardar" onClick={exportaCpv} icon={<Ico3d id="cpv" size={16} />}>Guardar .cpv…</Button>
          <label style={{ display: 'inline-block' }}><input type="file" accept=".cpv,application/json" data-testid="cpv-cargar" onChange={e => { const f = e.target.files?.[0]; if (f) void importaCpv(f); e.target.value = ''; }} style={{ maxWidth: 190, fontSize: 12 }} /></label>
          <Button size="small" data-testid="cpv-mostrar" disabled={!barrasP.some(b => b.oculta)} onClick={() => setBarrasP(o => o.map(q => ({ ...q, oculta: false })))} icon={<Ico3d id="mostrar" size={16} />}>Mostrar barras cerradas ({barrasP.filter(b => b.oculta).length})</Button>
          <Button size="small" data-testid="cpv-borrar" disabled={!barrasP.length} onClick={() => setBarrasP([])} icon={<Ico3d id="quitar" size={16} />}>Quitar mis barras ({barrasP.length})</Button></div>
      </Flotante>}
      {fant && <div data-testid="pal-fantasma" style={{ position: 'fixed', left: fant.x, top: fant.y, transform: 'translate(-12px,-50%)', zIndex: 100000, pointerEvents: 'none', transition: fant.vuelve ? 'left .45s cubic-bezier(.3,.7,.3,1), top .45s cubic-bezier(.3,.7,.3,1), opacity .45s' : 'none', opacity: fant.vuelve ? 0.55 : 0.95, padding: '3px 10px', borderRadius: 14, fontSize: 12.5, background: '#fff', color: '#111', border: `2px solid ${fant.vuelve ? '#dc2626' : '#d946ef'}`, boxShadow: '0 2px 8px rgba(0,0,0,.35)', whiteSpace: 'nowrap' }}>{fant.vuelve ? '✕ ' : '⊕ '}{fant.txt}</div>}
      {paletaAb && paletaModo === 'fijo' && <div data-testid="ed3-paleta-fija" style={{ width: 300, flexShrink: 0, overflow: 'auto', border: '1px solid #94a3b8', borderRadius: 4, padding: '4px 8px', fontSize: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, marginBottom: 4 }}><span>Componentes</span><span><Button size="small" data-testid="pal-flotar" onClick={() => setPaletaModo('flot')} title="Sacar la paleta a una ventana flotante" icon={<Ico3d id="flot" size={16} />}>Flotante</Button> <Button size="small" onClick={() => setPaletaAb(false)}>✕</Button></span></div>
        <PaletaComp3d tipo={tipoPal} dn={refPal ? diamDeFila(refPal) : null} cat={catPal} tipoNombre={TIPOS.find(x => x.id === tipoPal)?.nombre ?? ''} refCodigo={refPal?.codigo ?? ''} onAdd={aniadeAlFinal} onColocar={n => { setPendiente(n); avisar(`«${n.titulo}»: haz clic sobre el tramo (con cota si la escribes); sigue activa para colocar más (Esc termina)`); }} onArrastra={arrastraFicha} propios={propiosNodos} onGuardaPropio={propioDeSel} onBorraPropio={sb => guardaPropios(propios.filter(x => 'propio:' + x.id !== sb))} /></div>}
    </div>
    {clip && <ClipBar3d ct={clip} mn={ext.mn} mx={ext.mx} picking={modo === 'punto'} onPick={() => setModo(m => (m === 'punto' ? 'normal' : 'punto'))} onChange={p => setClip(c => (c ? { ...c, ...p } : c))} onClose={() => { setClip(null); setModo(m => (m === 'punto' ? 'normal' : m)); }} />}
    {elim && (() => { const r = D.find(x => x.uid === elim.uid); if (!r) return null; const ds = descendientes(D, r.uid); return <Flotante id="ed3-elim" titulo={`Eliminar · tramo ${r.codigo ?? ''} ${r.linea ?? ''}`} x={Math.max(10, window.innerWidth / 2 - 170)} y={140} ancho={340} onClose={() => setElim(null)}>
      <div style={{ fontSize: 12, marginBottom: 8 }}>{ds.length ? `Del tramo cuelgan ${ds.length} ramales/continuaciones.` : 'El tramo no tiene nada colgando.'} Puede mover esta ventana por el área gráfica.</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button data-testid="ed3-elim-elem" onClick={() => elimElemento(r)} style={{ padding: '6px 8px', textAlign: 'left' }}><b>Eliminar elemento</b><br /><span style={{ fontSize: 11 }}>{ds.length ? 'Solo este tramo; el resto queda en su sitio como líneas sueltas (recolocables con Mover G).' : 'Solo este tramo.'}</span></button>
        <button data-testid="ed3-elim-tramo" onClick={() => elimTramo(r)} style={{ padding: '6px 8px', textAlign: 'left', color: '#c62828' }}><b>Eliminar tramo</b><br /><span style={{ fontSize: 11 }}>{ds.length ? `Este tramo y sus ${ds.length} dependientes.` : 'Este tramo.'}</span></button>
        <button onClick={() => setElim(null)} style={{ padding: '4px 8px' }}>Cancelar</button>
      </div></Flotante>; })()}
    {prog !== null && <div data-testid="ed3-prog" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.25)', zIndex: 1400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 8, padding: '14px 18px', width: 340, boxShadow: '0 8px 30px rgba(0,0,0,.4)', fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Spooleando… insertando bridas y juntas</div>
        <div style={{ height: 14, background: '#d9dee7', borderRadius: 7, overflow: 'hidden' }}><div data-testid="ed3-prog-barra" style={{ width: `${prog}%`, height: '100%', background: 'linear-gradient(90deg,#1f3a8a,#6aa6dc)', transition: 'width .12s' }} /></div>
        <div data-testid="ed3-prog-pct" style={{ textAlign: 'right', marginTop: 4 }}>{prog} %</div></div></div>}
    {cambiaC && (() => { const c = D.find(x => x.uid === cambiaC.uid); if (!c?.comp) return null; const its = filtraComp(candidatosCambio(c), cambiaC.q, null);
      return <Flotante id="ed3-cambia" titulo={`Cambiar «${c.comp.nombre}» (tramo ${c.codigo ?? ''})`} x={Math.max(10, window.innerWidth / 2 - 250)} y={120} ancho={500} onClose={() => setCambiaC(null)}>
        <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Mismo sitio y misma línea; solo piezas compatibles con el tipo y Ø del ducto. Si cambia la longitud, los tramos rectos contiguos se readaptan.</div>
        <input data-testid="cambia-q" autoFocus placeholder="Buscar: damper, junta, válvula…" style={{ width: '100%', fontSize: 13, padding: '3px 6px', marginBottom: 6 }} value={cambiaC.q} onChange={e => setCambiaC(v => (v ? { ...v, q: e.target.value } : v))} />
        <div style={{ maxHeight: 320, overflow: 'auto' }}>{its.length ? its.map(i => <div key={i.clave} data-testid={`cambia-${i.clave}`} onClick={() => cambiaPor(c, i)} title={i.detalle} style={{ display: 'flex', gap: 8, padding: '4px 6px', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid #eee' }}><span style={{ flex: 1 }}>{i.nombre}</span><span style={{ color: '#666' }}>{i.familia} · L {i.largo}</span></div>) : <div style={{ padding: 8, color: '#666' }}>No hay otros componentes compatibles con este ducto.</div>}</div>
      </Flotante>; })()}
    {win.bom && bom && <Flotante id="ed3-bom" titulo={`Materiales · ${bom.spools.length} spools · ${bom.juntas} juntas de 3 mm`} x={Math.max(10, window.innerWidth / 2 - 330)} y={110} ancho={660} onClose={() => setWin(w => ({ ...w, bom: false }))}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
        <Button size="small" data-testid="bom-xlsx" onClick={async () => descarga(URL.createObjectURL(await bomExcel(bom)), 'materiales_spools.xlsx')} icon={<Ico3d id="excel" size={16} />}>Excel</Button>
        <Button size="small" data-testid="bom-csv" onClick={() => descarga(URL.createObjectURL(new Blob(['\ufeff' + [BOM_CAB, ...bomFilas(bom)].map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')], { type: 'text/csv' })), 'materiales_spools.csv')} icon={<Ico3d id="csv" size={16} />}>CSV</Button>
        <Button size="small" data-testid="bom-inv3d" title="Descarga un JSON con la red, los spools y las juntas para INV3D" onClick={() => descarga(URL.createObjectURL(new Blob([JSON.stringify(redParaInv3d(spl.D2, spl.lay2, spl), null, 1)], { type: 'application/json' })), 'red_ductos3d_inv3d.json')} icon={<Ico3d id="json" size={16} />}>Red + spools para INV3D</Button></div>
      <div style={{ fontSize: 12, marginBottom: 4 }}>Tubo: {bom.tubo.map(t => `${t.medidas} ${t.metros} m (${t.kg} kg)`).join(' · ') || '—'}</div>
      <div style={{ fontSize: 12, marginBottom: 4 }}>Bridas: {Object.entries(bom.bridas).map(([k, v]) => `${v}× ${k}`).join(' · ') || '—'} · Juntas: {bom.juntas} · Codos: {bom.codos} · Derivaciones: {bom.derivaciones} · Aislamiento: {bom.aislM2} m²</div>
      <div style={{ maxHeight: 300, overflow: 'auto' }}><table style={{ width: '100%', fontSize: 11.5, borderCollapse: 'collapse' }}><thead><tr>{BOM_CAB.map(c => <th key={c} style={{ textAlign: 'left', borderBottom: '1px solid #888', padding: '1px 4px' }}>{c}</th>)}</tr></thead><tbody>{bomFilas(bom).map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={{ padding: '1px 4px', borderBottom: '1px solid #ddd' }}>{String(c)}</td>)}</tr>)}</tbody></table></div>
      <div style={{ fontSize: 12, marginTop: 4 }} data-testid="bom-tornilleria">Tornillería: {Object.entries(bom.tornilleria).map(([k, v]) => `${v}× ${k}`).join(' · ') || '—'}</div>
      <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>Tornillería: un juego por taladro de cada unión (tornillo, tuerca y 2 arandelas); métrica por el Ø del taladro y longitud = 2 espesores de brida + junta + tuerca + 2 mm.</div></Flotante>}
    {win.compLinea && <Flotante id="ed3-compl" titulo={`Comprobar línea · ${compr.filter(h => h.nivel === 'error').length} errores · ${compr.filter(h => h.nivel === 'aviso').length} avisos`} x={window.innerWidth - 520} y={110} ancho={490} onClose={() => setWin(w => ({ ...w, compLinea: false }))}>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12.5, marginBottom: 6 }}><input type="checkbox" data-testid="compl-solo" checked={soloLinea} onChange={e => setSoloLinea(e.target.checked)} />Solo la línea del tramo seleccionado{soloLinea && !selUid ? ' (ninguno seleccionado: toda la red)' : ''}</label>
      <div style={{ maxHeight: 360, overflow: 'auto' }}>{compr.length ? compr.map((h, i) => <div key={i} data-testid={`compl-${i}`} onClick={() => { setSelected(C, h.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }} style={{ display: 'flex', gap: 6, padding: '4px 6px', cursor: 'pointer', fontSize: 12.5, borderBottom: '1px solid #eee' }}><span style={{ color: h.nivel === 'error' ? '#c62828' : '#b45309', fontWeight: 700 }}>{h.nivel === 'error' ? '✗' : '⚠'}</span><span style={{ flex: 1 }}>{h.texto}</span><span style={{ color: '#888' }}>{h.tema}</span></div>) : <div data-testid="compl-ok" style={{ padding: 10, color: '#15803d', fontWeight: 600 }}>✓ Sin incidencias en {soloLinea && selUid ? 'la línea' : 'la red'}</div>}</div>
      <div style={{ fontSize: 11.5, color: '#666', marginTop: 6 }}>Pulsa una fila para ir al tramo. Se actualiza al editar el modelo.</div>
    </Flotante>}
    {win.revision && <Flotante id="ed3-revision" titulo="Revisión del modelo" x={window.innerWidth - 480} y={110} ancho={450} onClose={() => { setWin(w => ({ ...w, revision: false })); setMarcCol(new Set()); }}>
      <div style={{ fontWeight: 700 }}>Resumen de la red</div>
      <div data-testid="rev-resumen" style={{ fontSize: 12, padding: '2px 0 6px' }}>{lineasResumen.map((l, i) => <div key={i}>{l}</div>)}
        {resRed?.vMax && <div style={{ marginTop: 2 }}>Ir a: <a href="#" data-testid="rev-vmax" onClick={e => { e.preventDefault(); clic(resRed.vMax!.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}>velocidad máxima</a> · <a href="#" data-testid="rev-vmin" onClick={e => { e.preventDefault(); clic(resRed.vMin!.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}>velocidad mínima</a></div>}</div>
      {perdida && <div data-testid="rev-perdida">
        <div style={{ fontWeight: 700 }} title={perdida.supuestos.join('\n')}>Pérdida de carga · solo informativa</div>
        {perdida.critica ? <div style={{ fontSize: 12, padding: '2px 0 4px' }}>
          Hasta el terminal más desfavorable ({D.find(r => r.uid === perdida.critica!.uid)?.codigo}): <b data-testid="rev-perdida-max">{perdida.critica.acum.toFixed(1)} Pa</b>
          <div>Camino crítico: <a href="#" data-testid="rev-perdida-ir" onClick={e => { e.preventDefault(); clic(perdida.critica!.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}>{perdida.caminoCritico.map(u => D.find(r => r.uid === u)?.codigo).join(' → ')}</a></div>
          {perdida.hojas.length > 1 && <div style={{ maxHeight: 110, overflow: 'auto', marginTop: 3 }}>{perdida.hojas.map((h, i) => <div key={h.uid} data-testid={`rev-hoja-${i}`} style={{ cursor: 'pointer', padding: '1px 0' }} title={h.exceso > 0 ? 'Presión sobrante respecto al camino crítico: es lo que habría que regular' : 'Camino crítico'} onClick={() => { clic(h.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}>
            <b>{D.find(r => r.uid === h.uid)?.codigo}</b>: {h.acum.toFixed(1)} Pa{h.exceso > 0.05 ? <> · sobran {h.exceso.toFixed(1)} Pa (regular en {D.find(r => r.uid === h.ramal)?.codigo})</> : ' · crítico'}</div>)}</div>}
          {perdida.sinCaudal > 0 && <div style={{ color: '#b45309' }}>{perdida.sinCaudal} tramos sin caudal: no suman pérdida.</div>}
          {perdida.sinK.length > 0 && <div style={{ color: '#b45309' }} title={perdida.sinK.join('\n')}>{perdida.sinK.length} componentes sin K en la tabla de accesorios: no suman.</div>}
          {desg && <div data-testid="rev-desglose" style={{ marginTop: 4 }}>
            <div title="Del camino crítico: qué parte es rozamiento del aire en el tubo y qué parte son piezas (codos, derivaciones, compuertas…)"><b>Desglose del camino crítico</b>: fricción {desg.fric.toFixed(1)} Pa ({(100 - desg.pctSing).toFixed(0)} %) · piezas {desg.sing.toFixed(1)} Pa ({desg.pctSing.toFixed(0)} %)</div>
            {desg.piezas.slice(0, 5).map((p, i) => <div key={i} data-testid={`rev-desg-pieza-${i}`} style={{ cursor: 'pointer', padding: '1px 0' }} onClick={() => { clic(p.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}>{p.nombre} en <b>{D.find(r => r.uid === p.uid)?.codigo}</b>: {p.dp.toFixed(1)} Pa ({p.pct.toFixed(0)} %)</div>)}
            {desg.piezas.length === 0 && <div style={{ opacity: 0.7 }}>Sin piezas con K en el camino crítico.</div>}
            <div style={{ marginTop: 2 }}>Tramos que más pierden:</div>
            {desg.tramos.slice(0, 3).map((t, i) => <div key={t.uid} data-testid={`rev-desg-tramo-${i}`} style={{ cursor: 'pointer', padding: '1px 0' }} onClick={() => { clic(t.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}><b>{D.find(r => r.uid === t.uid)?.codigo}</b>: {t.dp.toFixed(1)} Pa ({t.pct.toFixed(0)} %)</div>)}
          </div>}
          <Button size="small" data-testid="rev-perdida-xlsx" style={{ marginTop: 4 }} onClick={async () => descarga(URL.createObjectURL(await perdidaExcel(tablaPerdida(D, lay, perdida).map(filaPerdidaXls), CAB_PERDIDA, ['Pérdida de carga solo informativa.', ...perdida.supuestos])), 'perdida_de_carga.xlsx')} icon={<Ico3d id="excel" size={16} />}>Excel de pérdida por tramo</Button>
        </div> : <div style={{ opacity: 0.6, fontSize: 12 }}>No hay tramos con caudal.</div>}
      </div>}
      <div style={{ fontWeight: 700 }} title="Damper, válvula, compuerta, registro, cortafuego o filtro: se mira el espacio a los lados (a lo largo del eje la red continúa). Solo informativo.">Espacio libre de mantenimiento ({accesoLista.length})</div>
      <label style={fila}>Espacio libre alrededor de los componentes <input inputMode="decimal" data-testid="rev-acceso" style={{ width: 60, padding: '2px 4px' }} value={libreAcc} onChange={e => setLibreAcc(e.target.value)} /> mm</label>
      <div style={{ maxHeight: 110, overflow: 'auto', fontSize: 12 }}>{accesoLista.length ? accesoLista.map((a, i) => <div key={i} data-testid={`rev-acc-${i}`} style={{ cursor: 'pointer', padding: '1px 0' }} onClick={() => { clic(a.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}><b>{D.find(r => r.uid === a.uid)?.codigo}</b> ← {a.tipo === 'tramo' ? `tramo ${a.con}` : a.con}: {a.dist} mm libres</div>) : <div style={{ opacity: 0.6 }}>Ningún componente con acceso invadido</div>}</div>
      <div style={{ fontWeight: 700, marginTop: 8 }} title="Z hacia arriba. Un punto bajo es donde el trazado baja y vuelve a subir: ahí se acumularía agua o condensado. Solo informativo.">Pendiente y puntos bajos ({pend?.bajos.length ?? 0})</div>
      <label style={fila}>Marcar horizontales con menos de <input inputMode="decimal" data-testid="rev-pendmin" style={{ width: 50, padding: '2px 4px' }} value={pendMin} placeholder="—" onChange={e => setPendMin(e.target.value)} /> % de pendiente</label>
      <div style={{ maxHeight: 110, overflow: 'auto', fontSize: 12 }}>
        {pend?.bajos.map((b, i) => <div key={b.uid} data-testid={`rev-bajo-${i}`} style={{ cursor: 'pointer', padding: '1px 0', color: '#b45309' }} onClick={() => { clic(b.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}>Punto bajo en <b>{D.find(r => r.uid === b.uid)?.codigo}</b>: cota Z {b.z} mm, {b.caida} mm más bajo que el resto</div>)}
        {pend?.planos.map(u => <div key={u} style={{ cursor: 'pointer', padding: '1px 0' }} onClick={() => { clic(u); setTimeout(() => apiRef.current?.zoomSel(), 50); }}><b>{D.find(r => r.uid === u)?.codigo}</b>: pendiente {Math.abs(pend.tramos.find(t => t.uid === u)!.pct).toFixed(2)} %, por debajo de {pendMin} %</div>)}
        {pend && !pend.bajos.length && !pend.planos.length && <div style={{ opacity: 0.6 }}>Sin puntos bajos{num(pendMin) ? ' ni tramos planos' : ''}</div>}
        {pend && pend.tramos.filter(t => t.clase === 'inclinado').length > 0 && <div style={{ opacity: 0.75, marginTop: 2 }}>Inclinados: {pend.tramos.filter(t => t.clase === 'inclinado').map(t => `${D.find(r => r.uid === t.uid)?.codigo} ${t.pct > 0 ? '+' : ''}${t.pct.toFixed(1)} %`).join(' · ')}</div>}
      </div>
      <div style={{ fontWeight: 700, marginTop: 8 }}>Distancias mínimas a obstáculos ({distMin.length})</div>
      <label style={fila}>Mostrar las menores de <input inputMode="decimal" data-testid="rev-umbral" style={{ width: 60, padding: '2px 4px' }} value={umbralDist} onChange={e => setUmbralDist(e.target.value)} /> mm</label>
      <div style={{ maxHeight: 130, overflow: 'auto', fontSize: 12 }}>{!obst.length ? <div style={{ opacity: 0.6 }}>No hay obstáculos definidos</div> : distMin.length ? distMin.map((d, i) => <div key={i} data-testid={`rev-dist-${i}`} style={{ cursor: 'pointer', padding: '1px 0', color: d.dist < 50 ? '#c62828' : undefined }} onClick={() => { clic(d.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }}><b>{D.find(r => r.uid === d.uid)?.codigo}</b> → {d.nombre}: {d.dist} mm libres</div>) : <div style={{ opacity: 0.6 }}>Ningún tramo más cerca de ese valor</div>}</div>
      <div style={{ fontWeight: 700, marginTop: 8 }}>Colisiones y holguras ({colis.length})</div>
      <label style={fila}>Holgura mínima <input inputMode="decimal" data-testid="rev-holg" style={{ width: 60, padding: '2px 4px' }} value={holg} onChange={e => setHolg(e.target.value)} /> mm</label>
      <div style={{ maxHeight: 130, overflow: 'auto', fontSize: 12 }}>{colis.length ? colis.map((c, i) => <div key={i} data-testid={`rev-col-${i}`} style={{ cursor: 'pointer', padding: '1px 0' }} onClick={() => { setMarcCol(new Set(colis.flatMap(x => [x.a, x.b]))); clic(c.a); }}>{c.texto}</div>) : <div style={{ opacity: 0.6 }}>Sin colisiones</div>}</div>
      <div style={{ fontWeight: 700, marginTop: 8 }}>Datos que faltan ({audit.length})</div>
      <div style={{ maxHeight: 150, overflow: 'auto', fontSize: 12 }}>{audit.length ? audit.map(h => <div key={h.uid} data-testid={`rev-aud-${h.uid}`} style={{ cursor: 'pointer', padding: '1px 0' }} onClick={() => clic(h.uid)}><b>{h.codigo}</b> {h.falta}</div>) : <div style={{ opacity: 0.6 }}>Todo completo</div>}</div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}><Button size="small" appearance="primary" data-testid="rev-pdf" onClick={async () => {
        const cod = (u: string) => D.find(r => r.uid === u)?.codigo ?? u, img = apiRef.current?.capturaHD(1600);
        const blob = await informePdf({ proyecto: String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? ''), resumen: [...lineasResumen, ...(perdida?.critica ? [`Pérdida de carga (solo informativa): ${perdida.critica.acum.toFixed(1)} Pa hasta ${cod(perdida.critica.uid)} · camino crítico ${perdida.caminoCritico.map(cod).join(' → ')}`, ...perdida.hojas.filter(h => h.exceso > 0.05).map(h => `${cod(h.uid)}: ${h.acum.toFixed(1)} Pa · sobran ${h.exceso.toFixed(1)} Pa (regular en ${cod(h.ramal ?? h.uid)})`), ...perdida.supuestos] : [])], distancias: [...distMin.map(d => `${cod(d.uid)} → ${d.nombre}: ${d.dist} mm libres`), ...accesoLista.map(a => `Acceso de mantenimiento: ${cod(a.uid)} ← ${a.tipo === 'tramo' ? 'tramo ' : ''}${a.con}: ${a.dist} mm libres (de ${libreAcc})`), ...(pend?.bajos ?? []).map(b => `Punto bajo en ${cod(b.uid)}: cota Z ${b.z} mm, ${b.caida} mm más bajo que el resto`)], avisos: avisos.map(a => `${cod(a.uid)}: ${a.texto}`), incumplen: [...estados].filter(([, v]) => v === 'rojo').map(([u]) => `${cod(u)} ${D.find(r => r.uid === u)?.linea ?? ''}: no cumple ØDh o velocidad`), colisiones: colis.map(c => c.texto), auditoria: audit.map(h => `${h.codigo}: ${h.falta}`), notasAbiertas: notasAll.filter(x => x.estado === 'abierta').map(x => `${cod(x.uid)}: ${x.texto ?? ''}`), bom: bomSpools(spl.D2, spl.lay2, spl), imagen: img ?? undefined });
        descarga(URL.createObjectURL(blob), 'informe_revision_ductos3d.pdf'); }} icon={<Ico3d id="pdf" size={16} />}>Informe PDF</Button><Button size="small" onClick={() => setMarcCol(new Set())} icon={<Ico3d id="quitar" size={16} />}>Quitar marcas</Button></div></Flotante>}
    {win.calc && <Flotante id="ed3-calc" titulo="Cálculo de sección" x={80} y={110} ancho={470} onClose={() => setWin(w => ({ ...w, calc: false }))}><Calculo3dPanel fila={sel ? ({ clave: sel.uid, texto: `Tramo ${sel.codigo ?? sel.id} (marcado en el 3D)`, forma: sel.forma, q: sel.eCaudal, v: sel.velTeorica ?? null, d: sel.fDiam ?? sel.eDiam, a: sel.fAncho ?? sel.eAncho, h: sel.fAlto ?? sel.eAlto } as DatosFila) : null} /></Flotante>}
    {win.mas && <Flotante id="ed3-mas" titulo="Más herramientas" x={window.innerWidth - 560} y={100} ancho={530} onClose={() => setWin(w => ({ ...w, mas: false }))}>
      <Mas3dPanel objetivos={objetivos} radioKDef={radioKDef} setRadioKDef={setRadioKDef} D={D} lay={lay} spl={spl} selUid={selUid ?? null} proyecto={String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? '')} update={update} seleccionar={u => setSelected(C, u)} ops={opsSil as never} api={apiRef.current}
        fondo={fondo} setFondo={setFondo} medidas={medidasG} setMedidas={setMedidasG} fabColor={fabColor} setFabColor={setFabColor} descarga={descarga} avisar={avisar} /></Flotante>}
    {win.lote && (() => { const n = objetivos.length, ap = () => { const st = useStore.getState(), p: Partial<DuctRow> = {}; const N = (x: string) => Number(x.replace(',', '.'));
        if (lote.d && N(lote.d) > 0) p.fDiam = N(lote.d); if (lote.a && N(lote.a) > 0) p.fAncho = N(lote.a); if (lote.h && N(lote.h) > 0) p.fAlto = N(lote.h); if (lote.aire) p.aire = lote.aire as TipoAire;
        if (lote.aislado) p.aislado = lote.aislado === 'si'; if (lote.ais && N(lote.ais) > 0) { p.aisMm = N(lote.ais); p.aislado = true; }
        let k = 0; for (const u of objetivos) { const r = D.find(x => x.uid === u); if (!r || r.comp) continue; const q: Partial<DuctRow> = { ...p }; const circ = r.forma === 'Circular' || r.forma === 'Circular-espiro'; if (circ) { delete q.fAncho; delete q.fAlto; } if (r.forma === 'Circular-espiro') { const ais = q.aislado ?? r.aislado, d1 = q.fDiam ?? (q.aislado != null ? r.fDiam : null); if (d1 != null && !espiroSerie(ais).includes(d1)) q.fDiam = espiroSup(d1, ais); } else delete q.fDiam; if (q.aire) { st.update(C, raizDe(D, u)?.uid ?? u, { aire: q.aire }); delete q.aire; } if (Object.keys(q).length) st.update(C, u, q); k++; }
        avisar(`${k} tramo(s) modificados`); };
      return <Flotante id="ed3-lote" titulo={`Edición en lote · ${n} tramo${n === 1 ? '' : 's'}`} x={window.innerWidth - 400} y={120} ancho={370} onClose={() => setWin(w => ({ ...w, lote: false }))}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>Se aplica a los tramos seleccionados (Ctrl+clic en el visor o en el árbol). Deja en blanco lo que no quieras cambiar.</div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
          <Button size="small" data-testid="lote-linea" disabled={!sel} onClick={() => sel && setMulti(new Set(D.filter(r => r.linea === sel.linea).map(r => r.uid)))} icon={<Ico3d id="ruta" size={16} />}>Misma línea</Button>
          <Button size="small" data-testid="lote-diam" disabled={!sel} onClick={() => sel && setMulti(new Set(D.filter(r => !r.comp && r.fDiam != null && r.fDiam === sel.fDiam).map(r => r.uid)))} icon={<Ico3d id="principal" size={16} />}>Mismo Ø</Button>
          <Button size="small" data-testid="lote-aire" disabled={!sel} onClick={() => sel && setMulti(new Set(D.filter(r => r.aire === sel.aire).map(r => r.uid)))} icon={<Ico3d id="vista" size={16} />}>Mismo aire</Button>
          <Button size="small" onClick={() => setMulti(new Set(D.filter(r => !r.inactivo).map(r => r.uid)))} icon={<Ico3d id="selcaja" size={16} />}>Todos los activos</Button></div>
        <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 4, alignItems: 'center', fontSize: 13 }}>
          <span>Ø (circular)</span>{objetivos.length > 0 && objetivos.every(u => { const x = D.find(y => y.uid === u); return !x || x.comp || x.forma === 'Circular-espiro'; }) && objetivos.some(u => D.find(y => y.uid === u)?.forma === 'Circular-espiro' && !D.find(y => y.uid === u)?.comp) ? <select data-testid="lote-d" value={lote.d} onChange={e => setLote(o => ({ ...o, d: e.target.value }))}><option value="">(sin cambio)</option>{espiroSerie(objetivos.every(u => { const x = D.find(y => y.uid === u); return !x || x.comp || x.forma !== 'Circular-espiro' || x.aislado; })).map(d => <option key={d} value={d}>{`Ø${d}`}</option>)}</select> : <input inputMode="decimal" data-testid="lote-d" value={lote.d} onChange={e => setLote(o => ({ ...o, d: e.target.value }))} />}<span>Ancho (rect.)</span><input value={lote.a} onChange={e => setLote(o => ({ ...o, a: e.target.value }))} /><span>Alto (rect.)</span><input value={lote.h} onChange={e => setLote(o => ({ ...o, h: e.target.value }))} />
          <span>Tipo de aire</span><select data-testid="lote-aireSel" value={lote.aire} onChange={e => setLote(o => ({ ...o, aire: e.target.value }))}><option value="">(sin cambio)</option>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select>
          <span>Aislado</span><select data-testid="lote-aislado" value={lote.aislado} onChange={e => setLote(o => ({ ...o, aislado: e.target.value }))}><option value="">(sin cambio)</option><option value="si">Sí</option><option value="no">No</option></select><span>Espesor aislam. (mm)</span><input value={lote.ais} onChange={e => setLote(o => ({ ...o, ais: e.target.value }))} /></div>
        <div style={{ marginTop: 8 }}><Button size="small" appearance="primary" data-testid="lote-ok" disabled={!n} onClick={ap} icon={<Ico3d id="ok" size={16} />}>Aplicar a {n}</Button></div></Flotante>; })()}
    {win.buscar && (() => { const q = busca.trim().toLowerCase(), lst = [...ORDENES, ...EXTRA].filter(([id, n]) => ordenes[id] && (!q || n.toLowerCase().includes(q) || id.includes(q))).slice(0, 12), lanza = (id: string) => { setWin(w => ({ ...w, buscar: false })); const o = ordenes[id]; if (o && (!o.sel || sel)) o.f(); else avisar('Esa orden necesita un tramo seleccionado'); };
      return <Flotante id="ed3-buscar" titulo="Buscar orden (Ctrl+K · barra espaciadora)" x={Math.max(10, window.innerWidth / 2 - 190)} y={90} ancho={380} onClose={() => setWin(w => ({ ...w, buscar: false }))}>
        <input autoFocus data-testid="ed3-buscar-in" value={busca} placeholder="Escribe una orden…" onChange={e => setBusca(e.target.value)} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter' && lst[0]) lanza(lst[0][0]); else if (e.key === 'Escape') setWin(w => ({ ...w, buscar: false })); }} style={{ width: '100%', padding: '4px 6px', fontSize: 13, boxSizing: 'border-box' }} />
        <div style={{ marginTop: 6 }}>{lst.map(([id, n, k]) => <div key={id} data-testid={`ord-${id}`} onClick={() => lanza(id)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: 13, opacity: ordenes[id].sel && !sel ? 0.5 : 1 }}><Ico3d id={id} size={18} /><span style={{ flex: 1 }}>{n}</span><span style={{ opacity: 0.6, fontSize: 11 }}>{atajos[id] ?? k}</span></div>)}{!lst.length && <div style={{ opacity: 0.6 }}>Sin resultados</div>}</div></Flotante>; })()}
    {win.edit && <Flotante id="ed3-win" titulo={sel ? `Tramo ${sel.codigo ?? ''} ${sel.linea ?? ''}` : 'Editar tramo'} x={window.innerWidth - 350} y={110} ancho={330} onClose={() => setWin(w => ({ ...w, edit: false }))}
      extra={sel && <><Button size="small" data-testid="ed3-calc" onClick={() => calcularTramo(sel)} title="Calcula la velocidad y el diámetro hidráulico con el caudal y las medidas de la tabla" icon={<Ico3d id="calc" size={16} />}>Calcular</Button><Button size="small" data-testid="ed3-ficha" appearance={fichaAb ? 'primary' : 'secondary'} onClick={() => setFichaAb(v => !v)} title="Muestra u oculta la ficha completa del tramo dentro de esta misma ventana" icon={<Ico3d id="ficha" size={16} />}>Ficha completa…</Button></>}>
      {!sel ? <Text size={200}>Selecciona un tramo en el visor (la ventana sigue a la selección).</Text> : <>
        {multi.size > 1 && <div style={{ color: '#b45309', fontSize: 12, marginBottom: 4 }}>{multi.size} tramos seleccionados: tipo, medidas, espesor y aire se aplican a todos.</div>}
        <label style={fila} title="Los cambios de tipo, medidas, espesor y aire se aplican también a todos sus ramales y continuaciones"><input type="checkbox" data-testid="ed3-prop" checked={prop} onChange={e => setProp(e.target.checked)} /><span>Aplicar también aguas abajo</span></label>
        <Text size={200} style={{ opacity: 0.7, display: 'block' }}>{principal ? 'Línea principal' : sel.continuaDe ? 'Continuación' : 'Ramal'}</Text>
        <label style={fila}><span style={lab}>Sentido</span><select data-testid="ed3-dir" value={tSel?.libre ? 'libre' : sel.dir ?? '+X'} onChange={e => set({ dir: e.target.value as Dir3, dirV: null })} style={{ fontSize: 12 }}>{tSel?.libre && <option value="libre" disabled>Libre (ángulo)</option>}{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select></label>
        {tSel && <><Campo id="az" etiqueta="Acimut" valor={Math.round(aeDeVector(tSel.v).az * 100) / 100} neg unidad="°" ayuda="Ángulo en planta: 0° = proa (+X), 90° = babor (+Y), −90° = estribor" onCommit={v => { const w = vectorAE(v, aeDeVector(tSel.v).el), e = comoEje(w); set({ dir: e ?? ejeCercano(w), dirV: e ? null : w }); }} />
          <Campo id="elev" etiqueta="Elevación" valor={Math.round(aeDeVector(tSel.v).el * 100) / 100} neg unidad="°" ayuda="Ángulo sobre la horizontal: +90° = arriba (+Z), −90° = abajo" onCommit={v => { const w = vectorAE(aeDeVector(tSel.v).az, Math.max(-90, Math.min(90, v))), e = comoEje(w); set({ dir: e ?? ejeCercano(w), dirV: e ? null : w }); }} /></>}
        <Campo id="long" etiqueta="Longitud" valor={sel.longitud} onCommit={v => { if (sel.comp && typeof v === 'number' && longComp(sel, v)) return; set({ longitud: v }); }} ayuda="Longitud del tramo en mm" />
        <label style={fila}><span style={lab}>Tipo conducto</span><select data-testid="ed3-forma" value={sel.forma ?? (circ ? 'Circular' : 'Rectangular')} onChange={e => cambiarFormaT(e.target.value as NonNullable<DuctRow['forma']>)} style={{ fontSize: 12 }}>{FORMAS.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        {circ ? (sel.forma === 'Circular-espiro'
          ? <label style={fila}><span style={lab}>Ø y espesor</span><select data-testid="ed3-espiro" value={sel.fDiam ?? sel.eDiam ?? ''} onChange={e => setT({ fDiam: Number(e.target.value) }, esCirc)} style={{ fontSize: 12 }}>
              {!espiroSerie(sel.aislado).includes(sel.fDiam ?? sel.eDiam ?? -1) && <option value={sel.fDiam ?? sel.eDiam ?? ''}>{`Ø${sel.fDiam ?? sel.eDiam ?? '—'} (no comercial)`}</option>}
              {espiroSerie(sel.aislado).map(d => <option key={d} value={d}>{`Ø${d} · e=${espesorEspiro(d)} mm`}</option>)}</select></label>
          : <Campo id="diam" etiqueta="Diámetro" valor={sel.fDiam ?? sel.eDiam} onCommit={v => setT({ fDiam: v, medAuto: false }, esCirc)} />)
          : <><Campo id="ancho" etiqueta="Ancho" valor={sel.fAncho ?? sel.eAncho} onCommit={v => setT({ fAncho: v, medAuto: false }, r => !esCirc(r))} /><Campo id="alto" etiqueta="Alto" valor={sel.fAlto ?? sel.eAlto} onCommit={v => setT({ fAlto: v, medAuto: false }, r => !esCirc(r))} /></>}
        {sel.forma !== 'Circular-espiro' && <label style={fila}><span style={lab}>Espesor (mm)</span><select data-testid="ed3-espesor" value={sel.espesor3d ?? 1} onChange={e => setT({ espesor3d: Number(e.target.value) }, r => r.forma !== 'Circular-espiro')} style={{ fontSize: 12 }}>{PEN_THK.map(t => <option key={t} value={t}>{t}</option>)}</select></label>}
        <label style={fila}><span style={lab}>Tipo de aire</span><select data-testid="ed3-aire" value={infoAire(sel.aire).id} onChange={e => setT({ aire: e.target.value as TipoAire })} style={{ fontSize: 12, maxWidth: 170 }}>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
        <label style={fila} title="Espirotubo: serie aislada (tabla 4S-1, máx. 3000 mm por tubo). Resto de conductos: 30 mm"><input type="checkbox" data-testid="ed3-aislado" checked={!!sel.aislado} onChange={e => { const on = e.target.checked; setT({ aislado: on }); if (on) { const q: Record<string, Record<string, unknown>> = {}; for (const u of objetivos) { const r = D.find(x => x.uid === u); if (r && !r.comp && r.forma === 'Circular-espiro' && r.fDiam != null && !espiroSerie(true).includes(r.fDiam) && espiroSup(r.fDiam, true) !== r.fDiam) q[u] = { fDiam: espiroSup(r.fDiam, true) }; } if (Object.keys(q).length) useStore.getState().patchMany(C, q); } }} /><span>Aislado</span></label>
        <label style={fila}><input type="checkbox" data-testid="ed3-inv" checked={!!sel.aireInv} onChange={e => setT({ aireInv: e.target.checked })} /><span>Invertir flecha del aire</span></label>
        {flechasMal.has(sel.uid) && <div style={{ color: '#d32f2f', fontSize: 12, margin: '2px 0' }} data-testid="ed3-flecha-mal">⚠ {avisos.find(a => a.uid === sel.uid && a.tipo === 'flecha')?.texto}</div>}
        <label style={fila} title="Nomenclatura, p. ej. 100VENT5616"><span style={lab}>Nº línea</span><input key={`ln-${sel.uid}-${sel.linea ?? ''}`} data-testid="ed3-linea" defaultValue={sel.linea ?? ''} style={{ width: 130, padding: '2px 6px', fontSize: 12 }} onBlur={e => { if (e.target.value !== (sel.linea ?? '')) set({ linea: e.target.value.trim() }); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label>
        {nom?.servicio && <Text size={100} style={{ display: 'block', opacity: 0.75 }}>{`Ø hidráulico ${nom.dh ?? '—'} · ${nombreServicio(nom.servicio)} · línea ${nom.num ?? '—'}`}</Text>}
        <Campo id="caudal" etiqueta="Caudal" valor={sel.eCaudal} unidad="m³/h" onCommit={v => { const t0 = lay.get(sel.uid), f = v != null && sel.eCaudal ? v / sel.eCaudal : null; set({ eCaudal: v, ...(sel.medAuto && t0 && f && f > 0 && Math.abs(f - 1) > 1e-6 ? ops.medidasEscala(t0, f) : {}) }); }} ayuda="Caudal del tramo (m³/h por defecto). Si las medidas las puso el asistente, se reescalan para mantener la velocidad" />
        {principal && <>
          <div style={{ margin: '8px 0 2px', fontSize: 12, fontWeight: 600 }}>Origen de la línea</div>
          <Campo id="x0" etiqueta="X0 (proa +)" valor={sel.x0 ?? 0} onCommit={v => set({ x0: v })} /><Campo id="y0" etiqueta="Y0 (babor +)" valor={sel.y0 ?? 0} onCommit={v => set({ y0: v })} /><Campo id="z0" etiqueta="Z0 (arriba +)" valor={sel.z0 ?? 0} onCommit={v => set({ z0: v })} />
        </>}
        {calcRes && <div data-testid="ed3-calcres" style={{ margin: '6px 0', padding: '4px 6px', border: `1px solid ${calcErr ? '#c62828' : '#94a3b8'}`, color: calcErr ? '#c62828' : undefined, borderRadius: 4, fontSize: 12, whiteSpace: 'pre-line' }}>{calcRes}</div>}
        {fichaAb && <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid GrayText' }}><div style={{ fontWeight: 700, marginBottom: 2 }}>Ficha completa</div><DuctDialog key={`${sel.uid}-${sel.hist?.length ?? 0}`} incrustado r={sel} modo="editar" todos={D} onClose={() => setFichaAb(false)} onSave={patch => { const { padre, ...resto } = patch; void padre; update(C, sel.uid, resto); avisar('Ficha del tramo actualizada'); }} /></div>}
      </>}
    </Flotante>}
    {win.guardar && <Flotante id="ed3-guardar" titulo="Guardar el 3D" x={Math.max(10, window.innerWidth / 2 - 170)} y={120} ancho={340} onClose={() => setWin(w => ({ ...w, guardar: false }))}>
      <div style={{ marginBottom: 6 }}>Guarda lo que ves o el modelo para usarlo fuera del programa. (El proyecto completo ya se guarda solo en este navegador.)</div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <Button size="small" data-testid="g3-png" onClick={() => { const img = apiRef.current?.captura() ?? null; if (!img) { avisar('No se pudo capturar la vista'); return; } void descarga(img, `visor3d_${new Date().toISOString().slice(0, 10)}.png`); avisar('Imagen del 3D guardada'); }} icon={<Ico3d id="png" size={16} />}>Imagen PNG</Button>
        {[['gltf', 'glTF'], ['obj', 'OBJ'], ['dxf', 'DXF 3D'], ['ifc', 'IFC 4']].map(([k, t]) => <Button key={k} size="small" data-testid={`g3-${k}`} onClick={() => { guardaRed3d(k, D, lay, String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? ''), (u, n) => { void descarga(u, n); }); avisar(`Modelo 3D guardado en ${t}`); }} icon={<Ico3d id="gltf" size={16} />}>{t}</Button>)}
      </div></Flotante>}
    {win.ajuste && <Flotante id="ed3-ajuste" titulo={`Ajustar extremos${sel ? ` · tramo ${sel.codigo ?? ''} (${Math.round(sel.longitud ?? 0)} mm)` : ''}`} x={Math.max(10, window.innerWidth / 2 - 190)} y={window.innerHeight - 230} ancho={380} onClose={() => setWin(w => ({ ...w, ajuste: false, cpv: false }))}>
      {!sel ? <Text size={200}>Selecciona un tramo en el visor.</Text> : <>
        <div style={{ opacity: 0.75, marginBottom: 6 }}>Lado 1 = inicio · Lado 2 = final. La cifra son los mm que se alargan (+) o se encogen (−) por pulsación. Si choca con otro elemento, no se realiza.</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          {([['a', 1], ['b', 2]] as const).map(([k, lado]) => <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <b style={{ width: 16 }}>{lado}</b>
            <Button size="small" data-testid={`aj-${lado}-menos`} title={`Encoger por el lado ${lado}`} onClick={() => ajustaLado(lado, -num(pasoAj[k]))}>−</Button>
            <Button size="small" data-testid={`aj-${lado}-mas`} title={`Alargar por el lado ${lado}`} onClick={() => ajustaLado(lado, num(pasoAj[k]))}>+</Button>
            <input data-testid={`aj-${lado}-caja`} inputMode="decimal" value={pasoAj[k]} onChange={e => setPasoAj(o => ({ ...o, [k]: e.target.value }))} onKeyDown={e => e.stopPropagation()} style={{ width: 64, padding: '3px 6px', fontSize: 13 }} /><span>mm</span>
          </div>)}
        </div></>}
    </Flotante>}
    {paletaAb && paletaModo === 'flot' && <Flotante id="ed3-paleta" titulo="Componentes (arrastra al ducto)" x={window.innerWidth - 272} y={(() => { const c = document.querySelector('[data-testid="viewcube"]')?.getBoundingClientRect(); return c ? Math.round(c.bottom + 6) : Math.round(window.innerHeight * 0.22); })()} ancho={250} onClose={() => setPaletaAb(false)} extra={<Button size="small" data-testid="pal-fijar" onClick={() => setPaletaModo('fijo')} title="Acoplar la paleta al lateral derecho" icon={<Ico3d id="paleta" size={16} />}>Fijar</Button>}>
      <PaletaComp3d tipo={tipoPal} dn={refPal ? diamDeFila(refPal) : null} cat={catPal} tipoNombre={TIPOS.find(x => x.id === tipoPal)?.nombre ?? ''} refCodigo={refPal?.codigo ?? ''} onAdd={aniadeAlFinal} onColocar={n => { setPendiente(n); avisar(`«${n.titulo}»: haz clic sobre el tramo (con cota si la escribes); sigue activa para colocar más (Esc termina)`); }} onArrastra={arrastraFicha} propios={propiosNodos} onGuardaPropio={propioDeSel} onBorraPropio={sb => guardaPropios(propios.filter(x => 'propio:' + x.id !== sb))} /></Flotante>}
    {win.vista && <Flotante id="ed3-vista" titulo="Vista" x={window.innerWidth - 350} y={90} ancho={300} onClose={() => setWin(w => ({ ...w, vista: false }))}>
      <label style={fila}><input type="checkbox" data-testid="ed3-vermalla" checked={verMalla} onChange={e => setVerMalla(e.target.checked)} /><span>Malla plano XY (mm)</span><input data-testid="ed3-malla" value={malla} onChange={e => setMalla(e.target.value)} style={{ width: 62, fontSize: 12 }} title="Paso de la malla del plano XY" /></label>
      <label style={fila}><span style={lab}>Color por</span><select data-testid="ed3-colorpor" value={colorPor} onChange={e => setColorPor(e.target.value as ColorPor)} style={{ fontSize: 12 }}>{([['ninguno', 'Ninguno'], ['aire', 'Tipo de aire'], ['diam', 'Diámetro'], ['linea', 'Línea'], ['espesor', 'Espesor'], ['spool', 'Spool'], ['vel', 'Velocidad (m/s)'], ['caudal', 'Caudal (m³/h)'], ['perdida', 'Pérdida acumulada (Pa, informativa)']] as [ColorPor, string][]).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label style={fila}><span style={lab}>Solo línea</span><select data-testid="ed3-flinea" value={fLinea} onChange={e => setFLinea(e.target.value)} style={{ fontSize: 12, maxWidth: 150 }}><option value="">(todas)</option>{lineas.map(l => <option key={l} value={l}>{l}</option>)}</select></label>
      <label style={fila}><span style={lab}>Solo aire</span><select data-testid="ed3-faire" value={fAire} onChange={e => setFAire(e.target.value)} style={{ fontSize: 12, maxWidth: 150 }}><option value="">(todos)</option>{AIRES.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
      {(fLinea || fAire) && <label style={fila}><span style={lab}>Resto</span><select data-testid="ed3-fmodo" value={fModo} onChange={e => setFModo(e.target.value as 'atenuar' | 'ocultar')} style={{ fontSize: 12 }}><option value="atenuar">Atenuar</option><option value="ocultar">Ocultar</option></select></label>}
      <label style={fila}><span style={lab}>Modo de vista</span><select data-testid="ed3-modovis" value={modoVis} onChange={e => setModoVis(e.target.value as ModoVis)} style={{ fontSize: 12 }}>{([['sombreado-aristas', 'Sombreado con aristas'], ['sombreado', 'Sombreado'], ['alambrico', 'Alámbrico'], ['ocultas', 'Líneas ocultas'], ['simbolico', 'Simbólico (cilindros)']] as [ModoVis, string][]).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label style={fila}><span style={lab}>Material</span><select data-testid="ed3-material" value={material} onChange={e => setMaterial(e.target.value as Preset)} style={{ fontSize: 12 }}>{(Object.keys(PRESETS) as Preset[]).map(k => <option key={k} value={k}>{PRESETS[k].nombre}</option>)}</select></label>
      <label style={fila}><input type="checkbox" data-testid="ed3-aislante" checked={aislante} onChange={e => setAislante(e.target.checked)} /><span>Mostrar aislamiento (tramos aislados: 30 mm, 50 % transparente)</span></label>
      <label style={fila}><input type="checkbox" data-testid="ed3-parpadeo" checked={parpadeo} onChange={e => setParpadeo(e.target.checked)} /><span>Tramos que no cumplen ØDh o velocidad: parpadeo rojo · azul = de acuerdo a Cliente</span></label>
      <label style={fila}><input type="checkbox" data-testid="ed3-piezas" checked={piezas} onChange={e => setPiezas(e.target.checked)} /><span>Piezas: codos, reducciones y derivaciones</span></label>
      <div style={{ fontWeight: 700, margin: '8px 0 2px' }}>Fondo del visor</div>
      <label style={fila}><span style={{ width: 92 }}>Color</span><input type="color" data-testid="ed3-fondo-c1" value={fondo.c1} onChange={e => setFondo(f => ({ ...f, c1: e.target.value }))} /><button onClick={() => setFondo(FONDO0)} style={{ marginLeft: 8 }}>Blanco</button></label>
      <label style={fila}><input type="checkbox" data-testid="ed3-fondo-grad" checked={!!fondo.c2} onChange={e => setFondo(f => ({ ...f, c2: e.target.checked ? '#9ec3e6' : undefined, dir: f.dir ?? 'v' }))} /><span>Degradado</span>{fondo.c2 && <><input type="color" data-testid="ed3-fondo-c2" value={fondo.c2} onChange={e => setFondo(f => ({ ...f, c2: e.target.value }))} /><select value={fondo.dir ?? 'v'} onChange={e => setFondo(f => ({ ...f, dir: e.target.value as Fondo3d['dir'] }))}><option value="v">Vertical</option><option value="h">Horizontal</option><option value="rad">Radial</option></select></>}</label>
      <label style={fila}><span style={{ width: 92 }}>Foto</span><input type="file" accept="image/*" data-testid="ed3-fondo-img" style={{ maxWidth: 150 }} onChange={e => { const fl = e.target.files?.[0]; if (!fl) return; const rd = new FileReader(); rd.onload = () => setFondo(f => ({ ...f, img: String(rd.result) })); rd.readAsDataURL(fl); }} />{fondo.img && <><select value={fondo.ajuste ?? 'cubrir'} onChange={e => setFondo(f => ({ ...f, ajuste: e.target.value as Fondo3d['ajuste'] }))}><option value="cubrir">Cubrir</option><option value="ajustar">Ajustar</option><option value="estirar">Estirar</option></select><button onClick={() => setFondo(f => ({ ...f, img: undefined }))}>Quitar</button></>}</label>
      <label style={fila}><input type="checkbox" data-testid="ed3-etqspool" checked={etqSpool} onChange={e => setEtqSpool(e.target.checked)} /><span>Rótulos con el nº de spool</span></label>
      <label style={fila}><span style={{ width: 150 }}>Animar el flujo de aire</span><input type="checkbox" data-testid="ed3-flujo" checked={flujo} onChange={e => setFlujo(e.target.checked)} /></label>
      <label style={fila}><span style={{ width: 150 }}>Vista explosionada de spools</span><input type="range" data-testid="ed3-explosion" min={0} max={1.5} step={0.05} value={explosion} onChange={e => setExplosion(Number(e.target.value))} /></label>
      {explosion > 0 && <label style={fila}><span style={{ width: 150 }}>Explosión: dirección y guías</span><select data-testid="ed3-expl-eje" value={explEje} onChange={e => setExplEje(e.target.value as 'radial' | 'X' | 'Y' | 'Z')} style={{ fontSize: 12 }}><option value="radial">Radial</option><option value="X">Solo X</option><option value="Y">Solo Y</option><option value="Z">Solo Z</option></select><label style={{ marginLeft: 8 }}><input type="checkbox" data-testid="ed3-expl-guias" checked={explGuias} onChange={e => setExplGuias(e.target.checked)} /> Guías</label></label>}
      <label style={fila}><input type="checkbox" data-testid="ed3-sombras" checked={sombras} onChange={e => setSombras(e.target.checked)} /><span>Sombras</span></label>
      <label style={fila}><input type="checkbox" data-testid="ed3-ao" checked={ao} onChange={e => setAo(e.target.checked)} /><span>Oclusión ambiental</span></label>
      <label style={fila}><span style={lab}>Detalle</span><select data-testid="ed3-detalle" value={detalle} onChange={e => setDetalle(e.target.value as 'auto' | 'alto' | 'bajo')} style={{ fontSize: 12 }} title="Auto: con más de 150 tramos se simplifican geometrías y se rotulan solo los seleccionados"><option value="auto">Automático</option><option value="alto">Alto</option><option value="bajo">Bajo (redes grandes)</option></select></label>
      <label style={fila}><span style={lab}>Seleccionar</span><select data-testid="ed3-filtrosel" value={filtroSel} onChange={e => setFiltroSel(e.target.value as FiltroSel)} style={{ fontSize: 12 }}><option value="todo">Todo</option><option value="tramos">Solo tramos</option><option value="flechas">Solo flechas</option><option value="nodos">Solo nodos</option></select></label>
      <label style={fila}><span style={lab}>Transparencia</span><input data-testid="ed3-opac" type="range" min={0.15} max={1} step={0.05} value={opac} onChange={e => setOpac(Number(e.target.value))} style={{ width: 120 }} title="Baja la opacidad para ver el interior y lo que queda detrás" /></label>
    </Flotante>}
    {win.mover && <Flotante id="ed3-mover" titulo="Mover / girar rama" x={window.innerWidth - 350} y={150} ancho={310} onClose={() => { setWin(w => ({ ...w, mover: false })); setGizmo(false); }}>
      {!raiz ? <Text size={200}>Selecciona un tramo.</Text> : <>
        <Text size={200} style={{ display: 'block', marginBottom: 4 }}>Línea principal {raiz.linea || raiz.codigo} · origen {Math.round(raiz.x0 ?? 0)}, {Math.round(raiz.y0 ?? 0)}, {Math.round(raiz.z0 ?? 0)} mm. Arrastra las flechas del visor (salto de 25 mm) o escribe un desplazamiento.</Text>
        {(['ΔX (proa +)', 'ΔY (babor +)', 'ΔZ (arriba +)'] as const).map((t, i) => <label key={t} style={fila}><span style={lab}>{t}</span><input inputMode="decimal" data-testid={`ed3-d${'xyz'[i]}`} value={dm[i]} onChange={e => setDm(d => d.map((v, j) => (j === i ? e.target.value : v)))} style={{ width: 90, fontSize: 12 }} /></label>)}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '4px 0' }}>
          <Button size="small" data-testid="ed3-mover-aplica" onClick={() => { const d = dm.map(num); if (d.some(v => !Number.isFinite(v))) return; update(C, raiz.uid, { x0: (raiz.x0 ?? 0) + d[0], y0: (raiz.y0 ?? 0) + d[1], z0: (raiz.z0 ?? 0) + d[2] }); setDm(['0', '0', '0']); }} icon={<Ico3d id="movpz" size={16} />}>Mover</Button>
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, margin: '6px 0 2px' }}>Girar la rama alrededor de su origen</div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{(['x', 'y', 'z'] as const).flatMap(ej => [90, -90].map(g => <Button key={ej + g} size="small" data-testid={`ed3-giro-${ej}${g > 0 ? '+' : '-'}`} title={`Gira ${g}° alrededor del eje ${ej.toUpperCase()} (cambia el sentido de todos sus tramos)`} onClick={() => useStore.getState().patchMany(C, giroRama(D, raiz.uid, ej, g))} icon={<Ico3d id="giro" size={16} />}>{g > 0 ? '↻' : '↺'} {ej.toUpperCase()} {Math.abs(g)}°</Button>))}</div>
      </>}
    </Flotante>}
    {win.captura && <Flotante id="ed3-captura" titulo="Captura y animación" x={window.innerWidth - 350} y={180} ancho={310} onClose={() => { apiRef.current?.anima(null); setWin(w => ({ ...w, captura: false })); }}>
      <label style={fila}><span style={lab}>Ancho (px)</span><select data-testid="ed3-anchohd" value={anchoHD} onChange={e => setAnchoHD(e.target.value)} style={{ fontSize: 12 }}>{['1920', '2560', '3840', '4096'].map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <Button size="small" data-testid="ed3-capturahd" onClick={() => { const u = apiRef.current?.capturaHD(Number(anchoHD)); if (u) descarga(u, `ductos3d_${anchoHD}.png`); }} icon={<Ico3d id="captura" size={16} />}>Descargar PNG</Button>
      <div style={{ fontSize: 12, fontWeight: 600, margin: '8px 0 2px' }}>Animación de cámara</div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <Button size="small" data-testid="ed3-orbita" appearance={animando ? 'primary' : 'secondary'} onClick={() => { setAnimando(true); apiRef.current?.anima('orbita', grabar); }} icon={<Ico3d id="orbita" size={16} />}>Órbita 360°</Button>
        <Button size="small" data-testid="ed3-recorrido" onClick={() => { setAnimando(true); apiRef.current?.anima('recorrido', grabar); }} title="La cámara recorre el conducto desde el tramo seleccionado" icon={<Ico3d id="ruta" size={16} />}>Recorrido</Button>
        <Button size="small" data-testid="ed3-parar" onClick={() => apiRef.current?.anima(null)} icon={<Ico3d id="parar" size={16} />}>Parar</Button>
      </div>
      <label style={fila}><input type="checkbox" data-testid="ed3-grabar" checked={grabar} onChange={e => setGrabar(e.target.checked)} /><span>Grabar vídeo (webm) y descargarlo al terminar</span></label>
    </Flotante>}
    {win.spools && (() => { const variasLin = new Set(spl.spools.map(x => x.linea)).size > 1; return <Flotante id="ed3-spools" titulo={`Spools (${spl.spools.length}) · accesorios (${spl.accesorios.length})`} x={window.innerWidth - 470} y={120} ancho={380} onClose={() => setWin(w => ({ ...w, spools: false }))}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 6, alignItems: 'center', fontSize: 12, flexWrap: 'wrap' }}>
        <label title="Longitud desarrollada máxima entre caras de brida; 0 = sin límite">Long. máx. <input inputMode="decimal" data-testid="spl-maxl" style={{ width: 56, fontSize: 12, padding: '2px 4px' }} value={limSp.maxL} onChange={e => guardaLim({ ...limSp, maxL: e.target.value })} /> mm</label>
        <label title="Peso máximo de chapa (sin aislante ni accesorios); 0 = sin límite">Peso máx. <input inputMode="decimal" data-testid="spl-maxp" style={{ width: 48, fontSize: 12, padding: '2px 4px' }} value={limSp.maxP} onChange={e => guardaLim({ ...limSp, maxP: e.target.value })} /> kg</label>
        <span data-testid="spl-cortes" style={{ color: spl.cortes ? '#b45309' : '#555' }}>{spl.cortes ? `${spl.cortes} corte${spl.cortes === 1 ? '' : 's'} con brida por los límites` : 'Sin cortes por límites'}</span>
        <span data-testid="spl-juntas" style={{ cursor: 'help', color: '#555' }} title={`Un spool termina en cada brida y en cada componente en línea (damper, válvula, junta, acoplamiento…) y, además, donde supera la longitud o el peso máximos (corte con brida; «Spoolear» los inserta en el modelo). ${spl.nJuntas} junta${spl.nJuntas === 1 ? '' : 's'} de ${JUNTA_MM} mm (una entre cada par de bridas); la longitud del spool se mide entre caras de brida, descontando ${JUNTA_MM / 2} mm por brida.`}>ⓘ {spl.nJuntas} junta{spl.nJuntas === 1 ? '' : 's'}</span></div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}><input type="checkbox" data-testid="spl-color" checked={colorPor === 'spool'} onChange={() => setColorPor(c => (c === 'spool' ? 'ninguno' : 'spool'))} />Color por spool</label>
        <Button size="small" data-testid="spl-auto" appearance="primary" title="Inserta en el modelo las bridas de corte que el cálculo propone (un solo paso en el historial)" onClick={() => { setResSp(null); if (spl.cortes) setConfSp(true); else { setConfSp(false); const mx = spl.spools.reduce((a, x) => (x.largo > a.largo ? x : a), spl.spools[0]), mp = spl.spools.reduce((a, x) => Math.max(a, x.peso), 0); setResSp({ ok: false, txt: spl.spools.length ? `No hay nada que cortar: ningún spool supera ${limSp.maxL} mm ni ${limSp.maxP} kg (el mayor mide ${mx.largo} mm y el más pesado ${mp} kg). Baja «Long. máx.» o «Peso máx.» para que se inserten bridas.` : 'No hay tramos activos: marca la casilla de «línea activa» en el árbol' }); } }} icon={<Ico3d id="spools" size={16} />}>Spoolear (insertar bridas)</Button>
        <Button size="small" data-testid="spl-quitar-tramo" disabled={!sel} title="Quita las bridas de spooleado automático del inicio y del final del tramo seleccionado (las puestas a mano se respetan)" onClick={() => { if (!sel) return; const n = sinRespool(() => opsSil.quitaSpoolTramo(sel.uid)); setResSp({ ok: n > 0, txt: n ? `Spooleado quitado en el tramo: ${n} brida${n === 1 ? '' : 's'} automática${n === 1 ? '' : 's'}.` : 'Este tramo no tenía bridas de spooleado automático.' }); }} icon={<Ico3d id="quitar" size={16} />}>Quitar del tramo</Button>
        <Button size="small" data-testid="spl-quitar-todo" title="Deshace todo el spooleado automático del modelo (las bridas puestas a mano se respetan)" onClick={() => { const n = sinRespool(() => opsSil.quitaSpoolTodo()); setResSp({ ok: n > 0, txt: n ? `Spooleado quitado: ${n} brida${n === 1 ? '' : 's'} automática${n === 1 ? '' : 's'} eliminada${n === 1 ? '' : 's'}.` : 'No había bridas de spooleado automático que quitar.' }); }} icon={<Ico3d id="quitar" size={16} />}>Quitar todo</Button>
        <Button size="small" data-testid="spl-exportar" disabled={!spl.spools.length} aria-expanded={expSp} onClick={() => setExpSp(v => !v)} icon={<Ico3d id="descarga" size={16} />}>Exportar {expSp ? '▴' : '▾'}</Button>
        {expSp && <Button size="small" data-testid="spl-pdf" disabled={!spl.spools.length} onClick={async () => { const { exportarSpoolsPdf } = await import('../io/exportaSpools'); exportarSpoolsPdf({ proyecto: String((useStore.getState().project.design as unknown as Record<string, unknown>).proyecto ?? ''), D: spl.D2, lay: spl.lay2, res: spl }); }} icon={<Ico3d id="pdf" size={16} />}>Isométrico PDF</Button>}
        {expSp && <Button size="small" data-testid="spl-dxf" disabled={!spl.spools.length} onClick={async () => { const { dxfSpools } = await import('../io/exportaSpools'); const b = new Blob([dxfSpools(spl.D2, spl.lay2, spl)], { type: 'application/dxf' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `spools_${new Date().toISOString().slice(0, 10)}.dxf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }} icon={<Ico3d id="dxf" size={16} />}>Isométrico DXF</Button>}
      </div>
      {(confSp || resSp) && <div style={{ margin: '4px 0 8px' }}>
      {confSp && <div data-testid="spl-conf" style={{ padding: 8, border: '1px solid #b45309', borderRadius: 4, background: '#fffbeb', color: '#111', fontSize: 12.5 }}>Se insertarán {spl.cortes} brida{spl.cortes === 1 ? '' : 's'} (partiendo los tramos) para respetar {limSp.maxL} mm y {limSp.maxP} kg por spool. ¿Continuar?
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}><Button size="small" appearance="primary" data-testid="spl-conf-ok" onClick={() => { void spooleaConBarra(); }} icon={<Ico3d id="ok" size={16} />}>Sí, spoolear</Button><Button size="small" data-testid="spl-conf-no" onClick={() => setConfSp(false)} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button></div></div>}
      {resSp && <div data-testid="spl-res" style={{ padding: '6px 8px', borderRadius: 4, fontSize: 12.5, background: resSp.ok ? '#dcfce7' : '#fee2e2', color: '#111' }}>{resSp.txt}</div>}
      </div>}
      <div style={{ margin: '4px 0' }}><Button size="small" appearance="subtle" data-testid="spl-mont-ab" onClick={() => setMontAb(v => !v)} icon={<Ico3d id="montaje" size={16} />}>Montaje {montAb || mont ? '▾' : '▸'}</Button></div>
      {(montAb || mont) && <div data-testid="spl-mont" style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '4px 0', flexWrap: 'wrap' }}>
          <Button size="small" data-testid="mont-play" disabled={!spl.spools.length} title="Muestra el orden de montaje spool a spool (lo aún no montado se oculta)" onClick={() => setMont(m => (m && m.play ? { ...m, play: false } : { n: m && m.n < spl.spools.length ? m.n : 0, play: true }))} icon={<Ico3d id="play" size={16} />}>{mont?.play ? 'Pausa' : 'Montaje ▶'}</Button>
          {mont && <><input data-testid="mont-n" type="range" min={0} max={spl.spools.length} value={mont.n} onChange={e => setMont({ n: Number(e.target.value), play: false })} style={{ flex: 1, minWidth: 80 }} /><span data-testid="mont-txt">{mont.n} / {spl.spools.length}</span><Button size="small" data-testid="mont-fin" onClick={() => setMont(null)} icon={<Ico3d id="mostrar" size={16} />}>Mostrar todo</Button></>}
        </div>}
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}><thead><tr style={{ textAlign: 'left' }}><th>Spool</th>{variasLin && <th>Línea</th>}<th>Medidas</th><th>Long. (mm)</th><th>Peso (kg)</th><th>Componentes</th></tr></thead><tbody>
        {spl.spools.map(s => <tr key={s.id} data-testid={`spl-${s.id}`} style={{ cursor: 'pointer', background: s.uids.some(u => u.split('#')[0] === selUid) ? '#dbeafe' : undefined }} title="Clic: selecciona el primer tramo del spool" onClick={() => { setSelected(C, s.uids[0].split('#')[0]); }}><td><b>{s.id}</b></td>{variasLin && <td>{s.linea}</td>}<td>{s.medidas}{s.penetracion ? ' · penetración' : ''}</td><td>{s.largo}</td><td>{s.peso}</td><td title="Número de componente: código del tramo, guion y número">{[...new Set(s.uids.map(u => u.split('#')[0]))].map(u => { const r = D.find(x => x.uid === u); if (!r) return ''; const n = compsDe(r).length; return `${r.codigo || r.linea}-1${n > 1 ? `…${n}` : ''}`; }).join(', ')}</td></tr>)}</tbody></table>
      {spl.accesorios.length > 0 && <><div style={{ margin: '6px 0 2px' }}><Button size="small" appearance="subtle" data-testid="spl-acc-ab" onClick={() => setAccAb(v => !v)} icon={<Ico3d id="accesorios" size={16} />}>Accesorios ({spl.accesorios.length}) {accAb ? '▾' : '▸'}</Button></div>
        {accAb && <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}><tbody>{spl.accesorios.map(a => <tr key={a.uid} style={{ cursor: 'pointer' }} onClick={() => setSelected(C, a.uid)}><td>{a.codigo}</td><td>{a.nombre}</td><td>{a.spoolAntes ?? '—'} → {a.spoolDespues ?? '—'}</td></tr>)}</tbody></table>}</>}
    </Flotante>; })()}
    {win.historial && (() => { void hv; const todo = pasos(), cur = hist.current.u.length; return <Flotante id="ed3-historial" titulo={`Historial (${todo.length - 1} cambios)`} x={window.innerWidth - 400} y={200} ancho={340} onClose={() => setWin(w => ({ ...w, historial: false }))}>
      <div style={{ maxHeight: 280, overflow: 'auto' }}>{todo.map((rows, j) => <div key={j} data-testid={`ed3-paso-${j}`} onClick={() => irPaso(j)} style={{ padding: '2px 6px', cursor: 'pointer', fontSize: 12, borderRadius: 3, background: j === cur ? 'Highlight' : undefined, color: j === cur ? 'HighlightText' : undefined, opacity: j > cur ? 0.55 : 1 }}>
        {j === 0 ? 'Estado inicial' : `Paso ${j}: ${resumen(todo[j - 1], rows)}`}{j === cur ? '  ◀ actual' : ''}</div>)}</div>
      <Text size={100} style={{ display: 'block', opacity: 0.7, marginTop: 4 }}>Pulsa un paso para volver a ese estado (los posteriores se pueden rehacer).</Text>
    </Flotante>; })()}
    {win.raton && <Flotante id="ed3-raton" titulo="Ratón 3D (SpaceMouse)" x={Math.max(10, window.innerWidth / 2 - 170)} y={120} ancho={340} onClose={() => setWin(w => ({ ...w, raton: false }))}>
      <label style={fila}><input type="checkbox" data-testid="ed3-zoominv" checked={zoomInv} onChange={e => { setZoomInv(e.target.checked); try { localStorage.setItem('hvac.d3.zoomInv', e.target.checked ? '1' : '0'); } catch { /* sin almacenamiento */ } }} /><span>Invertir el sentido de la rueda (como «Invertir dirección» de Inventor)</span></label>
      <Text size={100} style={{ display: 'block', opacity: 0.75, marginBottom: 6 }}>Navegación como Autodesk Inventor: rueda = zoom (hacia delante aleja, hacia atrás acerca) · botón central = encuadre · Mayús + botón central (o arrastrar con el botón derecho) = órbita libre · F2 encuadre · F3 zoom · F4 órbita (Esc o botón derecho terminan) · F5 vista anterior · F6 vista inicial · botón izquierdo = seleccionar (arrastrar desde un hueco = ventana).</Text>
      <Text size={200} style={{ display: 'block', marginBottom: 4 }}>{raton ? `Conectado: ${raton}` : hayWebHID() ? 'Sin conectar.' : 'Este navegador no admite WebHID: usa Chrome o Edge.'}</Text>
      <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}><Button size="small" data-testid="ed3-raton-conectar" onClick={() => void conectaRaton()} disabled={!hayWebHID()} icon={<Ico3d id="conectar" size={16} />}>{raton ? 'Reconectar' : 'Conectar…'}</Button>{raton && <Button size="small" onClick={() => { conRef.current?.cerrar(); enlaza(null); }} icon={<Ico3d id="desconectar" size={16} />}>Desconectar</Button>}</div>
      {ratonMsg && <div style={{ color: '#d32f2f', fontSize: 12, marginBottom: 4 }}>{ratonMsg}</div>}
      <label style={fila}><span style={lab}>Sensibilidad</span><input data-testid="ed3-raton-sens" type="range" min={0.3} max={3} step={0.1} value={sensRaton} onChange={e => setSensRaton(Number(e.target.value))} style={{ width: 130 }} /><span>{sensRaton.toFixed(1)}×</span></label>
      <Text size={100} style={{ display: 'block', opacity: 0.75 }}>Girar la cápsula: órbita · empujar o tirar: desplazar · adelante/atrás: zoom · botón izquierdo: Ajustar · botón derecho: vista isométrica. Si el controlador 3DxWare bloquea el dispositivo, ciérralo y vuelve a conectar.</Text>
    </Flotante>}
    {notaAct && <Flotante id="ed3-nota" titulo={`Nota ${notaAct.n} · tramo ${D.find(r => r.uid === notaAct.uid)?.codigo ?? ''}`} x={Math.max(10, window.innerWidth / 2 - 170)} y={150} ancho={340} onClose={() => setNotaSel(null)}
      extra={<Button size="small" data-testid="ed3-nota-del" onClick={() => quitaNota(notaAct.id)} icon={<Ico3d id="nota_del" size={16} />}>Eliminar</Button>}>
      <textarea key={notaAct.id} data-testid="ed3-nota-texto" defaultValue={notaAct.texto} autoFocus placeholder="Escribe la observación…" rows={5} style={{ width: '100%', boxSizing: 'border-box', font: 'inherit', fontSize: 12 }} onBlur={e => { if (e.target.value !== notaAct.texto) setNota(notaAct.id, { texto: e.target.value }); }} />
      <label style={fila}><span style={lab}>Estado</span><select data-testid="ed3-nota-estado" value={notaAct.estado} onChange={e => setNota(notaAct.id, { estado: e.target.value as 'abierta' | 'resuelta', resuelta: e.target.value === 'resuelta' ? new Date().toISOString().slice(0, 16).replace('T', ' ') : '' })} style={{ fontSize: 12 }}><option value="abierta">Abierta</option><option value="resuelta">Resuelta</option></select></label>
      <label style={fila}><span style={lab}>Capa</span><select data-testid="ed3-nota-capa" value={notaAct.capa ?? 'Revisión'} onChange={e => setNota(notaAct.id, { capa: e.target.value })} style={{ fontSize: 12 }}>{capasNotas.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
      <label style={fila}><span style={lab}>Autor</span><input data-testid="ed3-nota-autor" defaultValue={notaAct.autor ?? ''} style={{ fontSize: 12, width: 140 }} onKeyDown={e => e.stopPropagation()} onBlur={e => { const v = e.target.value.trim(); if (v !== (notaAct.autor ?? '')) { setNota(notaAct.id, { autor: v }); try { localStorage.setItem('hvac.d3.autor', v); } catch { /* sin almacenamiento */ } } }} /></label>
      <Text size={100} style={{ opacity: 0.7 }}>Creada el {notaAct.fecha}{notaAct.resuelta ? ` · resuelta el ${notaAct.resuelta}` : ''}</Text>
    </Flotante>}
    {win.notas && <Flotante id="ed3-notas" titulo={`Notas (${notasAll.length})`} x={window.innerWidth - 420} y={160} ancho={380} onClose={() => setWin(w => ({ ...w, notas: false }))}>
      <label style={fila}><span style={lab}>Mostrar</span><select data-testid="ed3-notas-filtro" value={fNotas} onChange={e => setFNotas(e.target.value as 'todas' | 'abiertas' | 'resueltas')} style={{ fontSize: 12 }}><option value="todas">Todas</option><option value="abiertas">Abiertas</option><option value="resueltas">Resueltas</option></select></label>
      <label style={fila}><span style={lab}>Capa nueva</span><select data-testid="ed3-notas-capa-nueva" value={capaNueva} onChange={e => setCapaNueva(e.target.value)} style={{ fontSize: 12 }}>{capasNotas.map(c => <option key={c} value={c}>{c}</option>)}</select><input data-testid="ed3-notas-capa-add" placeholder="+ capa" style={{ width: 70, fontSize: 12 }} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setCapaNueva(v); (e.target as HTMLInputElement).value = ''; } } }} /></label>
      <div data-testid="ed3-notas-capas" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12, margin: '2px 0' }}>{capasNotas.map(c => <label key={c}><input type="checkbox" checked={!capasOc.includes(c)} onChange={() => setCapasOc(o => (o.includes(c) ? o.filter(x => x !== c) : [...o, c]))} /> {c}</label>)}</div>
      <label style={fila}><span style={lab}>Autor</span><select data-testid="ed3-notas-autor" value={fAutor} onChange={e => setFAutor(e.target.value)} style={{ fontSize: 12 }}><option value="">(todos)</option>{[...new Set(notasAll.map(x => x.autor ?? ''))].filter(Boolean).map(a => <option key={a} value={a}>{a}</option>)}</select><Button size="small" data-testid="ed3-notas-csv" disabled={!notasAll.length} onClick={() => descarga(URL.createObjectURL(new Blob(['\ufeff' + ['nº;tramo;línea;capa;autor;estado;fecha;texto', ...notasAll.map(x => [x.n, D.find(r => r.uid === x.uid)?.codigo ?? '', D.find(r => r.uid === x.uid)?.linea ?? '', x.capa ?? 'Revisión', x.autor ?? '', x.estado, x.fecha, `"${(x.texto || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`].join(';'))].join('\n')], { type: 'text/csv;charset=utf-8' })), 'notas-revision.csv')} icon={<Ico3d id="csv" size={16} />}>Exportar CSV</Button></label>
      <div style={{ maxHeight: 300, overflow: 'auto' }}>{notasAll.filter(x => (!fAutor || x.autor === fAutor) && (fNotas === 'todas' || x.estado === (fNotas === 'abiertas' ? 'abierta' : 'resuelta'))).map(x => <div key={x.id} data-testid={`ed3-notal-${x.n}`} onClick={() => irANota(x.id)} style={{ cursor: 'pointer', fontSize: 12, padding: '3px 4px', borderRadius: 3, background: x.id === notaSel ? 'Highlight' : undefined, color: x.id === notaSel ? 'HighlightText' : undefined }}>
        <b style={{ color: x.id === notaSel ? undefined : x.estado === 'resuelta' ? '#16a34a' : '#d97706' }}>{x.n}</b> · {D.find(r => r.uid === x.uid)?.codigo} · <span style={{ opacity: 0.7 }}>[{x.capa ?? 'Revisión'}{x.autor ? ` · ${x.autor}` : ''}]</span> · {x.texto || <i>(sin texto)</i>}</div>)}
        {!notasAll.length && <Text size={200}>No hay notas. Usa «Nota» y haz clic en un tramo.</Text>}</div>
    </Flotante>}
    {win.matriz && <Flotante id="ed3-matriz" titulo="Matriz y simetría" x={Math.max(10, window.innerWidth / 2 - 170)} y={130} ancho={340} onClose={() => setWin(w => ({ ...w, matriz: false }))}>
      {!raiz ? <Text size={200}>Selecciona un tramo.</Text> : <>
        <Text size={100} style={{ display: 'block', opacity: 0.75, marginBottom: 4 }}>Se copia la rama completa de la línea principal {raiz.linea || raiz.codigo}; cada copia es una línea principal nueva.</Text>
        <div style={{ fontWeight: 600, fontSize: 12 }}>Matriz lineal</div>
        <label style={fila}><span style={lab}>Nº de copias</span><input inputMode="decimal" data-testid="ed3-mx-n" value={mx.n} onChange={e => setMx({ ...mx, n: e.target.value })} style={{ width: 70, fontSize: 12 }} /></label>
        {(['dx', 'dy', 'dz'] as const).map(k => <label key={k} style={fila}><span style={lab}>Paso Δ{k[1].toUpperCase()} (mm)</span><input inputMode="decimal" data-testid={`ed3-mx-${k}`} value={mx[k]} onChange={e => setMx({ ...mx, [k]: e.target.value })} style={{ width: 90, fontSize: 12 }} /></label>)}
        <Button size="small" data-testid="ed3-mx-crear" onClick={creaMatriz} icon={<Ico3d id="matriz" size={16} />}>Crear matriz</Button>
        <div style={{ fontWeight: 600, fontSize: 12, margin: '10px 0 2px' }}>Simetría respecto a un plano</div>
        <label style={fila}><span style={lab}>Plano</span><select data-testid="ed3-sim-eje" value={mx.eje} onChange={e => setMx({ ...mx, eje: e.target.value as 'x' | 'y' | 'z' })} style={{ fontSize: 12 }}><option value="y">XZ (perpendicular a Y: babor ↔ estribor)</option><option value="x">YZ (perpendicular a X: proa ↔ popa)</option><option value="z">XY (perpendicular a Z: arriba ↔ abajo)</option></select></label>
        <label style={fila}><span style={lab}>Posición (mm)</span><input inputMode="decimal" data-testid="ed3-sim-pos" value={mx.pos} onChange={e => setMx({ ...mx, pos: e.target.value })} style={{ width: 90, fontSize: 12 }} /><Button size="small" title="Toma la coordenada del final del tramo seleccionado" onClick={() => { const t = sel ? lay.get(sel.uid) : undefined; if (t) setMx({ ...mx, pos: String(Math.round(t.p1['xyz'.indexOf(mx.eje)] * 10) / 10) }); }} icon={<Ico3d id="vsig" size={16} />}>Del final del tramo</Button></label>
        <Button size="small" data-testid="ed3-sim-crear" onClick={creaSimetria} icon={<Ico3d id="espejo" size={16} />}>Crear simétrica</Button>
      </>}
    </Flotante>}
    {manual && <Suspense fallback={null}><AyudaVisor onClose={() => setManual(false)} /></Suspense>}
    {win.atajos && <Flotante id="ed3-atajos" titulo="Atajos de teclado" x={Math.max(10, window.innerWidth / 2 - 220)} y={110} ancho={440} onClose={() => { setCaptura(null); setWin(w => ({ ...w, atajos: false })); }}
      extra={<Button size="small" data-testid="ed3-atajos-reset" onClick={() => guardaAtajos({ ...ATAJOS0 })} icon={<Ico3d id="reset" size={16} />}>Restablecer todos</Button>}>
      <Text size={100} style={{ display: 'block', opacity: 0.75, marginBottom: 4 }}>Pulsa el atajo de una orden y luego la nueva combinación (Esc cancela, Supr lo deja sin atajo).</Text>
      {msgAtajo && <div data-testid="ed3-atajos-msg" style={{ color: '#d32f2f', fontSize: 12, marginBottom: 4 }}>{msgAtajo}</div>}
      <div style={{ maxHeight: 360, overflow: 'auto' }}>{[...ORDENES].sort((p, q) => p[1].localeCompare(q[1], 'es', { sensitivity: 'base' })).map(([id, nombre, def]) => <div key={id} style={{ ...fila, justifyContent: 'space-between' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Ico3d id={id} size={16} />{nombre}</span>
        <span><Button size="small" data-noesc="1" data-testid={`ed3-atajo-${id}`} appearance={captura === id ? 'primary' : 'secondary'} style={{ minWidth: 110 }} title="Cambiar atajo" onClick={() => { setMsgAtajo(''); setCaptura(id); }}
          onKeyDown={e => { if (captura !== id) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { setCaptura(null); return; } if (e.key === 'Delete') { guardaAtajos({ ...atajos, [id]: '' }); setCaptura(null); return; }
            const k = teclaDe(e.nativeEvent); if (!k) return; const otro = ORDENES.find(([o]) => o !== id && atajos[o] === k); if (otro) { setMsgAtajo(`«${nombreTecla(k)}» ya se usa en «${otro[1]}». Quítalo allí primero.`); return; } guardaAtajos({ ...atajos, [id]: k }); setCaptura(null); }}
          onBlur={() => setCaptura(c => (c === id ? null : c))}>{captura === id ? 'Pulsa una tecla…' : nombreTecla(atajos[id])}</Button>
          {atajos[id] !== def && <Button size="small" title="Valor por defecto" data-testid={`ed3-atajo-reset-${id}`} onClick={() => guardaAtajos({ ...atajos, [id]: def })}>↺</Button>}</span></div>)}</div>
    </Flotante>}
    {win.avisos && <Flotante id="ed3-avisos" titulo={`Avisos (${avisos.length})`} x={window.innerWidth - 420} y={130} ancho={380} onClose={() => setWin(w => ({ ...w, avisos: false }))}>
      {avisos.length ? avisos.map((a, i) => <div key={i} data-testid="ed3-aviso" onClick={() => { clic(a.uid); setTimeout(() => apiRef.current?.zoomSel(), 50); }} title="Ir al tramo en el visor" style={{ fontSize: 12, cursor: 'pointer', margin: '3px 0', color: '#d32f2f' }}>{D.find(r => r.uid === a.uid)?.codigo}: {a.texto}</div>) : <Text size={200}>Sin avisos</Text>}
    </Flotante>}
    {cede && (() => {
      const r = D.find(x => x.uid === cede.uid), t = r && lay.get(r.uid); if (!r || !t) return null;
      const old = r.longitud ?? t.long, dl = Math.round(cede.mm - old), L = (x: DuctRow) => x.longitud ?? lay.get(x.uid)?.long ?? 0, mn = (x: DuctRow) => (x.forma === 'Circular-espiro' ? 80 : 100);
      const { ant, sig } = vecinosLongComp(D, r.uid, lay); if (!ant || !sig) return null;
      const ops: { id: string; txt: string; ok: boolean }[] = [
        { id: ant.uid, txt: `Cede el anterior (${ant.codigo ?? ''}): ${Math.round(L(ant))} → ${Math.round(L(ant) - dl)} mm`, ok: L(ant) - dl >= mn(ant) },
        { id: sig.uid, txt: `Cede el siguiente (${sig.codigo ?? ''}): ${Math.round(L(sig))} → ${Math.round(L(sig) - dl)} mm`, ok: L(sig) - dl >= mn(sig) },
        { id: 'mitad', txt: `A partes iguales (${ant.codigo ?? ''} y ${sig.codigo ?? ''}): ${Math.round(L(ant) - dl / 2)} y ${Math.round(L(sig) - dl / 2)} mm`, ok: L(ant) - dl / 2 >= mn(ant) && L(sig) - dl / 2 >= mn(sig) }];
      const cierra = () => { setCede(null); setCotaV(v => v + 1); };
      return <div data-testid="cede-pop" role="dialog" style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#fff', borderRadius: 8, padding: 16, width: 460, boxShadow: '0 8px 30px rgba(0,0,0,.3)' }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>¿Qué tramo cede? Componente {old} → {Math.round(cede.mm)} mm</div>
          <div style={{ fontSize: 12.5, color: '#555', marginBottom: 8 }}>{dl > 0 ? 'El componente se alarga: el tramo elegido se acorta' : 'El componente se acorta: el tramo elegido se alarga'} para que la línea mantenga su longitud.</div>
          {ops.map(o => <div key={o.id} style={{ marginTop: 6 }}><Button size="small" data-testid={`cede-${o.id === 'mitad' ? 'mitad' : o.id === ant.uid ? 'ant' : 'sig'}`} disabled={!o.ok} style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => { const m = cede; setCede(null); if (m.it && opsSil.cambiarComp(r.uid, m.it)) return; longComp(r, m.mm, o.id, true); if (m.it) { setCambiaC(null); setSelected(C, r.uid); } }}>{o.txt}{o.ok ? '' : ' (no cabe)'}</Button></div>)}
          {<div style={{ marginTop: 6 }}><Button size="small" data-testid="cede-forzar" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => { const m = cede; setCede(null); if (m.it && opsSil.cambiarComp(r.uid, m.it)) return; longComp(r, m.mm, 'mitad', true); if (m.it) { setCambiaC(null); setSelected(C, r.uid); } }} icon={<Ico3d id="ok" size={16} />}>Que cedan lo posible (hasta su mínimo) y la línea se alargue el resto</Button></div>}
          <div style={{ marginTop: 10, textAlign: 'right' }}><Button size="small" data-testid="cede-cancel" onClick={cierra} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button></div>
        </div></div>;
    })()}
    {popSp && <div data-testid="spl-pop" role="dialog" onClick={() => setPopSp(null)} style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div onClick={e => e.stopPropagation()} style={{ background: '#fff', color: '#111', borderRadius: 8, padding: '16px 20px', maxWidth: 440, boxShadow: '0 8px 30px rgba(0,0,0,.4)', borderTop: `6px solid ${popSp.ok ? '#16a34a' : '#dc2626'}` }}><div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{popSp.ok ? '✔ Spooleado realizado' : '✖ Spooleado no realizado'}</div><div style={{ fontSize: 13.5, marginBottom: 14 }}>{popSp.txt}</div><div style={{ textAlign: 'right' }}><Button appearance="primary" data-testid="spl-pop-ok" autoFocus onClick={() => setPopSp(null)} icon={<Ico3d id="ok" size={16} />}>Aceptar</Button></div></div></div>}
    {menu && filaMenu && (() => {
      const item = (t: string, f: () => void, extra?: React.CSSProperties) => <div key={t} data-testid={`m3-${t}`} onClick={() => { setMenu(null); f(); }} style={{ padding: '6px 14px', cursor: 'pointer', borderRadius: 4, whiteSpace: 'nowrap', ...extra }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(128,128,128,.2)')} onMouseLeave={e => (e.currentTarget.style.background = '')}>{t}</div>;
      const sep = <div style={{ borderTop: '1px solid rgba(128,128,128,.4)', margin: '4px 0' }} />;
      const x = menu.x, y = menu.y;
      return <div data-testid="menu3d" onClick={() => setMenu(null)} onContextMenu={e => { e.preventDefault(); setMenu(null); }} onKeyDown={e => { if (e.key === 'Escape') setMenu(null); }} tabIndex={-1} ref={el => { if (!menu.hov) el?.focus(); }} style={{ position: 'fixed', inset: 0, zIndex: 1250, outline: 'none', pointerEvents: menu.hov ? 'none' : 'auto' }}>
        <div ref={el => ajustaMenu(el, x, y)} onMouseLeave={() => { if (menu.hov) setMenu(null); }} style={{ pointerEvents: 'auto', position: 'fixed', left: x, top: y, background: 'Canvas', color: 'CanvasText', border: '1px solid #bbb', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.3)', padding: 4, fontSize: 13, minWidth: 230 }} onClick={e => e.stopPropagation()}>
          <div style={{ padding: '4px 14px', fontWeight: 700, color: '#555' }}>Tramo {filaMenu.codigo} {filaMenu.linea}</div>{sep}
          {item('Añadir rama', () => ops.ramalAuto(filaMenu))}
          {item('Toma lateral…', () => { setSelected(C, filaMenu.uid); setWin(w => ({ ...w, toma: true })); })}
          {item('Spoolear esta línea', () => { const r = opsSil.respoolLinea(filaMenu.uid, { maxL: Math.max(0, num(limSp.maxL) || 0), maxP: Math.max(0, num(limSp.maxP) || 0) }); if (typeof r === 'string') setResSp({ ok: false, txt: r }); else setResSp(r.n ? { ok: true, txt: `Spooleado de la línea correcto: ${r.n} brida${r.n === 1 ? '' : 's'} insertada${r.n === 1 ? '' : 's'} (máx. ${limSp.maxL} mm / ${limSp.maxP} kg)` } : { ok: false, txt: `No se ha insertado ninguna brida: ningún spool de esta línea supera ${limSp.maxL} mm ni ${limSp.maxP} kg.` }); })}
          {item('Quitar el spooleado de este tramo', () => { const n = sinRespool(() => opsSil.quitaSpoolTramo(filaMenu.uid)); setResSp({ ok: n > 0, txt: n ? `Spooleado quitado en el tramo: ${n} brida${n === 1 ? '' : 's'} automática${n === 1 ? '' : 's'} eliminada${n === 1 ? '' : 's'}.` : 'Este tramo no tenía bridas de spooleado automático que quitar.' }); })}
          {item('Quitar el spooleado de la línea', () => { const n = sinRespool(() => opsSil.quitaSpoolLinea(filaMenu.uid)); setResSp({ ok: n > 0, txt: n ? `Spooleado quitado: ${n} brida${n === 1 ? '' : 's'} automática${n === 1 ? '' : 's'} eliminada${n === 1 ? '' : 's'}.` : 'Esta línea no tenía bridas de spooleado automático que quitar.' }); })}
          {!filaMenu.padre && !filaMenu.continuaDe && <div onMouseEnter={() => setAireSub(true)} style={{ position: 'relative' }}>
            <div data-testid="m3-tipo-ducto" onClick={e => { e.stopPropagation(); setAireSub(true); }} style={{ padding: '6px 14px', cursor: 'pointer', borderRadius: 4, display: 'flex', justifyContent: 'space-between', gap: 12 }}>Tipo de ducto <span>▸</span></div>
            {aireSub && <div style={{ marginLeft: 8, borderLeft: '2px solid #1565c0' }}>{AIRES.map(a => item(`${infoAire(filaMenu.aire).id === a.id ? '✓ ' : '   '}${a.nombre}`, () => { update(C, filaMenu.uid, { aire: a.id }); avisar(`Línea ${filaMenu.linea || filaMenu.codigo}: tipo de ducto «${a.nombre}» (lo heredan todos sus ramales y continuaciones)`); }, { padding: '5px 14px' }))}</div>}
          </div>}
          {item('Continuación', () => ops.continuacion(filaMenu))}
          <div onMouseEnter={() => setMenu(m => (m ? { ...m, sub: true } : m))} style={{ position: 'relative' }}>
            <div data-testid="m3-cont-tipo" onClick={() => setMenu(m => (m ? { ...m, sub: true } : m))} style={{ padding: '6px 14px', cursor: 'pointer', borderRadius: 4, display: 'flex', justifyContent: 'space-between', gap: 12 }}>Continuación con otro tipo <span>▸</span></div>
            {menu.sub && <div style={{ marginLeft: 8, borderLeft: '2px solid #1565c0' }}>{FORMAS.map(f => item(`→ ${f}`, () => contConTipo(filaMenu, f), { padding: '5px 14px' }))}</div>}
          </div>
          {item('Partir tramo…', () => setDlg({ uid: filaMenu.uid, k: 'partir' }))}
          {item('Rama: derivación en el tubo, Ø, tipo, aislamiento…', () => setDlg({ uid: filaMenu.uid, k: 'rama' }))}
          {filaMenu.linea && <>{sep}{item(`Aislar línea ${filaMenu.linea}`, () => aislaLinea(filaMenu.linea!, 'ocultar'))}{item('Atenuar el resto de líneas', () => aislaLinea(filaMenu.linea!, 'atenuar'))}{item(`Aislar sistema (${infoAire(filaMenu.aire ?? 'impulsion').nombre})`, () => aislaAire(filaMenu.aire ?? 'impulsion', 'ocultar'))}{item('Mostrar todo', verTodo)}{item(congeladas.includes(filaMenu.linea) ? `Descongelar línea ${filaMenu.linea}` : `Congelar línea ${filaMenu.linea}`, () => setCongeladas(c => (c.includes(filaMenu.linea!) ? c.filter(x => x !== filaMenu.linea) : [...c, filaMenu.linea!])))}{sep}</>}
          {filaMenu.comp && item('Ver ficha (nueva pestaña)', () => verFicha(filaMenu))}
          {filaMenu.comp && !filaMenu.comp.pen && item('Cambiar por otro componente…', () => { setSelected(C, filaMenu.uid); setCambiaC({ uid: filaMenu.uid, q: '' }); })}
          {(filaMenu.comp || filaMenu.bridaFin) && item('Mover pieza…', () => { setSelected(C, filaMenu.uid); setWin(w => ({ ...w, movpz: true })); })}
          {item('Separar (que no dependa de su origen)', () => { const m = opsSil.separar(filaMenu.uid); avisar(m ?? `Tramo ${filaMenu.codigo} separado: ahora es una línea independiente`); })}
          {item('Unión ductos (con el tramo seleccionado)', () => { const otro = multi.size === 2 && multi.has(filaMenu.uid) ? [...multi].find(u => u !== filaMenu.uid) : sel && sel.uid !== filaMenu.uid ? sel.uid : null; if (!otro) { avisar('Selecciona primero el otro tramo (clic), luego clic derecho en el segundo y elige «Unión ductos»'); return; } const m = opsSil.unirDuctos(otro, filaMenu.uid); avisar(m ?? 'Unión de ductos hecha: pertenecen a la misma línea y se mueven solidariamente'); })}
          {item(filaMenu.continuaDe ? 'Unir con el tramo anterior' : 'Unir con su continuación', () => unir(filaMenu.uid))}
          {item('Recortar / extender hasta otro tramo', () => { setSelected(C, filaMenu.uid); setRecA(filaMenu.uid); setModo('recortar'); })}
          {item('Bifurcación', () => ops.bifurcar(filaMenu))}
          {item('Trifurcación', () => ops.trifurcar(filaMenu))}{sep}
          {item('Editar tramo…', () => { setSelected(C, filaMenu.uid); setWin(w => ({ ...w, edit: true })); })}
          {item('Invertir flecha del aire', () => update(C, filaMenu.uid, { aireInv: !filaMenu.aireInv }))}
          {item('Ficha completa…', () => { setFichaAb(true); setWin(w => ({ ...w, edit: true })); })}
          {item('Mover…', () => setDlg({ uid: filaMenu.uid, k: 'mover' }))}
          {item('Eliminar', () => eliminar(filaMenu), { color: '#c62828' })}
        </div>
      </div>;
    })()}
    {rueda && (() => {
      const r = D.find(x => x.uid === rueda.uid), t = lay.get(rueda.uid); if (!r || !t) return null;
      const rec = recC().map(c => catalogoComp(r).find(i => i.clave === c)).filter((i): i is CompItem => !!i).map(i => ({ clave: i.clave, nombre: i.nombre, motivo: motivoNoInsertar(D, r.uid, i) }));
      return <RuedaNodo key={rueda.uid} x={rueda.x} y={rueda.y} raiz={arbolRueda(opcionesNodo(D, lay, r.uid), rec, t.v, nivelComponentes(tipoBaseDeFila(r), diamDeFila(r), catalogoComp(r), propiosNodos))} onAccion={a => accionRueda(r, a)} onClose={() => setRueda(null)} />;
    })()}
    {nodoPop && nodoSel && (() => {
      const r = D.find(x => x.uid === nodoSel.uid); if (!r) return null; const cerrar = () => setNodoPop(null), ops3 = opcionesNodo(D, lay, r.uid), recientes = recC().map(c => catalogoComp(r).find(i => i.clave === c)).filter((i): i is CompItem => !!i).slice(0, 3), hijos = D.filter(x => x.padre === r.uid || x.continuaDe === r.uid), f = (v: number) => String(Math.round(v * 10) / 10);
      const item = (id: string, t: string, fn: () => void, dis = false) => <div key={id} data-testid={`nd3-${id}`} onClick={() => { if (dis) return; cerrar(); fn(); }} style={{ padding: '6px 14px', cursor: dis ? 'default' : 'pointer', borderRadius: 4, whiteSpace: 'nowrap', opacity: dis ? 0.45 : 1 }} onMouseEnter={e => { if (!dis) e.currentTarget.style.background = 'rgba(128,128,128,.2)'; }} onMouseLeave={e => (e.currentTarget.style.background = '')}>{t}</div>;
      const x = nodoPop.x + 8, y = nodoPop.y + 8, ini = nodoSel.inicio;
      return <div data-testid="menunodo3d" onClick={cerrar} onContextMenu={e => { e.preventDefault(); cerrar(); }} onKeyDown={e => { if (e.key === 'Escape') cerrar(); }} tabIndex={-1} ref={el => el?.focus()} style={{ position: 'fixed', inset: 0, zIndex: 1250, outline: 'none' }}>
        <div ref={el => ajustaMenu(el, x, y)} style={{ position: 'fixed', left: x, top: y, background: 'Canvas', color: 'CanvasText', border: '1px solid #0d9488', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.3)', padding: 4, fontSize: 13, minWidth: 250 }} onClick={e => e.stopPropagation()}>
          <div style={{ padding: '4px 14px', fontWeight: 700, color: '#0d6b62' }}>{ini ? `Inicio de la línea ${r.codigo}` : `Final del tramo ${r.codigo}${hijos.length ? ` · inicio de ${hijos.map(h => h.codigo).join(', ')}` : ''}`}</div>
          <div style={{ padding: '0 14px 4px', color: '#666', fontSize: 11 }}>X {f(nodoSel.p[0])} · Y {f(nodoSel.p[1])} · Z {f(nodoSel.p[2])}{!ini && lay.get(r.uid) ? ` · va hacia ${textoSentido(lay.get(r.uid)!.v)}` : ''}</div>
          <div style={{ borderTop: '1px solid rgba(128,128,128,.4)', margin: '2px 0 4px' }} />
          {!ini && <div style={{ padding: '0 14px 4px', color: '#0d6b62', fontSize: 10.5 }}>Mantén pulsado el nodo para abrir la rueda</div>}
          {ini ? <>{item('principal', 'Nueva línea principal desde este punto', () => { const antes = new Set((useStore.getState().project[C] ?? VACIO).map(q => q.uid)); useStore.getState().add(C, null); const n = (useStore.getState().project[C] ?? VACIO).find(q => !antes.has(q.uid)); if (n) { useStore.getState().update(C, n.uid, { x0: nodoSel.p[0], y0: nodoSel.p[1], z0: nodoSel.p[2] }); setSelected(C, n.uid); setCola(c => [...c, n.uid]); } })}
            {!r.padre && !r.continuaDe && item('brida-ini', 'Brida / contrabrida en el inicio…', () => { cerrar(); setDlg({ uid: r.uid, k: 'comp', ini: 'bridas', enIni: true }); })}
            <div style={{ padding: '4px 14px', color: '#777', fontSize: 11, maxWidth: 260, whiteSpace: 'normal' }}>Del inicio de una línea principal no sale ningún ramal: los ramales y continuaciones nacen del final de un tramo.</div></>
            : <>{(['Seguir', 'Derivar', 'Equipar'] as const).map(g => <div key={g}>
              <div style={{ padding: '3px 14px 1px', fontSize: 10, fontWeight: 700, letterSpacing: 0.6, color: '#0d6b62', textTransform: 'uppercase' }}>{g === 'Seguir' ? 'Seguir' : g === 'Derivar' ? 'Derivar' : 'Equipar'}</div>
              {ops3.filter(o => o.grupo === g).map(o => <div key={o.id} data-testid={`nd3-${o.id}`} data-off={o.motivo ? '1' : undefined} title={o.motivo ?? o.detalle ?? ''} onClick={() => { if (o.motivo) return; cerrar(); accionNodo(r, o.id); }} style={{ padding: '4px 14px', cursor: o.motivo ? 'not-allowed' : 'pointer', borderRadius: 4, opacity: o.motivo ? 0.45 : 1 }} onMouseEnter={e => { if (!o.motivo) e.currentTarget.style.background = 'rgba(128,128,128,.2)'; }} onMouseLeave={e => (e.currentTarget.style.background = '')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, whiteSpace: 'nowrap' }}><span>{o.nombre}</span><span style={{ color: '#888', fontSize: 11 }}>{o.id === 'ramal' ? ke('ramal') : o.id === 'cont' ? ke('cont') : o.id === 'te' ? ke('bif') : o.id === 'cruz' ? ke('trif') : o.id === 'comp' ? ke('comp') : ''}</span></div>
                {o.motivo ? <div style={{ fontSize: 10, color: '#a33' }}>{o.motivo}</div> : o.detalle ? <div style={{ fontSize: 10, color: '#777' }}>{o.detalle}</div> : null}</div>)}
              {g === 'Equipar' && recientes.map(i => item(`rec-${i.clave}`, `+ ${i.nombre}${i.dSal != null ? ` → Ø${i.dSal}` : ''}`, () => insertarComp(r.uid, i), !!motivoNoInsertar(D, r.uid, i)))}
            </div>)}</>}
        </div>
      </div>;
    })()}
    {menuV && (() => {
      const item = (t: string, f: () => void, dis = false) => <div key={t} data-testid={`mv3-${t}`} onClick={() => { if (dis) return; setMenuV(null); f(); }} style={{ padding: '6px 14px', cursor: dis ? 'default' : 'pointer', borderRadius: 4, whiteSpace: 'nowrap', opacity: dis ? 0.45 : 1 }} onMouseEnter={e => { if (!dis) e.currentTarget.style.background = 'rgba(128,128,128,.2)'; }} onMouseLeave={e => (e.currentTarget.style.background = '')}>{t}</div>;
      const sep = <div style={{ borderTop: '1px solid rgba(128,128,128,.4)', margin: '4px 0' }} />, x = menuV.x, y = menuV.y, hayCopia = !!copiado.current && D.some(r => r.uid === copiado.current);
      return <div data-testid="menuvacio3d" onClick={() => setMenuV(null)} onContextMenu={e => { e.preventDefault(); setMenuV(null); }} onKeyDown={e => { if (e.key === 'Escape') setMenuV(null); }} tabIndex={-1} ref={el => el?.focus()} style={{ position: 'fixed', inset: 0, zIndex: 1250, outline: 'none' }}>
        <div ref={el => ajustaMenu(el, x, y)} style={{ position: 'fixed', left: x, top: y, background: 'Canvas', color: 'CanvasText', border: '1px solid #bbb', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.3)', padding: 4, fontSize: 13, minWidth: 220 }} onClick={e => e.stopPropagation()}>
          {item(`Nueva línea principal (${ke('principal')})`, nuevaPrincipal)}
          {item(`Pegar rama (${ke('pegar')})`, pegar, !hayCopia)}{sep}
          {item(`Ajustar (${ke('encajar')})`, () => setAjuste(n => n + 1))}
          {item(`Planta (${ke('planta')})`, () => apiRef.current?.vista('planta'))}{item(`Alzado (${ke('alzado')})`, () => apiRef.current?.vista('alzado'))}{item(`Perfil (${ke('perfil')})`, () => apiRef.current?.vista('perfil'))}{item(`Isométrica (${ke('iso')})`, () => apiRef.current?.vista('iso'))}{sep}
          {item(arbol ? 'Ocultar árbol' : 'Mostrar árbol', () => setArbol(a => !a))}
        </div>
      </div>;
    })()}
    {dlg && (() => {
      const r = D.find(x => x.uid === dlg.uid); if (!r) return null; const cerrar = () => setDlg(null);
      if (dlg.k === 'editar') return <DuctDialog r={r} modo="editar" todos={D} onClose={cerrar} onSave={patch => { const { padre, ...resto } = patch; void padre; update(C, r.uid, resto); cerrar(); }} />;
      if (dlg.k === 'codo' || dlg.k === 'deriv') { const v = lay.get(r.uid)?.v ?? [1, 0, 0], tp = dlg.t; return <GiroDialog key={`${r.uid}|${dlg.k}|${tp}`} titulo={dlg.k === 'codo' ? `Codo al final del tramo ${r.codigo ?? ''}` : `Derivación ${tp === 'cono' ? 'cónica' : `a ${tp}°`} en el final del tramo ${r.codigo ?? ''}`} v={v} angulos={dlg.k === 'codo' ? [15, 30, 45, 60, 90] : null} angFijo={tp === '45' ? 45 : 90} angIni={dlg.d} onClose={cerrar} deriv={dlg.k === 'deriv' ? { rect: r.forma === 'Rectangular' || r.forma === 'Oval', long: lay.get(r.uid)?.long ?? r.longitud ?? 0 } : undefined}
        onOk={(a, h, ex) => { const m = dlg.k === 'codo' ? opsSil.codo(r.uid, a, h) : ex?.d && Number.isFinite(ex.d) ? opsSil.derivarEn(r.uid, ex.d, tp!, h, ex.pieza) : opsSil.derivar(r.uid, tp!, h, ex?.pieza); avisar(m ?? (dlg.k === 'codo' ? `Codo de ${a}° añadido` : 'Derivación añadida')); cerrar(); }} />; }
      if (dlg.k === 'rama') return <RamaDialog key={r.uid} r={r} long={lay.get(r.uid)?.long ?? r.longitud ?? 0} onClose={cerrar} ops={opsSil} avisar={avisar} />;
      if (dlg.k === 'ruta') return <RutaDialog key={r.uid} r={r} D={D} lay={lay} onClose={cerrar} onOk={(legs0, ch) => { const legs = ch > 0 ? chaflan45(legs0, ch) : legs0; const m = opsSil.ruta(r.uid, legs); avisar(m ?? `Ruta añadida (${legs.length} tramos)`); cerrar(); }} />;
      if (dlg.k === 'trans') { const circ = perfil3d(r).forma === 'circ', tt = lay.get(r.uid), base = { d: r.fDiam ?? r.eDiam ?? (tt?.forma === 'circ' ? tt.d : undefined), a: r.fAncho ?? r.eAncho ?? tt?.a, h: r.fAlto ?? r.eAlto ?? tt?.h };
        return <TransDialog espiroAis={!!r.aislado} espiro={r.forma === 'Circular-espiro'} codigo={r.codigo ?? ''} deCirc={circ} sub={dlg.ini} base={base} onClose={cerrar} onOk={dim => { const aCirc = dim.d != null, mismo = aCirc === circ, it: CompItem = { clave: 'trans', kind: mismo ? 'reduccion' : 'transicion', familia: 'Transiciones', nombre: mismo ? (circ ? 'Transición circular' : 'Transición rectangular') : circ ? 'Transición circular-rectangular' : 'Transición rectangular-circular', detalle: '', largo: dim.l && dim.l > 0 ? dim.l : 200, dSal: null, ficha: 'transiciones', copic: '', masa: null, avisos: [], cierra: false }; const m = opsSil.insertarComp(r.uid, it, aCirc ? { forma: circ ? r.forma : 'Circular', fDiam: dim.d, eDiam: dim.d, fAncho: null, fAlto: null, eAncho: null, eAlto: null, reducExc: dim.exc, reducDesp: dim.desp } : { forma: 'Rectangular', fAncho: dim.a, fAlto: dim.h, eAncho: dim.a, eAlto: dim.h, fDiam: null, eDiam: null, reducExc: dim.exc, reducDesp: dim.desp }); avisar(m ?? `${it.nombre} añadida`); cerrar(); }} />; }
      if (dlg.k === 'comp') { const tipo = tipoBaseDeFila(r), tl = lay.get(r.uid); return <FichasDialog key={`${r.uid}|${dlg.ini ?? ''}`} r={r} tipo={tipo} dn={diamDeFila(r)} cat={catalogoComp(r)} long={tl?.long ?? r.longitud ?? 0} esRaiz={!r.padre && !r.continuaDe} tipoNombre={TIPOS.find(x => x.id === tipo)?.nombre ?? ''} iniTop={dlg.ini} enInicio={dlg.enIni} motivoItem={i => motivoNoInsertar(D, r.uid, i)} onClose={cerrar}
        onItem={i => insertarComp(r.uid, i)} onBrida={(sub, fin) => { const m = opsSil.brida(r.uid, sub, fin); if (!m) avisar(sub ? 'Brida puesta' : 'Brida quitada'); return m; }} onPunto={p => { const Lr = lay.get(r.uid)?.long ?? r.longitud ?? 0, m = p.cat === 'pen' ? opsSil.insertarPen(r.uid, p.d >= Lr - 0.5 ? null : p.d, p.e1 ?? null, p.sub, p.nombre, p.estanca !== false) : opsSil.punto(r.uid, p); if (!m) avisar(p.cat === 'pen' ? `${p.nombre} insertada ${p.d >= Lr - 0.5 ? 'al final del tramo' : `a ${Math.round(p.d)} mm del inicio, hacia el final`}: puedes seguir con un ducto desde su brida` : `${p.nombre} añadido a ${Math.round(p.d)} mm del inicio`); return m; }} onQuitaPunto={id => opsSil.quitaPunto(r.uid, id)}
        onAccion={(id, ang) => { cerrar(); if (id === 'cont') ops.continuacion(r); else if (id === 'codo') setDlg({ uid: r.uid, k: 'codo', d: ang }); else if (id === 'trans') setDlg({ uid: r.uid, k: 'trans' }); else setDlg({ uid: r.uid, k: 'deriv', t: id === 'd45' ? '45' : id === 'd90' ? '90' : 'cono' }); }} />; }
      if (dlg.k === 'partir') {
        const cont = D.find(x => x.continuaDe === r.uid), izq = r.continuaDe ? planUnir(D, lay, r.uid) : 'No hay elemento recto a la izquierda', der = cont ? planUnir(D, lay, cont.uid) : 'No hay elemento recto a la derecha';
        return <PartirDialog minP={r.forma === 'Circular-espiro' ? 80 : 100} key={`${r.uid}|${dlg.d ?? ''}`} long={lay.get(r.uid)?.long ?? r.longitud ?? 0} dIni={dlg.d} codigo={r.codigo ?? ''} izq={typeof izq === 'string' ? izq : null} der={typeof der === 'string' ? der : null} onClose={cerrar}
          onPunto={() => { cerrar(); setSelected(C, r.uid); setModo('partir'); }} onDividir={d => { cerrar(); partir(r.uid, d); }} onUnir={lado => { cerrar(); unir(lado === 'izq' ? r.uid : cont!.uid); }} />;
      }
      if (dlg.k === 'sentido') { const prin = !r.padre && !r.continuaDe; return <DialogoDir3d key={r.uid} titulo="Modificar sentido y longitud ·" r={r} principal={prin} dirIni={r.dir ?? '+X'} vIni={lay.get(r.uid)?.libre ? lay.get(r.uid)!.v : null} xyzIni={[r.x0 ?? 0, r.y0 ?? 0, r.z0 ?? 0]} onOk={p => { update(C, r.uid, p); cerrar(); }} onSaltar={cerrar} />; }
      return <MoverDialog r={r} todos={D} onClose={cerrar} onMover={(dest, modo) => { const res = moverRama(useStore.getState().project[C] ?? VACIO, r.uid, dest, modo); if (res) { useStore.getState().replaceRows(C, res.rows); useStore.getState().setSelected(C, r.uid); } cerrar(); }} />;
    })()}
    {r0 && (() => {
      const base = D.find(x => x.uid === (r0.continuaDe || r0.padre)), prin = !r0.padre && !r0.continuaDe, ult = [...D].reverse().find(x => x.uid !== r0.uid && !x.padre && !x.continuaDe);
      const vb = r0.continuaDe && !r0.dir && base && lay.get(base.uid)?.libre ? lay.get(base.uid)!.v : null;
      return <DialogoDir3d key={r0.uid} r={r0} principal={prin} vIni={vb} vPadre={r0.padre && !r0.continuaDe && base ? lay.get(base.uid)?.v : null} dirIni={r0.dir ?? dirPorDefecto(base, !!r0.continuaDe)} xyzIni={[r0.x0 ?? ult?.x0 ?? 0, r0.y0 ?? ult?.y0 ?? 0, r0.z0 ?? ult?.z0 ?? 0]}
        onOk={patch => { update(C, r0.uid, patch); setCola(c => c.slice(1)); }} onSaltar={() => { update(C, r0.uid, { dir: r0.dir ?? dirPorDefecto(base, !!r0.continuaDe), ...(vb ? { dirV: vb } : {}) }); setCola(c => c.slice(1)); }} />;
    })()}
  </div>;
}

/** Giro respecto al tramo de partida (codo o derivación): solo las orientaciones de proa, popa, babor, estribor, arriba y abajo que valen desde su sentido. */
function GiroDialog({ titulo, v, angulos, angFijo, angIni, onOk, onClose, deriv }: { titulo: string; angIni?: number; v: readonly number[]; /** null = ángulo fijo */ angulos: number[] | null; angFijo: number; onOk: (ang: number, hacia: Dir3, extra?: { d?: number; pieza?: DuctRow['derivTipo'] }) => void; onClose: () => void; /** derivación: dónde sale y, si es rectangular, con qué pieza */ deriv?: { rect: boolean; long: number } }) {
  const [donde, setDonde] = useState<'fin' | 'dist'>(deriv && deriv.long >= 300 ? 'dist' : 'fin'), [dist, setDist] = useState(String(Math.round((deriv?.long ?? 1000) / 2))), [pieza, setPieza] = useState<NonNullable<DuctRow['derivTipo']>>('cruce');
  const ejes = useMemo(() => ejesGiro(v), [v]), [ang, setAng] = useState(angulos ? (angIni && [15, 30, 45, 60, 90].includes(angIni) ? angIni : 90) : angFijo), [h, setH] = useState<Dir3>(() => (ejes.find(e => e.d === '-Y') ?? ejes[0]).d), a = angulos ? ang : angFijo;
  const chip = (on: boolean): React.CSSProperties => ({ padding: '4px 12px', borderRadius: 14, border: '1px solid ' + (on ? '#0d9488' : '#aaa'), background: on ? '#0d9488' : 'transparent', color: on ? '#fff' : 'inherit', cursor: 'pointer', fontSize: 13 });
  return <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} data-testid="dlg-codo3d" tabIndex={-1} ref={el => el?.focus()} onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'Enter') onOk(a, h); }}>
    <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 6, padding: '14px 16px', width: 420, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <div style={{ fontWeight: 700, marginBottom: 2 }}>{titulo}</div>
      <div data-testid="giro-parte" style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>El tramo va hacia {textoSentido(v)}</div>
      {angulos && <><div style={{ fontSize: 12, color: '#666' }}>Ángulo</div><div style={{ display: 'flex', gap: 6, margin: '4px 0 10px' }}>{angulos.map(x => <span key={x} data-testid={`giro-ang-${x}`} style={chip(ang === x)} onClick={() => setAng(x)}>{x}°</span>)}</div></>}
      <div style={{ fontSize: 12, color: '#666' }}>Sale / gira hacia</div><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '4px 0 10px' }}>{ejes.map(e => <span key={e.d} data-testid={`giro-hacia-${e.d}`} style={chip(h === e.d)} onClick={() => setH(e.d)}>{e.nombre}</span>)}</div>
      {deriv && <><div style={{ fontSize: 12, color: '#666' }}>Posición de la derivación</div><div style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '4px 0 10px' }}><span data-testid="giro-pos-fin" style={chip(donde === 'fin')} onClick={() => setDonde('fin')}>En el final</span><span data-testid="giro-pos-dist" style={chip(donde === 'dist')} onClick={() => setDonde('dist')}>En el tubo, a</span>{donde === 'dist' && <><input data-testid="giro-dist" value={dist} onChange={e => setDist(e.target.value)} onKeyDown={e => e.stopPropagation()} style={{ width: 70, padding: '3px 6px' }} /><span>mm del inicio (de {Math.round(deriv.long)})</span></>}</div>
        {deriv.rect && <><div style={{ fontSize: 12, color: '#666' }}>Pieza de la derivación (conducto rectangular)</div><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '4px 0 10px' }}>{([['cruce', 'Te'], ['zapato', 'Zapato'], ['tRadio', 'T con radio'], ['pantalon', 'Pantalón']] as const).map(([k, t]) => <span key={k} data-testid={`giro-pieza-${k}`} style={chip(pieza === k)} onClick={() => setPieza(k)}>{t}</span>)}</div></>}</>}
      <div data-testid="giro-res" style={{ fontSize: 12, margin: '0 0 12px' }}>Resultado: {textoGiro(v, a, h)}</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}><Button data-testid="giro-ok" appearance="primary" onClick={() => onOk(a, h, deriv ? { d: donde === 'dist' ? Number(dist.replace(',', '.')) : undefined, pieza: deriv.rect ? pieza : undefined } : undefined)} icon={<Ico3d id="insertar" size={16} />}>Insertar</Button><Button onClick={onClose} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button></div>
    </div></div>;
}
/** Transición entre circular y rectangular: medidas de salida. */
/** Ruta automática: destino (relativo al final del tramo o un nodo existente), alternativas ortogonales con codos de 90° y cruces con otros tramos. */
function RamaDialog({ r, long, onClose, ops, avisar }: { r: DuctRow; long: number; onClose: () => void; ops: ReturnType<typeof crearOps>; avisar: (m: string) => void }) {
  const circ = r.forma !== 'Rectangular' && r.forma !== 'Oval';
  const [d, setD] = useState(String(Math.round(long / 2))), [tipo, setTipo] = useState<'45' | '90' | 'cono'>('45'), [hacia, setHacia] = useState<Dir3>('+Y');
  const [dia, setDia] = useState(String(r.forma === 'Circular-espiro' ? espiroSup(r.fDiam ?? 200, r.aislado) : r.fDiam ?? 200)), [an, setAn] = useState(String(r.fAncho ?? 400)), [al, setAl] = useState(String(r.fAlto ?? 300));
  const [dest, setDest] = useState<'Circular' | 'Circular-espiro' | 'espiroAis' | 'Rectangular' | 'Oval'>(r.forma === 'Circular-espiro' && r.aislado ? 'espiroAis' : (r.forma ?? 'Circular'));
  const [ubic, setUbic] = useState<'int' | 'ext'>('int'), [modo, setModo] = useState<'frio' | 'calor'>('frio');
  const inp: React.CSSProperties = { width: 80, padding: '3px 6px', fontSize: 13 }, sec: React.CSSProperties = { fontWeight: 700, margin: '10px 0 4px' }, N = (x: string) => Number(x.replace(',', '.'));
  const fin = (m: string | null | undefined, ok: string) => { avisar(m ?? ok); if (!m) onClose(); };
  return <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} data-testid="dlg-rama3d" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 8, padding: '14px 16px', width: 520, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 8px 30px rgba(0,0,0,.4)', fontSize: 13 }}>
      <div style={{ fontWeight: 700 }}>Rama del tramo {r.codigo} (se aplica al tramo y a todo lo que cuelga de él)</div>
      <div style={sec}>Derivación en mitad del tubo</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>a <input inputMode="decimal" data-testid="rama-d" style={inp} value={d} onChange={e => setD(e.target.value)} /> mm del inicio ({Math.round(long)} mm)
        <select data-testid="rama-tipo" value={tipo} onChange={e => setTipo(e.target.value as typeof tipo)}><option value="45">Derivación 45°</option><option value="90">Derivación 90°</option><option value="cono">Derivación cónica</option></select>
        hacia <select data-testid="rama-hacia" value={hacia} onChange={e => setHacia(e.target.value as Dir3)}>{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select>
        <Button size="small" data-testid="rama-deriva" onClick={() => fin(ops.derivarEn(r.uid, N(d), tipo, hacia), 'Derivación creada')} icon={<Ico3d id="bif" size={16} />}>Crear</Button></div>
      <div style={sec}>Cambiar Ø / medidas de la rama (reducción en la unión)</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{circ ? <>Ø {r.forma === 'Circular-espiro' ? <SelEsp tid="rama-dia" valor={dia} onCambia={setDia} aislado={r.aislado} /> : <input inputMode="decimal" data-testid="rama-dia" style={inp} value={dia} onChange={e => setDia(e.target.value)} />}</> : <>Ancho <input data-testid="rama-an" style={inp} value={an} onChange={e => setAn(e.target.value)} /> Alto <input data-testid="rama-al" style={inp} value={al} onChange={e => setAl(e.target.value)} /></>}
        <Button size="small" data-testid="rama-med" onClick={() => fin(circ ? ops.medidasRama(r.uid, { d: N(dia) }) : ops.medidasRama(r.uid, { a: N(an), h: N(al) }), 'Medidas cambiadas')} icon={<Ico3d id="editar" size={16} />}>Aplicar</Button></div>
      <div style={sec}>Convertir la rama de tipo de conducto</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><select data-testid="rama-dest" value={dest} onChange={e => setDest(e.target.value as typeof dest)}><option value="Circular">Circular</option><option value="Circular-espiro">Espirotubo</option><option value="espiroAis">Espirotubo aislado (serie 4S-1)</option><option value="Rectangular">Rectangular</option><option value="Oval">Oval</option></select>
        <Button size="small" data-testid="rama-conv" onClick={() => fin(null, `${ops.convertirRama(r.uid, dest)} tramo(s) convertidos (los componentes de ficha no se tocan)`)} icon={<Ico3d id="invertir" size={16} />}>Convertir</Button></div>
      <div style={sec}>Aislamiento RITE de la rama (IT 1.2.4.2.1, λ = 0,04 W/m·K)</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><select data-testid="rama-ubic" value={ubic} onChange={e => setUbic(e.target.value as typeof ubic)}><option value="int">Interior</option><option value="ext">Exterior</option></select>
        <select data-testid="rama-modo" value={modo} onChange={e => setModo(e.target.value as typeof modo)}><option value="frio">Frío</option><option value="calor">Calor</option></select>
        <b>{riteMin(ubic, modo)} mm</b>
        <Button size="small" data-testid="rama-ais" onClick={() => fin(null, `Aislamiento de ${riteMin(ubic, modo)} mm en ${ops.aislarRama(r.uid, ubic, modo)} tramo(s)`)} icon={<Ico3d id="cont" size={16} />}>Aislar</Button>
        <Button size="small" data-testid="rama-noais" onClick={() => fin(null, `Aislamiento quitado en ${ops.aislarRama(r.uid, null, modo)} tramo(s)`)} icon={<Ico3d id="quitar" size={16} />}>Quitar</Button></div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}><Button onClick={onClose} icon={<Ico3d id="cancel" size={16} />}>Cerrar</Button></div>
    </div></div>;
}

function RutaDialog({ r, D, lay, onOk, onClose }: { r: DuctRow; D: DuctRow[]; lay: Map<string, Tramo3d>; onOk: (legs: { v: [number, number, number]; len: number }[], chaflan: number) => void; onClose: () => void }) {
  const t = lay.get(r.uid)!, d0 = t.forma === 'circ' ? t.d : Math.min(t.a, t.h);
  const [dp, setDp] = useState('0'), [db, setDb] = useState('0'), [da, setDa] = useState('0'), [des, setDes] = useState('1000'), [min, setMin] = useState(String(Math.max(300, Math.round(d0)))), [sel, setSel] = useState(0), [nodo, setNodo] = useState(''), [ch45, setCh45] = useState(false), [chL, setChL] = useState(String(Math.max(150, Math.round(d0))));
  const n = (s: string) => { const x = num(s); return Number.isFinite(x) ? x : 0; };
  const nodos = useMemo(() => [...lay.values()].filter(x => x.uid !== r.uid).flatMap(x => { const c = D.find(y => y.uid === x.uid)?.codigo ?? ''; return [{ k: `${x.uid}|1`, nombre: `Final de ${c}`, p: x.p1 }, { k: `${x.uid}|0`, nombre: `Inicio de ${c}`, p: x.p0 }]; }), [lay, D, r.uid]);
  const elegir = (k: string) => { setNodo(k); const o = nodos.find(x => x.k === k); if (o) { setDp(String(Math.round(o.p[0] - t.p1[0]))); setDb(String(Math.round(o.p[1] - t.p1[1]))); setDa(String(Math.round(o.p[2] - t.p1[2]))); setSel(0); } };
  const rutas = useMemo(() => rutasOrtogonales(t.p1 as [number, number, number], t.v as [number, number, number], [n(dp), n(db), n(da)], { minLeg: n(min), desvio: n(des) > 0 ? n(des) : 1000, otros: [...lay.values()].filter(x => x.uid !== r.uid && Math.hypot(x.p0[0] - t.p1[0], x.p0[1] - t.p1[1], x.p0[2] - t.p1[2]) > 1 && Math.hypot(x.p1[0] - t.p1[0], x.p1[1] - t.p1[1], x.p1[2] - t.p1[2]) > 1), radio: d0 / 2 }), [dp, db, da, des, min, lay, r.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const inp: React.CSSProperties = { width: 80, padding: '3px 6px', fontSize: 13 }, ruta = rutas[Math.min(sel, rutas.length - 1)];
  return <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} data-testid="dlg-ruta3d" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 8, padding: '14px 16px', width: 520, boxShadow: '0 8px 30px rgba(0,0,0,.4)', fontSize: 13 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Ruta automática desde el final del tramo {r.codigo} · va hacia {textoSentido(t.v)}</div>
      <div style={{ marginBottom: 6 }}>Ir al nodo: <select data-testid="ruta-nodo" value={nodo} onChange={e => elegir(e.target.value)} style={{ fontSize: 13, maxWidth: 260 }}><option value="">(escribir el desplazamiento)</option>{nodos.map(o => <option key={o.k} value={o.k}>{o.nombre}</option>)}</select></div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>Desplazamiento (mm):
        <label>Proa(+)/Popa(−) <input inputMode="decimal" data-testid="ruta-dx" style={inp} value={dp} onChange={e => { setDp(e.target.value); setNodo(''); setSel(0); }} /></label>
        <label>Babor(+)/Estribor(−) <input inputMode="decimal" data-testid="ruta-dy" style={inp} value={db} onChange={e => { setDb(e.target.value); setNodo(''); setSel(0); }} /></label>
        <label>Arriba(+)/Abajo(−) <input inputMode="decimal" data-testid="ruta-dz" style={inp} value={da} onChange={e => { setDa(e.target.value); setNodo(''); setSel(0); }} /></label></div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}><label>Tramo mínimo <input inputMode="decimal" data-testid="ruta-min" style={{ ...inp, width: 64 }} value={min} onChange={e => setMin(e.target.value)} /></label><label title="Longitud del rodeo cuando hay que volver hacia atrás o evitar un cruce">Desvío <input inputMode="decimal" data-testid="ruta-des" style={{ ...inp, width: 64 }} value={des} onChange={e => setDes(e.target.value)} /></label></div>
      <label style={{ display: 'block', marginBottom: 6 }}><input type="checkbox" data-testid="ruta-45" checked={ch45} onChange={e => setCh45(e.target.checked)} /> Chaflán con dos codos de 45° en cada esquina · cateto <input data-testid="ruta-45-l" style={{ ...inp, width: 64 }} value={chL} onChange={e => setChL(e.target.value)} disabled={!ch45} /> mm</label>
      <div style={{ fontWeight: 700, marginBottom: 2 }}>Alternativas</div>
      {rutas.length === 0 ? <div style={{ color: '#b45309' }}>Sin ruta: indica un destino distinto del final del tramo (o reduce el tramo mínimo).</div> : rutas.map((x, i) => <label key={i} data-testid={`ruta-alt-${i}`} style={{ display: 'block', padding: '3px 6px', borderRadius: 4, background: i === sel ? '#dbeafe' : undefined, cursor: 'pointer' }}><input type="radio" checked={i === sel} onChange={() => setSel(i)} /> <b>{['Recomendada', 'Alternativa 2', 'Alternativa 3'][i]}</b> · {x.codos} codo{x.codos === 1 ? '' : 's'} · {(x.largo / 1000).toFixed(2)} m · {x.cruces ? <span style={{ color: '#b91c1c' }}>cruza {x.cruces} tramo{x.cruces === 1 ? '' : 's'}</span> : 'sin cruces'}<div style={{ fontSize: 12, color: '#555', marginLeft: 22 }}>{x.texto}</div></label>)}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}><Button onClick={onClose} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button><Button appearance="primary" data-testid="ruta-ok" disabled={!ruta} onClick={() => ruta && onOk(ruta.legs.map(l => ({ v: l.v, len: l.len })), ch45 ? Math.max(0, n(chL)) : 0)} icon={<Ico3d id="ok" size={16} />}>Crear ruta</Button></div>
    </div></div>;
}

function TransDialog({ espiro, espiroAis, codigo, deCirc, sub, base, onOk, onClose }: { espiro?: boolean; espiroAis?: boolean; codigo: string; deCirc: boolean; /** ficha desde la que se abre (transCirc, transRect, transCircRect) */ sub?: string; base: { d?: number; a?: number; h?: number }; onOk: (d: { d?: number; a?: number; h?: number; l?: number; exc?: DuctRow['reducExc']; desp?: [number, number] }) => void; onClose: () => void }) {
  const [exc, setExc] = useState<DuctRow['reducExc']>(undefined), [dh, setDh] = useState('0'), [dv, setDv] = useState('0'), f0 = (v?: number) => (v != null && v > 0 ? String(Math.round(v * 10) / 10) : '');
  // La ficha decide la sección de salida: «circular» y «rectangular» mantienen la forma del tramo (cambio de sección); «circular-rectangular» la cambia.
  const salida0: 'circ' | 'rect' = sub === 'transCirc' ? 'circ' : sub === 'transRect' ? 'rect' : deCirc ? 'rect' : 'circ';
  const sal = salida0, [lgM, setLg] = useState<string | null>(null), [d, setD] = useState(espiro && deCirc ? String(espiroSup(Number(f0(base.d)) || 200, espiroAis)) : f0(base.d) || '200'), [a, setA] = useState(f0(base.a) || '400'), [h, setH] = useState(f0(base.h) || '300');
  /* longitud por defecto proporcional al cambio de medida (semiángulo ≈ 14°, mínimo 200 mm) mientras no la toques */
  const dif = (() => { const nd = Number(d), na = Number(a), nh = Number(h), bd = base.d ?? 0, ba = base.a ?? 0, bh = base.h ?? 0; if (sal === 'circ') return deCirc ? Math.abs(nd - bd) : Math.max(Math.abs(nd - ba), Math.abs(nd - bh)); return deCirc ? Math.max(Math.abs(na - bd), Math.abs(nh - bd)) : Math.max(Math.abs(na - ba), Math.abs(nh - bh)); })();
  const lg = lgM ?? String(Math.max(200, Math.ceil((Number.isFinite(dif) ? dif : 0) * 2 / 50) * 50)), ok0 = sal === 'rect' ? Number(a) > 0 && Number(h) > 0 : Number(d) > 0, mism = (sal === 'circ') === deCirc, igual = ok0 && mism && (sal === 'rect' ? Math.abs(Number(a) - (base.a ?? 0)) < 0.05 && Math.abs(Number(h) - (base.h ?? 0)) < 0.05 : Math.abs(Number(d) - (base.d ?? 0)) < 0.05), ok = ok0 && !igual, limH = sal === 'rect' ? Math.abs(Number(a) - (deCirc ? base.d ?? 0 : base.a ?? 0)) / 2 : Math.abs(Number(d) - (deCirc ? base.d ?? 0 : base.a ?? 0)) / 2, limV = sal === 'rect' ? Math.abs(Number(h) - (deCirc ? base.d ?? 0 : base.h ?? 0)) / 2 : Math.abs(Number(d) - (deCirc ? base.d ?? 0 : base.h ?? 0)) / 2, pasaLim = Math.abs(Number(dh) || 0) > limH + 0.05 || Math.abs(Number(dv) || 0) > limV + 0.05, inp: React.CSSProperties = { width: 90, padding: '3px 6px', fontSize: 13 }, de = deCirc ? 'circular' : 'rectangular', mismo = (sal === 'circ') === deCirc;
  const desp: [number, number] | undefined = (Number(dh) || 0) || (Number(dv) || 0) ? [Number(dh) || 0, Number(dv) || 0] : undefined, acepta = () => { if (ok) onOk(sal === 'rect' ? { a: Number(a), h: Number(h), l: Number(lg), exc: desp ? undefined : exc, desp } : { d: Number(d), l: Number(lg), exc: desp ? undefined : exc, desp }); };
  return <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} data-testid="dlg-trans3d" onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'Enter') acepta(); e.stopPropagation(); }}>
    <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 6, padding: '14px 16px', width: 400, boxShadow: '0 8px 30px rgba(0,0,0,.4)', pointerEvents: 'auto' }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Transición {de} → {sal === 'rect' ? 'rectangular' : 'circular'}{mismo ? ' (cambio de sección)' : ''} · tramo {codigo}</div>
      <div style={{ fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>Sección de salida:{sal === 'rect' ? <><input inputMode="decimal" data-testid="trans-a" autoFocus style={inp} value={a} onChange={e => setA(e.target.value)} onFocus={e => e.currentTarget.select()} />×<input inputMode="decimal" data-testid="trans-h" style={inp} value={h} onChange={e => setH(e.target.value)} onFocus={e => e.currentTarget.select()} />mm (ancho × alto)</> : <>Ø{espiro && deCirc ? <SelEsp tid="trans-d" valor={d} onCambia={setD} aislado={espiroAis} /> : <input inputMode="decimal" data-testid="trans-d" autoFocus style={inp} value={d} onChange={e => setD(e.target.value)} onFocus={e => e.currentTarget.select()} />}mm</>}</div>
      <div style={{ fontSize: 13, display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>Ejes:{([[undefined, 'Concéntrica'], ['arriba', 'Excéntrica, alineada arriba'], ['abajo', 'Excéntrica, alineada abajo'], ['babor', 'Excéntrica, alineada a babor'], ['estribor', 'Excéntrica, alineada a estribor']] as const).map(([k, t]) => <Button key={t} size="small" data-testid={`trans-exc-${k ?? 'conc'}`} appearance={exc === k ? 'primary' : 'secondary'} onClick={() => { setExc(k); setDh('0'); setDv('0'); }}>{t}</Button>)}</div>
      <div style={{ fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>Desplazamiento libre del eje:<label>horizontal (+ babor) <input inputMode="decimal" data-testid="trans-dh" style={{ ...inp, width: 70 }} value={dh} onChange={e => { setDh(e.target.value); setExc(undefined); }} onFocus={e => e.currentTarget.select()} /></label><label>vertical (+ arriba) <input inputMode="decimal" data-testid="trans-dv" style={{ ...inp, width: 70 }} value={dv} onChange={e => { setDv(e.target.value); setExc(undefined); }} onFocus={e => e.currentTarget.select()} /></label>mm</div>
      {pasaLim && <div data-testid="trans-lim" style={{ fontSize: 12, color: '#b45309', marginBottom: 8 }}>Desplazamiento mayor que el de «cara a ras» (horizontal {Math.round(limH * 10) / 10} · vertical {Math.round(limV * 10) / 10} mm): el eje de salida se saldrá del contorno del tramo anterior.</div>}
      {igual && <div data-testid="trans-igual" style={{ fontSize: 12, color: '#b91c1c', marginBottom: 8 }}>La sección de salida es igual a la del tramo: cambia las medidas para que haya transición.</div>}
      <div style={{ fontSize: 13, marginBottom: 12 }}>Longitud: <input inputMode="decimal" data-testid="trans-l" style={inp} value={lg} onChange={e => setLg(e.target.value)} /> mm (por defecto según el cambio de medidas, mínimo 200)</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}><Button data-testid="trans-ok" appearance="primary" disabled={!ok} onClick={acepta} icon={<Ico3d id="insertar" size={16} />}>Insertar</Button><Button onClick={onClose} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button></div>
    </div></div>;
}

/** Ventana «Dividir este elemento recto»: acción (dividir o unir), deslizador y distancias a ambos lados; por defecto, el punto medio. */
function PartirDialog({ minP = 100, long, dIni, codigo, izq, der, onDividir, onUnir, onPunto, onClose }: { minP?: number; long: number; dIni?: number; codigo: string; /** motivo por el que no se puede unir por la izquierda / derecha (null = se puede) */ izq: string | null; der: string | null; onDividir: (d: number) => void; onUnir: (lado: 'izq' | 'der') => void; onPunto: () => void; onClose: () => void }) {
  const f2 = (x: number) => String(Math.round(x * 100) / 100), [acc, setAcc] = useState<'dividir' | 'unir'>('dividir'), [lado, setLado] = useState<'izq' | 'der'>(izq === null ? 'izq' : 'der');
  const [a, setA] = useState(f2(dIni ?? long / 2)), [b, setB] = useState(f2(long - (dIni ?? long / 2))), da = num(a), okD = Number.isFinite(da) && da >= minP && long - da >= minP;
  const puedeUnir = izq === null || der === null, ladoOk = lado === 'izq' ? izq === null : der === null, rad: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, margin: '5px 0', fontSize: 13 }, grupo: React.CSSProperties = { border: '1px solid #bbb', borderRadius: 4, padding: '4px 10px 8px', position: 'relative', flex: 1 }, tit: React.CSSProperties = { position: 'absolute', top: -9, left: 8, background: 'Canvas', padding: '0 4px', fontSize: 12 };
  const ponA = (t: string) => { setA(t); const n = num(t); if (Number.isFinite(n)) setB(f2(long - n)); }, ponB = (t: string) => { setB(t); const n = num(t); if (Number.isFinite(n)) setA(f2(long - n)); };
  const acepta = () => { if (acc === 'dividir') { if (okD) onDividir(Math.round(da * 100) / 100); } else if (ladoOk) onUnir(lado); };
  return <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} data-testid="dlg-partir3d" onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') acepta(); }}>
    <div style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 6, padding: '14px 16px', width: 520, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>Tramo {codigo}: dividir o unir</Subtitle2>
      <div style={{ display: 'flex', gap: 14, margin: '14px 0 12px' }}>
        <div style={grupo}><span style={tit}>Acción</span>
          <label style={{ ...rad, opacity: puedeUnir ? 1 : 0.5 }} title={puedeUnir ? '' : `${izq}; ${der}`}><input type="radio" name="pa" data-testid="partir-acc-unir" disabled={!puedeUnir} checked={acc === 'unir'} onChange={() => { setAcc('unir'); setLado(izq === null ? 'izq' : 'der'); }} />Unir al siguiente elemento recto</label>
          <label style={rad}><input type="radio" name="pa" data-testid="partir-acc-dividir" checked={acc === 'dividir'} onChange={() => setAcc('dividir')} />Dividir este elemento recto</label></div>
        <div style={{ ...grupo, flex: '0 0 190px', opacity: acc === 'unir' ? 1 : 0.5 }}><span style={tit}>Unir a</span>
          <label style={{ ...rad, opacity: izq === null ? 1 : 0.5 }} title={izq ?? ''}><input type="radio" name="pl" data-testid="partir-lado-izq" disabled={acc !== 'unir' || izq !== null} checked={lado === 'izq'} onChange={() => setLado('izq')} />Elemento recto izquierdo</label>
          <label style={{ ...rad, opacity: der === null ? 1 : 0.5 }} title={der ?? ''}><input type="radio" name="pl" data-testid="partir-lado-der" disabled={acc !== 'unir' || der !== null} checked={lado === 'der'} onChange={() => setLado('der')} />Elemento recto derecho</label></div>
      </div>
      <div style={{ ...grupo, flex: 'none', opacity: acc === 'dividir' ? 1 : 0.5, padding: '12px 10px 10px' }}><span style={tit}>Separar</span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>Longitud del elemento recto:<span data-testid="partir-long" style={{ border: '1px solid #999', padding: '2px 10px', minWidth: 130, textAlign: 'right', background: 'rgba(128,128,128,.12)' }}>{(Math.round(long * 100) / 100).toFixed(2)}</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '10px 0' }}>
          <Button size="small" data-testid="partir-punto3d" disabled={acc !== 'dividir'} onClick={onPunto} title="Cierra la ventana y te deja elegir el punto de corte con un clic sobre el tramo" icon={<Ico3d id="punto3d" size={16} />}>Punto3D</Button>
          <input type="range" data-testid="partir-slider" disabled={acc !== 'dividir'} min={50} max={Math.max(51, long - 50)} step={1} value={Number.isFinite(da) ? Math.min(Math.max(50, da), Math.max(51, long - 50)) : 50} onChange={e => ponA(e.target.value)} style={{ flex: 1 }} /></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>Distancias:
          <input inputMode="decimal" data-testid="partir-a" disabled={acc !== 'dividir'} style={{ width: 110, padding: '3px 6px', fontSize: 13 }} value={a} onChange={e => ponA(e.target.value)} onFocus={e => e.currentTarget.select()} />mm
          <input inputMode="decimal" data-testid="partir-b" disabled={acc !== 'dividir'} style={{ width: 110, padding: '3px 6px', fontSize: 13 }} value={b} onChange={e => ponB(e.target.value)} onFocus={e => e.currentTarget.select()} />mm</div>
        {acc === 'dividir' && !okD && <div style={{ fontSize: 12, color: '#c62828', marginTop: 6 }}>Cada parte debe medir al menos {minP} mm.</div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 14 }}><Button data-testid="partir-ok" appearance="primary" disabled={acc === 'dividir' ? !okD : !ladoOk} onClick={acepta} icon={<Ico3d id="ok" size={16} />}>Aceptar</Button><Button onClick={onClose} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button></div>
    </div>
  </div>;
}

/** Mover el tramo (con todo lo que cuelga de él) a otro punto del árbol; el 3D lo recoloca solo, porque un tramo nace donde acaba su padre. */
function MoverDialog({ r, todos, onMover, onClose }: { r: DuctRow; todos: DuctRow[]; onMover: (destino: string | null, modo: ModoMover) => void; onClose: () => void }) {
  const prohibidos = new Set([r.uid, ...descendientes(todos, r.uid)]), cand = todos.filter(x => !prohibidos.has(x.uid));
  const [dest, setDest] = useState(cand[0]?.uid ?? ''), [modo, setModo] = useState<ModoMover>(cand.length ? 'dentro' : 'principal');
  const MODOS: [ModoMover, string][] = [['dentro', 'Como ramal de…'], ['continuacion', 'Como continuación de…'], ['antes', 'Justo antes de…'], ['despues', 'Justo después de…'], ['principal', 'Como línea principal']];
  return <div data-testid="dlg-mover3d" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: '100px 24px' }} onClick={onClose} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div onClick={e => e.stopPropagation()} style={{ background: 'Canvas', color: 'CanvasText', borderRadius: 10, padding: 16, width: 400, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>Mover tramo {r.codigo} {r.linea}</Subtitle2>
      <div style={{ display: 'grid', gap: 4, margin: '10px 0' }}>{MODOS.map(([m, t]) => <label key={m} style={{ fontSize: 13 }}><input type="radio" name="mv3" data-testid={`mv3-${m}`} checked={modo === m} disabled={m !== 'principal' && !cand.length} onChange={() => setModo(m)} /> {t}</label>)}</div>
      {modo !== 'principal' && <label style={{ fontSize: 13 }}>Tramo destino <select data-testid="mv3-dest" value={dest} onChange={e => setDest(e.target.value)} style={{ fontSize: 13 }}>{cand.map(x => <option key={x.uid} value={x.uid}>{x.codigo} {x.linea}</option>)}</select></label>}
      <Text size={200} style={{ display: 'block', marginTop: 8, color: '#666' }}>Se mueve con todos sus ramales y continuaciones; los códigos solo se renombran si hace falta.</Text>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}><Button onClick={onClose} icon={<Ico3d id="cancel" size={16} />}>Cancelar</Button><Button appearance="primary" data-testid="mv3-ok" onClick={() => onMover(modo === 'principal' ? null : dest, modo)} icon={<Ico3d id="ok" size={16} />}>Mover</Button></div>
    </div>
  </div>;
}
