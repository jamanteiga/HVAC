/**
 * Numeración que se muestra en el menú y en los títulos. Los identificadores internos (3, 6, 6.14.3, 7.4…) no cambian
 * —casos .json, enlaces y datos guardados siguen valiendo—; al insertar «3 · Ductos 3d» los apartados 3 en adelante se muestran con +1.
 */
export const numVista = (n: string): string => n.replace(/^(\d+)/, (_, a) => (Number(a) >= 3 ? String(Number(a) + 1) : a));
/** Aplica numVista a todo número de apartado (6.14.3, 7.4…) que aparezca en un texto. */
export const textoVista = (t: string): string => t.replace(/(^|[^0-9.,\w])((?:[3-9]|10)(?:\.\d+){1,2})(?![\d.]*\d)/g, (_, p, n) => p + numVista(n));
