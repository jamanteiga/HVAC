import { create } from 'zustand';
import { DuctRow, GrilleRow, LossRow, Project, DesignData, CambioLinea, CAMPOS_TRAZA } from './engine/types';
import { DEFAULT_ACCESSORIES, DEFAULT_MATERIALS, defaultDesign, migrarVelocidades, uid } from './engine/defaults';
import { renumber, normalizarDuctos, propagaMedidas, parcheAireSistema } from './engine/ducts';
import { renumberG } from './engine/grilles';

export const newDuct = (): DuctRow => ({ uid: uid(), id: 0, sistema: 5141, tipo: 3, plenum: false, eAlto: null, eAncho: null, eDiam: null, eCaudal: null, fAlto: null, fAncho: null, fDiam: null, longitud: 1000, elemento: 'Conducto', equipo: '', bloque: '', funcional: false, detalle: false, soportado: false, forma: 'Circular', linea: '', codigo: '', continuaDe: null, dhDiagrama: null, padre: null, velTeorica: null });
export const newGrille = (): GrilleRow => ({ uid: uid(), nr: 0, sws: 510, idRejilla: '', descripcion: '', caudal: null, mfr: 'Munters', partNo: '', area: null, velReq: null, alto: null, ancho: null });
export const newLoss = (): LossRow => ({ uid: uid(), n1: 1, n2: null, n3: null, sistema: '', nLinea: '', tipo: 'Circular', accesorio: 'Conducto', caudal: null, alto: null, ancho: null, ovAlto: null, ovAncho: null, diam: null, longitud: null, material: 'Acero galvanizado' });

export const newProject = (): Project => ({
  id: uid(), design: defaultDesign(), ducts: [], ducts3d: [], grilles: [], losses: [],
  accessories: DEFAULT_ACCESSORIES.map(a => ({ ...a })), materials: DEFAULT_MATERIALS.map(m => ({ ...m })), updatedAt: Date.now(),
});

type Coll = 'ducts' | 'ducts3d' | 'grilles' | 'losses';
const fixes = { ducts: (r: DuctRow[]) => normalizarDuctos(renumber(r)), ducts3d: (r: DuctRow[]) => normalizarDuctos(renumber(r)), grilles: renumberG, losses: (r: LossRow[]) => r } as const;
const makers = { ducts: newDuct, ducts3d: newDuct, grilles: newGrille, losses: newLoss } as const;

interface S {
  project: Project;
  selected: Record<Coll, string | null>;
  setSelected: (c: Coll, id: string | null) => void;
  /** Aplica a varias filas de golpe (un solo cambio, un solo «deshacer») los parches indicados: { uid: parche }. */
  patchMany: (c: Coll, parches: Record<string, Record<string, unknown>>) => void;
  setDesign: (p: Partial<DesignData>) => void;
  setProject: (p: Project) => void;
  reset: () => void;
  update: (c: Coll, uid: string, patch: Record<string, unknown>) => void;
  add: (c: Coll, at?: { uid: string; where: 'above' | 'below' } | null) => void;
  remove: (c: Coll, uid: string) => void;
  replaceRows: (c: Coll, rows: any[]) => void;
  setTables: (p: Partial<Pick<Project, 'accessories' | 'materials' | 'ovalSizes' | 'circSizes'>>) => void;
}

/** Historial de cambios por línea: solo campos relevantes, con autor (ingeniero del proyecto) y fecha; máx. 60 entradas. */
export function conTraza(r: any, patch: Record<string, unknown>, autor: string): CambioLinea[] | undefined {
  const t = Date.now(), nuevos: CambioLinea[] = [];
  for (const k of Object.keys(CAMPOS_TRAZA)) {
    if (!(k in patch)) continue;
    const a = patch[k] ?? '', b = r[k] ?? '';
    if (String(a) === String(b)) continue;
    nuevos.push({ t, autor: autor || '—', campo: CAMPOS_TRAZA[k], de: String(b), a: String(a) });
  }
  return nuevos.length ? [...(r.hist ?? []), ...nuevos].slice(-60) : r.hist;
}

const KEY = 'hvac.current';
const load = (): Project => { try { const s = localStorage.getItem(KEY); if (s) return migrarVelocidades(JSON.parse(s)); } catch { /* */ } return newProject(); };

export const useStore = create<S>((set) => ({
  project: load(),
  selected: { ducts: null, ducts3d: null, grilles: null, losses: null },
  setSelected: (c, id) => set(s => ({ selected: { ...s.selected, [c]: id } })),
  setDesign: p => set(s => ({ project: { ...s.project, design: { ...s.project.design, ...p }, updatedAt: Date.now() } })),
  setProject: p => set({ project: { ...p, ducts: normalizarDuctos(p.ducts ?? []), ducts3d: normalizarDuctos(p.ducts3d ?? []) } }),
  reset: () => set({ project: newProject() }),
  update: (c, id, patch0) => set(s => { const patch = c === 'ducts3d' ? parcheAireSistema(patch0) : patch0; return ({ project: { ...s.project, [c]: ((x: any[]) => c === 'ducts3d' ? normalizarDuctos(propagaMedidas(x, s.project[c] as any[])) : c === 'ducts' ? normalizarDuctos(x) : x)((s.project[c] as any[]).map(r => r.uid === id ? { ...r, ...((c === 'ducts' || c === 'ducts3d') ? { hist: conTraza(r, patch, s.project.design.ingeniero) } : {}), ...patch } : r)), updatedAt: Date.now() } }); }),
  patchMany: (c, parches0) => set(s => { const parches = c === 'ducts3d' ? Object.fromEntries(Object.entries(parches0).map(([u, p]) => [u, parcheAireSistema(p)])) : parches0; return ({ project: { ...s.project, [c]: ((x: any[]) => c === 'ducts3d' ? normalizarDuctos(propagaMedidas(x, s.project[c] as any[])) : c === 'ducts' ? normalizarDuctos(x) : x)((s.project[c] as any[]).map(r => parches[r.uid] ? { ...r, ...((c === 'ducts' || c === 'ducts3d') ? { hist: conTraza(r, parches[r.uid], s.project.design.ingeniero) } : {}), ...parches[r.uid] } : r)), updatedAt: Date.now() } }); }),
  add: (c, at) => set(s => {
    const rows = [...(s.project[c] as any[])]; const row = makers[c]();
    if (at) {
      const i = rows.findIndex(r => r.uid === at.uid);
      const base = rows[i];
      if (c === 'losses' && base) Object.assign(row, { n1: base.n1, n2: base.n2, n3: base.n3, sistema: base.sistema, nLinea: base.nLinea, tipo: base.tipo, material: base.material });
      rows.splice(i < 0 ? rows.length : at.where === 'above' ? i : i + 1, 0, row);
    } else {
      const last = rows[rows.length - 1];
      if (c === 'losses' && last) Object.assign(row, { n1: last.n1, n2: last.n2, n3: last.n3, sistema: last.sistema, nLinea: last.nLinea, tipo: last.tipo, material: last.material });
      rows.push(row);
    }
    return { project: { ...s.project, [c]: (fixes[c] as any)(rows), updatedAt: Date.now() } };
  }),
  remove: (c, id) => set(s => ({ project: { ...s.project, [c]: (fixes[c] as any)((s.project[c] as any[]).filter(r => r.uid !== id)), updatedAt: Date.now() } })),
  replaceRows: (c, rows) => set(s => ({ project: { ...s.project, [c]: (fixes[c] as any)(rows), updatedAt: Date.now() } })),
  setTables: p => set(s => ({ project: { ...s.project, ...p, updatedAt: Date.now() } })),
}));

/** Estado de guardado: autoguardado en el navegador (localStorage) y última copia en archivo (.json). */
export const useSave = create<{ autoAt: number | null; fileAt: number | null; fileRef: Project | null; markFile: (p: Project) => void }>(set => ({
  autoAt: null, fileAt: null, fileRef: null,
  markFile: p => set({ fileAt: Date.now(), fileRef: p }),
}));
/** ¿Hay cambios que no están en ningún archivo? (proyecto distinto al de la última copia y con contenido) */
export const hayCambiosSinArchivo = (): boolean => {
  const p = useStore.getState().project, f = useSave.getState().fileRef;
  if (p === f) return false;
  if (!f) return p.ducts.length > 0 || p.grilles.length > 0 || p.losses.length > 0 || !!p.design.nombre || (p.design.datosImportantes?.length ?? 0) > 1;
  return true;
};

let t: any;
useStore.setState(s => ({ project: { ...s.project, ducts: normalizarDuctos(s.project.ducts ?? []), ducts3d: normalizarDuctos(s.project.ducts3d ?? []) } }));
const KV = 'hvac.visor.ducts3d'; // copia de seguridad de la red de ductos en la pestaña del visor: si la principal no responde (pestaña dormida), un Ctrl+F5 no pierde los cambios
/** El visor ha restaurado su copia de seguridad (más reciente que lo guardado por la pestaña principal): debe empujarla a la principal en vez de pedirle datos. */
export let VISOR_RESTAURADO = false;
if (typeof location !== 'undefined' && location.hash === '#visor3d') {
  try { const g = JSON.parse(localStorage.getItem(KV) ?? 'null') as { t: number; rows: DuctRow[] } | null; const tp = Number(localStorage.getItem(KEY + '.t') ?? 0) || (useStore.getState().project.updatedAt ?? 0); if (g && Array.isArray(g.rows) && g.rows.length && g.t > tp) { VISOR_RESTAURADO = true; useStore.setState(s => ({ project: { ...s.project, ducts3d: normalizarDuctos(g.rows) } })); } } catch { /* */ }
  let tv: ReturnType<typeof setTimeout>, ultV: unknown = useStore.getState().project.ducts3d;
  useStore.subscribe(s => { const r = s.project.ducts3d; if (r === ultV) return; ultV = r; clearTimeout(tv); tv = setTimeout(() => { try { localStorage.setItem(KV, JSON.stringify({ t: Date.now(), rows: r })); } catch { /* */ } }, 300); });
}
const SOLO_VISOR = typeof location !== 'undefined' && (location.hash === '#visor3d' || location.hash.startsWith('#ficha=')); // la pestaña del visor 3D no autoguarda: lo hace la principal
useStore.subscribe(s => { if (SOLO_VISOR) return; clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(s.project)); localStorage.setItem(KEY + '.t', String(Date.now())); useSave.setState({ autoAt: Date.now() }); } catch { /* */ } }, 400); });
/** Guarda ahora mismo el proyecto en el almacenamiento local (sin esperar al autoguardado). */
export function guardaAhora(): boolean { if (SOLO_VISOR) return false; try { clearTimeout(t); localStorage.setItem(KEY, JSON.stringify(useStore.getState().project)); localStorage.setItem(KEY + '.t', String(Date.now())); useSave.setState({ autoAt: Date.now() }); return true; } catch { return false; } }
// Solo para pruebas de verificación (Playwright).
if (typeof window !== 'undefined') (window as unknown as { __store?: typeof useStore }).__store = useStore;
