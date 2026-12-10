import { TIPOS, disponibles, type TipoId, type Disp } from './compat';

/** Búsqueda por medidas: «Ø200», «dn 315 estanco», «300×200», «ovalado»… Devuelve los componentes que existen para ese tipo de ducto y esa medida. */
export interface Medida { dn?: number; rect?: [number, number]; tipos: TipoId[]; resto: string }
const quita = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const PALABRAS: [RegExp, TipoId[]][] = [
  [/\bno\s+estanc\w*/g, ['espiro', 'rect']], // «no estanco» (se evalúa antes que «estanco»)
  [/\bais(l|lad)\w*/g, ['espiroAis']], [/\bacust\w*/g, ['espiroAc']], [/\bespir\w*/g, ['espiro']],
  [/\bovalad\w*|\boval\w*/g, ['oval']], [/\bestanc\w*/g, []], [/\brect\w*/g, ['rect']],
];
export function parsearMedida(q: string): Medida | null {
  let t = quita(q).replace(/Ø|⌀|ø/g, 'ø'); let dn: number | undefined; let rect: [number, number] | undefined;
  t = t.replace(/(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)/, (_m, a, b) => { rect = [Number(a.replace(',', '.')), Number(b.replace(',', '.'))]; return ' '; });
  t = t.replace(/(?:ø|\bdn\b|\bnd\b|\bdiam\w*)\s*(\d+)/, (_m, a) => { dn = Number(a); return ' '; });
  if (dn == null && rect == null) return null;
  let tipos: TipoId[] = []; let estanco = /\bestanc/.test(t) && !/\bno\s+estanc/.test(t);
  for (const [re, ts] of PALABRAS) { if (re.test(t)) tipos = tipos.concat(ts); t = t.replace(re, ' '); }
  if (rect) { tipos = tipos.filter(x => !TIPOS.find(y => y.id === x)!.circ); if (!tipos.length) tipos = estanco ? ['rectEst'] : ['rect']; else if (estanco) tipos = tipos.map(x => (x === 'rect' ? 'rectEst' : x)); }
  else { tipos = tipos.filter(x => TIPOS.find(y => y.id === x)!.circ); if (!tipos.length) tipos = estanco ? ['estanco'] : ['espiro']; else if (estanco) tipos = tipos.map(x => (x === 'espiro' ? 'estanco' : x)); }
  return { dn, rect, tipos: [...new Set(tipos)], resto: t.replace(/\s+/g, ' ').trim() };
}
export interface ResMedida { tipo: TipoId; tipoNombre: string; d: Disp }
/** Componentes que existen (sí o parcial, y con ese ØDN en su serie) para cada tipo pedido. */
export function buscarPorMedida(q: string): { medida: Medida; res: ResMedida[] } | null {
  const medida = parsearMedida(q); if (!medida) return null;
  const res: ResMedida[] = [];
  for (const tipo of medida.tipos) for (const d of disponibles(tipo, medida.dn ?? null)) {
    if (d.estado === 'no' || d.estado === 'sinDN') continue;
    res.push({ tipo, tipoNombre: TIPOS.find(y => y.id === tipo)!.nombre, d });
  }
  return { medida, res };
}
