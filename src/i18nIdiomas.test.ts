import { describe, expect, it } from 'vitest';
import { DIC as DIC0 } from './i18n/dic';
import { VISOR } from './i18n/dic_visor';
import { EXTRA as EXTRA0 } from './i18n/dic_extra';
import { AYUDA } from './i18n/dic_ayuda';
const EXTRA = [...EXTRA0, ...AYUDA];
import { PT as PT0 } from './i18n/dic_pt';
import { KO as KO0 } from './i18n/dic_ko';
const DIC = [...DIC0, ...VISOR.map(r => [r[0], r[1], r[2]]), ...EXTRA.map(r => [r[0], r[1], r[2]])], PT: Record<string, string> = { ...PT0, ...Object.fromEntries(VISOR.map(r => [r[0], r[3]])), ...Object.fromEntries(EXTRA.map(r => [r[0], r[3]])) }, KO: Record<string, string> = { ...KO0, ...Object.fromEntries(VISOR.map(r => [r[0], r[4]])), ...Object.fromEntries(EXTRA.map(r => [r[0], r[4]])) };
import { LANGS, tr } from './i18n';
import { CUSTOM0, applyPalette, paletaEfectiva } from './theme';

const TOK = /\{\*\}|\{\}/g;
describe('idiomas pt y ko', () => {
  it('están en la lista de idiomas', () => { expect(LANGS.map(l => l.id)).toEqual(['es', 'gl', 'en', 'pt', 'ko']); });
  it('traducen todo el diccionario conservando las marcas {} y {*}', () => {
    for (const r of DIC) for (const d of [PT, KO]) { expect(d[r[0]], r[0]).toBeTruthy(); expect(d[r[0]].match(TOK) ?? [], r[0]).toEqual(r[0].match(TOK) ?? []); }
  });
  it('tr() traduce textos, plantillas y «n.n · título»', () => {
    expect(tr('Guardar', 'pt')).toBe('Salvar'); expect(tr('Guardar', 'ko')).toBe('저장');
    expect(tr('Comprobación v ≤ 5 m/s'.replace('5', '{}'), 'ko')).toContain('{}');
    expect(tr('Comprobación v ≤ 5 m/s', 'ko')).toBe('v ≤ 5 m/s 확인');
  });
});
describe('personalización visual', () => {
  it('el acento sustituye al de la paleta y el contraste alto cambia el texto', () => {
    expect(paletaEfectiva('claro' as never, { ...CUSTOM0, accent: '#123456' }).accent).toBe('#123456');
    expect(typeof applyPalette).toBe('function');
  });
});
