import { tr } from '../i18n';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TabList, Tab, Card, Field, Input, Dropdown, Option, Button, Title3, Subtitle2, Text, MessageBar, MessageBarBody, Divider } from '@fluentui/react-components';
import { ColDef } from 'ag-grid-community';
import { ToolbarButton } from '@fluentui/react-components';
import { Flowchart24Regular, ArrowSync24Regular, ArrowDownload24Regular, Save24Regular, FolderOpen24Regular } from '@fluentui/react-icons';
import { exportDuctosExcel } from '../io/exportLazy';
import { EsquemaConductos } from './EsquemaConductos';
import { EnlacesComp } from './EnlacesComp';
import { catalogoTerminales, concordancia, cuelloDe } from '../engine/terminales';
import { saveSesionConductos, saveToFile, openFromFile, revisarImportacion } from '../io/file';
import { useStore, useSave } from '../store';
import { useNav } from '../nav';
import { avisosComponentes, lineaDesdeDuctos } from '../engine/componentesLinea';
import { SECCIONES } from './seccionesM6';
import { avisosElemento } from '../engine/cumplimiento';
import { DataGrid, calcCol, numCol, COLORS, parseNum, fmt, paint } from './DataGrid';
import { Ductos3dPanel } from './Ductos3dPanel';
import { layout3d, DIRS, dirPorDefecto, nombreDir } from '../engine/ductos3d';
import type { Dir3 } from '../engine/types';
import { moverRama, ModoMover, esContenedor, dhDeLinea, calcDuct, VelState, nivelesDuctos, descendientes, ordenArbol, nuevaLinea, codigoContinuacion, esCirc } from '../engine/ducts';
import { calcGrille } from '../engine/grilles';
import { ESPIRO_DIAMETROS } from '../engine/components';
import { calcLosses } from '../engine/losses';
import { ELEMENT_TYPES, Shape, DuctRow, ESTADOS_LINEA } from '../engine/types';
import { DUCT_TYPE_TABLE, defaultLocales } from '../engine/defaults';
import type { ImportResult } from '../io/importExcel';
import { importDucts, importDuctosExportados, importGrilles, importLosses, readWorkbook } from '../io/importExcel';
import { sizeDuct, Method } from '../engine/sizing';
import { incumplimientos } from '../engine/incumplimientos';
import { duplicarRama, coloresArbol, celdasAParches, filtrarDuctos, FILTRO_VACIO, hayFiltro, FiltroDuctos } from '../engine/ductosOps';
import { BarraFiltros, DialogoLote, DialogoRedim, DialogoComponentes } from './m2_ops';

const stateColor = (s: VelState) => (s === 'low' ? COLORS.green : s === 'equal' ? COLORS.green : s === 'high' ? COLORS.red : undefined);
const boolCol = (field: string, h: string): ColDef => ({ field, headerName: h, width: 95, editable: true, cellDataType: 'boolean' });
const selCol = (field: string, h: string, values: any[], width = 120): ColDef => ({ field, headerName: h, width, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values } });

/** ØDh calculado con indicador a la derecha: ✔ verde si cumple; flecha roja hacia abajo si es menor (doble si falta ≥ 15 %). */
/** Aviso de compatibilidad del accesorio con la forma y el Ø de la fila; el botón abre la ficha del módulo 6. */
function AvisoCompat(p: any) {
  const ir = useNav(x => x.setModule); const r = p.data; if (!r) return null;
  const av = avisosElemento(r.accesorio ?? '', r.tipo, r.diam);
  if (!av.length) return null;
  return <button data-testid="aviso-compat" title={av.map(a => a.mensaje).join('\n') + '\nClic: abre la ficha ' + av[0].ficha} onClick={() => ir(av[0].ficha)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#b45309', fontWeight: 700 }}>⚠ ficha {av[0].ficha}</button>;
}
function IndicadorDh(p: any) {
  const c = p.data?._c; const dh = p.data?.dhDiagrama; const circ: React.CSSProperties = { position: 'absolute', right: 3, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, borderRadius: 8, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, lineHeight: 1 };
  let ico: React.ReactNode = null;
  if (c?.dhOk === true) ico = <span title="Cumple: ØDh calculado ≥ diagrama" style={{ ...circ, color: '#16a34a' }}>✔</span>;
  else if (c?.dhOk === false) { const falta = dh > 0 ? (dh - c.dEq) / dh : 0; ico = <span title={`Por debajo del diagrama (${(falta * 100).toFixed(0)} % menos)`} style={{ ...circ, color: '#dc2626', width: falta >= 0.15 ? 20 : 16 }}>{falta >= 0.15 ? '↓↓' : '↓'}</span>; }
  return <div style={{ position: 'relative', width: '100%', textAlign: 'center' }}>{p.valueFormatted ?? p.value}{ico}</div>;
}

/** Relación de aspecto máxima (lado mayor / lado menor) de un conducto rectangular. */
const MAX_ASPECTO = 3.5;

/** Anchos de columna (px) de la tabla de Conductos. */
const ANCHOS: Record<string, number> = { id: 36, bloque: 56, sistema: 56, Nivel: 46, codigo: 50, linea: 120, forma: 96, dhDiagrama: 92, velTeorica: 92, eCaudal: 92, fAlto: 66, fAncho: 66, fDiam: 70, 'V calculada en ducto (m/s)': 88, 'ØDh calculado (mm)': 100 };
/** Ancho mínimo (px) al ajustar la tabla a la ventana; Nº línea nunca se estrecha para que se lea completo. */
const MIN_ANCHO: Record<string, number> = { id: 26, bloque: 28, sistema: 28, Nivel: 24, codigo: 28, linea: 120, forma: 36, dhDiagrama: 40, velTeorica: 40, eCaudal: 40, fAlto: 32, fAncho: 32, fDiam: 32, estado: 44, comentario: 44, Terminal: 44, 'V calculada en ducto (m/s)': 40, 'ØDh calculado (mm)': 42 };

/* ---------------- Conductos ---------------- */
export function Ducts({ modo3d = false }: { modo3d?: boolean } = {}) {
  const { project: p, selected, setSelected, update, add, remove, replaceRows, setProject, patchMany } = useStore();
  const [filtro, setFiltro] = useState<FiltroDuctos>(FILTRO_VACIO); const [multi, setMulti] = useState<string[]>([]); const [lote, setLote] = useState(false); const [comp, setComp] = useState(false); const [redim, setRedim] = useState(false); const [apiS, setApiS] = useState<any>(null);
  const conAviso = useMemo(() => new Set(incumplimientos(p).filter(i => i.modulo === 'ductos').map(i => i.uid)), [p]);
  const pasan = useMemo(() => (hayFiltro(filtro) ? filtrarDuctos(p.ducts, filtro, conAviso) : null), [p.ducts, filtro, conAviso]);
  const d = p.design; const [msg, setMsg] = useState(''); const [imp, setImp] = useState<ImportResult<any> | null>(null); const gridApi = useRef<any>(null); const [esq, setEsq] = useState(false);
  const niveles = useMemo(() => nivelesDuctos(p.ducts), [p.ducts]);
  const cat = useMemo(() => catalogoTerminales(p.grilles), [p.grilles]);
  const rows = useMemo(() => p.ducts.map(r => { const ct = cuelloDe(r, cat); return { ...r, _c: calcDuct(r, d), _n: niveles.get(r.uid) ?? 1, _t: ct ? { nombre: ct.op.nombre, con: concordancia(r, ct.cuello, !!ct.op.comercial) } : null }; }), [p.ducts, d, niveles, cat]);
  const hijosRef = useRef<Set<string>>(new Set());
  const cols: ColDef[] = useMemo(() => ([
    { field: 'id', headerName: 'ID', width: 48, minWidth: 40, pinned: 'left', editable: false },
    { field: 'bloque', headerName: 'Bloque', width: 68, minWidth: 45, editable: true },
    numCol('sistema', 'Sistema', { d: 0, width: 78, minWidth: 60 }),
    { headerName: 'Nivel', width: 58, minWidth: 50, editable: false, type: 'numericColumn', valueGetter: x => x.data?._n, headerClass: 'calc-header', headerTooltip: '1 = principal; 2 = sale del 1; 3 = sale del 2… (según el árbol)' },
    { field: 'codigo', headerName: 'Ref.', width: 55, minWidth: 45, editable: false, headerTooltip: 'Posición en el árbol (1, 2A, 2B, 3A…); no editable' },
    { field: 'linea', headerName: 'Nº línea', width: 110, minWidth: 60, editable: true, headerTooltip: 'Denotación de la línea según diagrama (p. ej. 400ACON5564)' },
    selCol('forma', 'Tipo conducto', ['Circular', 'Circular-espiro', 'Rectangular', 'Oval'], 140),
    numCol('dhDiagrama', 'ØDh diagrama (mm)', { d: 1, width: 110, editable: (x: any) => dhDeLinea(x.data?.linea) == null, headerTooltip: 'Automático: cifras iniciales del Nº de línea (400ACON5564 → 400). Solo se edita a mano si el Nº de línea no empieza por cifras' }),
    { ...numCol('velTeorica', 'V teórica diagrama (m/s)', { d: 2, width: 120 }), valueGetter: x => x.data?.velTeorica ?? x.data?._c.velTeor, headerTooltip: 'Según diagrama; si se deja sin tocar, la de los datos de diseño' },
    numCol('eCaudal', 'Q diagrama (m³/h)', { d: 1, width: 125, editable: (x: any) => !hijosRef.current.has(x.data?.uid), headerTooltip: 'Los tramos con ramales o continuaciones suman automáticamente el caudal de los suyos' }),
    numCol('fAlto', 'Alto conducto (mm)', { d: 0, width: 82, minWidth: 60, editable: (x: any) => !esCirc(x.data) }), numCol('fAncho', 'Ancho conducto (mm)', { d: 0, width: 82, minWidth: 60, editable: (x: any) => !esCirc(x.data) }),
    numCol('fDiam', 'Diámetro conducto (mm)', { d: 0, width: 88, minWidth: 60, editable: (x: any) => esCirc(x.data), headerTooltip: 'Solo conductos circulares y circular-espiro. En circular-espiro se elige de la lista (tabla 4A-2, sin aislamiento)', cellEditorSelector: (x: any) => x.data?.forma === 'Circular-espiro' ? { component: 'agSelectCellEditor', params: { values: ESPIRO_DIAMETROS } } : undefined }),
    { field: 'estado', headerName: 'Estado', width: 105, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values: ESTADOS_LINEA.map(e => e[1]) }, valueGetter: (x: any) => ESTADOS_LINEA.find(e => e[0] === (x.data?.estado ?? 'pendiente'))![1], headerTooltip: 'Estado de la línea frente al cliente: pendiente / enviado / aprobado. Los cambios quedan en el historial de la línea (Editar).' },
    { field: 'comentario', headerName: 'Comentario', width: 160, editable: true },
    calcCol('V calculada en ducto (m/s)', x => x._c.velForan, { width: 110, cellStyle: x => paint(x.data._c.state === 'high' && x.data._c.dhOk === true ? COLORS.blue : stateColor(x.data._c.state)), headerTooltip: 'Verde: cumple · Rojo: no cumple · Azul: de acuerdo a Cliente (velocidad alta pero ØDh del diagrama cumplido)' }),
    calcCol('ØDh calculado (mm)', x => x._c.dEq, { d: 1, width: 125, cellRenderer: IndicadorDh, cellStyle: x => paint(x.data._c.dhOk == null ? undefined : x.data._c.dhOk ? COLORS.green : COLORS.red), headerTooltip: 'Rectangular: 1,3·(A·B)^0,625/(A+B)^0,25; circular: su diámetro. Verde si ≥ Ø del diagrama, rojo si es menor' }),
    ...(modo3d ? [
      selCol('dir', 'Sentido 3D', DIRS.map(x => x.d), 90), numCol('longitud', 'Longitud (mm)', { d: 0, width: 100 }),
      numCol('x0', 'X0 (mm)', { d: 0, width: 85, editable: (x: any) => !x.data?.padre && !x.data?.continuaDe, headerTooltip: 'Origen de la línea principal (proa +X). Al cambiarlo se mueve toda la línea' }),
      numCol('y0', 'Y0 (mm)', { d: 0, width: 85, editable: (x: any) => !x.data?.padre && !x.data?.continuaDe, headerTooltip: 'Origen de la línea principal (estribor +Y)' }),
      numCol('z0', 'Z0 (mm)', { d: 0, width: 85, editable: (x: any) => !x.data?.padre && !x.data?.continuaDe, headerTooltip: 'Origen de la línea principal (arriba +Z)' }),
    ] as ColDef[] : []),
  ] as ColDef[]).map((c: ColDef) => ({ ...c, ...(ANCHOS[(c.field ?? c.headerName) as string] ? { width: ANCHOS[(c.field ?? c.headerName) as string] } : {}), ...(MIN_ANCHO[(c.field ?? c.headerName) as string] ? { minWidth: MIN_ANCHO[(c.field ?? c.headerName) as string] } : {}), ...(c.field === 'linea' ? { suppressSizeToFit: true } : {}), type: undefined, headerClass: [...[c.headerClass ?? []].flat(), 'ag-center-header'], cellStyle: (x: any) => ({ ...(typeof c.cellStyle === 'function' ? (c.cellStyle as any)(x) : c.cellStyle), textAlign: 'center', justifyContent: 'center', ...(typeof c.editable === 'function' && !(c.editable as any)(x) ? { background: 'rgba(128,128,128,.18)' } : {}) }) } as ColDef)), [modo3d]);
  const sel = p.ducts.find(r => r.uid === selected.ducts);
  /** Crea una fila (vía store) y le aplica un patch; la fila nueva es la que antes no existía. */
  const [foco, setFoco] = useState<string | null>(null);
  useEffect(() => { if (foco) { const el = document.getElementById('ln-' + foco) as HTMLInputElement | null; if (el) { el.focus(); el.select(); setFoco(null); } } }, [foco, p.ducts]);
  const [cola3d, setCola3d] = useState<string[]>([]); const [ajuste3d, setAjuste3d] = useState(0); const [frac3d, setFrac3d] = useState(0.45);
  const crear = (at: { uid: string; where: 'above' | 'below' } | null, patch: Partial<DuctRow>) => {
    const antes = new Set(useStore.getState().project.ducts.map(r => r.uid)); add('ducts', at);
    const nueva = useStore.getState().project.ducts.find(r => !antes.has(r.uid)); if (nueva) { update('ducts', nueva.uid, patch); setSelected('ducts', nueva.uid); if (modo3d) setCola3d(c => [...c, nueva.uid]); else setFoco(nueva.uid); }
  };
  const heredar = (b?: DuctRow) => (b ? { bloque: b.bloque, sistema: b.sistema, equipo: b.equipo, forma: b.forma, tipo: b.tipo } : {});
  // Una continuación es la misma línea en otra zona: además hereda velocidad teórica, ØDh del diagrama, plenum, elemento y marcas.
  const heredarCont = (b: DuctRow) => ({ ...heredar(b), velTeorica: b.velTeorica ?? null, dhDiagrama: b.dhDiagrama ?? null, plenum: b.plenum, elemento: b.elemento, funcional: b.funcional, detalle: b.detalle, soportado: b.soportado });
  const ramal = (base: DuctRow | undefined = sel, nombre = '', q: number | null = null) => { if (!base) return; const nv = (niveles.get(base.uid) ?? 1) + 1; const ds = descendientes(p.ducts, base.uid); const ult = ds.length ? p.ducts.filter(r => ds.includes(r.uid)).pop()! : base; crear({ uid: ult.uid, where: 'below' }, { padre: base.uid, linea: nombre, codigo: nuevaLinea(p.ducts, nv), eCaudal: q, ...heredar(base) }); };
  // La continuación (2B → 2BC) se coloca justo debajo de su tramo, no al final de la tabla ni tras sus ramales.
  const continuacion = (base: DuctRow | undefined = sel) => { if (!base) return; crear({ uid: base.uid, where: 'below' }, { padre: base.padre ?? null, continuaDe: base.uid, linea: base.linea ?? '', codigo: codigoContinuacion(p.ducts, base.codigo || String(niveles.get(base.uid) ?? 1)), eCaudal: base.eCaudal ?? null, ...heredarCont(base) }); };
  /** Bifurcación: continuación del tramo (3B → 3BC, con sus propias medidas) y dos ramales que cuelgan de ella y reparten su caudal a partes iguales. */
  /** Trifurcación: del tramo salen dos ramales distintos y una tercera salida que es su continuación (3B → 3BC); el caudal se reparte a tercios y el tramo suma las tres salidas. */
  const trifurcar = (base: DuctRow | undefined = sel) => {
    if (!base) return; const q = base.eCaudal ?? null, red = (x: number) => Math.round(x * 100) / 100, t = q != null ? red(q / 3) : null;
    const antes = new Set(useStore.getState().project.ducts.map(r => r.uid)); continuacion(base);
    const c = useStore.getState().project.ducts.find(r => !antes.has(r.uid)); // la continuación lleva el resto, de modo que las tres salidas suman exactamente el caudal del tramo
    if (c && q != null) update('ducts', c.uid, { eCaudal: red(q - 2 * (t as number)) });
    for (let k = 0; k < 2; k++) {
      const P = useStore.getState().project.ducts; const b = P.find(r => r.uid === base.uid)!; const nv = (nivelesDuctos(P).get(b.uid) ?? 1) + 1; const ds = descendientes(P, b.uid);
      const ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : b;
      crear({ uid: ult.uid, where: 'below' }, { padre: b.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: t, ...heredar(b) });
    }
  };
  const bifurcar = (base: DuctRow | undefined = sel) => {
    if (!base) return; const q = base.eCaudal ?? null; const antes = new Set(useStore.getState().project.ducts.map(r => r.uid));
    continuacion(base);
    const cont = useStore.getState().project.ducts.find(r => !antes.has(r.uid)); if (!cont) return;
    update('ducts', cont.uid, { bifurca: true });
    for (let k = 0; k < 2; k++) {
      const P = useStore.getState().project.ducts; const nv = (nivelesDuctos(P).get(cont.uid) ?? 1) + 1; const ds = descendientes(P, cont.uid);
      const ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : P.find(r => r.uid === cont.uid)!;
      crear({ uid: ult.uid, where: 'below' }, { padre: cont.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: q != null ? Math.round(q / 2 * 100) / 100 : null, ...heredar(cont) });
    }
  };
  /** Cambia el caudal de una línea. Los tramos con ramales o continuaciones suman automáticamente el caudal de los suyos (ver normalizarDuctos), de modo que al cambiar uno el total sube por todos sus ancestros. */
  const setCaudal = (id: string, v: number | null) => { update('ducts', id, { eCaudal: v }); };
  /** Arrastrar y soltar en el árbol: mueve un tramo con todo lo que cuelga de él y recodifica los Nº de posición según el nuevo nivel. */
  const [arr, setArr] = useState<string | null>(null); const [dz, setDz] = useState<{ uid: string; zona: 'antes' | 'dentro' | 'despues' } | null>(null);
  const mover = (id: string, destino: string | null, modo: ModoMover) => {
    const P = useStore.getState().project.ducts; const r = moverRama(P, id, destino, modo); if (!r) return false;
    const o = P.find(x => x.uid === id)!, d = destino ? P.find(x => x.uid === destino) : undefined;
    const aviso = d && (modo === 'dentro' || modo === 'continuacion') && !P.some(x => (x.padre === d.uid || x.continuaDe === d.uid)) && d.eCaudal != null ? ` · el caudal de ${d.codigo} pasa a ser la suma de sus ramales` : '';
    useStore.getState().replaceRows('ducts', r.rows); setSelected('ducts', id);
    if (d && (modo === 'dentro' || modo === 'continuacion') && cerr.has(d.uid)) { const n = new Set(cerr); n.delete(d.uid); guardaCerr(n); }
    const rn = r.renombres.filter(x => x.de !== x.a);
    setMsg(`Rama ${o.codigo} movida ${modo === 'principal' ? 'a línea principal' : modo === 'dentro' ? `como ramal de ${d!.codigo}` : modo === 'continuacion' ? `como continuación de ${d!.codigo}` : `junto a ${d!.codigo}`}${rn.length ? ` · renombrados: ${rn.slice(0, 8).map(x => `${x.de || '—'}→${x.a}`).join(', ')}${rn.length > 8 ? ` y ${rn.length - 8} más` : ''}` : ' · sin renombrar'}${aviso} (Ctrl+Z deshace)`);
    requestAnimationFrame(() => (document.querySelector(`[data-uid="${id}"]`) as HTMLElement | null)?.focus({ preventScroll: true }));
    return true;
  };
  /** Teclado sobre el árbol: Alt+↑/↓ sube o baja entre hermanos; Alt+← lo saca un nivel; Alt+→ lo mete como ramal del hermano anterior. */
  const teclaArbol = (e: React.KeyboardEvent, r: DuctRow) => {
    if (!e.altKey || e.target !== e.currentTarget || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault();
    const sib = orden.filter(x => !x.continuaDe && (x.padre ?? null) === (r.padre ?? null)); const i = sib.findIndex(x => x.uid === r.uid);
    if (r.continuaDe) { setMsg('Una continuación no se reordena con el teclado: arrástrala o usa «Sale de» en Modificar.'); return; }
    if (e.key === 'ArrowUp' && i > 0) mover(r.uid, sib[i - 1].uid, 'antes');
    else if (e.key === 'ArrowDown' && i >= 0 && i < sib.length - 1) mover(r.uid, sib[i + 1].uid, 'despues');
    else if (e.key === 'ArrowLeft' && r.padre) mover(r.uid, r.padre, 'despues');
    else if (e.key === 'ArrowRight' && i > 0) mover(r.uid, sib[i - 1].uid, 'dentro');
  };
  const insertar = (id: string, w: 'above' | 'below') => { const b = p.ducts.find(r => r.uid === id); crear({ uid: id, where: w }, { padre: b?.padre ?? null, codigo: nuevaLinea(p.ducts, b ? niveles.get(b.uid) ?? 1 : 1), ...heredar(b) }); };
  const [mn, setMn] = useState<{ r: DuctRow; x: number; y: number } | null>(null);
  const principal = (nombre = '', q: number | null = null) => crear(null, { padre: null, linea: nombre, codigo: nuevaLinea(p.ducts, 1), eCaudal: q, ...heredar(p.ducts[p.ducts.length - 1]) });
  // Si se salta a una línea que el filtro oculta (por ejemplo, desde el informe de incumplimientos), se quita el filtro.
  useEffect(() => { const u = selected.ducts; if (u && pasan && !pasan.has(u)) setFiltro(FILTRO_VACIO); }, [selected.ducts]); // eslint-disable-line react-hooks/exhaustive-deps
  const duplicar = () => { if (!sel) return; const r = duplicarRama(p.ducts, sel.uid); if (!r.nuevaRaiz) return; replaceRows('ducts', r.rows); setSelected('ducts', r.nuevaRaiz); setMsg(`Rama duplicada · líneas nuevas: ${r.copiadas} · nombres con sufijo «-n»`); };
  const quitar = (id: string) => {
    const r = p.ducts.find(x => x.uid === id); if (!r) return; const ds = descendientes(p.ducts, id);
    if (ds.length && !confirm(tr(`Se eliminará la línea ${r.codigo || r.id} ${r.linea ?? ''} y sus ${ds.length} ramales dependientes. ¿Continuar?`))) return;
    [...ds, id].forEach(u => remove('ducts', u)); setSelected('ducts', null);
  };
  const [dlg, setDlg] = useState<{ uid: string; modo: 'editar' | 'modificar' } | null>(null);
  const cambiar = (id: string, f: string, v: any) => {
    if (f === 'forma') { update('ducts', id, v === 'Circular' || v === 'Circular-espiro' ? { forma: v, fAlto: null, fAncho: null } : { forma: v, fDiam: null }); return; }
    if (f === 'eCaudal') { setCaudal(id, v === '' || v == null ? null : Number(v)); return; }
    if (f === 'estado') { update('ducts', id, { estado: ESTADOS_LINEA.find(e => e[1] === v || e[0] === v)?.[0] ?? 'pendiente' }); return; }
    update('ducts', id, { [f]: f === 'tipo' ? Number(v) : v });
  };
  // Pegar desde Excel (Ctrl+V) y rellenar hacia abajo (Ctrl+D): un solo paso de «Deshacer». Las filas pegadas por debajo del final se crean como líneas principales.
  const aplicarCeldas = (cambios: { uid: string | null; fila: number; campo: string; valor: any }[], origen: 'pegar' | 'rellenar') => {
    const r = celdasAParches(useStore.getState().project.ducts, cambios);
    const parches: Record<string, Record<string, unknown>> = { ...r.parches } as any;
    r.nuevas.forEach(pt => {
      const ducts = useStore.getState().project.ducts; const antes = new Set(ducts.map(x => x.uid)); add('ducts', null);
      const st = useStore.getState().project.ducts; const nueva = st.find(x => !antes.has(x.uid)); if (!nueva) return;
      const ult = ducts[ducts.length - 1];
      parches[nueva.uid] = { padre: null, codigo: nuevaLinea(st, 1), ...heredar(ult), ...pt } as any;
    });
    if (Object.keys(parches).length) patchMany('ducts', parches);
    const nF = Object.keys(parches).length;
    setMsg(`${origen === 'pegar' ? 'Pegado' : 'Rellenado'} · celdas: ${r.aplicadas} · líneas: ${nF}${r.nuevas.length ? ` · nuevas: ${r.nuevas.length}` : ''}${r.omitidas ? ` · omitidas (valor no válido): ${r.omitidas}` : ''}`);
  };
  const avisosAspecto = useMemo(() => p.ducts.filter(r => r.forma === 'Rectangular' && (r.fAlto ?? 0) > 0 && (r.fAncho ?? 0) > 0).map(r => ({ ref: r.codigo || String(r.id), linea: r.linea, alto: r.fAlto!, ancho: r.fAncho!, ratio: Math.max(r.fAlto!, r.fAncho!) / Math.min(r.fAlto!, r.fAncho!) })).filter(a => a.ratio > MAX_ASPECTO + 1e-9), [p.ducts]);
  const [cerr, setCerr] = useState<Set<string>>(() => { try { return new Set(JSON.parse(localStorage.getItem('hvac.arbolCerr') ?? '[]')); } catch { return new Set(); } });
  const guardaCerr = (n: Set<string>) => { setCerr(n); try { localStorage.setItem('hvac.arbolCerr', JSON.stringify([...n])); } catch { /* */ } };
  const conHijos = useMemo(() => new Set(p.ducts.flatMap(r => [r.padre, r.continuaDe]).filter((x): x is string => !!x)), [p.ducts]);
  hijosRef.current = conHijos;
  const ocultas = useMemo(() => { const o = new Set<string>(); cerr.forEach(u => { if (conHijos.has(u)) descendientes(p.ducts, u).forEach(d => o.add(d)); }); return o; }, [cerr, conHijos, p.ducts]);
  useEffect(() => { const u = selected.ducts; if (u && ocultas.has(u)) guardaCerr(new Set([...cerr].filter(c => !descendientes(p.ducts, c).includes(u)))); }, [selected.ducts, ocultas]); // eslint-disable-line
  const alternar = (u: string) => { const n = new Set(cerr); if (n.has(u)) n.delete(u); else n.add(u); guardaCerr(n); };
  const filasGrid = rows.filter(r => !ocultas.has(r.uid) && (!pasan || pasan.has(r.uid)));
  const colArb = useMemo(() => coloresArbol(p.ducts, d), [p.ducts, d]);
  const orden = ordenArbol(p.ducts).filter(r => !ocultas.has(r.uid) && (!pasan || pasan.has(r.uid)));
  const anchoMin = 322 + (Math.max(1, ...orden.map(r => niveles.get(r.uid) ?? 1)) - 1) * 8;
  const [anchoUsr, setAnchoUsr] = useState<number | null>(() => { try { const v = Number(localStorage.getItem('hvac.arbolW')); return v > 0 ? v : null; } catch { return null; } });
  const anchoArbol = anchoUsr ?? anchoMin;
  const arrastrar = (e: React.MouseEvent) => {
    e.preventDefault(); const x0 = e.clientX, w0 = anchoArbol; let w = w0;
    const mv = (ev: MouseEvent) => { w = Math.max(180, Math.min(900, w0 + ev.clientX - x0)); setAnchoUsr(w); };
    const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); document.body.style.cursor = ''; try { localStorage.setItem('hvac.arbolW', String(Math.round(w))); } catch { /* */ } };
    document.body.style.cursor = 'col-resize'; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  };
  /** Scroll sincronizado: al desplazar la tabla el árbol sigue a la misma fila, y al revés (con un bloqueo corto para evitar rebotes). */
  /** Alto de la pantalla de Ductos = lo que queda de ventana bajo su posición, para que el árbol y la tabla hagan siempre scroll propio. */
  const raiz = useRef<HTMLDivElement>(null); const [altoRaiz, setAltoRaiz] = useState<number | null>(null);
  useLayoutEffect(() => {
    const medir = () => { const r = raiz.current; if (!r) return; const top = r.getBoundingClientRect().top + window.scrollY; setAltoRaiz(Math.max(300, Math.floor(window.innerHeight - top - 32))); };
    medir(); const t = setTimeout(medir, 300); window.addEventListener('resize', medir);
    return () => { clearTimeout(t); window.removeEventListener('resize', medir); };
  }, []);
  const arbolRef = useRef<HTMLElement | null>(null); const bloqueo = useRef({ por: '', t: 0 });
  const libre = (por: string) => !(bloqueo.current.por === por && Date.now() - bloqueo.current.t < 160);
  const marcarScroll = (por: string) => { bloqueo.current = { por, t: Date.now() }; };
  const scrollArbol = () => {
    if (!libre('arbol')) return; const a = arbolRef.current, g = apiS; if (!a || !g) return;
    const filas = a.querySelectorAll<HTMLElement>('[data-uid]'); const top = a.scrollTop + 4 + (filas[0]?.offsetTop ?? 0) - 8;
    let uid = ''; for (const f of filas) { if (f.offsetTop >= top) { uid = f.dataset.uid!; break; } }
    const nodo = uid ? g.getRowNode(uid) : null; if (!nodo || nodo.rowIndex == null) return;
    marcarScroll('tabla'); g.ensureIndexVisible(Math.max(0, nodo.rowIndex), 'top');
  };
  useEffect(() => {
    const g = apiS; if (!g) return;
    const h = () => {
      if (!libre('tabla')) return; const a = arbolRef.current; if (!a) return;
      const i = g.getFirstDisplayedRowIndex(); const uid = i >= 0 ? g.getDisplayedRowAtIndex(i)?.data?.uid : null; if (!uid) return;
      const el = a.querySelector<HTMLElement>(`[data-uid="${uid}"]`); if (!el) return;
      const primera = a.querySelector<HTMLElement>('[data-uid]'); marcarScroll('arbol'); a.scrollTop = Math.max(0, el.offsetTop - (primera?.offsetTop ?? 0) + 0);
    };
    g.addEventListener('bodyScroll', h); return () => { try { g.removeEventListener('bodyScroll', h); } catch { /* */ } };
  }, [apiS]);
  const tramos3d = useMemo(() => (modo3d ? [...layout3d(p.ducts).values()] : []), [modo3d, p.ducts]);
  const etq3d = useMemo(() => new Map(p.ducts.map(r => [r.uid, r.codigo ?? ''])), [p.ducts]);
  const alto3d = modo3d && altoRaiz ? Math.round(altoRaiz * frac3d) : 0; const alto2 = altoRaiz != null ? altoRaiz - (alto3d ? alto3d + 6 : 0) : null;
  const flecha: React.CSSProperties = { cursor: 'pointer', padding: '3px 6px', borderRadius: 4, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
  return (<>
    <div ref={raiz} className="hvac-fino" style={{ height: alto2 ?? '100%', overflowY: 'auto', overflowX: 'hidden' }}>
    <style>{`.hvac-arbol{display:block !important}.hvac-arbol>*{flex-shrink:0 !important}.hvac-fino ::-webkit-scrollbar{width:7px;height:7px}.hvac-fino ::-webkit-scrollbar-thumb{background:#6b7280;border-radius:4px}.hvac-fino ::-webkit-scrollbar-track{background:#e5e7eb}.hvac-fino ::-webkit-scrollbar-corner{background:transparent}@supports not selector(::-webkit-scrollbar){.hvac-fino,.hvac-fino *{scrollbar-width:thin;scrollbar-color:#6b7280 #e5e7eb}}`}</style>
    <div style={{ display: 'flex', gap: 0, height: '100%', alignItems: 'flex-start' }}>
      <AvisosImport r={imp} onClose={() => setImp(null)} />
      <Card ref={arbolRef as any} className="hvac-arbol" onScroll={scrollArbol} style={{ width: anchoArbol, flex: `0 0 ${anchoArbol}px`, overflowX: 'auto', overflowY: 'scroll', padding: 8, maxHeight: '100%' }}>
        <Subtitle2>Árbol de conductos</Subtitle2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, margin: '6px 0' }}>
          <Button size="small" appearance="primary" onClick={() => principal()}>+ Principal</Button>
          <Button size="small" disabled={!sel} onClick={() => ramal()} title="Ramal de la línea seleccionada">+ Ramal</Button>
          <Button size="small" disabled={!sel} onClick={() => continuacion()} title="Continuación de la línea seleccionada (mismo nivel)">+ Contin.</Button>
          <Button size="small" disabled={!conHijos.size} title="Expandir o contraer todos los nodos con ramales" onClick={() => guardaCerr(cerr.size ? new Set() : new Set(conHijos))}>{cerr.size ? 'Expandir todo' : 'Contraer todo'}</Button>
          <Button size="small" disabled={!sel} onClick={() => bifurcar()} title="Bifurca la línea seleccionada: crea su continuación (3B → 3BC) y dos ramales que se reparten su caudal">+ Bifurcar</Button>
          <Button size="small" disabled={!sel} onClick={() => trifurcar()} title="Trifurca la línea seleccionada: dos ramales y su continuación (3B → 3BC) como tercera salida; el caudal se reparte a tercios">+ Trifurcar</Button>
        </div>
        {sel && <EnlacesComp r={sel} />}
        {!orden.length && <Text size={200}>Escribe el Nº de línea y el caudal y pulsa «+ Principal». Después selecciona una línea y añade sus ramales.</Text>}
        {orden.map(r => { const n = niveles.get(r.uid) ?? 1; const on = r.uid === selected.ducts; return (
          <div key={r.uid} data-uid={r.uid} onClick={() => setSelected('ducts', r.uid)} title={`Nivel ${n} · arrastra para mover este tramo (con sus ramales) a cualquier rama: arriba/abajo = hermano, centro = ramal, Mayús + centro = continuación · Alt+flechas con la fila seleccionada`} tabIndex={-1} onKeyDown={e => teclaArbol(e, r)}
            draggable onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', r.uid); setArr(r.uid); }} onDragEnd={() => { setArr(null); setDz(null); }}
            onDragOver={e => { if (!arr || arr === r.uid || descendientes(p.ducts, arr).includes(r.uid)) return; e.preventDefault(); const b = e.currentTarget.getBoundingClientRect(); const f = (e.clientY - b.top) / b.height; const zona = f < 0.25 ? 'antes' : f > 0.75 ? 'despues' : 'dentro'; if (dz?.uid !== r.uid || dz.zona !== zona) setDz({ uid: r.uid, zona }); }}
            onDrop={e => { e.preventDefault(); if (arr && dz) mover(arr, dz.uid, dz.zona === 'dentro' && e.shiftKey ? 'continuacion' : dz.zona === 'antes' ? 'antes' : dz.zona === 'despues' ? 'despues' : 'dentro'); setArr(null); setDz(null); }}
            style={{ ...flecha, opacity: arr === r.uid ? 0.4 : 1, boxShadow: dz?.uid === r.uid ? (dz.zona === 'antes' ? 'inset 0 2px 0 #0067c0' : dz.zona === 'despues' ? 'inset 0 -2px 0 #0067c0' : 'inset 0 0 0 2px #0067c0') : undefined, display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 6 + (n - 1) * 8, background: colArb.get(r.uid) ? FONDO_ARBOL[colArb.get(r.uid)!] : on ? 'var(--fill-ghost-selected, rgba(0,0,0,.1))' : undefined, borderLeft: colArb.get(r.uid) ? `4px solid ${BORDE_ARBOL[colArb.get(r.uid)!]}` : undefined, outline: on && colArb.get(r.uid) ? '2px solid var(--brand, #0067c0)' : undefined, outlineOffset: -2, fontWeight: on ? 600 : 400 }}>
            {n > 1 && <span>└</span>}
            {conHijos.has(r.uid)
              ? <span role="button" aria-label={cerr.has(r.uid) ? 'Expandir' : 'Contraer'} title={cerr.has(r.uid) ? 'Expandir ramales (también en la tabla)' : 'Contraer ramales (también en la tabla)'} onClick={e => { e.stopPropagation(); alternar(r.uid); }}
                style={{ width: 14, height: 14, lineHeight: '12px', textAlign: 'center', border: '1px solid #888', borderRadius: 2, fontSize: 12, cursor: 'pointer', flex: '0 0 auto', userSelect: 'none' }}>{cerr.has(r.uid) ? '+' : '−'}</span>
              : <span style={{ width: 14, flex: '0 0 auto' }} />}
            <b style={{ minWidth: 26 }}>{r.codigo || r.id}</b>{r.bifurca && <span title="Tramo de bifurcación: sus ramales deben sumar su caudal" style={{ color: '#0067c0' }}>⑂</span>}
            <input id={'ln-' + r.uid} placeholder="Denotación" value={r.linea ?? ''} onClick={e => e.stopPropagation()} onChange={e => { const el = e.target, pos = el.selectionStart; update('ducts', r.uid, { linea: el.value.toUpperCase() }); requestAnimationFrame(() => { try { el.setSelectionRange(pos, pos); } catch { /* */ } }); }}
              style={{ width: 92, fontSize: 12, padding: '1px 3px', fontWeight: on ? 600 : 400 }} />-
            <input type="number" placeholder="m³/h" value={r.eCaudal ?? ''} disabled={conHijos.has(r.uid)} title={conHijos.has(r.uid) ? 'Suma automática del caudal de sus ramales y continuaciones' : undefined} onClick={e => e.stopPropagation()}
              onChange={e => setCaudal(r.uid, e.target.value === '' ? null : Number(e.target.value))}
              style={{ width: 54, fontSize: 12, padding: '1px 3px' }} />
            <span style={{ flex: 1 }} />
            <Button size="small" appearance="subtle" style={{ minWidth: 24, padding: '0 4px' }} title="Añadir ramal o continuación" onClick={e => { e.stopPropagation(); setMn({ r, x: e.clientX, y: e.clientY }); }}>+</Button>
            <Button size="small" appearance="subtle" style={{ minWidth: 24, padding: '0 4px' }} title="Eliminar línea" onClick={e => { e.stopPropagation(); quitar(r.uid); }}>✕</Button>
          </div>); })}
        {arr && <div onDragOver={e => { e.preventDefault(); if (dz?.uid !== '__principal') setDz({ uid: '__principal', zona: 'dentro' }); }} onDragLeave={() => setDz(d => d?.uid === '__principal' ? null : d)}
          onDrop={e => { e.preventDefault(); if (arr) mover(arr, null, 'principal'); setArr(null); setDz(null); }}
          style={{ marginTop: 8, padding: '10px 6px', textAlign: 'center', fontSize: 12, border: `2px dashed ${dz?.uid === '__principal' ? '#0067c0' : '#999'}`, borderRadius: 6, background: dz?.uid === '__principal' ? 'rgba(0,103,192,.12)' : undefined }}>Suelta aquí para convertirla en línea principal</div>}
      </Card>
      <div onMouseDown={arrastrar} onDoubleClick={() => { setAnchoUsr(null); try { localStorage.removeItem('hvac.arbolW'); } catch { /* */ } }} title="Arrastra para cambiar el ancho del árbol (doble clic: ajuste automático)"
        style={{ flex: '0 0 10px', cursor: 'col-resize', display: 'flex', justifyContent: 'center' }}><div style={{ width: 3, height: '100%', borderRadius: 2, background: 'rgba(128,128,128,.35)' }} /></div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6, height: '100%' }}>
        <BarraFiltros ducts={p.ducts} filtro={filtro} setFiltro={setFiltro} api={apiS} nVisibles={pasan ? pasan.size : p.ducts.length} />
        {avisosAspecto.length > 0 && <MessageBar intent="warning" style={{ flexShrink: 0 }}><MessageBarBody>
          <b>Relación de aspecto superior a {MAX_ASPECTO.toString().replace('.', ',')}:1</b> en {avisosAspecto.length === 1 ? 'la línea' : 'las líneas'}:{' '}
          {avisosAspecto.map(a => `${a.ref}${a.linea ? ' (' + a.linea + ')' : ''}: ${a.ancho}×${a.alto} → ${a.ratio.toFixed(2).replace('.', ',')}:1`).join(' · ')}
        </MessageBarBody></MessageBar>}
        <div style={filasGrid.length > FILAS_COMPACTAS ? { flex: '1 1 0', minHeight: 260 } : undefined}>
        <DataGrid onCeldas={aplicarCeldas} autoAlto={filasGrid.length <= FILAS_COMPACTAS} fit pad={4} zebra multi onSelectMany={setMulti} onReady={a => { gridApi.current = a; setApiS(a); }} rows={filasGrid} columns={cols} selectedId={selected.ducts} onSelect={id => setSelected('ducts', id)}
          onChange={cambiar}
          sinBotonesFila onAdd={() => principal()} onInsert={insertar} onRemove={quitar} menu={[{ label: 'Añadir línea principal', onClick: () => principal() }, { label: 'Insertar encima', onClick: id => insertar(id, 'above') }, { label: 'Insertar debajo', onClick: id => insertar(id, 'below') }, { label: 'Editar', onClick: uid => setDlg({ uid, modo: 'editar' }) }, { label: 'Modificar', onClick: uid => setDlg({ uid, modo: 'modificar' }) }, { label: 'Borrar', onClick: quitar }]}
          extra={<><ToolbarButton disabled={!sel} onClick={duplicar} title="Duplica la línea seleccionada con todo su subárbol (ramales y continuaciones); la copia es un hermano más, con referencias y nombres nuevos">Duplicar rama</ToolbarButton><ToolbarButton disabled={!sel} onClick={() => { if (!sel) return; const l = lineaDesdeDuctos(p.ducts, sel.uid); if (!l) return; useStore.setState(st => ({ project: { ...st.project, calc: { ...st.project.calc, 'm6.lin.tipo': l.base, 'm6.lin.els': l.els }, updatedAt: Date.now() } })); const n = SECCIONES.find(x => x.sub === 'montajeLinea')?.num; if (n) useNav.getState().setModule(n); }} title="Crea en «Montaje de línea» (apartado 7) la secuencia de tramos de la línea seleccionada y sus antecesores, con reducciones y terminal; después añade bridas, juntas o dampers">Montaje de línea</ToolbarButton><ToolbarButton disabled={!sel} onClick={() => setComp(true)} title="Abre la ficha de codo, reducción o junta que corresponde a la sección de la línea seleccionada, con las medidas cargadas">Componentes…</ToolbarButton><ToolbarButton disabled={!p.ducts.length} onClick={() => setRedim(true)} title="Propone secciones para que la velocidad no supere la teórica">Redimensionar…</ToolbarButton><ToolbarButton disabled={!p.ducts.length} onClick={() => setLote(true)} title="Cambia estado, bloque, sistema, tipo o terminal de varias líneas a la vez (selecciona con las casillas, Ctrl o Mayús)">{multi.length > 1 ? `Lote (${multi.length})…` : 'Lote (visibles)…'}</ToolbarButton><ToolbarButton icon={<Save24Regular />} onClick={async () => { try { const n = await saveSesionConductos(p); if (n) setMsg(`Sesión guardada en «${n}»`); } catch (e: any) { setMsg(e.message); } }}>Guardar sesión</ToolbarButton>
            <ToolbarButton icon={<FolderOpen24Regular />} onClick={async () => { try { const r = await openFromFile(); if (r && await revisarImportacion(r, useStore.getState().project)) { setProject(r.project); useSave.getState().markFile(r.project); setMsg(`Sesión abierta: «${r.name}»`); } } catch (e: any) { setMsg(e.message); } }}>Abrir sesión</ToolbarButton>{!modo3d && <ToolbarButton icon={<Flowchart24Regular />} disabled={!p.ducts.length} onClick={() => setEsq(true)}>Vista árbol</ToolbarButton>}<ToolbarButton icon={<ArrowSync24Regular />} disabled={!p.ducts.length} onClick={() => { setProject({ ...useStore.getState().project, ducts: useStore.getState().project.ducts.map(r => ({ ...r })) }); gridApi.current?.refreshCells({ force: true }); const dc = p.ducts.map(r => calcDuct(r, d)); setMsg(`Recalculado · líneas: ${p.ducts.length} · velocidad alta: ${dc.filter(c => c.state === 'high').length} · ØDh menor que el del diagrama: ${dc.filter(c => c.dhOk === false).length}${avisosAspecto.length ? ` · relación de aspecto > 3,5:1: ${avisosAspecto.length}` : ""}`); }}>Recalcular todo</ToolbarButton><ToolbarButton icon={<ArrowDownload24Regular />} disabled={!p.ducts.length} onClick={() => exportDuctosExcel(p)}>Exportar a Excel</ToolbarButton></>}
          message={msg || `filas: ${rows.length - ocultas.size}${ocultas.size ? ` · ocultas por nodos contraídos: ${ocultas.size}` : ''} · ID renumerado automáticamente`}
          onImport={async f => { try { const wb = await readWorkbook(f); const r = importDuctosExportados(wb) ?? importDucts(wb); if (!p.ducts.length || confirm(tr(`Se reemplazarán las ${p.ducts.length} filas actuales por ${r.rows.length} importadas. ¿Continuar?`))) { replaceRows('ducts', r.rows); setImp(r); setMsg(`Importadas ${r.rows.length} filas de «${r.sheet}»${r.omitidas?.length ? ` · ${r.omitidas.length} omitidas` : ''}`); } } catch (e: any) { setMsg(e.message); } }} />
        </div>
        <div data-testid="leyenda-velocidad" style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', fontSize: 12, padding: '2px 4px' }}>
          <b>Leyenda:</b>
          {([[COLORS.green, 'Verde: OK'], [COLORS.red, 'Rojo: no cumple'], [COLORS.blue, 'Azul: de acuerdo a Cliente (ØDh del diagrama cumplido)']] as const).map(([c, t]) => <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 14, height: 14, background: c, border: '1px solid #888', display: 'inline-block' }} />{t}</span>)}
        </div>
      </div>
      {lote && (() => { const vis = p.ducts.filter(r => !ocultas.has(r.uid) && (!pasan || pasan.has(r.uid))); const objetivo = multi.length > 1 ? p.ducts.filter(r => multi.includes(r.uid)) : vis;
        return <DialogoLote filas={objetivo} ambito={multi.length > 1 ? 'selección' : 'líneas visibles'} grilles={p.grilles} onClose={() => setLote(false)} onApply={pa => { patchMany('ducts', pa); setLote(false); setMsg(`Cambios en lote aplicados · líneas: ${objetivo.length}`); }} />; })()}
      {sel && (() => { const av = avisosComponentes(sel); return av.length > 0 && <div data-testid="avisos-comp" style={{ fontSize: 12, color: '#8a6d00', background: '#fff3cd', padding: '2px 8px', borderRadius: 4 }}>{'Apartado 6 · '}{av.join(' · ')}</div>; })()}
      {comp && sel && <DialogoComponentes ducts={p.ducts} uid={sel.uid} onClose={() => setComp(false)} />}
      {redim && <DialogoRedim ducts={p.ducts} design={d} uidsSel={multi} uidsVisibles={p.ducts.filter(r => !ocultas.has(r.uid) && (!pasan || pasan.has(r.uid))).map(r => r.uid)} onClose={() => setRedim(false)}
        onApply={(rowsNew, n) => { replaceRows('ducts', rowsNew); setRedim(false); setMsg(`Redimensionadas por velocidad · líneas: ${n}`); }} />}
      {esq && <EsquemaConductos ducts={(() => { const fuera = new Set<string>(); p.ducts.forEach(r => { if (!r.padre && !r.continuaDe && cerr.has(r.uid) && conHijos.has(r.uid)) { fuera.add(r.uid); descendientes(p.ducts, r.uid).forEach(d => fuera.add(d)); } }); return fuera.size ? p.ducts.filter(r => !fuera.has(r.uid)) : p.ducts; })()} calc={new Map(rows.map(r => [r.uid, r._c]))} onClose={() => setEsq(false)} />}
      {mn && <div onClick={() => setMn(null)} onContextMenu={e => { e.preventDefault(); setMn(null); }} style={{ position: 'fixed', inset: 0, zIndex: 1000 }}>
        <div style={{ position: 'fixed', left: mn.x, top: mn.y, background: 'var(--surface, #fff)', border: '1px solid var(--border, #ccc)', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,.25)', padding: 4, fontSize: 13 }}>
          {[['Ramal (nivel siguiente)', () => ramal(mn.r)], ['Continuación (mismo nivel, otra velocidad)', () => continuacion(mn.r)], ['Bifurcar (continuación + 2 ramales)', () => bifurcar(mn.r)], ['Trifurcar (2 ramales + continuación)', () => trifurcar(mn.r)]].map(([t, f]: any) =>
            <div key={t} onClick={() => { setMn(null); f(); }} style={{ padding: '6px 12px', cursor: 'pointer', borderRadius: 4 }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(128,128,128,.2)')} onMouseLeave={e => (e.currentTarget.style.background = '')}>{t}</div>)}
        </div>
      </div>}
      {dlg && (() => { const r = p.ducts.find(x => x.uid === dlg.uid); if (!r) return null; return <DuctDialog r={r} modo={dlg.modo} todos={p.ducts} onClose={() => setDlg(null)}
        onSave={patch => { const cambia = (patch.padre ?? null) !== (r.padre ?? null); const { padre, ...resto } = patch; update('ducts', r.uid, resto); if (cambia) mover(r.uid, padre ?? null, padre ? 'dentro' : 'principal'); setDlg(null); }} />; })()}
    </div>
    </div>
    {modo3d && alto3d > 0 && <div data-testid="panel-3d" style={{ height: alto3d, marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, flexWrap: 'wrap' }}>
        <b>Vista 3D</b><span style={{ color: 'var(--subtle)' }}>proa +X · estribor +Y · arriba +Z (mm)</span>
        <Button size="small" onClick={() => setAjuste3d(n => n + 1)} title="Encuadra toda la red">Encajar</Button>
        <Button size="small" onClick={() => setFrac3d(f => (f < 0.6 ? 0.8 : 0.45))} title="Ampliar o reducir el panel 3D">{frac3d < 0.6 ? 'Ampliar' : 'Reducir'}</Button>
        {sel && <span>Seleccionado: <b>{sel.codigo}</b> {sel.linea} · {nombreDir(sel.dir ?? '+X')}</span>}
        {sel && <select aria-label="Sentido del tramo seleccionado" value={sel.dir ?? '+X'} onChange={e => update('ducts', sel.uid, { dir: e.target.value as Dir3 })} style={{ fontSize: 12 }}>{DIRS.map(x => <option key={x.d} value={x.d}>{x.nombre}</option>)}</select>}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}><Ductos3dPanel tramos={tramos3d} etiquetas={etq3d} seleccionado={selected.ducts ?? null} onSelect={u => setSelected('ducts', u)} ajustar={ajuste3d} /></div>
    </div>}
    {modo3d && cola3d.length > 0 && (() => { const r = p.ducts.find(x => x.uid === cola3d[0]); if (!r) { queueMicrotask(() => setCola3d(c => c.slice(1))); return null; }
      const base = p.ducts.find(x => x.uid === (r.continuaDe || r.padre)); const principal = !r.padre && !r.continuaDe; const ult = [...p.ducts].reverse().find(x => x.uid !== r.uid && !x.padre && !x.continuaDe);
      return <DialogoDir3d key={r.uid} r={r} principal={principal} dirIni={r.dir ?? dirPorDefecto(base, !!r.continuaDe)} xyzIni={[r.x0 ?? ult?.x0 ?? 0, r.y0 ?? ult?.y0 ?? 0, r.z0 ?? ult?.z0 ?? 0]}
        onOk={patch => { update('ducts', r.uid, patch); setCola3d(c => c.slice(1)); }} onSaltar={() => { update('ducts', r.uid, { dir: r.dir ?? dirPorDefecto(base, !!r.continuaDe) }); setCola3d(c => c.slice(1)); }} />; })()}
  </>);
}

/** Pregunta el sentido (y, si es principal, el punto de origen XYZ) al crear un nodo en Ductos 3D. */
function DialogoDir3d({ r, principal, dirIni, xyzIni, onOk, onSaltar }: { r: DuctRow; principal: boolean; dirIni: Dir3; xyzIni: [number, number, number]; onOk: (p: Partial<DuctRow>) => void; onSaltar: () => void }) {
  const [dir, setDir] = useState<Dir3>(dirIni); const [xyz, setXyz] = useState(xyzIni.map(String)); const [lon, setLon] = useState(String(r.longitud ?? 1000));
  const num = (t: string) => { const n = Number(t.replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const ok = () => onOk({ dir, longitud: num(lon) > 0 ? num(lon) : 1000, ...(principal ? { x0: num(xyz[0]), y0: num(xyz[1]), z0: num(xyz[2]) } : {}) });
  const inp: React.CSSProperties = { width: 90, padding: '3px 6px', fontSize: 13 };
  return <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 1150, display: 'flex', alignItems: 'center', justifyContent: 'center' }} data-testid="dlg-dir3d"
    onKeyDown={e => { if (e.key === 'Escape') onSaltar(); else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') ok(); }}>
    <div style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, padding: 16, width: 430, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>{principal ? 'Nueva línea principal' : r.continuaDe ? 'Nueva continuación' : 'Nuevo ramal'} {r.codigo}</Subtitle2>
      {principal && <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>Punto de origen (mm)</b>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>{['X', 'Y', 'Z'].map((n, i) => <label key={n} style={{ fontSize: 13 }}>{n} <input data-testid={`d3-${n}`} style={inp} value={xyz[i]} onChange={e => setXyz(o => o.map((v, k) => (k === i ? e.target.value : v)))} /></label>)}</div></div>}
      <div style={{ margin: '10px 0 4px' }}><b style={{ fontSize: 13 }}>¿Hacia dónde va?</b>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 4 }}>{DIRS.map(x => <Button key={x.d} data-testid={`d3-dir-${x.d}`} appearance={dir === x.d ? 'primary' : 'secondary'} onClick={() => setDir(x.d)}>{x.nombre}</Button>)}</div></div>
      <label style={{ fontSize: 13, display: 'block', margin: '10px 0' }}>Longitud del tramo (mm) <input data-testid="d3-long" style={inp} value={lon} onChange={e => setLon(e.target.value)} /></label>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><Button onClick={onSaltar}>Más tarde</Button><Button appearance="primary" data-testid="d3-ok" onClick={ok}>Aceptar</Button></div>
    </div>
  </div>;
}

/** Panel con lo que la importación no ha entendido (filas omitidas y avisos), en vez de ignorarlo en silencio. */
function AvisosImport({ r, onClose }: { r: ImportResult<any> | null; onClose: () => void }) {
  const om = r?.omitidas ?? [], av = r?.avisos ?? []; if (!om.length && !av.length) return null;
  return <div style={{ position: 'fixed', right: 16, bottom: 16, width: 460, maxHeight: '45vh', overflow: 'auto', background: 'var(--surface, #fff)', border: '2px solid #b36b00', borderRadius: 8, padding: 10, zIndex: 1200, fontSize: 12, boxShadow: '0 4px 20px rgba(0,0,0,.3)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ color: '#b36b00' }}>Importación: {om.length} fila(s) no entendida(s) · {av.length} aviso(s)</b><Button size="small" onClick={onClose}>Cerrar</Button></div>
    {om.length > 0 && <><div style={{ marginTop: 6 }}><b>Filas omitidas (no se han importado)</b></div>{om.slice(0, 50).map((o, i) => <div key={i}>Fila {o.fila}: {o.motivo}</div>)}{om.length > 50 && <div>… y {om.length - 50} más</div>}</>}
    {av.length > 0 && <><div style={{ marginTop: 6 }}><b>Avisos</b></div>{av.slice(0, 50).map((a, i) => <div key={i}>{a}</div>)}</>}
  </div>;
}

function DuctDialog({ r, modo, todos, onSave, onClose }: { r: DuctRow; modo: 'editar' | 'modificar'; todos: DuctRow[]; onSave: (p: Partial<DuctRow>) => void; onClose: () => void }) {
  const [v, setV] = useState<Partial<DuctRow>>({ ...r });
  const set = (k: keyof DuctRow, x: any) => setV(o => ({ ...o, [k]: x }));
  const num = (k: keyof DuctRow) => (e: any) => set(k, e.target.value === '' ? null : Number(String(e.target.value).replace(',', '.')));
  const prohibidos = new Set([r.uid, ...descendientes(todos, r.uid)]);
  const fila = (t: string, c: React.ReactNode) => <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}><span style={{ width: 170, fontSize: 13 }}>{t}</span>{c}</label>;
  const inp: React.CSSProperties = { flex: 1, padding: '3px 6px', fontSize: 13 };
  return <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose}>
    <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface, #fff)', color: 'inherit', borderRadius: 10, padding: 16, width: 440, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}>
      <Subtitle2>{modo === 'editar' ? 'Editar' : 'Modificar'} línea {r.codigo} {r.linea}</Subtitle2>
      {fila('Nº línea', <input style={inp} value={v.linea ?? ''} onChange={e => { const el = e.target, pos = el.selectionStart; set('linea', el.value.toUpperCase()); requestAnimationFrame(() => { try { el.setSelectionRange(pos, pos); } catch { /* */ } }); }} />)}
      {modo === 'modificar' && fila('Sale de', <select style={inp} value={v.padre ?? ''} onChange={e => set('padre', e.target.value || null)}>
        <option value="">— principal —</option>
        {todos.filter(x => !prohibidos.has(x.uid)).map(x => <option key={x.uid} value={x.uid}>{x.codigo} {x.linea}</option>)}</select>)}
      {modo === 'editar' && <>
        {fila('Bloque', <input style={inp} value={v.bloque ?? ''} onChange={e => set('bloque', e.target.value)} />)}
        {fila('Sistema', <input style={inp} type="number" value={v.sistema ?? ''} onChange={num('sistema')} />)}
        {fila('Tipo conducto', <select style={inp} value={v.forma ?? 'Circular'} onChange={e => setV(o => ({ ...o, forma: e.target.value as any, ...(e.target.value.startsWith('Circular') ? { fAlto: null, fAncho: null } : { fDiam: null }) }))}>{['Circular', 'Circular-espiro', 'Rectangular', 'Oval'].map(t => <option key={t}>{t}</option>)}</select>)}
        {fila('V teórica (m/s)', <input style={inp} type="number" step="any" value={v.velTeorica ?? ''} onChange={num('velTeorica')} />)}
        {fila('Q diagrama (m³/h)', <input style={inp} type="number" step="any" value={v.eCaudal ?? ''} onChange={num('eCaudal')} disabled={esContenedor(todos, r.uid)} title={esContenedor(todos, r.uid) ? 'Suma automática de sus ramales y continuaciones' : undefined} />)}
        {esCirc(v as DuctRow)
          ? fila('Diámetro conducto (mm)', v.forma === 'Circular-espiro'
            ? <select style={inp} value={v.fDiam ?? ''} onChange={e => set('fDiam', e.target.value === '' ? null : Number(e.target.value))}><option value="">—</option>{[...new Set([...(v.fDiam != null && !ESPIRO_DIAMETROS.includes(v.fDiam) ? [v.fDiam] : []), ...ESPIRO_DIAMETROS])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{n}</option>)}</select>
            : <input style={inp} type="number" value={v.fDiam ?? ''} onChange={num('fDiam')} />)
          : <>{fila('Alto conducto (mm)', <input style={inp} type="number" value={v.fAlto ?? ''} onChange={num('fAlto')} />)}
            {fila('Ancho conducto (mm)', <input style={inp} type="number" value={v.fAncho ?? ''} onChange={num('fAncho')} />)}</>}
        {fila('Estado', <select style={inp} value={v.estado ?? 'pendiente'} onChange={e => set('estado', e.target.value)}>{ESTADOS_LINEA.map(e => <option key={e[0]} value={e[0]}>{e[1]}</option>)}</select>)}
        {fila('Comentario', <input style={inp} value={v.comentario ?? ''} onChange={e => set('comentario', e.target.value)} />)}
        {fila('ØDh diagrama (mm)', <input style={inp} type="number" step="any" value={dhDeLinea(v.linea) ?? v.dhDiagrama ?? ''} onChange={num('dhDiagrama')} disabled={dhDeLinea(v.linea) != null} title={dhDeLinea(v.linea) != null ? 'Automático: cifras iniciales del Nº de línea' : undefined} />)}
</>}
      {modo === 'editar' && (r.hist?.length ?? 0) > 0 && <details style={{ marginTop: 8, fontSize: 12 }}><summary style={{ cursor: 'pointer' }}>Historial de cambios ({r.hist!.length})</summary>
        <div style={{ maxHeight: 160, overflow: 'auto', marginTop: 4 }}>{[...r.hist!].reverse().map((h, i) => <div key={i} style={{ borderBottom: '1px solid var(--border, #ddd)', padding: '2px 0' }}>
          <span style={{ color: 'var(--subtle)' }}>{new Date(h.t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })} · {h.autor}</span><br /><b>{h.campo}</b>: {h.de || '—'} → {h.a || '—'}</div>)}</div></details>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
        <Button onClick={onClose}>Cancelar</Button><Button appearance="primary" onClick={() => onSave(v)}>Aceptar</Button></div>
    </div>
  </div>;
}

const fmtN = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 1 });

/* ---------------- Rejillas ---------------- */
function Grilles() {
  const { project: p, selected, setSelected, update, add, remove, replaceRows } = useStore(); const [msg, setMsg] = useState(''); const [impG, setImpG] = useState<ImportResult<any> | null>(null);
  const rows = useMemo(() => p.grilles.map(r => ({ ...r, _c: calcGrille(r) })), [p.grilles]);
  const cols: ColDef[] = useMemo(() => [
    { field: 'nr', headerName: 'NR', width: 65, pinned: 'left', editable: false },
    numCol('sws', 'SWS', { d: 0, width: 80 }),
    { field: 'idRejilla', headerName: 'ID rejilla', width: 110, editable: true },
    { field: 'descripcion', headerName: 'Descripción (local / zona)', width: 240, editable: true },
    numCol('caudal', 'Q (m³/h)', { d: 1 }),
    selCol('mfr', 'MFR', ['Munters', 'Fabricated'], 110),
    { field: 'partNo', headerName: 'Part Nº', width: 100, editable: true },
    numCol('area', 'Área esq. (m²)', { d: 4, width: 110 }), numCol('velReq', 'V requerida (m/s)', { d: 2, width: 125 }),
    calcCol('V calculada (m/s)', x => x._c.velCalc, { width: 120 }),
    numCol('alto', 'Alto (mm)', { d: 0 }), numCol('ancho', 'Ancho (mm)', { d: 0 }),
    calcCol('Área real (m²)', x => x._c.areaReal, { d: 4 }),
    calcCol('V real (m/s)', x => x._c.velReal, { cellStyle: p => paint(p.data._c.state === 'high' ? COLORS.red : p.data._c.state === 'low' ? COLORS.green : undefined) }),
    calcCol('Tag Foran', x => x._c.tag, { type: undefined, width: 110 }),
  ], []);
  return <><AvisosImport r={impG} onClose={() => setImpG(null)} /><DataGrid rows={rows} columns={cols} selectedId={selected.grilles} onSelect={id => setSelected('grilles', id)}
    onChange={(id, f, v) => update('grilles', id, { [f]: v })}
    onAdd={() => add('grilles')} onInsert={(id, w) => add('grilles', { uid: id, where: w })} onRemove={id => remove('grilles', id)}
    message={msg || `${rows.length} filas`}
    onImport={async f => { try { const r = importGrilles(await readWorkbook(f)); if (!p.grilles.length || confirm(tr(`Se reemplazarán las ${p.grilles.length} filas actuales por ${r.rows.length} importadas. ¿Continuar?`))) { replaceRows('grilles', r.rows); setImpG(r); setMsg(`Importadas ${r.rows.length} filas de «${r.sheet}»${r.omitidas?.length ? ` · ${r.omitidas.length} omitidas` : ''}`); } } catch (e: any) { setMsg(e.message); } }} /></>;
}

/* ---------------- Pérdidas de carga ---------------- */
function Losses() {
  const { project: p, selected, setSelected, update, add, remove, replaceRows } = useStore(); const [msg, setMsg] = useState(''); const [impL, setImpL] = useState<ImportResult<any> | null>(null);
  const sum = useMemo(() => calcLosses(p.losses, p.design, p.accessories, p.materials), [p]);
  const rows = useMemo(() => p.losses.map((r, i) => ({ ...r, _c: sum.rows[i] })), [p.losses, sum]);
  const localNames = (p.design.locales ?? defaultLocales()).map(l => l.name);
  const accNames = useMemo(() => [...p.accessories.map(a => a.name)].sort((a, b) => a.localeCompare(b, 'es')), [p.accessories]);
  const cols: ColDef[] = useMemo(() => [
    numCol('n1', 'N1 Principal', { d: 0, width: 95, pinned: 'left' }), numCol('n2', 'N2 Ramal', { d: 0, width: 85, pinned: 'left' }), numCol('n3', 'N3 Derivación', { d: 0, width: 105, pinned: 'left' }),
    calcCol('ID tramo', x => x._c.idTramo, { type: undefined, width: 85 }), calcCol('ID padre', x => x._c.idPadre, { type: undefined, width: 105 }),
    { field: 'sistema', headerName: 'Sistema', width: 90, editable: true }, { field: 'nLinea', headerName: 'Nº línea', width: 85, editable: true },
    selCol('tipo', 'Tipo conducto', ['Circular', 'Rectangular', 'Oval'], 125),
    { field: 'local', headerName: 'Local', width: 190, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values: ['', ...localNames] } },
    { field: 'accesorio', headerName: 'Accesorio', width: 260, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values: accNames, allowTyping: true, filterList: true, searchType: 'matchAny' } },
    { headerName: 'Compat.', width: 110, editable: false, sortable: false, valueGetter: (x: any) => (x.data ? avisosElemento(x.data.accesorio ?? '', x.data.tipo, x.data.diam).map(a => a.mensaje).join(' | ') : ''), cellRenderer: AvisoCompat, headerTooltip: 'Avisa si el accesorio no existe para esta forma o ØDN; clic abre su ficha en el módulo 6' },
    calcCol('K', x => x._c.k, { width: 70, cellStyle: p => (p.data._c.k == null ? paint(COLORS.warn, false) : undefined) }),
    numCol('caudal', 'Q (m³/h)', { d: 1 }), calcCol('V (m/s)', x => x._c.v),
    numCol('alto', 'Alto rect. (mm)', { d: 0, width: 110 }), numCol('ancho', 'Ancho rect. (mm)', { d: 0, width: 115 }),
    numCol('ovAlto', 'Alto oval (mm)', { d: 0, width: 110 }), numCol('ovAncho', 'Ancho oval (mm)', { d: 0, width: 115 }), numCol('diam', 'Ø (mm)', { d: 0, width: 78, minWidth: 60 }),
    numCol('longitud', 'Longitud (mm)', { d: 0, width: 110 }),
    calcCol('Área (m²)', x => x._c.area, { d: 4 }), calcCol('Dh (m)', x => x._c.dh, { d: 4 }), calcCol('De (m)', x => x._c.de, { d: 4 }),
    { field: 'material', headerName: 'Material', width: 170, editable: true, cellEditor: 'agSelectCellEditor', cellEditorParams: { values: p.materials.map(m => m.name) } },
    calcCol('ε (mm)', x => x._c.rough, { d: 4, width: 80 }), calcCol('Reynolds', x => x._c.re, { d: 0 }), calcCol('f', x => x._c.f, { d: 5, width: 85 }),
    calcCol('ΔP (Pa)', x => x._c.dp, { d: 2 }),
    calcCol('ΔP total (Pa)', x => x._c.dpTotal, { d: 2, width: 115, cellStyle: p => (p.data._c.isMax ? paint(COLORS.orange) : undefined) }),
    calcCol('Ruido (dB)', x => x._c.noise, { d: 1, cellStyle: p => (p.data._c.noise == null ? undefined : paint(p.data._c.noise >= 50 ? COLORS.red : COLORS.softGreen, false)) }),
    calcCol('Avisos', x => x._c.warn ?? '', { type: undefined, width: 200 }),
  ], [accNames, p.materials, localNames.join('|')]);
  return <><AvisosImport r={impL} onClose={() => setImpL(null)} /><DataGrid rows={rows} columns={cols} selectedId={selected.losses} onSelect={id => setSelected('losses', id)}
    onChange={(id, f, v) => update('losses', id, { [f]: v })}
    onAdd={() => add('losses')} onInsert={(id, w) => add('losses', { uid: id, where: w })} onRemove={id => remove('losses', id)}
    message={msg || `ΔP máx. = ${sum.max.toFixed(1)} Pa · ρ = ${sum.rho.toFixed(3)} kg/m³ · ν = ${(sum.nu * 1e6).toFixed(2)}e-6 m²/s`}
    onImport={async f => { try { const r = importLosses(await readWorkbook(f)); if (!p.losses.length || confirm(tr(`Se reemplazarán las ${p.losses.length} filas actuales por ${r.rows.length} importadas. ¿Continuar?`))) { replaceRows('losses', r.rows); setImpL(r); setMsg(`Importadas ${r.rows.length} filas de «${r.sheet}»${r.omitidas?.length ? ` · ${r.omitidas.length} omitidas` : ''}`); } } catch (e: any) { setMsg(e.message); } }} /></>;
}

/* ---------------- Dimensionado ---------------- */
function Sizing() {
  const { project: p, setDesign, selected, update } = useStore(); const d = p.design;
  const [m, setM] = useState<Method>('friccion'); const [shape, setShape] = useState<Shape>('Rectangular'); const [q, setQ] = useState(3600);
  const [mat, setMat] = useState('Acero galvanizado'); const [vt, setVt] = useState<1 | 2 | 3 | 4>(3); const [len, setLen] = useState(3); const [maxH, setMaxH] = useState('');
  const rough = p.materials.find(x => x.name === mat)?.roughness ?? 0.15;
  const res = useMemo(() => sizeDuct({ method: m, shape, q, roughness: rough, tC: d.tIntVerano, pPa: d.presion, ratio: d.relacionAspecto, step: d.paso, frictionTarget: d.fricObjetivo, velTarget: d.velTipos[vt], v1: d.regainV1, regain: d.regainFactor, length: len, maxHeight: parseNum(maxH) }), [m, shape, q, rough, d, vt, len, maxH]);
  const names: Record<Method, string> = { friccion: 'Fricción igual', velocidad: 'Velocidad reducida', recuperacion: 'Recuperación estática' };
  const num = (v: number, set: (n: number) => void) => <Input type="number" value={String(v)} onChange={(_, x) => set(parseNum(x.value) ?? 0)} />;
  const apply = (c: 'losses' | 'ducts') => {
    const id = selected[c]; if (!id) return;
    if (c === 'losses') update('losses', id, { tipo: shape, alto: shape === 'Rectangular' ? res.alto : null, ancho: shape === 'Rectangular' ? res.ancho : null, ovAlto: shape === 'Oval' ? res.alto : null, ovAncho: shape === 'Oval' ? res.ancho : null, diam: shape === 'Circular' ? res.diam : null, caudal: q, material: mat });
    else update('ducts', id, { fAlto: res.alto, fAncho: res.ancho, fDiam: res.diam, eCaudal: q });
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 16, overflow: 'auto', height: '100%', alignContent: 'start' }}>
      <Card><Title3>Calculadora de dimensionado</Title3>
        <Field label="Método"><Dropdown value={names[m]} selectedOptions={[m]} onOptionSelect={(_, o) => setM(o.optionValue as Method)}>{(Object.keys(names) as Method[]).map(k => <Option key={k} value={k}>{names[k]}</Option>)}</Dropdown></Field>
        <Field label="Forma"><Dropdown value={shape} selectedOptions={[shape]} onOptionSelect={(_, o) => setShape(o.optionValue as Shape)}>{['Circular', 'Rectangular', 'Oval'].map(k => <Option key={k} value={k}>{k}</Option>)}</Dropdown></Field>
        <Field label="Caudal (m³/h)">{num(q, setQ)}</Field>
        <Field label="Material"><Dropdown value={mat} selectedOptions={[mat]} onOptionSelect={(_, o) => setMat(o.optionValue as string)}>{p.materials.map(x => <Option key={x.name} value={x.name}>{x.name}</Option>)}</Dropdown></Field>
        {m === 'velocidad' && <Field label="Tipo de conducto (velocidad objetivo)"><Dropdown value={`${vt} · ${d.velTipos[vt]} m/s`} selectedOptions={[String(vt)]} onOptionSelect={(_, o) => setVt(Number(o.optionValue) as any)}>{DUCT_TYPE_TABLE.map(t => <Option key={t.id} value={String(t.id)} text={`${t.id} · ${d.velTipos[t.id]} m/s`}>{t.id} · {t.label} ({d.velTipos[t.id]} m/s)</Option>)}</Dropdown></Field>}
        {m === 'recuperacion' && <Field label="Longitud del tramo (m)">{num(len, setLen)}</Field>}
        {shape !== 'Circular' && <Field label="Altura máxima (mm, opcional)"><Input value={maxH} onChange={(_, x) => setMaxH(x.value)} /></Field>}
        <Divider />
        <Subtitle2>Resultado</Subtitle2>
        <div style={{ fontSize: 14, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px' }}>
          {res.diam != null && <><span>Diámetro</span><b>Ø {res.diam} mm</b></>}
          {res.alto != null && <><span>{shape === 'Oval' ? 'Eje menor × mayor' : 'Alto × ancho'}</span><b>{res.alto} × {res.ancho} mm</b></>}
          <span>Velocidad</span><b>{res.velocity.toFixed(2)} m/s</b><span>Pérdida unitaria</span><b>{res.dpPerM.toFixed(3)} Pa/m</b><span>Reynolds · f</span><b>{Math.round(res.re).toLocaleString('es-ES')} · {res.f.toFixed(4)}</b></div>
        {res.note && <MessageBar intent="warning"><MessageBarBody>{res.note}</MessageBarBody></MessageBar>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button appearance="primary" disabled={!selected.losses} onClick={() => apply('losses')}>Aplicar a fila seleccionada de Pérdidas</Button>
          <Button disabled={!selected.ducts} onClick={() => apply('ducts')}>Aplicar a fila seleccionada de Conductos (Foran)</Button></div>
      </Card>
      <Card><Title3>Parámetros de dimensionado</Title3>
        <Text size={200}>Valores por defecto de partida (editables). Los de velocidad provienen de la tabla de tipos de conducto.</Text>
        <Field label="Fricción igual — objetivo (Pa/m)">{num(d.fricObjetivo, v => setDesign({ fricObjetivo: v }))}</Field>
        <Field label="Recuperación estática — velocidad inicial (m/s)">{num(d.regainV1, v => setDesign({ regainV1: v }))}</Field>
        <Field label="Recuperación estática — factor de recuperación R">{num(d.regainFactor, v => setDesign({ regainFactor: v }))}</Field>
        <Field label="Relación de aspecto ancho/alto (rect. y oval)">{num(d.relacionAspecto, v => setDesign({ relacionAspecto: v }))}</Field>
        <Field label="Redondeo de dimensiones (mm)">{num(d.paso, v => setDesign({ paso: v || 1 }))}</Field>
        <Field label="Tolerancia «velocidad igual» (%)">{num(d.tolVel, v => setDesign({ tolVel: v }))}</Field>
        <Divider /><Subtitle2>Velocidad de diseño por tipo de conducto (m/s)</Subtitle2>
        {DUCT_TYPE_TABLE.map(t => <Field key={t.id} label={`${t.id} · ${t.label} (${t.fpm} fpm)`}>{num(d.velTipos[t.id], v => setDesign({ velTipos: { ...d.velTipos, [t.id]: v } }))}</Field>)}
      </Card>
    </div>
  );
}

/* ---------------- Tablas ---------------- */
function Tables() {
  const { project: p, setTables } = useStore(); const [sel, setSel] = useState<{ a: string | null; m: string | null }>({ a: null, m: null });
  const A = useMemo(() => p.accessories.map((a, i) => ({ ...a, uid: String(i) })), [p.accessories]);
  const M = useMemo(() => p.materials.map((a, i) => ({ ...a, uid: String(i) })), [p.materials]);
  const colsA: ColDef[] = [{ field: 'name', headerName: 'Accesorio', flex: 1, editable: true }, numCol('k', 'K', { d: 3 })];
  const colsM: ColDef[] = [{ field: 'name', headerName: 'Material', flex: 1, editable: true }, numCol('roughness', 'Rugosidad (mm)', { d: 4, width: 130 }), numCol('c', 'Coef. C', { d: 0 })];
  const ed = <T,>(arr: T[], id: string, f: string, v: any) => arr.map((x, i) => (String(i) === id ? { ...x, [f]: v } : x));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, height: '100%' }}>
      <DataGrid rows={A} columns={colsA} selectedId={sel.a} onSelect={id => setSel(s => ({ ...s, a: id }))} message={`${A.length} accesorios`}
        onChange={(id, f, v) => setTables({ accessories: ed(p.accessories, id, f, v) })}
        onAdd={() => setTables({ accessories: [...p.accessories, { name: 'Nuevo accesorio', k: 0 }] })}
        onRemove={id => setTables({ accessories: p.accessories.filter((_, i) => String(i) !== id) })} />
      <DataGrid rows={M} columns={colsM} selectedId={sel.m} onSelect={id => setSel(s => ({ ...s, m: id }))} message={`${M.length} materiales`}
        onChange={(id, f, v) => setTables({ materials: ed(p.materials, id, f, v) })}
        onAdd={() => setTables({ materials: [...p.materials, { name: 'Nuevo material', roughness: 0.15, c: 120 }] })}
        onRemove={id => setTables({ materials: p.materials.filter((_, i) => String(i) !== id) })} />
    </div>
  );
}

/** Colores del árbol: rojo no cumple · azul de acuerdo a Cliente · verde OK (el peor de la rama). */
const FONDO_ARBOL = { rojo: 'rgba(255,90,90,.28)', azul: 'rgba(90,160,240,.32)', verde: 'rgba(60,200,90,.24)' } as const;
const BORDE_ARBOL = { rojo: '#dc2626', azul: '#2f7fd8', verde: '#16a34a' } as const;
/** Hasta este nº de filas la tabla de ductos crece con su contenido; por encima, altura fija con scroll interno. */
const MAX_FILAS_AUTO = 60;
/** Hasta este nº de filas la tabla se ajusta a su contenido; con más, ocupa el alto disponible y hace scroll propio (cabecera y filtros fijos). */
const FILAS_COMPACTAS = 12;
export function Module2({ modo3d = false }: { modo3d?: boolean } = {}) {
  const tabG = useNav(x => x.tab2), setTabG = useNav(x => x.setTab2); const [tabL, setTabL] = useState('ducts'); const tab = modo3d ? tabL : tabG, setTab = modo3d ? setTabL : setTabG;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>
      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as string)}>
        <Tab value="ducts">Conductos</Tab><Tab value="grilles">Rejillas exteriores</Tab><Tab value="losses">Pérdidas de carga</Tab><Tab value="sizing">Dimensionado</Tab><Tab value="tables">Accesorios y materiales</Tab>
      </TabList>
      <div style={{ flex: 1, minHeight: 0 }}>
        {tab === 'ducts' && <Ducts modo3d={modo3d} />}{tab === 'grilles' && <Grilles />}{tab === 'losses' && <Losses />}{tab === 'sizing' && <Sizing />}{tab === 'tables' && <Tables />}
      </div>
    </div>
  );
}
void fmt;
