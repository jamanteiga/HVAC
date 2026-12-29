// Tema de las tablas (ag-Grid). Va aparte de theme.ts para que ag-Grid no se descargue al abrir la app, solo con la primera tabla.
import { themeQuartz, colorSchemeDark } from 'ag-grid-community';
import { paletaEfectiva, FUENTES, ESC_RADIO, CUSTOM0, type Custom, type ThemeId } from './theme';

export function gridThemeFor(id: ThemeId, c: Custom = CUSTOM0) {
  const p = paletaEfectiva(id, c);
  const base = p.dark ? themeQuartz.withPart(colorSchemeDark) : themeQuartz;
  return base.withParams({
    accentColor: p.accent, fontFamily: FUENTES[c.font].css, fontSize: Math.round(12.5 * c.fontScale) / 100,
    backgroundColor: p.surface, foregroundColor: p.text, headerBackgroundColor: p.hdr, headerTextColor: p.text, headerFontWeight: 600,
    borderColor: p.border, borderRadius: ESC_RADIO[c.radius][1], rowHoverColor: p.hover, selectedRowBackgroundColor: p.selected, spacing: c.density === 'compacta' ? 3.5 : c.density === 'amplia' ? 7.5 : 5,
  });
}
