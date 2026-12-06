import { lazy, type ComponentType } from 'react';

/** React.lazy que sobrevive a un despliegue nuevo: si el archivo ya no existe (index en caché), recarga la página una vez;
 *  si sigue fallando, muestra un aviso en lugar de romper toda la pantalla. */
export function lazyRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try { const m = await factory(); try { sessionStorage.removeItem('hvac-recarga'); } catch { /* sin storage */ } return m; }
    catch {
      let ya = false; try { ya = sessionStorage.getItem('hvac-recarga') === '1'; if (!ya) sessionStorage.setItem('hvac-recarga', '1'); } catch { ya = true; }
      if (!ya) { location.reload(); return new Promise<never>(() => {}); }
      const Aviso = (() => <div style={{ padding: 12, color: 'var(--err)', fontWeight: 600 }}>No se pudo cargar esta parte. Pulsa Ctrl+F5 para recargar la página.</div>) as unknown as T;
      return { default: Aviso };
    }
  });
}
