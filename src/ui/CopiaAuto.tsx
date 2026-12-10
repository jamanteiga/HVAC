import { useEffect } from 'react';
import { Button } from '@fluentui/react-components';
import { activarAuto, desactivarAuto, hayAutoCopia, retomarAuto, useAuto } from '../io/autoCopia';

const hora = (t: number | null) => (t ? new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '');
/** Botón de copia automática: elige un archivo una vez y guarda el proyecto en él cada 2 minutos (si ha cambiado). */
export function CopiaAuto() {
  const { activo, pendiente, nombre, ultimo, error } = useAuto();
  useEffect(() => { void retomarAuto(false); }, []);
  if (!hayAutoCopia()) return null; // requiere File System Access (Chrome / Edge)
  if (pendiente) return <Button size="small" appearance="primary" title={`Retomar la copia automática en «${nombre}» (el navegador pide confirmar el permiso)`} onClick={() => void retomarAuto(true)}>Reanudar copia auto</Button>;
  if (!activo) return <Button size="small" title="Guarda el proyecto automáticamente cada 2 minutos en un archivo .json que eliges una sola vez" onClick={() => void activarAuto()}>Copia auto</Button>;
  return <Button size="small" data-testid="copia-auto" title={`Copia automática cada 2 min en «${nombre}»${ultimo ? ` · última a las ${hora(ultimo)}` : ''}${error ? ` · ERROR: ${error}` : ''}. Clic: desactivar`} style={error ? { borderColor: 'var(--err)', color: 'var(--err)' } : undefined} onClick={() => desactivarAuto()}>{error ? 'Copia auto: error' : 'Copia auto ✓'} {!error && hora(ultimo)}</Button>;
}
