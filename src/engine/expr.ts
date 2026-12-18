/** Evaluador aritmético seguro para las cajas numéricas: + − × ÷ ^ y paréntesis; coma o punto decimal. Devuelve null si no es una expresión válida. */
export function evalExpr(txt: string): number | null {
  let s = String(txt).trim().replace(/[×x*]/gi, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!s || /[^0-9.,+\-*/^()]/.test(s)) return null;
  s = s.replace(/,/g, '.');
  let i = 0, fallo = false;
  const peek = () => s[i];
  const prim = (): number => {
    const c = peek();
    if (c === '(') { i++; const v = suma(); if (peek() !== ')') fallo = true; else i++; return v; }
    const m = /^\d*\.?\d+(?:e[+-]?\d+)?|^\d+\.?/i.exec(s.slice(i));
    if (!m) { fallo = true; return NaN; }
    i += m[0].length; return parseFloat(m[0]);
  };
  const unario = (): number => { if (peek() === '-') { i++; return -unario(); } if (peek() === '+') { i++; return unario(); } return pot(); };
  const pot = (): number => { const b = prim(); if (peek() === '^') { i++; return Math.pow(b, unario()); } return b; };
  const prod = (): number => { let v = unario(); while (!fallo && (peek() === '*' || peek() === '/')) { const o = s[i++]; const w = unario(); v = o === '*' ? v * w : v / w; } return v; };
  const suma = (): number => { let v = prod(); while (!fallo && (peek() === '+' || peek() === '-')) { const o = s[i++]; const w = prod(); v = o === '+' ? v + w : v - w; } return v; };
  const r = suma();
  if (fallo || i !== s.length || !Number.isFinite(r)) return null;
  return Math.round(r * 1e9) / 1e9;
}
/** ¿El texto es una operación (no un número simple)? */
export const esOperacion = (txt: string): boolean => /[\d)][\s]*[+\-*/×÷^x:−][\s]*[\d.,(+-]/i.test(txt.trim()) && evalExpr(txt) != null;
