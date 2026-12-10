import { saveAs } from 'file-saver';
import { Project } from '../engine/types';
import { useStore, useSave } from '../store';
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

/** Valida y completa un proyecto leído de fichero. */
export function parseProject(text: string): Project {
  const raw = JSON.parse(text);
  const p = raw && raw.project ? raw.project : raw;
  if (!p || typeof p !== 'object' || !p.design || !Array.isArray(p.ducts) || !Array.isArray(p.grilles) || !Array.isArray(p.losses)) throw new Error('El fichero no es un proyecto HVAC válido.');
  return migrarVelocidades({ ...p, id: p.id || uid(), design: { ...defaultDesign(), ...p.design }, accessories: p.accessories ?? DEFAULT_ACCESSORIES.map(a => ({ ...a })), materials: p.materials ?? DEFAULT_MATERIALS.map(m => ({ ...m })), updatedAt: Date.now() });
}

/** Contenido del archivo de sesión (el mismo que «Guardar sesión»). */
export const textoSesion = (p: Project) => JSON.stringify({ app: 'HVAC', version: 1, savedAt: new Date().toISOString(), project: p }, null, 2);

/** Guarda el proyecto en un .json. Devuelve el nombre del fichero ('' si se cancela). */
export async function saveToFile(p: Project, saveAsNew = false): Promise<string> {
  const text = textoSesion(p);
  if (hasFileSystem()) {
    try {
      if (!handle || saveAsNew) handle = await w.showSaveFilePicker({ suggestedName: suggested(p), types: FILETYPES });
      const ws = await handle.createWritable(); await ws.write(text); await ws.close();
      marcar(p); return handle.name;
    } catch (e: any) { if (e?.name === 'AbortError') return ''; throw e; }
  }
  saveAs(new Blob([text], { type: 'application/json' }), suggested(p));
  marcar(p); return suggested(p);
}

/** Abre un .json. Devuelve null si se cancela. */
export async function openFromFile(): Promise<{ project: Project; name: string } | null> {
  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const [h] = await w.showOpenFilePicker({ types: FILETYPES, multiple: false });
      const file = await h.getFile(); const project = parseProject(await file.text()); handle = h; return { project, name: file.name };
    } catch (e: any) { if (e?.name === 'AbortError') return null; throw e; }
  }
  return new Promise((resolve, reject) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => { const f = i.files?.[0]; if (!f) return resolve(null); try { resolve({ project: parseProject(await f.text()), name: f.name }); } catch (e) { reject(e); } };
    i.click();
  });
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Backup general (módulos 0–8: datos, ductos, rejillas, pérdidas, tablas…). Siempre descarga/pregunta; no cambia el fichero abierto. */
export async function backupToFile(p: Project): Promise<string> {
  const dt = new Date(); const stamp = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}_${pad(dt.getHours())}${pad(dt.getMinutes())}`;
  const name = `HVAC_BACKUP_${slug(p.design.codigo || p.design.nombre || 'proyecto')}_${stamp}.json`;
  const text = JSON.stringify({ app: 'HVAC', version: 1, tipo: 'backup', savedAt: dt.toISOString(), project: p }, null, 2);
  if (hasFileSystem()) {
    try { const h = await w.showSaveFilePicker({ suggestedName: name, types: FILETYPES }); const ws = await h.createWritable(); await ws.write(text); await ws.close(); marcar(p); return h.name; }
    catch (e: any) { if (e?.name === 'AbortError') return ''; throw e; }
  }
  saveAs(new Blob([text], { type: 'application/json' }), name);
  marcar(p); return name;
}

/** Selecciona un .json de backup/proyecto sin tocar el fichero abierto. */
export async function restoreFromFile(): Promise<{ project: Project; name: string } | null> {
  return new Promise((resolve, reject) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => { const f = i.files?.[0]; if (!f) return resolve(null); try { resolve({ project: parseProject(await f.text()), name: f.name }); } catch (e) { reject(e); } };
    i.click();
  });
}
