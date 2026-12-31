import { rangoToma, piezas3d } from '../engine/ductos3dPiezas';
import { bloqueActual } from '../io/redDuctos3d';
import { useStore } from '../store';
import { planMoverPieza, type PiezaSel, type RefPieza } from '../engine/moverPieza3d';
import { nivelesDuctos, descendientes, nuevaLinea, codigoContinuacion } from '../engine/ducts';
import type { DuctRow, Dir3, PuntoFicha } from '../engine/types';
import { layout3d, riteMin, raizDe, DIRS, AJUSTES3D, carasToma, ejeAnchoBase } from '../engine/ductos3d';
import { motivoNoInsertar, type CompItem } from '../engine/ductos3dComp';
import { giraHacia, parcheSentido } from '../engine/ductos3dNodo';
import { calcularSpoolsLim, type LimitesSpool } from '../engine/spools3d';
import { tipoBaseDeFila } from '../engine/componentesLinea';
import { BRIDAS } from './fichas3d';
import { penetracion2De } from '../engine/bridas3d';
import { ESPIRO_DIAMETROS, espiroSup, espiroSerie } from '../engine/components';
import { planPartir, planUnir, aplicaUnir, planArrastre } from '../engine/ductos3dEdit';

const VACIO: DuctRow[] = [];
export type Colec = 'ducts' | 'ducts3d';

/** Operaciones de ramas sobre la tabla de ductos (la del 2 o la del 3D). Siempre leen el estado actual del store, así que sirven igual desde la tabla que desde el visor 3D. */
export function crearOps(C: Colec, onNueva: (uid: string) => void, onAviso: (m: string) => void = () => {}) {
  const filas = () => (useStore.getState().project[C] ?? VACIO);
  const crear = (at: { uid: string; where: 'above' | 'below' } | null, patch: Partial<DuctRow>) => {
    const st = useStore.getState(), antes = new Set(filas().map(r => r.uid)); st.add(C, at);
    const nueva = filas().find(r => !antes.has(r.uid)); if (nueva) { useStore.getState().update(C, nueva.uid, C === 'ducts3d' && !patch.bloque && bloqueActual() ? { bloque: bloqueActual(), ...patch } : patch); useStore.getState().setSelected(C, nueva.uid); onNueva(nueva.uid); }
  };
  const heredar = (b?: DuctRow) => (b ? { bloque: b.bloque, sistema: b.sistema, equipo: b.equipo, forma: b.forma, tipo: b.tipo, aire: b.aire, espesor3d: b.espesor3d } : {});
  // Una continuación es la misma línea en otra zona: además hereda velocidad teórica, ØDh del diagrama, plenum, elemento y marcas.
  const heredarCont = (b: DuctRow) => ({ ...heredar(b), eDiam: b.eDiam, eAncho: b.eAncho, eAlto: b.eAlto, fDiam: b.fDiam, fAncho: b.fAncho, fAlto: b.fAlto, velTeorica: b.velTeorica ?? null, dhDiagrama: b.dhDiagrama ?? null, plenum: b.plenum, elemento: b.elemento, funcional: b.funcional, detalle: b.detalle, soportado: b.soportado });
  const ramal = (base: DuctRow | undefined, nombre = '', q: number | null = null) => {
    if (!base) return; const D = filas(), nv = (nivelesDuctos(D).get(base.uid) ?? 1) + 1, ds = descendientes(D, base.uid), ult = ds.length ? D.filter(r => ds.includes(r.uid)).pop()! : base;
    crear({ uid: ult.uid, where: 'below' }, { padre: base.uid, linea: nombre, codigo: nuevaLinea(D, nv), eCaudal: q, ...heredar(base) });
  };
  // La continuación (2B → 2BC) se coloca justo debajo de su tramo, no al final de la tabla ni tras sus ramales.
  const continuacion = (base: DuctRow | undefined) => {
    if (!base) return; const D = filas(), antes = new Set(D.map(r => r.uid)), previas = D.filter(r => r.continuaDe === base.uid).map(r => r.uid);
    crear({ uid: base.uid, where: 'below' }, { padre: base.padre ?? null, continuaDe: base.uid, linea: base.linea ?? '', codigo: codigoContinuacion(D, base.codigo || String(nivelesDuctos(D).get(base.uid) ?? 1)), eCaudal: base.eCaudal ?? null, ...heredarCont(base) });
    // Si el tramo ya tenía continuación, la nueva se intercala en la cadena (base → nueva → anterior) en vez de quedar dos continuaciones del mismo tramo, superpuestas.
    const nueva = filas().find(r => !antes.has(r.uid)); if (nueva) for (const u of previas) useStore.getState().update(C, u, { continuaDe: nueva.uid });
  };
  /** Medidas de un tramo cuya sección se escala por f (misma velocidad: sección ∝ caudal): circular redondea a 10 mm (espiro: siguiente de la serie), rectangular conserva el alto y
   *  escala el ancho a múltiplos de 10 mm, respetando la relación máxima 3,5:1. */
  const medidasEscala = (t: { forma: string; espiro?: boolean; d: number; a: number; h: number }, f: number): Partial<DuctRow> => {
    if (t.forma === 'circ') { const d0 = Math.sqrt(f) * t.d, d = t.espiro ? (ESPIRO_DIAMETROS.find(x => x >= d0 - 1e-6) ?? ESPIRO_DIAMETROS[ESPIRO_DIAMETROS.length - 1]) : Math.max(100, Math.ceil(d0 / 10) * 10); return { fDiam: d, eDiam: d, medAuto: true }; }
    let a = Math.max(100, Math.ceil(t.a * f / 10) * 10), h = t.h; const mx = Math.max(a, h), mn = Math.min(a, h);
    if (mx / mn > 3.5) { const nuevo = Math.ceil(mx / 3.5 / 10) * 10; if (a < h) a = nuevo; else h = nuevo; }
    return { fAncho: a, fAlto: h, eAncho: a, eAlto: h, medAuto: true };
  };
  /** Salidas laterales de una trifurcación (solo en el 3D): una a cada lado del eje del tramo (si el tramo va por X, ±Y; si no, ±X; si es vertical, ±Y), con medidas para la misma velocidad
   *  y derivación en Te (cruce simple) si es rectangular, en vez de nacer solapadas con 200 mm y el mismo sentido. */
  const salidasLaterales = (b: DuctRow, qRamal: number | null, qTramo: number | null): Partial<DuctRow>[] => {
    if (C !== 'ducts3d') return [{}, {}];
    const t = layout3d(filas()).get(b.uid); if (!t) return [{}, {}];
    const lat: [Dir3, Dir3] = Math.abs(t.v[2]) > 0.9 || Math.abs(t.v[0]) > 0.5 ? ['+Y', '-Y'] : ['+X', '-X'];
    const f = qRamal != null && qTramo ? Math.min(1, Math.max(0.1, qRamal / qTramo)) : 0.5, med = medidasEscala(t, f), caras = carasToma(t.v);
    // El ramal sale directo de la cara del principal (toma lateral a 90° en el punto medio del tramo): el principal no se parte ni se crea ningún tubo intermedio.
    // La toma exige que la cara sea una cara real del tramo: en un ducto rectangular girado sobre su eje (sección no alineada con los ejes del mundo) no la hay, y entonces el ramal sale como antes (cruce simple).
    const ex = (t.ex ?? ejeAnchoBase(t.v)) as number[], ey = [t.v[1] * ex[2] - t.v[2] * ex[1], t.v[2] * ex[0] - t.v[0] * ex[2], t.v[0] * ex[1] - t.v[1] * ex[0]];
    const sobreCara = (dir: Dir3) => { if (t.forma === 'circ') return true; const n = DIRS.find(d => d.d === dir)!.v; return Math.abs(n[0] * ex[0] + n[1] * ex[1] + n[2] * ex[2]) > 0.99 || Math.abs(n[0] * ey[0] + n[1] * ey[1] + n[2] * ey[2]) > 0.99; };
    // La toma va en el centro del tramo RECTO libre (entre los recortes de codos, reducciones y derivaciones de sus extremos): nunca sobre un codo.
    const rg = rangoToma(t.long, piezas3d([...layout3d(filas()).values()]).trim.get(b.uid), t.forma === 'circ' ? (med.fDiam ?? t.d) : Math.max(med.fAncho ?? t.a, med.fAlto ?? t.h)), dToma = Math.round((rg.lo + rg.hi) / 2);
    return lat.map(dir => caras.includes(dir) && sobreCara(dir) && rg.ok ? { dir, ...med, toma: { d: dToma, cara: dir, ang: 90 as const, hacia: 1 as const }, elemento: 'Toma lateral 90°' } : { dir, ...med, ...(t.forma === 'rect' ? { derivTipo: 'cruce' as const } : {}) });
  };
  /** Ramal nuevo con valores sensatos (3D): sale hacia un lado libre del eje, con la misma sección que el tramo (se reescala al dar el caudal) y derivación en zapato si es rectangular. */
  const ramalAuto = (base: DuctRow | undefined, nombre = '', q: number | null = null) => {
    if (!base) return; const antes = new Set(filas().map(r => r.uid)); ramal(base, nombre, q);
    if (C !== 'ducts3d') return; const n = filas().find(r => !antes.has(r.uid)); if (!n) return;
    const usados = new Set(filas().filter(r => r.padre === base.uid && r.uid !== n.uid).map(r => r.dir)), lados = salidasLaterales(base, 1, 1), patch = lados.find(x => !usados.has(x.dir as Dir3)) ?? lados[0];
    if (patch.dir) useStore.getState().update(C, n.uid, { ...patch, ...parcheSentido(DIRS.find(d => d.d === patch.dir)!.v) });
  };
  /** Trifurcación: del tramo salen dos ramales distintos y una tercera salida que es su continuación (3B → 3BC); el caudal se reparte a tercios y el tramo suma las tres salidas. */
  const trifurcar = (base: DuctRow | undefined) => {
    if (!base) return; const q = base.eCaudal ?? null, red = (x: number) => Math.round(x * 100) / 100, t = q != null ? red(q / 3) : null;
    const antes = new Set(filas().map(r => r.uid)); continuacion(base);
    const c = filas().find(r => !antes.has(r.uid)); // la continuación lleva el resto, de modo que las tres salidas suman exactamente el caudal del tramo
    if (c && q != null) useStore.getState().update(C, c.uid, { eCaudal: red(q - 2 * (t as number)) });
    const sal = salidasLaterales(base, t, q);
    for (let k = 0; k < 2; k++) {
      const P = filas(), b = P.find(r => r.uid === base.uid)!, nv = (nivelesDuctos(P).get(b.uid) ?? 1) + 1, ds = descendientes(P, b.uid), ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : b;
      crear({ uid: ult.uid, where: 'below' }, { padre: b.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: t, ...heredar(b), ...sal[k] });
    }
  };
  /** Te: UN ramal lateral perpendicular que sale directo de la cara del tramo (toma lateral) y se lleva la mitad del caudal. El tramo principal sigue entero: no se crea ningún tubo de continuación.
   *  Lo que ya continuaba detrás del tramo (continuaciones existentes, que heredaban el caudal de entrada) solo recibe lo que no se lleva el ramal. */
  /** Comprueba que el tramo tiene recto libre para una toma lateral (fuera de codos, reducciones y derivaciones de sus extremos). Devuelve el motivo si no cabe. */
  const sinSitioToma = (b: DuctRow): string | null => {
    if (C !== 'ducts3d') return null; const lay = layout3d(filas()), t = lay.get(b.uid); if (!t) return null;
    const med = medidasEscala(t, 0.5), rg = rangoToma(t.long, piezas3d([...lay.values()]).trim.get(b.uid), t.forma === 'circ' ? (med.fDiam ?? t.d) : Math.max(med.fAncho ?? t.a, med.fAlto ?? t.h));
    return rg.ok ? null : `No cabe una Te en «${b.codigo}»: entre los codos o piezas de sus extremos queda poco tramo recto. Alargue el tramo o ponga la Te en otro.`;
  };
  const te = (base: DuctRow | undefined) => {
    if (!base) return; const motivo = sinSitioToma(base); if (motivo) { onAviso(motivo); return; } const q = base.eCaudal ?? null, red = (x: number) => Math.round(x * 100) / 100, qr = q != null ? red(q / 2) : null, qCont = q != null ? red(q - (qr as number)) : null;
    if (q != null) { let u = base.uid; for (;;) { const sig = filas().find(r => r.continuaDe === u); if (!sig || sig.eCaudal !== q) break; useStore.getState().update(C, sig.uid, { eCaudal: qCont }); u = sig.uid; } }
    const P = filas(), b = P.find(r => r.uid === base.uid)!, nv = (nivelesDuctos(P).get(b.uid) ?? 1) + 1, ds = descendientes(P, b.uid), ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : b, sal = salidasLaterales(b, qr, q);
    // Una Te nueva sobre un tramo que ya tiene tomas no se superpone: alterna la cara y, a partir de la tercera, la desplaza a lo largo del tramo.
    const n = P.filter(r => r.padre === b.uid && !r.continuaDe && r.toma).length, lado = { ...(sal[n % 2] ?? sal[0] ?? {}) } as Partial<DuctRow>;
    if (lado.toma && n >= 2) { const tb = layout3d(P).get(b.uid), med = medidasEscala(tb!, 0.5), rg = rangoToma(tb!.long, piezas3d([...layout3d(P).values()]).trim.get(b.uid), tb!.forma === 'circ' ? (med.fDiam ?? tb!.d) : Math.max(med.fAncho ?? tb!.a, med.fAlto ?? tb!.h)), c0 = (rg.lo + rg.hi) / 2; lado.toma = { ...lado.toma, d: Math.round(Math.min(rg.hi, c0 + (rg.hi - rg.lo) * 0.3 * Math.floor(n / 2))) }; }
    crear({ uid: ult.uid, where: 'below' }, { padre: b.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: qr, ...heredar(b), ...lado });
  };
  /** Bifurcación: continuación del tramo (3B → 3BC, con sus propias medidas) y dos ramales que cuelgan de ella y reparten su caudal a partes iguales. */
  const bifurcar = (base: DuctRow | undefined) => {
    if (!base) return; if (C === 'ducts3d') { te(base); return; } // 3D: la bifurcación es por defecto una Te a 90° (un ramal que sale de la cara del tramo), sea el ducto rectangular o circular; el pantalón se pide aparte
    const q = base.eCaudal ?? null, antes = new Set(filas().map(r => r.uid));
    continuacion(base);
    const cont = filas().find(r => !antes.has(r.uid)); if (!cont) return;
    useStore.getState().update(C, cont.uid, { bifurca: true });
    for (let k = 0; k < 2; k++) {
      const P = filas(), nv = (nivelesDuctos(P).get(cont.uid) ?? 1) + 1, ds = descendientes(P, cont.uid), ult = ds.length ? P.filter(r => ds.includes(r.uid)).pop()! : P.find(r => r.uid === cont.uid)!;
      crear({ uid: ult.uid, where: 'below' }, { padre: cont.uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: q != null ? Math.round(q / 2 * 100) / 100 : null, ...heredar(cont) });
    }
  };
  /** Copia una rama (el tramo y todo lo que cuelga de él) como una línea principal nueva, con desplazamiento y/o espejo respecto al plano XZ (Y → −Y). Devuelve el uid de la raíz copiada. */
  const copiarRama = (raiz: string, op: { dx?: number; dy?: number; dz?: number; espejo?: boolean; /** simetría respecto a un plano perpendicular al eje indicado, situado en pos (mm) */ plano?: { eje: 'x' | 'y' | 'z'; pos: number } } = {}): string | null => {
    const D = filas(), lay = layout3d(D), ids = new Set([raiz, ...descendientes(D, raiz)]), orden = D.filter(r => ids.has(r.uid)), map = new Map<string, string>(); let primero: string | null = null;
    for (const r of orden) {
      const antes = new Set(filas().map(x => x.uid)), t = lay.get(r.uid); if (!t) continue;
      if (r.uid === raiz) useStore.getState().add(C, null);
      else if (r.continuaDe) continuacion(filas().find(x => x.uid === map.get(r.continuaDe!)));
      else ramal(filas().find(x => x.uid === map.get(r.padre!)), r.linea ?? '');
      const nueva = filas().find(x => !antes.has(x.uid)); if (!nueva) continue; map.set(r.uid, nueva.uid);
      const { uid: _u, id: _i, codigo: _c, padre: _p, continuaDe: _cd, hist: _h, notas: _n, ...resto } = r as DuctRow & { hist?: unknown }; void _u; void _i; void _c; void _p; void _cd; void _h; void _n;
      const pl = op.plano ?? (op.espejo ? { eje: 'y' as const, pos: 0 } : null), k = pl ? 'xyz'.indexOf(pl.eje) : -1, flip = (d: Dir3): Dir3 => (k >= 0 && d[1] === pl!.eje.toUpperCase() ? ((d[0] === '+' ? '-' : '+') + d[1]) as Dir3 : d);
      const patch: Partial<DuctRow> = { ...resto, dir: flip(t.dir), dirV: t.libre ? (k >= 0 ? t.v.map((c, i) => (i === k ? -c : c)) as [number, number, number] : t.v) : null };
      if (r.uid === raiz) { primero = nueva.uid; Object.assign(patch, { codigo: nuevaLinea(filas(), 1), padre: null, continuaDe: null, x0: (k === 0 ? 2 * pl!.pos - t.p0[0] : t.p0[0]) + (op.dx ?? 0), y0: (k === 1 ? 2 * pl!.pos - t.p0[1] : t.p0[1]) + (op.dy ?? 0), z0: (k === 2 ? 2 * pl!.pos - t.p0[2] : t.p0[2]) + (op.dz ?? 0) }); }
      useStore.getState().update(C, nueva.uid, patch);
    }
    if (primero) useStore.getState().setSelected(C, primero);
    return primero;
  };
  /** Parte el tramo a d mm de su inicio. La pieza nueva es continuación suya, con las mismas medidas, y recibe lo que colgaba del final. Devuelve el motivo si no se puede. */
  /** `soloRecto`: el punto de corte (elegido a mano por el usuario) debe caer en el tramo recto, no sobre un codo o pieza de sus extremos. */
  const partir = (uid: string, d: number, soloRecto = false): string | null => {
    const D = filas(), lay = layout3d(D), r0 = D.find(x => x.uid === uid), minP = r0?.forma === 'Circular-espiro' ? 80 : 100, L0 = lay.get(uid)?.long ?? 0; if (r0 && (d < minP || L0 - d < minP)) return `Cada parte debe medir al menos ${minP} mm`;
    if (C === 'ducts3d' && soloRecto) { const tr = piezas3d([...lay.values()]).trim.get(uid); if (tr && (d < tr[0] - 0.5 || d > L0 - tr[1] + 0.5)) return `Ese punto cae sobre un codo o una pieza del extremo del tramo: elija un punto del tramo recto (entre ${Math.ceil(tr[0])} y ${Math.floor(L0 - tr[1])} mm del inicio)`; }
    const plan = planPartir(D, lay, uid, d); if (typeof plan === 'string') return plan;
    const r = D.find(x => x.uid === uid)!, antes = new Set(D.map(x => x.uid)); continuacion(r);
    const n = filas().find(x => !antes.has(x.uid)); if (!n) return 'No se pudo crear la pieza nueva';
    const { fDiam, fAncho, fAlto, eDiam, eAncho, eAlto, aireInv, terminal, termCuello } = r, t = lay.get(uid)!;
    const st = useStore.getState();
    st.update(C, n.uid, { fDiam, fAncho, fAlto, eDiam, eAncho, eAlto, aireInv, terminal, termCuello, longitud: plan.longB, dir: t.dir, dirV: t.libre ? t.v : null, notas: plan.notasB.length ? plan.notasB : undefined });
    st.update(C, uid, { longitud: plan.longA, terminal: undefined, termCuello: undefined, notas: plan.notasA.length ? plan.notasA : undefined });
    for (const m of plan.mover) st.update(C, m.uid, { [m.campo]: n.uid });
    st.setSelected(C, n.uid); return null;
  };
  /** Pone un componente al final del tramo: es una continuación con la longitud de su ficha; lo que colgaba del final pasa a colgar de él. Devuelve el motivo si no se puede. */
  const insertarComp = (uid: string, it: CompItem, extra: Partial<DuctRow> = {}): string | null => {
    const D = filas(), r = D.find(x => x.uid === uid); if (!r) return 'No existe el tramo';
    const no = motivoNoInsertar(D, uid, it); if (no) return no;
    if (it.kind === 'reduccion' && (extra.fAncho != null || extra.fDiam != null) && ((extra.fDiam != null && extra.fDiam === (r.eDiam ?? r.fDiam)) || (extra.fAncho != null && extra.fAncho === (r.eAncho ?? r.fAncho) && extra.fAlto === (r.eAlto ?? r.fAlto)))) return 'La sección de salida es igual a la del tramo: no hay transición que dibujar';
    const lay = layout3d(D), t = lay.get(uid)!, antes = new Set(D.map(x => x.uid)); continuacion(r);
    const n = filas().find(x => !antes.has(x.uid)); if (!n) return 'No se pudo crear la pieza';
    const { fDiam, fAncho, fAlto, eDiam, eAncho, eAlto, aireInv, terminal, termCuello } = r, st = useStore.getState(), d = it.dSal ?? fDiam ?? eDiam ?? null;
    st.update(C, n.uid, { fDiam: d, fAncho, fAlto, eDiam: it.dSal != null ? it.dSal : eDiam, eAncho, eAlto, aireInv, terminal, termCuello, longitud: it.largo, dir: t.dir, dirV: t.libre ? t.v : null, elemento: it.nombre, comp: { kind: it.kind, nombre: it.nombre, ficha: it.ficha, copic: it.copic || undefined, masa: it.masa, sub: it.clave.startsWith('gen:') ? it.clave.slice(4) : undefined, orient: it.kind === 'generico' ? true : undefined }, ...extra });
    if (terminal || termCuello) st.update(C, uid, { terminal: undefined, termCuello: undefined });
    for (const h of D) { if (h.uid === uid) continue; if (h.padre === uid) st.update(C, h.uid, { padre: n.uid }); else if (h.continuaDe === uid) st.update(C, h.uid, { continuaDe: n.uid }); }
    // coherencia: una reducción o transición cambia la sección de todo lo que sigue (la continuación) hasta la siguiente reducción o transición
    if (it.kind === 'reduccion' || it.kind === 'transicion') {
      const nn = filas().find(x => x.uid === n.uid)!, sec = { forma: nn.forma, fDiam: nn.fDiam, eDiam: nn.eDiam, fAncho: nn.fAncho, fAlto: nn.fAlto, eAncho: nn.eAncho, eAlto: nn.eAlto }; let cur = n.uid, guard = 0;
      for (;;) { const sg = filas().find(x => x.continuaDe === cur); if (!sg || guard++ > 200 || sg.comp?.kind === 'reduccion' || sg.comp?.kind === 'transicion') break; st.update(C, sg.uid, sec); cur = sg.uid; }
    }
    st.setSelected(C, n.uid); return null;
  };
  /** Cambia un componente por otro compatible conservando su posición, su línea y lo que cuelga de él (la longitud la readapta el editor con planLongComp). */
  const cambiarComp = (uid: string, it: CompItem, soloValida = false): string | null => {
    const r = filas().find(x => x.uid === uid); if (!r?.comp) return 'No es un componente';
    if (r.comp.pen) return 'Las penetraciones no se cambian por otro componente: elimínala y coloca la nueva';
    if (it.kind === 'reduccion' || it.kind === 'transicion' || r.comp.kind === 'reduccion' || r.comp.kind === 'transicion') return 'Las reducciones y transiciones cambian la sección: no se pueden intercambiar por otro componente';
    if (it.cierra && filas().some(x => x.uid !== uid && (x.padre === uid || x.continuaDe === uid))) return 'Un tapón cierra la línea: este componente tiene tramos a continuación.';
    if (soloValida) return null;
    useStore.getState().update(C, uid, { elemento: it.nombre, comp: { kind: it.kind, nombre: it.nombre, ficha: it.ficha, copic: it.copic || undefined, masa: it.masa, sub: it.clave.startsWith('gen:') ? it.clave.slice(4) : undefined, orient: it.kind === 'generico' ? true : undefined } });
    return null;
  };
  /** Componente «suelto»: línea independiente con un solo componente, centrado en `pos` y orientado hacia `dir`; hereda tipo, medidas y aire del tramo de referencia. */
  const insertarCompLibre = (refUid: string, it: CompItem, pos: [number, number, number], dir: Dir3, extra: Partial<DuctRow> = {}, refFila?: DuctRow): string | null => {
    // `refFila`: referencia que no está en la tabla (proyecto sin ningún ducto): permite empezar una línea principal con un componente.
    const D = filas(), r = D.find(x => x.uid === refUid) ?? refFila; if (!r) return 'Selecciona antes un tramo de referencia: de él toma el tipo de ducto y las medidas';
    const no = motivoNoInsertar(D, refUid, it); if (no) return no;
    const V: Record<string, [number, number, number]> = { '+X': [1, 0, 0], '-X': [-1, 0, 0], '+Y': [0, 1, 0], '-Y': [0, -1, 0], '+Z': [0, 0, 1], '-Z': [0, 0, -1] }, v = V[dir] ?? V['+X'], h = it.largo / 2, d = it.dSal ?? r.fDiam ?? r.eDiam ?? null;
    crear(null, { ...heredar(r), codigo: nuevaLinea(D, 1), padre: null, continuaDe: null, x0: Math.round(pos[0] - v[0] * h), y0: Math.round(pos[1] - v[1] * h), z0: Math.round(pos[2] - v[2] * h), dir, dirV: null, eCaudal: r.eCaudal ?? null, fDiam: d, fAncho: r.fAncho, fAlto: r.fAlto, eDiam: it.dSal != null ? it.dSal : r.eDiam, eAncho: r.eAncho, eAlto: r.eAlto, aireInv: r.aireInv, longitud: it.largo, elemento: it.nombre, comp: { kind: it.kind, nombre: it.nombre, ficha: it.ficha, copic: it.copic || undefined, masa: it.masa, sub: it.clave.startsWith('gen:') ? it.clave.slice(4) : undefined, orient: it.kind === 'generico' ? true : undefined }, ...extra });
    return null;
  };
  /** Longitud mínima de un tramo (mm): 100, o 80 en espirotubo. */
  const minTr = (r: DuctRow) => (r.forma === 'Circular-espiro' ? 80 : 100);
  /** Hueco que ofrecen el tramo y su continuación recta para alojar una pieza sin alargar la línea: cada uno cede lo que puede (la mitad cada uno si ambos pueden). */
  const huecoEntre = (D: DuctRow[], uid: string): { b: DuctRow; xa: number; xb: number; cap: number } | null => {
    const lay = layout3d(D), a = D.find(x => x.uid === uid), b = D.find(x => x.continuaDe === uid), ta = lay.get(uid), tb = b && lay.get(b.uid); if (!a || !b || !ta || !tb) return null;
    const capA = Math.max(0, Math.floor(ta.long - minTr(a))), capB = Math.max(0, Math.floor(tb.long - minTr(b)));
    return { b, xa: capA, xb: capB, cap: capA + capB };
  };
  /** Inserta una pieza tras el tramo; si el tramo tiene continuación recta, ambos reducen su longitud (mitad cada uno) para que la línea no se alargue y la pieza acople exacta. */
  const insertarCompHueco = (uid: string, it: CompItem, extra: Partial<DuctRow> = {}, haciaFin = false): string | null => {
    const D = filas(), h = huecoEntre(D, uid); let ya = 0, yb = 0;
    if (h) {
      if (haciaFin) { if (h.xb < it.largo) return `No hay longitud suficiente hacia el final para alojar «${it.nombre}» (${it.largo} mm; disponibles ${h.xb} mm)`; yb = it.largo; }
      else {
      if (h.cap < it.largo) return `No hay longitud suficiente en los dos ductos para alojar «${it.nombre}» (${it.largo} mm; disponibles ${h.cap} mm)`;
      ya = Math.min(h.xa, Math.ceil(it.largo / 2)); yb = it.largo - ya; if (yb > h.xb) { yb = h.xb; ya = it.largo - yb; }
      }
    }
    const la = layout3d(D).get(uid)?.long ?? 0, lb = h ? layout3d(D).get(h.b.uid)?.long ?? 0 : 0;
    const m = insertarComp(uid, it, extra); if (m) return m;
    if (h) { const st = useStore.getState(); st.update(C, uid, { longitud: la - ya }); st.update(C, h.b.uid, { longitud: lb - yb }); st.setSelected(C, st.selected[C] ?? uid); }
    return null;
  };
  /** Penetración tipo 2 (7.14.3 / 8.2) como pieza en línea: anillo + bridas estancas + juntas. `d` = distancia al inicio del tramo donde arranca la pieza (hacia el final);
   *  sin `d` (o en el final) se pone al final del tramo. Después se puede seguir con un ducto desde su brida. */
  const insertarPen = (uid: string, d: number | null, e1: number | null, sub: string, nombre: string, estanca = true): string | null => {
    const D = filas(), t = layout3d(D).get(uid); if (!t) return 'No existe el tramo';
    const pn = penetracion2De(t, e1, null, estanca); if (!pn) return 'No se puede calcular la penetración para este tramo';
    const largo = Math.ceil(pn.L + 2 * (3 + pn.brida.t)), it: CompItem = { clave: `gen:${sub}`, kind: 'generico', familia: 'penetraciones', nombre, detalle: estanca ? 'penetración tipo 2' : 'penetración tipo 2 (bridas no estancas)', largo, dSal: null, ficha: 'penetraciones', copic: '', masa: null, avisos: [], cierra: false };
    const extra: Partial<DuctRow> = { comp: { kind: 'generico', nombre, ficha: 'penetraciones', sub, pen: { e1, estanca } } };
    if (d != null && d > 0 && d < t.long - 0.5) { const m = partir(uid, d, true); if (m) return m; return insertarCompHueco(uid, it, extra, true); }
    return insertarCompHueco(uid, it, extra);
  };
  /** Convierte las penetraciones antiguas (puntos a una distancia del inicio) en piezas en línea: así cada brida, junta y anillo es un elemento propio del árbol. Devuelve cuántas ha convertido. */
  const migraPenetraciones = (): number => {
    let n = 0;
    for (const r of filas().filter(x => x.puntos?.some(p => p.cat === 'pen'))) {
      for (const p of (r.puntos ?? []).filter(q => q.cat === 'pen').sort((a, b) => b.d - a.d)) {
        const cur = filas().find(x => x.uid === r.uid); if (!cur) break;
        const L = layout3d(filas()).get(r.uid)?.long ?? 0; useStore.getState().update(C, r.uid, { puntos: (cur.puntos ?? []).filter(q => q.id !== p.id) });
        if (!insertarPen(r.uid, p.d >= L - 0.5 ? null : p.d, p.e1 ?? null, p.sub, p.nombre, p.estanca !== false)) n++;
      }
    }
    return n;
  };
  /** Pantalón (Y): del final del tramo salen dos ramales simétricos a ±ang del sentido del tramo (en el plano horizontal; si el tramo es vertical, en el plano XZ),
   *  con la mitad del caudal y la misma sección total (Ø/√2 en circular, mitad del lado que está en el plano en rectangular). Devuelve el motivo si no se puede. */
  const pantalon = (uid: string, ang = 30): string | null => {
    const D = filas(), r = D.find(x => x.uid === uid), t = r && layout3d(D).get(uid); if (!r || !t) return 'No existe el tramo';
    if (D.some(x => x.continuaDe === uid || x.padre === uid)) return 'El final ya tiene salidas: quítalas antes';
    if (!(ang > 0 && ang <= 90)) return 'El ángulo debe estar entre 0° y 90°';
    const K: [number, number, number] = Math.abs(t.v[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], a = ang * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
    const rot = (v: readonly number[], sg: number): [number, number, number] => { const d = K[0] * v[0] + K[1] * v[1] + K[2] * v[2], x = [K[1] * v[2] - K[2] * v[1], K[2] * v[0] - K[0] * v[2], K[0] * v[1] - K[1] * v[0]], o = [0, 1, 2].map(i => v[i] * co + sg * x[i] * si + K[i] * d * (1 - co)); const l = Math.hypot(...o) || 1; return [o[0] / l, o[1] / l, o[2] / l]; };
    const n2 = [K[1] * t.v[2] - K[2] * t.v[1], K[2] * t.v[0] - K[0] * t.v[2], K[0] * t.v[1] - K[1] * t.v[0]], ex = t.ex ?? [1, 0, 0], enPlanoA = Math.abs(ex[0] * n2[0] + ex[1] * n2[1] + ex[2] * n2[2]) > 0.7 * Math.hypot(...n2);
    const q = r.eCaudal ?? null, st = useStore.getState();
    for (const sg of [1, -1]) {
      const P = filas(), nv = (nivelesDuctos(P).get(uid) ?? 1) + 1, ds = descendientes(P, uid), ult = ds.length ? P.filter(x => ds.includes(x.uid)).pop()! : r, antes = new Set(P.map(x => x.uid));
      crear({ uid: ult.uid, where: 'below' }, { padre: uid, linea: '', codigo: nuevaLinea(P, nv), eCaudal: q != null ? Math.round(q / 2 * 100) / 100 : null, ...heredar(r), ...parcheSentido(rot(t.v, sg)), derivTipo: 'pantalon', longitud: Math.max(500, Math.round(t.long / 2)) });
      const n = filas().find(x => !antes.has(x.uid)); if (!n) continue;
      if (t.forma === 'circ') { const d = (r.fDiam ?? r.eDiam ?? t.d) / Math.SQRT2, serie = t.espiro ? ESPIRO_DIAMETROS.filter(x => x >= d - 1e-6).sort((x, y) => x - y)[0] : undefined, db = serie ?? Math.ceil(d / 5) * 5; st.update(C, n.uid, { fDiam: db, eDiam: db, forma: r.forma, aislado: r.aislado });
      } else { const a0 = r.fAncho ?? r.eAncho ?? t.a, h0 = r.fAlto ?? r.eAlto ?? t.h, m = (x: number) => Math.max(100, Math.round(x / 2 / 10) * 10); st.update(C, n.uid, { forma: r.forma, fAncho: enPlanoA ? m(a0) : a0, fAlto: enPlanoA ? h0 : m(h0), eAncho: enPlanoA ? m(a0) : a0, eAlto: enPlanoA ? h0 : m(h0), fDiam: null, eDiam: null }); }
    }
    st.setSelected(C, uid); return null;
  };
  /** Codo: continuación que gira `ang` grados hacia `sentido` (la geometría ya dibuja el codo). Devuelve el motivo si no se puede. */
  const codo = (uid: string, ang: number, hacia: Dir3): string | null => {
    const D = filas(), r = D.find(x => x.uid === uid), t = r && layout3d(D).get(uid); if (!r || !t) return 'No existe el tramo';
    if (D.some(x => x.continuaDe === uid)) return 'El final ya tiene continuación';
    const nv = giraHacia(t.v, ang, hacia); if (!nv) return 'Ese sentido va en la misma línea del tramo';
    const antes = new Set(D.map(x => x.uid)); continuacion(r); const n = filas().find(x => !antes.has(x.uid)); if (!n) return 'No se pudo crear el codo';
    const st = useStore.getState(), Rk = Math.max(100, (t.forma === 'circ' ? t.d : t.a) * (AJUSTES3D.radioK || 1)), Tg = Rk * Math.tan((ang * Math.PI / 180) / 2); // solo el codo: el nuevo tramo mide lo justo para alojarlo (tangente + 1 mm), sin ducto añadido
    st.update(C, n.uid, { longitud: Math.ceil(Tg) + 1, soloCodoL: Math.ceil(Tg) + 1 }); st.update(C, n.uid, { ...parcheSentido(nv), elemento: `Codo ${ang}°`, fDiam: r.fDiam, fAncho: r.fAncho, fAlto: r.fAlto, eDiam: r.eDiam, eAncho: r.eAncho, eAlto: r.eAlto, aireInv: r.aireInv });
    if (r.terminal || r.termCuello) { st.update(C, n.uid, { terminal: r.terminal, termCuello: r.termCuello }); st.update(C, uid, { terminal: undefined, termCuello: undefined }); }
    st.setSelected(C, n.uid); return null;
  };
  /** Ruta automática: encadena continuaciones (una por tramo recto de la ruta) desde el final del tramo; cada cambio de sentido es un codo de 90°. */
  const ruta = (uid: string, legs: { v: [number, number, number]; len: number }[]): string | null => {
    let r = filas().find(x => x.uid === uid); if (!r) return 'No existe el tramo'; if (filas().some(x => x.continuaDe === uid)) return 'El final ya tiene continuación'; if (!legs.length) return 'Ruta vacía';
    const st = useStore.getState(); let prev = r.uid, v0 = layout3d(filas()).get(uid)?.v ?? [1, 0, 0];
    for (const l of legs) {
      const base = filas().find(x => x.uid === prev)!, antes = new Set(filas().map(x => x.uid)); continuacion(base); const n = filas().find(x => !antes.has(x.uid)); if (!n) return 'No se pudo crear la ruta';
      const recto = Math.abs(l.v[0] - v0[0]) + Math.abs(l.v[1] - v0[1]) + Math.abs(l.v[2] - v0[2]) < 1e-6;
      st.update(C, n.uid, { ...parcheSentido(l.v), longitud: l.len, elemento: recto ? 'Ruta automática' : `Ruta automática (codo ${Math.round(Math.acos(Math.max(-1, Math.min(1, l.v[0] * v0[0] + l.v[1] * v0[1] + l.v[2] * v0[2]))) * 180 / Math.PI)}°)`, fDiam: r.fDiam, fAncho: r.fAncho, fAlto: r.fAlto, eDiam: r.eDiam, eAncho: r.eAncho, eAlto: r.eAlto, aireInv: r.aireInv });
      if (prev === uid && (r.terminal || r.termCuello)) { st.update(C, n.uid, { terminal: r.terminal, termCuello: r.termCuello }); st.update(C, uid, { terminal: undefined, termCuello: undefined }); r = filas().find(x => x.uid === uid)!; }
      prev = n.uid; v0 = l.v;
    }
    st.setSelected(C, prev); return null;
  };
  /** Deshace el spooleado automático (dentro del ámbito o en todo el modelo): une los tramos que cortó y quita las bridas de corte que puso; las bridas puestas a mano se respetan. */
  const quitaSpoolAuto = (dentro?: () => Set<string>) => {
    const st = useStore.getState(), saltar = new Set<string>(), en = (u: string) => !dentro || dentro().has(u);
    for (let g = 0; g < 2000; g++) {
      const D = filas(), a = D.find(r => en(r.uid) && r.spoolAuto && !saltar.has(r.uid)); if (!a) break;
      const b = D.filter(x => x.continuaDe === a.uid); if (b.length !== 1) { saltar.add(a.uid); continue; }
      const largoA = layout3d(D).get(a.uid)?.long ?? 0, rb = b[0];
      if (unir(rb.uid)) { saltar.add(a.uid); continue; }
      st.update(C, a.uid, { bridaFin: rb.bridaFin, spoolAuto: rb.spoolAuto, puntos: [...(a.puntos ?? []), ...(rb.puntos ?? []).map(q => ({ ...q, d: q.d + largoA }))] });
    }
    for (const r of filas()) if (en(r.uid) && r.spoolAutoIni) st.update(C, r.uid, { bridaIni: undefined, spoolAutoIni: undefined });
  };
  /** Spoolear: inserta bridas reales donde un spool supera la longitud o el peso máximos (parte el tramo con «partir» y pone la brida del tipo de ducto). Devuelve el nº de cortes o el motivo. */
  /** Spooleado paso a paso: cada brida insertada cede el control con el porcentaje de avance (para la barra de progreso). */
  function* spoolearGen(lim: LimitesSpool, scope?: Set<string>): Generator<number, { n: number; pend?: number } | string, void> {
    if (!scope) quitaSpoolAuto(); // al volver a spoolear se rehace todo: se deshace el spooleado anterior y se calcula con los límites actuales
    // Los cortes se calculan sobre la red anterior y pueden desplazarse (mínimo de 100 mm por parte): se repite hasta que no quede ninguno por hacer (máx. 6 pasadas)
    let n = 0;
    for (let pasada = 0; pasada < 6; pasada++) {
      const r = yield* spoolPasada(lim, scope);
      if (typeof r === 'string') { if (pasada === 0 || !r.startsWith('Ningún spool supera')) return pasada === 0 ? r : { n }; break; }
      if (!r.n) break; n += r.n;
    }
    const D = filas().filter(r => !r.inactivo && (!scope || scope.has(r.uid))), pend = calcularSpoolsLim(D, layout3d(filas()), lim).cortes;
    return pend ? { n, pend } : { n };
  }
  function* spoolPasada(lim: LimitesSpool, scope?: Set<string>): Generator<number, { n: number } | string, void> {
    const D0 = filas().filter(r => !r.inactivo && (!scope || scope.has(r.uid))), lay0 = layout3d(filas()), res = calcularSpoolsLim(D0, lay0, lim); if (!D0.length) return 'No hay tramos activos: marca la casilla de «línea activa» en el árbol'; if (!res.cortes) return !lim.maxL && !lim.maxP ? 'Long. máx. y Peso máx. están a 0 (sin límite): escribe un límite en la ventana Spools' : `Ningún spool supera los límites (Long. máx. ${lim.maxL || '—'} mm · Peso máx. ${lim.maxP || '—'} kg)`;
    const cortes: { uid: string; ds: number[] }[] = [], inis: string[] = [];
    for (const r of D0) {
      const parts = [r.uid]; for (let k = 2; res.lay2.has(`${r.uid}#${k}`); k++) parts.push(`${r.uid}#${k}`);
      if (parts.length > 1) { let acc = 0; const ds: number[] = []; for (let k = 0; k < parts.length - 1; k++) { acc += res.lay2.get(parts[k])!.long; ds.push(Math.round(acc)); } cortes.push({ uid: r.uid, ds }); }
      if (res.lay2.get(r.uid)?.brIni === 'corte' && !lay0.get(r.uid)?.brIni) inis.push(r.uid);
    }
    const subDe = (r: DuctRow) => { const tp = tipoBaseDeFila(r), e = Object.entries(BRIDAS).find(([, v]) => v.tipos.includes(tp)); return e ? e[0] : (r.forma === 'Rectangular' || r.forma === 'Oval' ? 'brRect1' : 'brCirc1'); };
    const st = useStore.getState(); let n = 0; const total = Math.max(1, cortes.reduce((a, c) => a + c.ds.length, 0) + inis.length); yield 0;
    let ajustes = 0;
    for (const c of cortes) { let cur = layout3d(filas()).get(c.uid)?.long ?? Infinity; for (const d0 of [...c.ds].sort((a, b) => b - a)) {
      const r = filas().find(x => x.uid === c.uid); if (!r) continue; const mn = r.forma === 'Circular-espiro' ? 80 : 100;
      // cada parte debe medir al menos el mínimo: se desplaza el corte si dejaría un trozo demasiado corto
      let d = Math.max(mn, Math.min(d0, Math.floor(cur) - mn)); if (d !== d0) ajustes++; if (cur < 2 * mn || d < mn || d > cur - mn) { ajustes++; continue; }
      const sub = subDe(r), antes = new Set(filas().map(x => x.uid)), m = partir(c.uid, d); if (m) return `No se pudo cortar ${r.codigo} a ${d} mm: ${m}`; cur = d;
      const nuevo = filas().find(x => !antes.has(x.uid)); if (!nuevo) return `No se pudo cortar ${r.codigo} a ${d} mm`; const pts = r.puntos ?? [];
      st.update(C, nuevo.uid, { bridaFin: r.bridaFin, spoolAuto: r.spoolAuto, puntos: pts.filter(q => q.d > d).map(q => ({ ...q, d: q.d - d })) });
      st.update(C, c.uid, { bridaFin: sub, spoolAuto: true, puntos: pts.filter(q => q.d <= d) }); n++; if (n % 8 === 0 || n === total) yield Math.round(100 * n / total); // se cede el control cada 8 bridas: repintar el visor tras cada una lo hacía muy lento
    } }
    void ajustes;
    for (const u of inis) { const r = filas().find(x => x.uid === u); if (r) { st.update(C, u, { bridaIni: subDe(r), spoolAutoIni: true }); n++; yield Math.round(100 * n / total); } }
    return { n };
  }
  const spoolear = (lim: LimitesSpool): { n: number; pend?: number } | string => { const g = spoolearGen(lim); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
  /** Derivación comercial: ramal a 45° o a 90° (o cónica, a 90°) respecto al tramo, hacia el sentido de proa/popa/babor/estribor/arriba/abajo que se elija. */
  const derivar = (uid: string, tipo: '45' | '90' | 'cono', hacia: Dir3, pieza?: DuctRow['derivTipo']): string | null => {
    const D = filas(), r = D.find(x => x.uid === uid), t = r && layout3d(D).get(uid); if (!r || !t) return 'No existe el tramo';
    const nv = giraHacia(t.v, tipo === '45' ? 45 : 90, hacia); if (!nv) return 'Ese sentido va en la misma línea del tramo';
    const antes = new Set(D.map(x => x.uid)); ramal(r); const n = filas().find(x => !antes.has(x.uid)); if (!n) return 'No se pudo crear la derivación';
    const nombre = tipo === '45' ? 'Derivación 45°' : tipo === '90' ? 'Derivación 90°' : 'Derivación cónica';
    useStore.getState().update(C, n.uid, { ...parcheSentido(nv), deriv: tipo, ...(pieza ? { derivTipo: pieza } : {}), elemento: nombre, fDiam: r.fDiam, fAncho: r.fAncho, fAlto: r.fAlto, eDiam: r.eDiam, eAncho: r.eAncho, eAlto: r.eAlto }); return null;
  };
  /** Rehace el spooleado de la línea (árbol) del tramo: quita las bridas que puso el spooleado automático y vuelve a spoolear solo esa línea. Devuelve nº de bridas o el motivo. */
  const respoolLinea = (uid: string, lim: LimitesSpool): { n: number; pend?: number } | string => {
    const raiz = raizDe(filas(), uid); if (!raiz) return 'No existe la línea';
    const dentro = () => new Set([raiz.uid, ...descendientes(filas(), raiz.uid)]);
    quitaSpoolAuto(dentro);
    const g = spoolearGen(lim, dentro()); let r = g.next(); while (!r.done) r = g.next(); const v = r.value;
    return typeof v === 'string' && v.startsWith('Ningún spool supera los límites') ? { n: 0 } : v;
  };
  /** Quita las bridas del spooleado automático de la línea (árbol) del tramo y devuelve cuántas se quitaron. */
  const quitaSpoolLinea = (uid: string): number => { const raiz = raizDe(filas(), uid); if (!raiz) return 0; const antes = filas().length; quitaSpoolAuto(() => new Set([raiz.uid, ...descendientes(filas(), raiz.uid)])); return antes - filas().length; };
  /** Quita las bridas de spooleado automático que rodean a un tramo (la de su inicio y la de su final); devuelve cuántas filas se han unido. */
  const quitaSpoolTramo = (uid: string): number => { const r = filas().find(x => x.uid === uid); if (!r) return 0; const antes = filas().length; quitaSpoolAuto(() => new Set([uid, ...(r.continuaDe ? [r.continuaDe] : [])])); return antes - filas().length; };
  /** Quita todo el spooleado automático del modelo. */
  const quitaSpoolTodo = (): number => { const antes = filas().length; quitaSpoolAuto(); return antes - filas().length; };
  /** Derivación en mitad de un tubo: parte el tramo a d mm del inicio y sale una derivación (45°, 90° o cónica) en el punto de corte. */
  const derivarEn = (uid: string, d: number, tipo: '45' | '90' | 'cono', hacia: Dir3, pieza?: DuctRow['derivTipo']): string | null => {
    const antes = filas().find(x => x.uid === uid); if (!antes) return 'No existe el tramo';
    const m = partir(uid, d); if (m) return m; return derivar(uid, tipo, hacia, pieza);
  };
  /** Ramas: la fila y todo lo que cuelga de ella (sin componentes de ficha). */
  const rama = (uid: string) => { const D = filas(); return [uid, ...descendientes(D, uid)].map(u => D.find(r => r.uid === u)!).filter(r => r && !r.comp); };
  /** Cambia el Ø (circular) o las medidas (rectangular) de toda la rama; la reducción se genera sola en la unión con el tramo padre. */
  const medidasRama = (uid: string, m: { d?: number; a?: number; h?: number }): string | null => {
    const rs = rama(uid); if (!rs.length) return 'No existe la rama'; const st = useStore.getState();
    for (const r of rs) { const circ = r.forma === 'Circular' || r.forma === 'Circular-espiro' || (r.forma == null && r.fDiam != null); if (circ && m.d) st.update(C, r.uid, { fDiam: r.forma === 'Circular-espiro' && !espiroSerie(r.aislado).includes(m.d) ? espiroSup(m.d, r.aislado) : m.d }); else if (!circ && (m.a || m.h)) st.update(C, r.uid, { ...(m.a ? { fAncho: m.a } : {}), ...(m.h ? { fAlto: m.h } : {}) }); }
    return null;
  };
  /** Convierte la rama a otro tipo de conducto (circular, espirotubo, espirotubo aislado, rectangular, oval). Devuelve nº de piezas cambiadas. */
  const convertirRama = (uid: string, destino: 'Circular' | 'Circular-espiro' | 'espiroAis' | 'Rectangular' | 'Oval'): number => {
    const st = useStore.getState(); let n = 0;
    for (const r of rama(uid)) {
      const forma = destino === 'espiroAis' ? 'Circular-espiro' : destino, circ = forma === 'Circular' || forma === 'Circular-espiro', p: Partial<DuctRow> = { forma, aislado: destino === 'espiroAis' ? true : r.aislado && destino === 'Circular-espiro' ? false : r.aislado };
      if (circ && r.fDiam == null) p.fDiam = (r.eDiam ?? Math.max(r.fAncho ?? 0, r.fAlto ?? 0, r.eAncho ?? 0, r.eAlto ?? 0)) || 200;
      if (forma === 'Circular-espiro') { const d0 = p.fDiam ?? r.fDiam, ais = p.aislado ?? r.aislado; if (d0 != null && !espiroSerie(ais).includes(d0)) p.fDiam = espiroSup(d0, ais); }   // el espirotubo solo existe en los diámetros de su serie
      if (!circ && r.fAncho == null && r.fAlto == null) { p.fAncho = r.eAncho ?? r.fDiam ?? r.eDiam ?? 200; p.fAlto = r.eAlto ?? r.fDiam ?? r.eDiam ?? 200; }
      st.update(C, r.uid, p); n++;
    }
    return n;
  };
  /** Aislamiento térmico de la rama con el espesor mínimo RITE (o quitarlo). */
  const aislarRama = (uid: string, ubic: 'int' | 'ext' | null, modo: 'frio' | 'calor'): number => {
    const st = useStore.getState(), rs = rama(uid); for (const r of rs) st.update(C, r.uid, ubic ? { aislado: true, aisMm: riteMin(ubic, modo) } : { aislado: false, aisMm: undefined }); return rs.length;
  };
  /** Separar: el tramo (con todo lo que cuelga de él) deja de depender de su origen y queda como línea independiente, en la misma posición. */
  const separar = (uid: string): string | null => {
    const D = filas(), r = D.find(x => x.uid === uid), t = r && layout3d(D).get(uid); if (!r || !t) return 'No existe el tramo';
    if (!r.padre && !r.continuaDe) return 'El tramo ya es independiente (línea principal)';
    const st = useStore.getState(); st.update(C, uid, { x0: t.p0[0], y0: t.p0[1], z0: t.p0[2], continuaDe: undefined, padre: undefined });
    // las continuaciones arrastran el `padre` del tramo del que continúan: si no se actualiza, quedan colgando de un padre que ya no es el suyo
    const cola = [uid], vistos = new Set(cola); while (cola.length) { const u = cola.pop()!; for (const h of filas()) if (h.continuaDe === u && !vistos.has(h.uid)) { vistos.add(h.uid); cola.push(h.uid); if (h.padre) st.update(C, h.uid, { padre: undefined }); } }
    return null;
  };
  /** Unión de ductos: dos tramos pasan a ser de la misma línea (uno continúa al otro). Si ya se tocan por sus extremos solo se enlazan; si no, el segundo (que debe ser una línea independiente) se acerca al final del primero. */
  const unirDuctos = (a: string, b: string): string | null => {
    const D = filas(), lay = layout3d(D), ra = D.find(x => x.uid === a), rb = D.find(x => x.uid === b), ta = lay.get(a), tb = lay.get(b); if (!ra || !rb || !ta || !tb || a === b) return 'Elige dos tramos distintos';
    const dist = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), st = useStore.getState();
    if (rb.continuaDe === a || ra.continuaDe === b) return 'Los tramos ya están unidos';
    if (dist(ta.p1, tb.p0) < 2 && !rb.continuaDe && !rb.padre) { st.update(C, b, { continuaDe: a }); return null; }
    if (dist(tb.p1, ta.p0) < 2 && !ra.continuaDe && !ra.padre) { st.update(C, a, { continuaDe: b }); return null; }
    if (rb.continuaDe || rb.padre) return 'El segundo tramo ya depende de otro: sepáralo antes («Separar») para unirlo';
    if (raizDe(D, a)?.uid === b || descendientes(D, b).includes(a)) return 'No se puede unir un tramo con su propia rama';
    const dot = ta.v[0] * tb.v[0] + ta.v[1] * tb.v[1] + ta.v[2] * tb.v[2]; if (dot < -0.99) return 'Los tramos van en sentidos opuestos: invierte uno antes de unirlos';
    st.update(C, b, { continuaDe: a, x0: undefined, y0: undefined, z0: undefined }); return null;
  };
  /** Brida en el final (o en el inicio, solo de una línea principal) del tramo; sub = null la quita. */
  const brida = (uid: string, sub: string | null, fin = true): string | null => {
    const r = filas().find(x => x.uid === uid); if (!r) return 'No existe el tramo'; if (!fin && (r.padre || r.continuaDe)) return 'Solo una línea principal tiene brida en el inicio';
    useStore.getState().update(C, uid, fin ? { bridaFin: sub ?? undefined } : { bridaIni: sub ?? undefined }); return null;
  };
  /** Añade una penetración, tapa o sonda a d mm del inicio del tramo. */
  const punto = (uid: string, p: Omit<PuntoFicha, 'id'>): string | null => {
    const D = filas(), r = D.find(x => x.uid === uid), t = r && layout3d(D).get(uid); if (!r || !t) return 'No existe el tramo';
    if (!(p.d >= 0 && p.d <= t.long)) return `La distancia debe estar entre 0 y ${Math.round(t.long)} mm`;
    useStore.getState().update(C, uid, { puntos: [...(r.puntos ?? []), { ...p, id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}` }] }); return null;
  };
  const quitaPunto = (uid: string, id: string) => { const r = filas().find(x => x.uid === uid); if (r) useStore.getState().update(C, uid, { puntos: (r.puntos ?? []).filter(q => q.id !== id) }); };
  /** Une el tramo con su continuación (o con su origen, si es continuación). Devuelve el motivo si no se puede. */
  const unir = (uid: string): string | null => {
    const D = filas(), lay = layout3d(D), pl = planUnir(D, lay, uid); if (typeof pl === 'string') return pl;
    const { parches, eliminar } = aplicaUnir(D, lay, pl.a, pl.b), st = useStore.getState();
    for (const [u, p] of Object.entries(parches)) st.update(C, u, p as Record<string, unknown>);
    st.remove(C, eliminar); st.setSelected(C, pl.a); return null;
  };
  /** Desplaza el cuerpo de un tramo por un eje (0 = X, 1 = Y, 2 = Z) y estira los vecinos. Devuelve el motivo si no se puede. */
  /** Desliza una pieza (componente o brida del final de un tramo) `delta` mm a lo largo de su línea (+ hacia el final). Devuelve el motivo si no se puede. */
  const moverPieza = (sel: PiezaSel, delta: number, ref: RefPieza = 'inicio'): string | null => {
    const D = filas(), plan = planMoverPieza(D, layout3d(D), sel, delta, ref); if (typeof plan === 'string') return plan;
    if (plan.partir) { const m = partir(plan.partir.uid, plan.partir.d); if (m) return m; }
    const st = useStore.getState(); for (const [u, p] of Object.entries(plan.patches)) st.update(C, u, p as Record<string, unknown>); st.setSelected(C, sel.uid); return null;
  };
  const arrastrar = (uid: string, k: number, delta: number): string | null => {
    const D = filas(), plan = planArrastre(D, layout3d(D), uid, k, delta); if (typeof plan === 'string') return plan;
    const st = useStore.getState(); for (const [u, p] of Object.entries(plan)) st.update(C, u, p as Record<string, unknown>); return null;
  };
  return { sinSitioToma, cambiarComp, insertarCompLibre, insertarPen, migraPenetraciones, quitaSpoolLinea, quitaSpoolTramo, quitaSpoolTodo, crear, ramal, ramalAuto, medidasEscala, continuacion, trifurcar, bifurcar, te, pantalon, heredar, heredarCont, copiarRama, partir, unir, arrastrar, moverPieza, insertarComp, codo, ruta, spoolear, derivar, spoolearGen, respoolLinea, derivarEn, separar, unirDuctos, insertarCompHueco, huecoEntre, medidasRama, convertirRama, aislarRama, brida, punto, quitaPunto };
}
