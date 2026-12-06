// Enlace con INV3D (CAD web): envía el componente del módulo 6 para crearlo allí como pieza.
// - Si INV3D está abierto en otra pestaña del mismo sitio (jamanteiga.github.io), se le manda por BroadcastChannel
//   y lo inserta en el documento activo (en un ensamblaje, unido a la boca libre seleccionada).
// - Si no, se abre INV3D en una pestaña nueva con el componente en la dirección (#hvac=…).
import type { Escena } from '../engine/escena3d';

export interface Inv3dPayload {
  v: 1; from: 'HVAC'; id: string;
  titulo: string; copic?: string;
  /** Especificación del generador de espirotubo de INV3D (pieza paramétrica con sus bocas) */
  spiro?: Record<string, unknown>;
  /** Geometría del módulo 6 (se reconstruye en INV3D como sólido) */
  escena?: Escena;
}

const CH = 'inv3d-link';
/** Dirección de INV3D: junto a HVAC en el mismo sitio de GitHub Pages; en local, la publicada */
export function inv3dUrl(): string {
  try { const saved = localStorage.getItem('hvac.inv3dUrl'); if (saved) return saved; } catch { /* sin almacenamiento */ }
  if (/\.github\.io$/.test(location.hostname)) return new URL('../INV3D/', location.href).href;
  return 'https://jamanteiga.github.io/INV3D/';
}
const b64url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Envía el componente. Devuelve cómo se entregó: 'tab' (INV3D abierto) o 'new' (pestaña nueva) */
export async function enviarAInv3d(p: Omit<Inv3dPayload, 'v' | 'from' | 'id'>): Promise<'tab' | 'new'> {
  const payload: Inv3dPayload = { v: 1, from: 'HVAC', id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, ...p };
  // 1) ¿hay un INV3D abierto en este navegador (mismo sitio)?
  if ('BroadcastChannel' in window) {
    const bc = new BroadcastChannel(CH);
    const ok = await new Promise<boolean>((res) => {
      const t = setTimeout(() => res(false), 700);
      bc.onmessage = (e) => { if (e.data?.type === 'ack' && e.data.id === payload.id) { clearTimeout(t); res(true); } };
      bc.postMessage({ type: 'insert', payload });
    });
    bc.close();
    if (ok) return 'tab';
  }
  // 2) pestaña nueva con el componente en la dirección
  window.open(`${inv3dUrl()}#hvac=${b64url(JSON.stringify(payload))}`, '_blank', 'noopener');
  return 'new';
}
