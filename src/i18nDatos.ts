// Diccionarios de traducción (≈1,5 MB). Va aparte de i18n.ts para que no se descargue al abrir la app en español: solo se carga al usar otro idioma.
import { DIC as DIC0 } from './i18n/dic';
import { VISOR } from './i18n/dic_visor';
import { EXTRA as EXTRA0 } from './i18n/dic_extra';
import { AYUDA } from './i18n/dic_ayuda';
const EXTRA = [...EXTRA0, ...AYUDA];
import { PT as PT0 } from './i18n/dic_pt';
import { KO as KO0 } from './i18n/dic_ko';
export const DIC: [string, string, string][] = [...DIC0, ...VISOR.map(r => [r[0], r[1], r[2]] as [string, string, string]), ...EXTRA.map(r => [r[0], r[1], r[2]] as [string, string, string])];
export const PT: Record<string, string> = { ...PT0, ...Object.fromEntries(VISOR.map(r => [r[0], r[3]])), ...Object.fromEntries(EXTRA.map(r => [r[0], r[3]])) };
export const KO: Record<string, string> = { ...KO0, ...Object.fromEntries(VISOR.map(r => [r[0], r[4]])), ...Object.fromEntries(EXTRA.map(r => [r[0], r[4]])) };
export const DATOS = { DIC, PT, KO };
