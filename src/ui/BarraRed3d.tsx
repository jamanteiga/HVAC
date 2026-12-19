import { Ico3d } from './iconos3d';
import { Button } from '@fluentui/react-components';
import { useStore } from '../store';
import { guardaRed, ponBloque, bloqueDe } from '../io/redDuctos3d';
import type { DuctRow } from '../engine/types';
const C = 'ducts3d' as const;
/** Pregunta qué hacer con la red abierta antes de sustituirla. Devuelve false si se cancela. */
export async function resuelveRedAbierta(avisar: (m: string) => void): Promise<boolean> {
  const rows = (useStore.getState().project[C] ?? []) as DuctRow[]; if (!rows.length) return true;
  if (window.confirm(`Hay una red abierta (${rows.length} filas).\n\nAceptar: guardarla antes de continuar.\nCancelar: más opciones.`)) { const n = await guardaRed(rows); if (!n) return false; avisar(`Red guardada: ${n}`); return true; }
  return window.confirm('¿Continuar SIN guardar? Se perderá la red abierta.');
}
/** Acciones de red (las usan los botones y los atajos Ctrl+N / Ctrl+G del visor). */
export const redNuevo = async (avisar: (m: string) => void = () => {}) => { if (!(await resuelveRedAbierta(avisar))) return; const b = (window.prompt('Bloque de la nueva red (para el nombre del archivo)', '') ?? '').trim(); ponBloque(b); useStore.getState().replaceRows(C, []); avisar(`Red nueva${b ? ` del bloque ${b}` : ''}: crea la primera línea con «+ Principal»`); };
export const redCerrar = async (avisar: (m: string) => void = () => {}) => { const rows = (useStore.getState().project[C] ?? []) as DuctRow[]; if (!rows.length) return; if (!(await resuelveRedAbierta(avisar))) return; useStore.getState().replaceRows(C, []); avisar('Red cerrada'); };
export const redGuardar = async (avisar: (m: string) => void = () => {}) => { try { const n = await guardaRed((useStore.getState().project[C] ?? []) as DuctRow[]); if (n) avisar(`Red guardada: ${n}`); } catch (e) { avisar(`No se pudo guardar: ${(e as Error).message}`); } };
/** Nuevo · Cerrar · Guardar de la red de Ductos 3D (el módulo y el visor comparten estos botones). */
export function BarraRed3d({ avisar = () => {} }: { avisar?: (m: string) => void }) {
  const rows = useStore(s => s.project[C]) ?? [];
  const nuevo = () => redNuevo(avisar), cerrar = () => redCerrar(avisar), guardar = () => redGuardar(avisar);
  return <>
    <Button size="small" data-testid="red-nuevo" title="Crea desde cero una nueva red de ductos 3D" onClick={nuevo} style={{ height: 'auto', minWidth: 62, padding: '3px 5px' }}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, opacity: 1 }}><Ico3d id="redNuevo" /><span style={{ fontSize: 10.5, lineHeight: '12px' }}>Nuevo</span></span></Button>
    <Button size="small" data-testid="red-cerrar" disabled={!rows.length} title="Cierra el árbol actual (pregunta si quieres guardarlo)" onClick={cerrar} style={{ height: 'auto', minWidth: 62, padding: '3px 5px' }}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, opacity: (!rows.length ? 0.45 : 1) }}><Ico3d id="redCerrar" /><span style={{ fontSize: 10.5, lineHeight: '12px' }}>Cerrar</span></span></Button>
    <Button size="small" data-testid="red-guardar" disabled={!rows.length} title={`Guarda la red actual como HVAC_DUCTOS3D-${bloqueDe(rows as DuctRow[]) || 'BLOQUE'}-DDMMAAAAHHMM.json`} onClick={guardar} style={{ height: 'auto', minWidth: 62, padding: '3px 5px' }}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, opacity: (!rows.length ? 0.45 : 1) }}><Ico3d id="redGuardar" /><span style={{ fontSize: 10.5, lineHeight: '12px' }}>Guardar</span></span></Button>
  </>;
}
