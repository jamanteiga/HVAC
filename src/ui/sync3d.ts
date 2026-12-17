import { useStore } from '../store';

/** ¿Esta pestaña es el visor 3D independiente (se abre con #visor3d)? */
export const ES_VISOR = typeof location !== 'undefined' && location.hash === '#visor3d';
const NOMBRE = 'hvac-ductos3d';
let canal: BroadcastChannel | null = null, remoto = false, ultima: unknown = null;

/** Sincroniza la tabla de Ductos 3D entre pestañas del mismo navegador: cada cambio local se envía a las demás, que lo aplican sin reenviarlo. */
export function iniciarSync3d() {
  if (typeof BroadcastChannel === 'undefined' || canal) return;
  const c = canal = new BroadcastChannel(NOMBRE); ultima = useStore.getState().project.ducts3d;
  useStore.subscribe(s => { const r = s.project.ducts3d; if (r === ultima) return; ultima = r; if (!remoto) c.postMessage({ t: 'rows', rows: r }); });
  c.onmessage = e => {
    const m = e.data as { t: string; rows?: any[] };
    if (m.t === 'rows' && m.rows) { remoto = true; try { useStore.getState().replaceRows('ducts3d', m.rows); } finally { remoto = false; ultima = useStore.getState().project.ducts3d; } }
    else if (m.t === 'pedir' && !ES_VISOR) c.postMessage({ t: 'rows', rows: useStore.getState().project.ducts3d });
  };
}
/** La pestaña del visor pide a la principal los datos más recientes. */
export const pedirDatos3d = () => { iniciarSync3d(); canal?.postMessage({ t: 'pedir' }); };
export function abrirVisor3dPestana() { iniciarSync3d(); window.open(location.href.split('#')[0] + '#visor3d', 'hvac-visor3d'); }
