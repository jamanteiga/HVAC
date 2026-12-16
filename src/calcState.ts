import { useCallback } from 'react';
import { useStore } from './store';

/** Como useState, pero el valor se guarda en el proyecto (project.calc): sobrevive a recargas, entra en el backup y se conserva al cambiar de módulo. */
/** Campos (flecha f, f1, f2) cuyo último valor escrito se recuerda en el navegador y se propone al abrir otra ficha. */
const RE_ULT = /\.(f|f1|f2)$/;
const KOFF = 'hvac.ult.off';
export const ultimosActivos = (): boolean => { try { return localStorage.getItem(KOFF) !== '1'; } catch { return true; } };
export const fijarUltimosActivos = (on: boolean) => { try { if (on) localStorage.removeItem(KOFF); else localStorage.setItem(KOFF, '1'); } catch { /* sin almacenamiento */ } };
const leerUlt = (key: string): string | null => { const m = RE_ULT.exec(key); if (!m || !ultimosActivos()) return null; try { return localStorage.getItem('hvac.ult.' + m[1]); } catch { return null; } };
/** Registro de las claves de datos que usa cada ficha de los módulos 6 y 7 (para «Guardar caso»). */
let fichaAct = '';
const registro: Record<string, Map<string, unknown>> = {};
export const fijarFicha = (sub: string) => { fichaAct = sub; };
/** Claves de la ficha con su valor inicial (el que se usa mientras nadie escribe). */
export const clavesDeFicha = (sub: string): [string, unknown][] => [...(registro[sub] ?? new Map())].sort((a, b) => a[0].localeCompare(b[0]));
export function usePS<T>(key: string, init: T): [T, (v: T | ((p: T) => T)) => void] {
  if (fichaAct) (registro[fichaAct] ??= new Map()).set(key, init);
  const raw = useStore(s => s.project.calc?.[key]) as T | undefined;
  const ult = typeof init === 'string' ? leerUlt(key) : null;
  const val = raw === undefined ? (ult != null && ult !== '' ? (ult as unknown as T) : init) : raw;
  const set = useCallback((x: T | ((p: T) => T)) => {
    useStore.setState(s => {
      const cur = (s.project.calc?.[key] as T | undefined) ?? init;
      const nv = typeof x === 'function' ? (x as (p: T) => T)(cur) : x;
      const m = RE_ULT.exec(key); if (m && typeof nv === 'string' && nv.trim() !== '') { try { localStorage.setItem('hvac.ult.' + m[1], nv); } catch { /* sin almacenamiento */ } }
      return { project: { ...s.project, calc: { ...s.project.calc, [key]: nv }, updatedAt: Date.now() } };
    });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [val, set];
}
