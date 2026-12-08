import { RHO_ACERO, espesorEspiro, bridaCircularNoEstanca, bridaCircularTipo2, bridaRectangularTipo1, bridaRectangularTipo2, pesoBridaCircular, pesoBridaRectangular, ESPIRO_AC, DUCTO_ESTANCO, JUNTA_ESPIRO, ESPIRO_DIAMETROS, ESPIRO_AIS_DN, ESPIRO_AC_DN, DUCTO_ESTANCO_DN } from './components';
import { spiroAislado, weight, espesorTabla } from './weights';

/** Corte de un recorrido de ducto en tramos unidos con bridas y junta, con tope de longitud y de masa por tramo. */
export type TipoCorte = 'espiro' | 'espiroAis' | 'espiroAc' | 'estanco' | 'rect' | 'rectEst';
export const TIPOS_CORTE: { id: TipoCorte; nombre: string; circ: boolean; serie?: number[] }[] = [
  { id: 'espiro', nombre: 'Circular espiro no estanco', circ: true, serie: ESPIRO_DIAMETROS }, { id: 'espiroAis', nombre: 'Circular espiro aislado', circ: true, serie: ESPIRO_AIS_DN },
  { id: 'espiroAc', nombre: 'Circular espiro acústico', circ: true, serie: ESPIRO_AC_DN }, { id: 'estanco', nombre: 'Circular estanco al agua', circ: true, serie: DUCTO_ESTANCO_DN },
  { id: 'rect', nombre: 'Rectangular no estanco', circ: false }, { id: 'rectEst', nombre: 'Rectangular estanco', circ: false },
];
export interface EntradaCorte { tipo: TipoCorte; d?: number | null; a?: number | null; b?: number | null; longitud: number; maxL: number; maxM: number; bridasExtremos: boolean; f?: number }
export interface Tramo { n: number; largo: number; masaDucto: number; nBridas: number; masaBridas: number; masa: number }
export interface ResCorte {
  ok: boolean; error?: string; avisos: string[];
  kgm: number; masaBrida: number; copicBrida: string; materialBrida: string; copicJunta: string; limitaPor: 'longitud' | 'masa' | 'ninguno'; largoMax: number;
  nTramos: number; tramos: Tramo[]; nUniones: number; nBridas: number; nJuntas: number; masaTotal: number; masaMax: number;
}
const vacio = (error: string): ResCorte => ({ ok: false, error, avisos: [], kgm: 0, masaBrida: 0, copicBrida: '', materialBrida: '', copicJunta: '', limitaPor: 'ninguno', largoMax: 0, nTramos: 0, tramos: [], nUniones: 0, nBridas: 0, nJuntas: 0, masaTotal: 0, masaMax: 0 });

/** Masa lineal del conducto (kg/m), de las mismas tablas que las fichas. */
export function masaLineal(t: TipoCorte, d?: number | null, a?: number | null, b?: number | null): number | null {
  if (t === 'espiro' && d) return weight({ shape: 'Circular', diam: d, espesor: espesorEspiro(d), longitud: 1000, densidad: RHO_ACERO, extra: 0 }).peso;
  if (t === 'espiroAis' && d) return spiroAislado(d)?.kgm ?? null;
  if (t === 'espiroAc' && d) { const r = ESPIRO_AC.find(x => x[0] === d); return r ? r[2] / 3 : null; }
  if (t === 'estanco' && d) return DUCTO_ESTANCO.find(x => x[0] === d)?.[2] ?? null;
  if ((t === 'rect' || t === 'rectEst') && a && b) { const e = espesorTabla(Math.max(a, b), t === 'rectEst'); return e == null ? null : weight({ shape: 'Rectangular', alto: a, ancho: b, espesor: e, longitud: 1000, densidad: RHO_ACERO, extra: 0 }).peso; }
  return null;
}
/** Una brida del tipo que corresponde (misma geometría y peso que las fichas 6A/7A). */
export function bridaDeCorte(t: TipoCorte, d?: number | null, a?: number | null, b?: number | null, f = 35): { masa: number; copic: string; material: string; nota?: string } | null {
  if (t === 'espiro' && d) { const r = bridaCircularNoEstanca({ dDucto: d, espiro: true, f }); return { masa: pesoBridaCircular(r.De, r.Di, r.n, espesorEspiro(d)), copic: '—', material: 'chapa' }; }
  if (t === 'espiroAis' && d) { const r = bridaCircularNoEstanca({ dDucto: d, espiro: true, f }); return { masa: pesoBridaCircular(r.De, r.Di, r.n, 3), copic: '—', material: 'chapa 3 mm', nota: 'Brida calculada sobre el Ø nominal (no hay ficha de brida sobre el ØD aislado).' }; }
  if (t === 'espiroAc' && d) { const r = bridaCircularNoEstanca({ dDucto: d, espiro: true, f }); return { masa: pesoBridaCircular(r.De, r.Di, r.n, 3), copic: '—', material: 'chapa 3 mm', nota: 'No hay ficha de brida para espiro acústico: se toma la circular no estanca sobre el Ø nominal.' }; }
  if (t === 'estanco' && d) { const x = DUCTO_ESTANCO.find(r => r[0] === d); if (!x) return null; const r = bridaCircularTipo2({ dDucto: x[1], f }); return { masa: pesoBridaCircular(r.De, r.D1, r.n, 6), copic: '11614926', material: 'chapa 6 mm' }; }
  if ((t === 'rect' || t === 'rectEst') && a && b) { const r = (t === 'rect' ? bridaRectangularTipo1 : bridaRectangularTipo2)({ alto: a, ancho: b, f1: f, f2: f }); return { masa: pesoBridaRectangular(r.D, r.E, r.B, r.C, r.n, r.espesor), copic: r.copic, material: r.material }; }
  return null;
}

export function cortarTramos(i: EntradaCorte): ResCorte {
  const T = TIPOS_CORTE.find(x => x.id === i.tipo)!;
  if (!(i.longitud > 0)) return vacio('Indica la longitud total del recorrido.');
  if (!(i.maxL > 0) || !(i.maxM > 0)) return vacio('Los límites de longitud y de masa deben ser mayores que cero.');
  if (T.circ && (!i.d || (T.serie && !T.serie.includes(i.d)))) return vacio(T.serie ? `Ø${i.d ?? '—'} no está en la serie de ${T.nombre.toLowerCase()}: ${T.serie.join(', ')}.` : 'Indica el Ø.');
  if (!T.circ && (!(i.a! > 0) || !(i.b! > 0))) return vacio('Indica las dimensiones A × B del conducto.');
  const kgm = masaLineal(i.tipo, i.d, i.a, i.b); const br = bridaDeCorte(i.tipo, i.d, i.a, i.b, i.f ?? 35);
  if (kgm == null || kgm <= 0 || !br) return vacio('No hay datos de masa para esa dimensión.');
  const avisos: string[] = []; if (br.nota) avisos.push(br.nota);
  avisos.push('La masa de las juntas no figura en las tablas y no se suma; el límite de masa cuenta 2 bridas por tramo (caso más desfavorable).');
  const porMasa = (i.maxM - 2 * br.masa) / kgm * 1000;
  if (porMasa <= 0) return { ...vacio(`Las dos bridas pesan ${br.masa * 2 > 0 ? (2 * br.masa).toFixed(1) : ''} kg y agotan el límite de ${i.maxM} kg por tramo.`), kgm, masaBrida: br.masa };
  const largoMax = Math.min(i.maxL, porMasa), limitaPor: ResCorte['limitaPor'] = porMasa < i.maxL ? 'masa' : 'longitud';
  const n = Math.max(1, Math.ceil(i.longitud / largoMax - 1e-9)), largo = i.longitud / n;
  const tramos: Tramo[] = Array.from({ length: n }, (_, k) => {
    const nB = (k > 0 ? 1 : i.bridasExtremos ? 1 : 0) + (k < n - 1 ? 1 : i.bridasExtremos ? 1 : 0);
    const md = kgm * largo / 1000, mb = nB * br.masa; return { n: k + 1, largo, masaDucto: md, nBridas: nB, masaBridas: mb, masa: md + mb };
  });
  const nUniones = n - 1, nBridas = tramos.reduce((s, t) => s + t.nBridas, 0);
  if (n === 1 && i.longitud <= i.maxL) avisos.push('El recorrido cabe en un solo tramo: no hace falta cortar.');
  if (i.tipo === 'espiroAis' && largo < 80) avisos.push('El tramo queda por debajo de la longitud mínima de la tabla 4S-1 (80 mm).');
  return { ok: true, avisos, kgm, masaBrida: br.masa, copicBrida: br.copic, materialBrida: br.material, copicJunta: i.tipo === 'espiro' && i.d ? (JUNTA_ESPIRO[i.d] ?? '—') : '—', limitaPor, largoMax, nTramos: n, tramos, nUniones, nBridas, nJuntas: nUniones, masaTotal: tramos.reduce((s, t) => s + t.masa, 0), masaMax: Math.max(...tramos.map(t => t.masa)) };
}
