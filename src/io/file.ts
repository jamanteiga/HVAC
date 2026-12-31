import { filasValidas, obstaculosValidos } from './validar';
import { saveAs } from 'file-saver';
import { Project } from '../engine/types';
import { useStore, useSave } from '../store';
import { Edicion, leerEdicion, marcaGuardado, registrarApertura, analizarImportacion } from './edicion';
import { DEFAULT_ACCESSORIES, DEFAULT_MATERIALS, defaultDesign, migrarVelocidades, uid } from '../engine/defaults';

const w: any = typeof window !== 'undefined' ? window : {};
let handle: any = null; // fichero abierto/guardado (solo navegadores con File System Access: Chrome, Edge)
export const hasFileSystem = () => typeof w.showSaveFilePicker === 'function';
export const currentFileName = () => (handle ? handle.name : '');
export const forgetFile = () => { handle = null; };

/** Marca que el proyecto actual ya tiene copia en archivo (si p es el que hay en pantalla). */
const marcar = (p: Project) => { if (useStore.getState().project === p) useSave.getState().markFile(p); };
const slug = (s: string) => s.replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '');
const suggested = (p: Project) => `HVAC_${slug(p.design.codigo || p.design.nombre || 'proyecto')}.json`;
const FILETYPES = [{ description: 'Proyecto HVAC (.json)', accept: { 'application/json': ['.json'] } }];

/** Tamaño máximo admitido al abrir un .json (caracteres). */
export const MAX_JSON = 60_000_000;
/** Valida y completa un proyecto leído de fichero. */
export function parseProject(text: string): Project {
  if (text.length > MAX_JSON) throw new Error('El fichero es demasiado grande para ser un proyecto HVAC.');
  const raw = JSON.parse(text, (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v); // sin claves que contaminen prototipos
  // Archivo de configuración del visor 3D (.cpv / .json con `cpv: 1` y `ductos3d`): se admite también como proyecto con esa red y el resto vacío
  // Si el archivo trae obstáculos del visor 3D (`obstaculos`), se dejan para cuando se abra el visor
  try { if (raw && obstaculosValidos(raw.obstaculos) && typeof localStorage !== 'undefined') localStorage.setItem('hvac.d3.obstaculos', JSON.stringify(raw.obstaculos)); } catch { /* sin almacenamiento */ }
  if (raw && raw.cpv === 1 && Array.isArray(raw.ductos3d)) {
    return parseProject(JSON.stringify({ app: 'HVAC', version: 1, project: { design: {}, ducts: [], grilles: [], losses: [], ducts3d: raw.ductos3d } }));
  }
  const p = raw && raw.project ? raw.project : raw;
  if (p && typeof p === 'object' && p.ducts3d !== undefined && !filasValidas(p.ducts3d)) throw new Error('El fichero tiene la red 3D con un formato no válido.');
  if (!p || typeof p !== 'object' || !p.design || !Array.isArray(p.ducts) || !Array.isArray(p.grilles) || !Array.isArray(p.losses)) throw new Error('El fichero no es un proyecto HVAC válido.');
  return migrarVelocidades({ ...p, id: p.id || uid(), design: { ...defaultDesign(), ...p.design }, accessories: p.accessories ?? DEFAULT_ACCESSORIES.map(a => ({ ...a })), materials: p.materials ?? DEFAULT_MATERIALS.map(m => ({ ...m })), updatedAt: Date.now() });
}

/** Contenido del archivo de sesión (el mismo que «Guardar sesión»). */
export const textoSesion = (p: Project, edicion?: Edicion) => JSON.stringify({ app: 'HVAC', version: 1, savedAt: new Date().toISOString(), ...(edicion ? { edicion } : {}), project: p }, null, 2);

/** Guarda el proyecto en un .json. Devuelve el nombre del fichero ('' si se cancela). */
export async function saveToFile(p: Project, saveAsNew = false): Promise<string> {
  if (hasFileSystem()) {
    try {
      if (!handle || saveAsNew) handle = await w.showSaveFilePicker({ suggestedName: suggested(p), types: FILETYPES });
      const text = textoSesion(p, await marcaGuardado(p));
      const ws = await handle.createWritable(); await ws.write(text); await ws.close();
      marcar(p); return handle.name;
    } catch (e: any) { if (e?.name === 'AbortError') return ''; throw e; }
  }
  saveAs(new Blob([textoSesion(p, await marcaGuardado(p))], { type: 'application/json' }), suggested(p));
  marcar(p); return suggested(p);
}

/** Nombre de la sesión de cálculo de conductos: HVAC_<proyecto>_CALCULO_CONDUCTOS_DDMMAAAAHHMM.json (sin guiones en la fecha). */
export function nombreSesionConductos(p: Project, f = new Date()): string {
  const d = (n: number) => String(n).padStart(2, '0');
  return `HVAC_${slug(p.design.nombre || p.design.codigo || 'proyecto')}_CALCULO_CONDUCTOS_${d(f.getDate())}${d(f.getMonth() + 1)}${f.getFullYear()}${d(f.getHours())}${d(f.getMinutes())}.json`;
}
/** Guarda la sesión pidiendo siempre la carpeta (cuadro «Guardar como» con el nombre propuesto); sin esa función del navegador, descarga el archivo. */
export async function saveSesionConductos(p: Project): Promise<string> {
  const nombre = nombreSesionConductos(p); const text = textoSesion(p, await marcaGuardado(p));
  if (hasFileSystem()) {
    try {
      const h = await w.showSaveFilePicker({ suggestedName: nombre, id: 'hvac-sesiones', types: FILETYPES });
      const ws = await h.createWritable(); await ws.write(text); await ws.close(); marcar(p); return h.name;
    } catch (e: any) { if (e?.name === 'AbortError') return ''; throw e; }
  }
  saveAs(new Blob([text], { type: 'application/json' }), nombre); marcar(p); return nombre;
}

/** Abre un .json. Devuelve null si se cancela. */
export async function openFromFile(): Promise<{ project: Project; name: string; edicion: Edicion | null } | null> {
  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const [h] = await w.showOpenFilePicker({ types: FILETYPES, multiple: false });
      const file = await h.getFile(), txt = await file.text(); const project = parseProject(txt); handle = h; return { project, name: file.name, edicion: leerEdicion(txt) };
    } catch (e: any) { if (e?.name === 'AbortError') return null; throw e; }
  }
  return new Promise((resolve, reject) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => { const f = i.files?.[0]; if (!f) return resolve(null); try { const txt = await f.text(); resolve({ project: parseProject(txt), name: f.name, edicion: leerEdicion(txt) }); } catch (e) { reject(e); } };
    i.click();
  });
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Backup general (módulos 0–8: datos, ductos, rejillas, pérdidas, tablas…). Siempre descarga/pregunta; no cambia el fichero abierto. */
export async function backupToFile(p: Project): Promise<string> {
  const dt = new Date(); const stamp = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}_${pad(dt.getHours())}${pad(dt.getMinutes())}`;
  const name = `HVAC_BACKUP_${slug(p.design.codigo || p.design.nombre || 'proyecto')}_${stamp}.json`;
  const text = JSON.stringify({ app: 'HVAC', version: 1, tipo: 'backup', savedAt: dt.toISOString(), edicion: await marcaGuardado(p), project: p }, null, 2);
  if (hasFileSystem()) {
    try { const h = await w.showSaveFilePicker({ suggestedName: name, types: FILETYPES }); const ws = await h.createWritable(); await ws.write(text); await ws.close(); marcar(p); return h.name; }
    catch (e: any) { if (e?.name === 'AbortError') return ''; throw e; }
  }
  saveAs(new Blob([text], { type: 'application/json' }), name);
  marcar(p); return name;
}

/** Selecciona un .json de backup/proyecto sin tocar el fichero abierto. */
export async function restoreFromFile(): Promise<{ project: Project; name: string; edicion: Edicion | null } | null> {
  return new Promise((resolve, reject) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => { const f = i.files?.[0]; if (!f) return resolve(null); try { const txt = await f.text(); resolve({ project: parseProject(txt), name: f.name, edicion: leerEdicion(txt) }); } catch (e) { reject(e); } };
    i.click();
  });
}

/** Revisa un archivo recién leído contra lo que hay en pantalla. Devuelve false si el usuario decide no cargarlo; si se carga, deja registrada la versión de partida. */
export async function revisarImportacion(r: { project: Project; name: string; edicion: Edicion | null }, actual: Project, siempreConfirmar = false): Promise<boolean> {
  const a = await analizarImportacion({ project: r.project, edicion: r.edicion }, actual);
  if ((a.preguntar || siempreConfirmar) && !window.confirm(`«${r.name}»\n\n${a.texto}\n\n¿Cargarlo y sustituir lo que tienes ahora?`)) return false;
  await registrarApertura(r.project, r.edicion);
  return true;
}
