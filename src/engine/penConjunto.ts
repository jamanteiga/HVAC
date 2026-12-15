// Conjunto estanco de una penetración de 7.2 (refuerzo primario): brida estanca de la penetración (6.2.6), contraconducto,
// contrabrida (ficha 6.2.x según el tipo de ducto) y junta (siempre de 3 mm).
import { bridaRectangularRadio, bridaRectangularTipo1, bridaRectangularTipo2, bridaCircularTipo2, bridaCircularTipo4, bridaCircularNoEstanca, ESPIRO_DIAMETROS, F_MIN, F_MIN_RECT } from './components';

export type TipoCC = 'rectE6' | 'rectE5' | 'rectNE' | 'circE' | 'circNE' | 'espiro';
export const TIPOS_CC: Record<TipoCC, { txt: string; ficha: string; circ: boolean; estanco: boolean }> = {
  rectE6: { txt: 'Rectangular estanco, con radio', ficha: '6.2.6', circ: false, estanco: true },
  rectE5: { txt: 'Rectangular estanco, sin radio', ficha: '6.2.5', circ: false, estanco: true },
  circE: { txt: 'Circular estanco', ficha: '6.2.2', circ: true, estanco: true },
  rectNE: { txt: 'Rectangular no estanco', ficha: '6.2.4', circ: false, estanco: false },
  circNE: { txt: 'Circular no estanco', ficha: '6.2.3', circ: true, estanco: false },
  espiro: { txt: 'Espirotubo (no estanco)', ficha: '6.2.1', circ: true, estanco: false },
};
export const ESPESOR_JUNTA = 3;
export const FICHA_BRIDA_PEN = '6.2.6';
export const MATERIAL_JUNTA = { linea: 'Goma', fuego: 'Fibra de vidrio (zona de fuego)' };

export interface ConjIn { A: number; h: number; t: number; ed: number; tipo: TipoCC; dDucto?: number | null; fPen?: number; fuego: boolean; r?: number }
export interface Brida { B: number; C: number; D: number; E: number; M: number; N: number; F1: number; F2: number; n: number; espesor: number; material: string }
export interface Conj {
  ccAncho: number; ccAlto: number;
  brida: Brida & { R: number };
  contra: { ficha: string; tipo: string; circ: boolean; dDucto: number | null; B: number; C: number; D: number; E: number; F1: number; F2: number; n: number | null; espesor: number | null; De: number | null; Di: number | null } | null;
  junta: { espesor: number; material: string; D: number; E: number; hueco: string; taladros: number };
  avisos: string[];
}

/** Calcula el conjunto de una penetración. Devuelve null si faltan datos o A < h (la brida exige ancho ≥ alto). */
export function conjuntoPenetracion(i: ConjIn): Conj | null {
  const { A, h, t, ed } = i;
  if (!(A > 0 && h > 0 && t > 0 && ed > 0)) return null;
  const avisos: string[] = [];
  const f = Math.max(i.fPen ?? 35, F_MIN_RECT);
  if (A < h) avisos.push('A < h: la brida rectangular exige ancho ≥ alto; se calcula con los lados intercambiados.');
  const ancho = Math.max(A, h), alto = Math.min(A, h);
  const bp = bridaRectangularRadio({ alto, ancho, f1: f, f2: f, rExt: (i.r ?? 15) - 1 });
  const brida: Brida & { R: number } = { B: bp.B, C: bp.C, D: bp.D, E: bp.E, M: bp.M, N: bp.N, F1: bp.F1, F2: bp.F2, n: bp.n, espesor: bp.espesor, material: bp.material, R: bp.R };
  const ccAncho = A - 2 * t + 2 * ed, ccAlto = h - 2 * t + 2 * ed;
  const cfg = TIPOS_CC[i.tipo];
  let contra: Conj['contra'] = null;
  if (ccAncho > 0 && ccAlto > 0) {
    if (!cfg.circ) {
      const a = Math.max(ccAncho, ccAlto), b = Math.min(ccAncho, ccAlto);
      // exterior de la contrabrida = exterior de la brida estanca → F = (exterior − (lado + 2)) / 2
      const f2 = (brida.D - (a + 2)) / 2, f1 = (brida.E - (b + 2)) / 2;
      if (f1 < F_MIN_RECT || f2 < F_MIN_RECT) avisos.push(`Contrabrida: F calculada (${Math.round(Math.min(f1, f2) * 10) / 10} mm) inferior al mínimo ${F_MIN_RECT} mm; el exterior será mayor que el de la brida estanca.`);
      const r = i.tipo === 'rectE6' ? bridaRectangularRadio({ alto: b, ancho: a, f1, f2, rExt: (i.r ?? 15) - 1 }) : i.tipo === 'rectE5' ? bridaRectangularTipo2({ alto: b, ancho: a, f1, f2 }) : bridaRectangularTipo1({ alto: b, ancho: a, f1, f2 });
      contra = { ficha: cfg.ficha, tipo: cfg.txt, circ: false, dDucto: null, B: r.B, C: r.C, D: r.D, E: r.E, F1: r.F1, F2: r.F2, n: r.n, espesor: r.espesor, De: null, Di: null };
    } else {
      const dd = i.dDucto ?? null;
      if (dd != null && dd > 0) {
        const esp = i.tipo === 'espiro';
        if (esp && !ESPIRO_DIAMETROS.includes(dd)) avisos.push(`Ø${dd} no es un diámetro de espirotubo disponible.`);
        const hol = esp ? 5 : 2, deObj = Math.min(brida.D, brida.E), fN = (deObj - (dd + hol)) / 2;
        if (fN < F_MIN) avisos.push(`Contrabrida circular: F calculada (${Math.round(fN * 10) / 10} mm) inferior al mínimo ${F_MIN} mm; se aplica ${F_MIN} mm.`);
        const r = i.tipo === 'circE' ? bridaCircularTipo2({ dDucto: dd, f: fN }) : i.tipo === 'circNE' ? bridaCircularTipo4({ dDucto: dd, espiro: false, f: fN }) : bridaCircularNoEstanca({ dDucto: dd, espiro: true, f: fN });
        const Di = 'Di' in r ? (r as { Di: number }).Di : (r as { D1: number }).D1;
        contra = { ficha: cfg.ficha, tipo: cfg.txt, circ: true, dDucto: dd, B: Di, C: Di, D: r.De, E: r.De, F1: r.fAplicado, F2: r.fAplicado, n: r.n, espesor: i.tipo === 'circE' ? 6 : 3, De: r.De, Di };
        avisos.push('Contrabrida circular: no puede tener el exterior rectangular de la brida estanca; se toma ØDe = lado menor de esa brida.');
      } else avisos.push('Indica el diámetro del ducto circular para calcular la contrabrida.');
    }
  } else avisos.push('Contraconducto con medidas no válidas (A − 2·t + 2·e ≤ 0 o h − 2·t + 2·e ≤ 0).');
  const junta = { espesor: ESPESOR_JUNTA, material: i.fuego ? MATERIAL_JUNTA.fuego : MATERIAL_JUNTA.linea, D: brida.D, E: brida.E, hueco: contra ? (contra.circ ? `Ø${r1(contra.Di!)}` : `${r1(contra.B)} × ${r1(contra.C)}`) : '', taladros: brida.n };
  return { ccAncho, ccAlto, brida, contra, junta, avisos };
}
const r1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

/** Datos de una penetración para el informe. */
export interface InfPen { i: number; X?: number | null; A: number; h: number; zona?: string | null; r?: number | null; tipo: TipoCC; dDucto?: number | null; fuego: boolean; c: Conj }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Informe imprimible (HTML autocontenido, blanco y negro) con penetración, brida estanca, contrabrida del contraconducto y junta. */
export function informeConjuntoHtml(d: { L?: number | null; H?: number | null; t: number; ed: number; pens: InfPen[]; fecha?: string }): string {
  const row = (a: string, b: string) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`;
  const sec = (p: InfPen) => {
    const c = p.c, b = c.brida;
    return `<h2>Penetración ${p.i + 1}</h2><table>
<tr><th colspan="2">Penetración (7.2 · refuerzo primario)</th></tr>
${row('A × h (anillo exterior)', `${r1(p.A)} × ${r1(p.h)} mm`)}${p.X != null ? row('X (centro, desde el borde izquierdo)', `${r1(p.X)} mm`) : ''}${p.zona ? row('Zona', p.zona) : ''}${p.r != null ? row('Radio de esquina r', `${r1(p.r)} mm`) : ''}${row('Espesor del anillo t', `${r1(d.t)} mm`)}
<tr><th colspan="2">Brida estanca de la penetración · ficha ${FICHA_BRIDA_PEN} (rectangular tipo 3 con radio)</th></tr>
${row('B × C (hueco, con holgura)', `${r1(b.B)} × ${r1(b.C)} mm`)}${row('D × E (exterior)', `${r1(b.D)} × ${r1(b.E)} mm`)}${row('M × N (entre ejes de taladros)', `${r1(b.M)} × ${r1(b.N)} mm`)}${row('F1 · F2', `${r1(b.F1)} · ${r1(b.F2)} mm`)}${row('Nº de taladros', String(b.n))}${row('Espesor · material', `${b.espesor} mm · ${b.material}`)}
<tr><th colspan="2">Contraconducto</th></tr>
${row('Espesor del ducto', `${r1(d.ed)} mm`)}${row('Ancho × alto exterior (A − 2·t + 2·e · h − 2·t + 2·e)', `${r1(c.ccAncho)} × ${r1(c.ccAlto)} mm`)}
${c.contra ? `<tr><th colspan="2">Contrabrida · ficha ${c.contra.ficha} (${esc(c.contra.tipo)})</th></tr>
${c.contra.circ ? row('Ø ducto', `${r1(c.contra.dDucto ?? 0)} mm`) + row('ØDi · ØDe', `${r1(c.contra.Di ?? 0)} · ${r1(c.contra.De ?? 0)} mm`) : row('B × C (hueco, con holgura)', `${r1(c.contra.B)} × ${r1(c.contra.C)} mm`) + row('D × E (exterior = el de la brida estanca)', `${r1(c.contra.D)} × ${r1(c.contra.E)} mm`)}${row('F1 · F2', `${r1(c.contra.F1)} · ${r1(c.contra.F2)} mm`)}${c.contra.n != null ? row('Nº de taladros', String(c.contra.n)) : ''}${c.contra.espesor != null ? row('Espesor', `${c.contra.espesor} mm`) : ''}` : ''}
<tr><th colspan="2">Junta</th></tr>
${row('Espesor', `${c.junta.espesor} mm (siempre)`)}${row('Material', c.junta.material)}${row('Exterior D × E', `${r1(c.junta.D)} × ${r1(c.junta.E)} mm`)}${row('Hueco interior', c.junta.hueco)}${row('Taladros', `${c.junta.taladros} (como la brida estanca)`)}
</table>${c.avisos.length ? `<p class="av">${c.avisos.map(esc).join('<br>')}</p>` : ''}`;
  };
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe de penetraciones</title><style>
body{font:13px Arial,sans-serif;color:#000;background:#fff;margin:24px;max-width:820px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px;border-bottom:2px solid #000}
table{border-collapse:collapse;width:100%;margin-bottom:6px}td,th{border:1px solid #000;padding:4px 8px;text-align:left}th{background:#e6e6e6}td:first-child{width:62%}.av{font-size:12px;border:1px solid #000;padding:6px}
button{margin:0 0 12px;padding:6px 14px}@media print{button{display:none}h2{page-break-after:avoid}table{page-break-inside:avoid}}</style></head><body>
<button onclick="window.print()">Imprimir / guardar como PDF</button>
<h1>Informe de penetraciones en refuerzo primario</h1><div>${d.L ? `L = ${r1(d.L)} mm` : ''}${d.H ? ` · H = ${r1(d.H)} mm` : ''}${d.fecha ? ` · ${esc(d.fecha)}` : ''}</div>
${d.pens.map(sec).join('')}</body></html>`;
}
