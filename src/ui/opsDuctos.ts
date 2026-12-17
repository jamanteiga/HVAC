import { useStore } from '../store';
import { nivelesDuctos, descendientes, nuevaLinea, codigoContinuacion } from '../engine/ducts';
import type { DuctRow } from '../engine/types';

const VACIO: DuctRow[] = [];
export type Colec = 'ducts' | 'ducts3d';

/** Operaciones de ramas sobre la tabla de ductos (la del 2 o la del 3D). Siempre leen el estado actual del store, así que sirven igual desde la tabla que desde el visor 3D. */
export function crearOps(C: Colec, onNueva: (uid: string) => void) {
  const filas = () => (useStore.getState().project[C] ?? VACIO);
  const crear = (at: { uid: string; where: 'above' | 'below' } | null, patch: Partial<DuctRow>) => {
    const st = useStore.getState(), antes = new Set(filas().map(r => r.uid)); st.add(C, at);
    const nueva = filas().find(r => !antes.has(r.uid)); if (nueva) { useStore.getState().update(C, nueva.uid, patch); useStore.getState().setSelected(C, nueva.uid); onNueva(nueva.uid); }
  };
  const heredar = (b?: DuctRow) => (b ? { bloque: b.bloque, sistema: b.sistema, equipo: b.equipo, forma: b.forma, tipo: b.tipo, aire: b.aire, espesor3d: b.espesor3d } : {});
  // Una continuación es la misma línea en otra zona: además hereda velocidad teórica, ØDh del diagrama, plenum, elemento y marcas.
  const heredarCont = (b: DuctRow) => ({ ...heredar(b), velTeorica: b.velTeorica ?? null, dhDiagrama: b.dhDiagrama ?? null, plenum: b.plenum, elemento: b.elemento, funcional: b.funcional, detalle: b.detalle, soportado: b.soportado });
  const ramal = (base: DuctRow | undefined, nombre = '', q: number | null = null) => {
    if (!base) return; const D = filas(), nv = (nivelesDuctos(D).get(base.uid) ?? 1) + 1, ds = descendientes(D, base.uid), ult = ds.length ? D.filter(r => ds.includes(r.uid)).pop()! : base;
    crear({ uid: ult.uid, where: 'below' }, { padre: base.uid, linea: nombre, codigo: nuevaLinea(D, nv), eCaudal: q, ...heredar(base) });
  };
  // La continuación (2B → 2BC) se coloca justo debajo de su tramo, no al final de la tabla ni tras sus ramales.
  const continuacion = (base: DuctRow | undefined) => {
    if (!base) return; const D = filas();
    crear({ uid: base.uid, where: 'below' }, { padre: base.padre ?? null, continuaDe: base.uid, linea: base.linea ?? '', codigo: codigoContinuacion(D, base.codigo || String(nivelesDuctos(D).get(base.uid) ?? 1)), eCaudal: base.eCaudal ?? null, ...heredarCont(base) });
  };
  /** Trifurcación: del tramo salen dos ramales distintos y una tercera salida que es su continuación (3B → 3BC); el caudal se reparte a tercios y el tramo suma las tres salidas. */
  const trifurcar = (base: DuctRow | undefined) => {
    if (!base) return; const q = base.eCaudal ?? null, red = (x: number) => Math.round(x * 100) / 100, t = q != null ? red(q / 3) : null;
    const antes = new Set(filas().map(r => r.uid)); continuacion(base);
    const c = filas().find(r => !antes.has(r.uid)); // la continuación lleva el resto, de modo que las tres salidas suman exactamente el caudal del tramo
    if (c && q != null) useStore.getState().update(C, c.uid, { eCaudal: red(q - 2 * (t as number)) });
    for (let k = 0; k < 2; k++) {
      const P = filas(), b = P.find(r => r.uid === base.uid)!, nv = (nivelesDuctos(P).get(b.uid) ?? 1) + 1, ds = descendientes(P, b.uid), ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : b;
      crear({ uid: ult.uid, where: 'below' }, { padre: b.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: t, ...heredar(b) });
    }
  };
  /** Bifurcación: continuación del tramo (3B → 3BC, con sus propias medidas) y dos ramales que cuelgan de ella y reparten su caudal a partes iguales. */
  const bifurcar = (base: DuctRow | undefined) => {
    if (!base) return; const q = base.eCaudal ?? null, antes = new Set(filas().map(r => r.uid));
    continuacion(base);
    const cont = filas().find(r => !antes.has(r.uid)); if (!cont) return;
    useStore.getState().update(C, cont.uid, { bifurca: true });
    for (let k = 0; k < 2; k++) {
      const P = filas(), nv = (nivelesDuctos(P).get(cont.uid) ?? 1) + 1, ds = descendientes(P, cont.uid), ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : P.find(r => r.uid === cont.uid)!;
      crear({ uid: ult.uid, where: 'below' }, { padre: cont.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: q != null ? Math.round(q / 2 * 100) / 100 : null, ...heredar(cont) });
    }
  };
  return { crear, ramal, continuacion, trifurcar, bifurcar, heredar, heredarCont };
}
