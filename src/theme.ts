import { create } from 'zustand';
import { webLightTheme, webDarkTheme, Theme } from '@fluentui/react-components';
import { themeQuartz, colorSchemeDark } from 'ag-grid-community';

export type ThemeId = 'claro' | 'medio' | 'grisClaro' | 'grisOscuro' | 'oscuro';
export interface Palette { name: string; dark: boolean; bg: string; surface: string; nav: string; border: string; border2: string; hdr: string; text: string; subtle: string; hover: string; selected: string; best: string; accent: string }

/** Cinco modos de visualización, de más claro a más oscuro (el nombre es la clave de traducción). */
export const PALETTES: Record<ThemeId, Palette> = {
  claro:      { name: 'Claro', dark: false, bg: '#f3f3f3', surface: '#ffffff', nav: '#eef0f3', border: '#e0e0e0', border2: '#f0f0f0', hdr: '#f3f3f3', text: '#1a1a1a', subtle: '#616161', hover: '#f5f9fd', selected: '#e5f1fb', best: '#e6f4ea', accent: '#0067c0' },
  medio:      { name: 'Medio', dark: false, bg: '#c5ced9', surface: '#dde4ec', nav: '#b4bfcc', border: '#9fadbd', border2: '#b7c3d0', hdr: '#b9c5d3', text: '#101a2b', subtle: '#3b4a5f', hover: '#e6ecf3', selected: '#bcd0e8', best: '#c9e3d1', accent: '#0a58a8' },
  grisClaro:  { name: 'Gris claro', dark: false, bg: '#e3e3e3', surface: '#f2f2f2', nav: '#d6d6d6', border: '#c8c8c8', border2: '#dcdcdc', hdr: '#dedede', text: '#1f1f1f', subtle: '#5a5a5a', hover: '#ebebeb', selected: '#d4dde8', best: '#dcebdf', accent: '#0067c0' },
  grisOscuro: { name: 'Gris oscuro', dark: true, bg: '#3a3a3a', surface: '#464646', nav: '#2f2f2f', border: '#5f5f5f', border2: '#545454', hdr: '#505050', text: '#f2f2f2', subtle: '#c0c0c0', hover: '#515151', selected: '#2f4a63', best: '#2e4a37', accent: '#6cb6ff' },
  oscuro:     { name: 'Oscuro', dark: true, bg: '#1f1f1f', surface: '#2b2b2b', nav: '#181818', border: '#444444', border2: '#363636', hdr: '#333333', text: '#f0f0f0', subtle: '#a8a8a8', hover: '#353535', selected: '#1d3a56', best: '#1f3d2a', accent: '#60a5fa' },
};

const KEY = 'hvac.theme';
const ANTIGUOS: Record<string, ThemeId> = { azulado: 'medio', gris: 'grisClaro' };
const initial = (): ThemeId => { try { const v = localStorage.getItem(KEY) ?? ''; const t = (ANTIGUOS[v] ?? v) as ThemeId; if (PALETTES[t]) return t; } catch { /* */ } return 'claro'; };
/** Personalización visual sobre cualquiera de los cinco modos. */
export interface Custom { accent: string; fontScale: number; radius: 'recto' | 'suave' | 'redondo'; density: 'compacta' | 'normal' | 'amplia'; font: 'sistema' | 'segoe' | 'serif' | 'mono'; contraste: boolean }
export const CUSTOM0: Custom = { accent: '', fontScale: 100, radius: 'suave', density: 'normal', font: 'sistema', contraste: false };
export const FUENTES: Record<Custom['font'], { nombre: string; css: string }> = {
  sistema: { nombre: 'Sistema', css: '"Segoe UI Variable","Segoe UI",system-ui,"Noto Sans KR","Malgun Gothic",sans-serif' },
  segoe: { nombre: 'Arial / Helvetica', css: 'Arial,Helvetica,"Noto Sans KR","Malgun Gothic",sans-serif' },
  serif: { nombre: 'Con serifa', css: 'Georgia,"Times New Roman","Noto Serif KR",serif' },
  mono: { nombre: 'Monoespaciada', css: '"Cascadia Mono",Consolas,"SFMono-Regular",Menlo,monospace' },
};
const KC = 'hvac.theme.custom';
const initCustom = (): Custom => { try { const v = JSON.parse(localStorage.getItem(KC) ?? 'null'); if (v && typeof v === 'object') return { ...CUSTOM0, ...v, fontScale: Math.min(140, Math.max(80, Number(v.fontScale) || 100)) }; } catch { /* */ } return CUSTOM0; };
export const useUi = create<{ theme: ThemeId; setTheme: (t: ThemeId) => void; custom: Custom; setCustom: (c: Partial<Custom>) => void; resetCustom: () => void }>(set => ({
  theme: initial(),
  setTheme: t => { try { localStorage.setItem(KEY, t); } catch { /* */ } set({ theme: t }); },
  custom: initCustom(),
  setCustom: c => set(s => { const custom = { ...s.custom, ...c }; try { localStorage.setItem(KC, JSON.stringify(custom)); } catch { /* */ } return { custom }; }),
  resetCustom: () => { try { localStorage.removeItem(KC); } catch { /* */ } set({ custom: CUSTOM0 }); },
}));

// ---- utilidades de color ----
const hex = (h: string): [number, number, number] => { const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); const n = m ? parseInt(m[1], 16) : 0x0067c0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c: number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mezcla = (h: string, to: number, k: number) => toHex(hex(h).map(v => v + (to - v) * k));
const lum = (h: string) => { const [r, g, b] = hex(h).map(v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const sobreColor = (h: string) => (lum(h) > 0.45 ? '#000000' : '#ffffff');
/** Paleta efectiva: la del modo, con el color de acento y el contraste alto personalizados. */
export function paletaEfectiva(id: ThemeId, c: Custom): Palette {
  const p = { ...PALETTES[id] };
  if (c.accent) p.accent = c.accent;
  if (c.contraste) { p.text = p.dark ? '#ffffff' : '#000000'; p.subtle = p.dark ? '#e6e6e6' : '#1f1f1f'; p.border = p.dark ? '#c8c8c8' : '#4a4a4a'; p.border2 = p.dark ? '#9a9a9a' : '#7a7a7a'; }
  return p;
}
const ESC_RADIO = { recto: [0, 0, 0, 0], suave: [2, 4, 6, 8], redondo: [6, 10, 14, 18] } as const;

export function applyPalette(id: ThemeId, c: Custom = CUSTOM0) {
  const p = paletaEfectiva(id, c), r = document.documentElement.style;
  r.setProperty('--bg', p.bg); r.setProperty('--surface', p.surface); r.setProperty('--nav', p.nav); r.setProperty('--border', p.border); r.setProperty('--border2', p.border2);
  r.setProperty('--hdr', p.hdr); r.setProperty('--text', p.text); r.setProperty('--subtle', p.subtle); r.setProperty('--best', p.best); r.setProperty('--accent', p.accent);
  r.setProperty('--over', p.dark ? '#ff8a80' : '#c42b1c'); r.setProperty('--err', p.dark ? '#ff8a80' : '#c50f1f'); r.setProperty('--warn', p.dark ? '#ffb454' : '#b36b00'); r.setProperty('--ok', p.dark ? '#6ccb5f' : '#107c10');
  r.setProperty('--radius', ESC_RADIO[c.radius][1] + 'px'); r.setProperty('--font', FUENTES[c.font].css);
  document.body.style.background = p.bg; document.body.style.color = p.text; document.body.style.fontFamily = FUENTES[c.font].css; r.colorScheme = p.dark ? 'dark' : 'light';
}

export function fluentTheme(id: ThemeId, c: Custom = CUSTOM0): Theme {
  const p = paletaEfectiva(id, c); const base = p.dark ? webDarkTheme : webLightTheme, k = c.fontScale / 100;
  const marca = c.accent ? {
    colorBrandBackground: c.accent, colorBrandBackgroundHover: mezcla(c.accent, p.dark ? 255 : 0, 0.12), colorBrandBackgroundPressed: mezcla(c.accent, p.dark ? 255 : 0, 0.24), colorBrandBackgroundSelected: mezcla(c.accent, p.dark ? 255 : 0, 0.18),
    colorCompoundBrandBackground: c.accent, colorCompoundBrandBackgroundHover: mezcla(c.accent, p.dark ? 255 : 0, 0.12), colorCompoundBrandBackgroundPressed: mezcla(c.accent, p.dark ? 255 : 0, 0.24),
    colorBrandForeground1: p.dark ? mezcla(c.accent, 255, 0.35) : c.accent, colorBrandForeground2: p.dark ? mezcla(c.accent, 255, 0.45) : mezcla(c.accent, 0, 0.1), colorBrandForegroundLink: p.dark ? mezcla(c.accent, 255, 0.35) : c.accent,
    colorBrandStroke1: c.accent, colorBrandStroke2: mezcla(c.accent, 255, 0.5), colorCompoundBrandStroke: c.accent, colorCompoundBrandForeground1: p.dark ? mezcla(c.accent, 255, 0.35) : c.accent,
    colorNeutralForegroundOnBrand: sobreColor(c.accent), colorNeutralForegroundInverted: sobreColor(c.accent),
  } : {};
  const [rs, rm, rl, rx] = ESC_RADIO[c.radius];
  const tam = Object.fromEntries((['fontSizeBase100', 'fontSizeBase200', 'fontSizeBase300', 'fontSizeBase400', 'fontSizeBase500', 'fontSizeBase600', 'fontSizeHero700', 'fontSizeHero800', 'fontSizeHero900', 'fontSizeHero1000', 'lineHeightBase100', 'lineHeightBase200', 'lineHeightBase300', 'lineHeightBase400', 'lineHeightBase500', 'lineHeightBase600'] as const).map(n => [n, `${Math.round(parseFloat((base as unknown as Record<string, string>)[n]) * k * 10) / 10}px`]));
  return { ...base, ...marca, ...tam,
    fontFamilyBase: FUENTES[c.font].css, borderRadiusSmall: `${rs}px`, borderRadiusMedium: `${rm}px`, borderRadiusLarge: `${rl}px`, borderRadiusXLarge: `${rx}px`,
    colorNeutralBackground1: p.surface, colorNeutralBackground1Hover: p.hover, colorNeutralBackground1Pressed: p.selected, colorNeutralBackground1Selected: p.selected,
    colorNeutralBackground2: p.bg, colorNeutralBackground3: p.nav, colorSubtleBackgroundHover: p.hover, colorSubtleBackgroundPressed: p.selected,
    colorNeutralForeground1: p.text, colorNeutralForeground2: p.text, colorNeutralForeground3: p.subtle,
    colorNeutralStroke1: p.border, colorNeutralStroke2: p.border, colorNeutralStrokeAccessible: p.subtle,
  };
}

export function gridThemeFor(id: ThemeId, c: Custom = CUSTOM0) {
  const p = paletaEfectiva(id, c);
  const base = p.dark ? themeQuartz.withPart(colorSchemeDark) : themeQuartz;
  return base.withParams({
    accentColor: p.accent, fontFamily: FUENTES[c.font].css, fontSize: Math.round(12.5 * c.fontScale) / 100,
    backgroundColor: p.surface, foregroundColor: p.text, headerBackgroundColor: p.hdr, headerTextColor: p.text, headerFontWeight: 600,
    borderColor: p.border, borderRadius: ESC_RADIO[c.radius][1], rowHoverColor: p.hover, selectedRowBackgroundColor: p.selected, spacing: c.density === 'compacta' ? 3.5 : c.density === 'amplia' ? 7.5 : 5,
  });
}
