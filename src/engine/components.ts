// Dimensionado de componentes. Brida circular para ducto no estanco (medidas en mm).
export const F_MIN = 35;
export const PI_BRIDA = 3.14;
export interface BridaIn { dDucto: number; espiro: boolean; f: number }
export interface BridaOut { holgura: number; fAplicado: number; fCorregido: boolean; nCalc: number; Di: number; De: number; Db: number; n: number }
/** Par superior: menor número par ≥ v. */
export const parSuperior = (v: number) => { const c = Math.ceil(v - 1e-9); return c % 2 === 0 ? c : c + 1; };
/**
 * ØDi = ØDducto + 2 (ducto circular) o + 5 (espirotubo); ØDe = ØDi + 2·F (F ≥ 35); ØDb = ØDe − 30;
 * n = ØDb·3,14/60, mínimo 4, redondeado al alza al número par superior.
 */
export function bridaCircularNoEstanca({ dDucto, espiro, f }: BridaIn): BridaOut {
  const holgura = espiro ? 5 : 2, fAplicado = Math.max(f, F_MIN);
  const Di = dDucto + holgura, De = Di + 2 * fAplicado, Db = De - 30;
  const nCalc = Db * PI_BRIDA / 60;
  return { holgura, fAplicado, fCorregido: f < F_MIN, nCalc, Di, De, Db, n: Math.max(4, parSuperior(nCalc)) };
}
