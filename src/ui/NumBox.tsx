import { useState, type InputHTMLAttributes } from 'react';
import { Input } from '@fluentui/react-components';
import { esOperacion } from '../engine/expr';

/** Caja numérica con texto propio: mientras se escribe se conserva lo tecleado («1569.», «560/2»…) y solo se
 *  confirma el número cuando es válido. Es de tipo texto (inputMode decimal): cambiar el tipo con la caja enfocada
 *  hace que el navegador seleccione todo y la siguiente cifra lo borra. */
function useTxt(value: number | null | undefined, onNum: (n: number | null) => void) {
  const [txt, setTxt] = useState<string | null>(null);
  const sinEdicion = value == null || !Number.isFinite(value) ? '' : String(value);
  const cambia = (s: string) => {
    setTxt(s);
    const t = s.trim().replace(',', '.');
    if (t === '') { onNum(null); return; }
    if (esOperacion(s) || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return; // operación o texto a medias: no se confirma aún
    const n = Number(t); if (Number.isFinite(n)) onNum(n);
  };
  return { valor: txt ?? sinEdicion, cambia, fin: () => setTxt(null) };
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & { value: number | null | undefined; onNum: (n: number | null) => void };

export function NumBox({ value, onNum, onBlur, ...r }: Props) {
  const t = useTxt(value, onNum);
  return <input {...r} type="text" inputMode="decimal" value={t.valor} onChange={e => t.cambia(e.target.value)} onBlur={e => { t.fin(); onBlur?.(e); }} />;
}

/** Igual, con el Input de Fluent UI. */
export function NumInput({ value, onNum }: { value: number | null | undefined; onNum: (n: number | null) => void }) {
  const t = useTxt(value, onNum);
  return <Input type="text" inputMode="decimal" value={t.valor} onChange={(_, x) => t.cambia(x.value)} onBlur={t.fin} />;
}
