import { evalExpr, esOperacion } from '../engine/expr';

/** Cualquier caja numérica admite operaciones (1000-200, 560/2, (3+2)*100…): se resuelven al salir de la caja o con Intro.
 *  Las cajas type="number" pasan a texto decimal al entrar, para poder escribir los operadores. */
const EXCL = /linea|nombre|buscar|(^|-)q$|nota|codigo|notas/i;
const inicial = new WeakMap<HTMLInputElement, string>();
const esNumerica = (el: HTMLInputElement): boolean => {
  if (el.disabled || el.readOnly || el.dataset.noexpr != null) return false;
  if (EXCL.test(el.getAttribute('data-testid') ?? '')) return false;
  if (el.type === 'number') return true;
  if (!['text', '', 'tel'].includes(el.type)) return false;
  if (/^(decimal|numeric)$/.test(el.inputMode)) return true;
  if (el.closest('.ag-right-aligned-cell, .ag-cell-inline-editing.ag-right-aligned-cell')) return true;
  return /^-?\d+([.,]\d+)?$/.test((inicial.get(el) ?? '').trim());
};
const ponValor = (el: HTMLInputElement, v: string) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set; set?.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
export function resuelveCaja(el: HTMLInputElement): boolean {
  if (!esNumerica(el) || !esOperacion(el.value)) return false;
  const r = evalExpr(el.value); if (r == null) return false;
  ponValor(el, String(r)); return true;
}
let instalado = false;
export function instalaCalcCajas() {
  if (instalado || typeof document === 'undefined') return; instalado = true;
  document.addEventListener('focusin', e => {
    const el = e.target as HTMLElement; if (!(el instanceof HTMLInputElement)) return;
    inicial.set(el, el.value);
    if (el.type === 'number' && !EXCL.test(el.getAttribute('data-testid') ?? '') && !el.disabled && !el.readOnly) { const v = el.value; el.type = 'text'; el.inputMode = 'decimal'; el.value = v; }
  }, true);
  document.addEventListener('focusout', e => { const el = e.target as HTMLElement; if (el instanceof HTMLInputElement) resuelveCaja(el); }, true);
  document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const el = e.target as HTMLElement; if (el instanceof HTMLInputElement) resuelveCaja(el); }, true);
}
