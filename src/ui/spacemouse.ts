// Ratón 3D (3Dconnexion SpaceMouse y compatibles) mediante WebHID (Chrome y Edge). Entrega los 6 ejes normalizados (≈ −1…1) y los botones.
interface HidDev { collections?: { usagePage: number; usage: number }[]; opened: boolean; productName: string; vendorId: number; open: () => Promise<void>; close: () => Promise<void>; addEventListener: (t: string, f: (e: never) => void) => void; removeEventListener: (t: string, f: (e: never) => void) => void }
interface HidApi { requestDevice: (o: { filters: { vendorId?: number; usagePage?: number; usage?: number }[] }) => Promise<HidDev[]>; getDevices: () => Promise<HidDev[]> }
const hid = () => (navigator as unknown as { hid?: HidApi }).hid;
const FILTROS = [{ vendorId: 0x256f }, { vendorId: 0x046d }, { usagePage: 0x01, usage: 0x08 }]; // 3Dconnexion, Logitech (antiguos) y cualquier «controlador multieje» HID
const esSM = (d: HidDev) => d.vendorId === 0x256f || !!d.collections?.some(c => c.usagePage === 0x01 && c.usage === 0x08) || (d.vendorId === 0x046d && /space|3dconnexion/i.test(d.productName));
export const hayWebHID = () => !!hid();
export interface Conexion { nombre: string; cerrar: () => void }

async function abre(d: HidDev, onEje: (v: number[]) => void, onBoton: (mascara: number) => void, onCierre: () => void): Promise<Conexion> {
  if (!d.opened) await d.open();
  const v = [0, 0, 0, 0, 0, 0]; let bt = 0;
  const f = (e: { reportId: number; data: DataView }) => {
    const dv = e.data;
    if (e.reportId === 1) { if (dv.byteLength >= 12) for (let i = 0; i < 6; i++) v[i] = dv.getInt16(i * 2, true); else if (dv.byteLength >= 6) for (let i = 0; i < 3; i++) v[i] = dv.getInt16(i * 2, true); onEje(v.map(x => Math.max(-1, Math.min(1, x / 350)))); }
    else if (e.reportId === 2 && dv.byteLength >= 6) { for (let i = 0; i < 3; i++) v[3 + i] = dv.getInt16(i * 2, true); onEje(v.map(x => Math.max(-1, Math.min(1, x / 350)))); }
    else if (e.reportId === 3) { let m = 0; for (let i = 0; i < Math.min(4, dv.byteLength); i++) m |= dv.getUint8(i) << (8 * i); const nuevos = m & ~bt; bt = m; if (nuevos) onBoton(nuevos); }
  };
  d.addEventListener('inputreport', f as never);
  const des = (ev: { device?: HidDev }) => { if (!ev.device || ev.device === d) { onCierre(); } };
  (hid() as unknown as { addEventListener: (t: string, f: (e: never) => void) => void }).addEventListener('disconnect', des as never);
  return { nombre: d.productName || 'Ratón 3D', cerrar: () => { d.removeEventListener('inputreport', f as never); onEje([0, 0, 0, 0, 0, 0]); void d.close().catch(() => {}); } };
}
/** Pide al usuario elegir el dispositivo (requiere un clic) y lo abre */
export async function conectar(onEje: (v: number[]) => void, onBoton: (m: number) => void, onCierre: () => void): Promise<Conexion> {
  const h = hid(); if (!h) throw new Error('Este navegador no admite WebHID (usa Chrome o Edge).');
  const ds = await h.requestDevice({ filters: FILTROS }); if (!ds.length) throw new Error('No se ha elegido ningún dispositivo.');
  return abre(ds[0], onEje, onBoton, onCierre);
}
/** Reconecta sin preguntar si el navegador ya tiene permiso concedido */
export async function autoconectar(onEje: (v: number[]) => void, onBoton: (m: number) => void, onCierre: () => void): Promise<Conexion | null> {
  const h = hid(); if (!h) return null; const d = (await h.getDevices()).find(esSM); if (!d) return null; try { return await abre(d, onEje, onBoton, onCierre); } catch { return null; }
}

/** Avisa cuando se enchufa un ratón 3D que el navegador ya conoce, para conectarlo sin que el usuario haga nada. Devuelve la función que lo desactiva. */
export function alEnchufar(f: () => void): () => void {
  const h = hid() as unknown as { addEventListener?: (t: string, f: (e: never) => void) => void; removeEventListener?: (t: string, f: (e: never) => void) => void } | undefined;
  const g = () => f(); h?.addEventListener?.('connect', g as never); window.addEventListener('focus', g);
  return () => { h?.removeEventListener?.('connect', g as never); window.removeEventListener('focus', g); };
}
