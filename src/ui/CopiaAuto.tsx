import { useEffect } from 'react';
import { Button } from '@fluentui/react-components';
import { activarAuto, desactivarAuto, fijarMinutos, hayAutoCopia, MINUTOS_AUTOCOPIA, retomarAuto, useAuto } from '../io/autoCopia';

const hora = (t: number | null) => (t ? new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '');
/** Botón de copia automática: elige un archivo una vez y guarda el proyecto en él cada 2 minutos (si ha cambiado). */
export function CopiaAuto() {
  const { activo, pendiente, nombre, ultimo, error, minutos } = useAuto();
  useEffect(() => { void retomarAuto(false); }, []);
  if (!hayAutoCopia()) return null; // requiere File System Access (Chrome / Edge)
  const lista = <label title="Cada cuántos minutos se guarda automáticamente (si hay cambios)" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}><select data-testid="copia-auto-min" value={minutos} onChange={e => fijarMinutos(Number(e.target.value))} style={{ font: 'inherit', fontSize: 12, padding: '2px 3px' }}>{MINUTOS_AUTOCOPIA.map(m => <option key={m} value={m}>{m}</option>)}</select>min</label>;
  if (pendiente) return <><Button size="small" appearance="primary" title={`Retomar la copia automática en la carpeta «${nombre}» (el navegador pide confirmar el permiso)`} onClick={() => void retomarAuto(true)}>Reanudar copia auto</Button>{lista}</>;
  if (!activo) return <><Button size="small" title="Cada cierto tiempo (lo eliges en la lista) guarda una sesión de Ductos (como «Guardar sesión») en una carpeta que eliges una sola vez, con el nombre NOMBRE_PROYECTO_CALCULOS_CONDUCTOS_EXCEL_FECHA-HORA-MINUTO" onClick={() => void activarAuto()}>Copia auto</Button>{lista}</>;
  return <><Button size="small" data-testid="copia-auto" title={`Copia automática cada ${minutos} min en la carpeta «${nombre}»${ultimo ? ` · última a las ${hora(ultimo)}` : ''}${error ? ` · ERROR: ${error}` : ''}. Clic: desactivar`} style={error ? { borderColor: 'var(--err)', color: 'var(--err)' } : undefined} onClick={() => desactivarAuto()}>{error ? 'Copia auto: error' : 'Copia auto ✓'} {!error && hora(ultimo)}</Button>{lista}</>;
}
