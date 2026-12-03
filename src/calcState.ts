import { useCallback } from 'react';
import { useStore } from './store';

/** Como useState, pero el valor se guarda en el proyecto (project.calc): sobrevive a recargas, entra en el backup y se conserva al cambiar de módulo. */
export function usePS<T>(key: string, init: T): [T, (v: T | ((p: T) => T)) => void] {
  const raw = useStore(s => s.project.calc?.[key]) as T | undefined;
  const val = raw === undefined ? init : raw;
  const set = useCallback((x: T | ((p: T) => T)) => {
    useStore.setState(s => {
      const cur = (s.project.calc?.[key] as T | undefined) ?? init;
      const nv = typeof x === 'function' ? (x as (p: T) => T)(cur) : x;
      return { project: { ...s.project, calc: { ...s.project.calc, [key]: nv }, updatedAt: Date.now() } };
    });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [val, set];
}
