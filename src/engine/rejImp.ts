// Rejillas de impulsión KOOLAIR serie 20.1 (datos y reglas puras)
/** Rejillas de impulsión KOOLAIR serie 20.1 (catálogo 0196-4): rectangulares 20-xx (aluminio) / 21-xx (acero) y para conducto circular 21-xVC. */
export const REJ_L = [200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];
export const REJ_H = [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];
/** Rejillas para conducto circular: [L, H, Ø conducto mín., Ø conducto máx., grosor de la unidad A] (tabla de dimensiones generales). */
export const REJ_CIRC: [number, number, number, number, number][] = [
  [425, 75, 100, 400, 25], [525, 75, 100, 400, 25], [625, 75, 100, 400, 25],
  [425, 125, 315, 900, 34], [525, 125, 315, 900, 34], [625, 125, 315, 900, 34],
  [425, 225, 630, 1400, 43], [525, 225, 630, 1400, 43], [625, 225, 630, 1400, 43], [825, 225, 630, 1400, 43], [1025, 225, 630, 1400, 43],
];
export const LAMA_MAX = 490;
/** Designación: material 20/21 · S|D · H|V · O (compuerta 29-O) · marco (Con MM / Para MM) · L x H. */
export function designacionRej(p: { mat: '20' | '21'; defl: 'S' | 'D'; aletas: 'H' | 'V'; comp: boolean; marco: '' | 'Con MM' | 'Para MM'; L: number; H: number }) {
  return `${p.mat}-${p.defl}${p.aletas}${p.comp ? 'O' : ''}${p.marco ? ` ${p.marco}` : ''} ${p.L}x${p.H}`;
}
/** Hueco libre en el paramento: L×H con marco metálico; (L−5)×(H−5) si se atornilla directamente. */
export const huecoRej = (L: number, H: number, conMarco: boolean) => conMarco ? { L, H } : { L: L - 5, H: H - 5 };
/** Refuerzos intermedios de aleta: la aleta (L si es horizontal, H si es vertical) no puede pasar de 490 mm. */
export const refuerzosAleta = (aletas: 'H' | 'V', L: number, H: number) => Math.max(0, Math.ceil((aletas === 'H' ? L : H) / LAMA_MAX) - 1);


export interface CfgRejilla { L: number; H: number; aletas: 'H' | 'V'; doble: boolean; acero: boolean; comp: boolean; marco: boolean; des: string }
/** Fondo de la rejilla (mm): 33, o 69 con la compuerta 29-O. */
export const fondoRej = (comp: boolean) => (comp ? 69 : 33);
/** Sección interior del ducto que se acopla a la parte posterior de la rejilla: el cuerpo (L−20)×(H−20) más 7,5 mm por cada cara = (L−5)×(H−5). */
export const ductoDeRejilla = (L: number, H: number) => ({ a: L - 5, b: H - 5 });
/** Configuración de la rejilla rectangular a partir de lo elegido en la ficha 7.8.6 (claves «rimp.*» del cálculo guardado). */
export function cfgRejillaDeCalc(calc: Record<string, unknown> | undefined): CfgRejilla | null {
  const g = (k: string, d: string) => { const v = calc?.[k]; return typeof v === 'string' && v !== '' ? v : v === '' ? '' : d; };
  if (g('rimp.fam', 'rect') === 'circ') return null;
  const mat = g('rimp.mat', '21') === '20' ? '20' as const : '21' as const, defl = g('rimp.defl', 'D') === 'S' ? 'S' as const : 'D' as const, al = g('rimp.al', 'H') === 'V' ? 'V' as const : 'H' as const;
  const comp = g('rimp.comp', 'no') === 'si', mr = g('rimp.marco', 'Con MM'), marco = mr === '' ? '' as const : mr === 'Para MM' ? 'Para MM' as const : 'Con MM' as const;
  const L = Number(g('rimp.L', '250')), H = Number(g('rimp.H', '150')); if (!(L > 0 && H > 0)) return null;
  return { L, H, aletas: al, doble: defl === 'D', acero: mat === '21', comp, marco: marco !== '', des: designacionRej({ mat, defl, aletas: al, comp, marco, L, H }) };
}
