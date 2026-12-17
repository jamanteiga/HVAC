import type { DuctRow, Dir3 } from './types';

/** Sentidos de la nave: proa +X, popa −X, estribor +Y, babor −Y, arriba +Z, abajo −Z. */
export const DIRS: { d: Dir3; nombre: string; v: [number, number, number] }[] = [
  { d: '+X', nombre: 'Proa (+X)', v: [1, 0, 0] }, { d: '-X', nombre: 'Popa (−X)', v: [-1, 0, 0] },
  { d: '+Y', nombre: 'Estribor (+Y)', v: [0, 1, 0] }, { d: '-Y', nombre: 'Babor (−Y)', v: [0, -1, 0] },
  { d: '+Z', nombre: 'Arriba (+Z)', v: [0, 0, 1] }, { d: '-Z', nombre: 'Abajo (−Z)', v: [0, 0, -1] },
];
export const vecDir = (d: Dir3 | undefined): [number, number, number] => DIRS.find(x => x.d === d)?.v ?? [1, 0, 0];
export const nombreDir = (d: Dir3 | undefined) => DIRS.find(x => x.d === d)?.nombre ?? DIRS[0].nombre;

export interface Tramo3d { uid: string; p0: [number, number, number]; p1: [number, number, number]; dir: Dir3; long: number; forma: 'circ' | 'rect'; d: number; a: number; h: number; }
const LONG_DEF = 1000, DIAM_DEF = 200;

/** Perfil del tramo: rectangular si la fila lo es (Alto/Ancho), circular en otro caso; usa las medidas de conducto y, si faltan, las del esquema. */
export function perfil3d(r: DuctRow): Pick<Tramo3d, 'forma' | 'd' | 'a' | 'h'> {
  const circ = r.forma === 'Circular' || r.forma === 'Circular-espiro';
  const rect = r.forma === 'Rectangular' || r.forma === 'Oval' || (!r.forma && !circ && ((r.fAlto ?? r.eAlto) != null && (r.fAncho ?? r.eAncho) != null));
  if (rect) { const a = r.fAncho ?? r.eAncho ?? DIAM_DEF, h = r.fAlto ?? r.eAlto ?? DIAM_DEF; return { forma: 'rect', d: 0, a, h }; }
  const d = r.fDiam ?? r.eDiam ?? DIAM_DEF; return { forma: 'circ', d, a: d, h: d };
}

/**
 * Posición de cada tramo en el espacio (mm). Una línea principal arranca en (x0, y0, z0); un ramal y una continuación arrancan
 * donde acaba su padre / su tramo de origen. Sentido propio (dir); la continuación hereda el de su tramo si no tiene.
 * Protegido contra ciclos y referencias rotas.
 */
export function layout3d(rows: DuctRow[]): Map<string, Tramo3d> {
  const por = new Map(rows.map(r => [r.uid, r])); const out = new Map<string, Tramo3d>(); const en = new Set<string>();
  const calc = (r: DuctRow): Tramo3d => {
    const hecho = out.get(r.uid); if (hecho) return hecho;
    const origen = r.continuaDe && por.has(r.continuaDe) ? por.get(r.continuaDe)! : r.padre && por.has(r.padre) ? por.get(r.padre)! : null;
    let p0: [number, number, number], dir: Dir3 = r.dir ?? '+X';
    if (origen && !en.has(origen.uid)) {
      en.add(r.uid); const o = calc(origen); en.delete(r.uid); p0 = [...o.p1] as [number, number, number]; if (!r.dir && r.continuaDe) dir = o.dir;
    } else p0 = [r.x0 ?? 0, r.y0 ?? 0, r.z0 ?? 0];
    const long = r.longitud && r.longitud > 0 ? r.longitud : LONG_DEF; const v = vecDir(dir);
    const t: Tramo3d = { uid: r.uid, p0, p1: [p0[0] + v[0] * long, p0[1] + v[1] * long, p0[2] + v[2] * long], dir, long, ...perfil3d(r) };
    out.set(r.uid, t); return t;
  };
  rows.forEach(calc); return out;
}

/** Sentido por defecto de un tramo nuevo: la continuación sigue al tramo; un ramal sale en perpendicular (estribor, o proa si el padre ya va por Y). */
export function dirPorDefecto(base: DuctRow | undefined, continuacion: boolean): Dir3 {
  if (!base) return '+X'; const d = base.dir ?? '+X'; if (continuacion) return d;
  return d === '+Y' || d === '-Y' ? '+X' : '+Y';
}
