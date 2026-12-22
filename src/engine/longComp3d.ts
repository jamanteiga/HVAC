import type { DuctRow } from './types';
import { layout3d } from './ductos3d';
import { piezas3d } from './ductos3dPiezas';

export interface PlanLongComp {
  /** Nuevas longitudes por uid (incluye el propio componente); vacío si no procede */
  nuevo: Record<string, number>;
  /** Hay dos vecinos rectos y falta elegir cuál cede (modo undefined) */
  elegir?: boolean;
  /** Motivo por el que no se aplica (la cota debe volver a su valor) */
  error?: string;
  /** Texto informativo para el usuario */
  aviso?: string;
}
const minDe = (x: DuctRow) => (x.forma === 'Circular-espiro' ? 80 : 100);

/** Tramos rectos que ceden o recuperan longitud al cambiar un componente: el primero hacia atrás y el primero hacia delante (se saltan otros componentes alineados; un codo o cambio de dirección corta). */
export function vecinosLongComp(D: DuctRow[], uid: string, lay = layout3d(D)): { ant?: DuctRow; sig?: DuctRow; vec: DuctRow[] } {
  const r = D.find(x => x.uid === uid), t = r && lay.get(uid); if (!r || !t) return { vec: [] };
  const colin = (x: DuctRow | undefined) => { const tx = x && lay.get(x.uid); return !!x && !!tx && Math.abs(tx.v[0] * t.v[0] + tx.v[1] * t.v[1] + tx.v[2] * t.v[2]) > 0.999; };
  // Vecino recto a cada lado: se salta otros componentes alineados (damper, junta…) hasta el primer tramo de ducto recto; un codo o un cambio de dirección corta la búsqueda
  const atras = (): DuctRow | undefined => { let x = r.continuaDe ? D.find(y => y.uid === r.continuaDe) : undefined; for (let n = 0; x && colin(x) && n < 20; n++) { if (!x.comp) return x; x = x.continuaDe ? D.find(y => y.uid === x!.continuaDe) : undefined; } return undefined; };
  const delante = (): DuctRow | undefined => { let u = r.uid; for (let n = 0; n < 20; n++) { const x = D.find(y => y.continuaDe === u && colin(y)); if (!x) return undefined; if (!x.comp) return x; u = x.uid; } return undefined; };
  const ant = atras(), sig = delante(); return { ant, sig, vec: [ant, sig].filter((x): x is DuctRow => !!x) };
}
/** Cambia la longitud de un componente y readapta los tramos rectos contiguos (anterior/siguiente) para que la línea mantenga su longitud.
 *  modo: uid del vecino que cede, 'mitad' (ambos a partes iguales) o undefined (si hay dos vecinos devuelve `elegir`). Pura: no toca el almacén. */
export function planLongComp(D: DuctRow[], uid: string, mm: number, modo?: string, forzar = false): PlanLongComp {
  const lay = layout3d(D), r = D.find(x => x.uid === uid), t = r && lay.get(uid);
  if (!r || !t || !Number.isFinite(mm)) return { nuevo: {}, error: 'Valor no válido' };
  const old = r.longitud ?? t.long, dl = Math.round(mm - old); if (!dl) return { nuevo: {} };
  const vec0 = vecinosLongComp(D, uid, lay).vec;
  if (vec0.length === 2 && !modo) return { nuevo: {}, elegir: true };
  const vec = modo && modo !== 'mitad' ? vec0.filter(x => x.uid === modo) : vec0;
  if (!vec.length) return { nuevo: { [uid]: mm }, aviso: `Longitud del componente cambiada; no hay tramo recto contiguo que se readapte: la línea ${dl > 0 ? 'se alarga' : 'se acorta'} ${Math.abs(dl)} mm` };
  const len = (x: DuctRow) => x.longitud ?? lay.get(x.uid)?.long ?? 0, cap = (x: DuctRow) => Math.max(0, Math.floor(len(x) - minDe(x)));
  const nuevo: Record<string, number> = { [uid]: mm };
  if (dl > 0) {
    const disp = vec.reduce((a, x) => a + cap(x), 0);
    if (disp < dl && forzar) { // el cambio de componente no se rechaza: los vecinos ceden todo lo que pueden (hasta su longitud mínima) y el resto alarga la línea
      const nuevoF: Record<string, number> = { [uid]: mm }; for (const x of vec) nuevoF[x.uid] = len(x) - cap(x);
      return { nuevo: nuevoF, aviso: `Componente +${dl} mm · los tramos contiguos ceden ${disp} mm (quedan en su longitud mínima) y la línea se alarga ${dl - disp} mm` };
    }
    if (disp < dl) return { nuevo: {}, error: `No hay longitud suficiente en los tramos contiguos para alargar el componente ${dl} mm (disponible ${disp} mm)` };
    let resto = dl; const orden = [...vec].sort((x, y) => cap(y) - cap(x));
    orden.forEach((x, i) => { const parte = Math.min(cap(x), i === orden.length - 1 ? resto : Math.ceil(resto / (orden.length - i))); nuevo[x.uid] = len(x) - parte; resto -= parte; });
    if (resto > 0) for (const x of orden) { const m = Math.min(cap(x) - (len(x) - nuevo[x.uid]), resto); nuevo[x.uid] -= m; resto -= m; }
  } else { const dev = -dl; vec.forEach((x, i) => { nuevo[x.uid] = len(x) + (i === vec.length - 1 ? dev - Math.floor(dev / vec.length) * i : Math.floor(dev / vec.length)); }); }
  const nCodos = (rows: DuctRow[]) => piezas3d(Array.from(layout3d(rows).values())).codos.length;
  if (nCodos(D.map(x => (nuevo[x.uid] != null ? { ...x, longitud: nuevo[x.uid] } : x))) < nCodos(D)) return forzar ? { nuevo: { [uid]: mm }, aviso: `Componente ${dl > 0 ? '+' : '−'}${Math.abs(dl)} mm · los tramos contiguos no pueden readaptarse sin que un codo deje de caber: la línea se ${dl > 0 ? 'alarga' : 'acorta'} ${Math.abs(dl)} mm` } : { nuevo: {}, error: 'No se realiza: algún codo dejaría de caber en el tramo contiguo al readaptarlo' };
  return { nuevo, aviso: `Componente ${dl > 0 ? '+' : '−'}${Math.abs(dl)} mm · ${vec.map(x => `${x.codigo ?? ''} ${nuevo[x.uid] > len(x) ? '+' : '−'}${Math.abs(nuevo[x.uid] - len(x))}`).join(', ')} mm (la línea mantiene su longitud)` };
}

/** Comprobaciones de integridad de la red (huérfanos, ciclos, duplicados, tramos cortos, relación rectangular, valores no finitos). Devuelve textos; vacío = correcto. */
export function integridad3d(D: DuctRow[]): { uid: string; texto: string }[] {
  const out: { uid: string; texto: string }[] = [], uids = new Map<string, number>(); for (const r of D) uids.set(r.uid, (uids.get(r.uid) ?? 0) + 1);
  const cod = (r: DuctRow) => r.codigo || r.uid;
  for (const [u, n] of uids) if (n > 1) out.push({ uid: u, texto: `uid duplicado (${n} filas)` });
  for (const r of D) {
    for (const k of ['padre', 'continuaDe'] as const) if (r[k] && !uids.has(r[k]!)) out.push({ uid: r.uid, texto: `${cod(r)}: ${k === 'padre' ? 'ramal' : 'continuación'} de un tramo que ya no existe` });
    // ciclo
    const vis = new Set<string>(); let c: DuctRow | undefined = r; while (c) { if (vis.has(c.uid)) { out.push({ uid: r.uid, texto: `${cod(r)}: ciclo en la jerarquía` }); break; } vis.add(c.uid); const p: string | null | undefined = c.continuaDe || c.padre; c = p ? D.find(x => x.uid === p) : undefined; }
    if (!r.comp && r.longitud != null && r.longitud > 0 && r.longitud < minDe(r) && !r.deriv && !/^(Codo|Deriv|Ruta)/.test(r.elemento ?? '')) out.push({ uid: r.uid, texto: `${cod(r)}: tramo de ${Math.round(r.longitud)} mm (mínimo ${minDe(r)})` });
    if (r.longitud != null && !Number.isFinite(r.longitud)) out.push({ uid: r.uid, texto: `${cod(r)}: longitud no válida` });
    const a = r.fAncho ?? r.eAncho, h = r.fAlto ?? r.eAlto; if (r.forma === 'Rectangular' && a && h && Math.max(a, h) / Math.min(a, h) > 3.5 + 1e-9) out.push({ uid: r.uid, texto: `${cod(r)}: relación ${a}×${h} mayor de 3,5` });
  }
  return out;
}
