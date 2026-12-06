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
export const useUi = create<{ theme: ThemeId; setTheme: (t: ThemeId) => void }>(set => ({
  theme: initial(),
  setTheme: t => { try { localStorage.setItem(KEY, t); } catch { /* */ } set({ theme: t }); },
}));

export function applyPalette(id: ThemeId) {
  const p = PALETTES[id], r = document.documentElement.style;
  r.setProperty('--bg', p.bg); r.setProperty('--surface', p.surface); r.setProperty('--nav', p.nav); r.setProperty('--border', p.border); r.setProperty('--border2', p.border2);
  r.setProperty('--hdr', p.hdr); r.setProperty('--text', p.text); r.setProperty('--subtle', p.subtle); r.setProperty('--best', p.best); r.setProperty('--accent', p.accent); r.setProperty('--over', p.dark ? '#ff8a80' : '#c42b1c'); r.setProperty('--err', p.dark ? '#ff8a80' : '#c50f1f'); r.setProperty('--warn', p.dark ? '#ffb454' : '#b36b00'); r.setProperty('--ok', p.dark ? '#6ccb5f' : '#107c10');
  document.body.style.background = p.bg; document.body.style.color = p.text; r.colorScheme = p.dark ? 'dark' : 'light';
}

export function fluentTheme(id: ThemeId): Theme {
  const p = PALETTES[id]; const base = p.dark ? webDarkTheme : webLightTheme;
  return { ...base,
    colorNeutralBackground1: p.surface, colorNeutralBackground1Hover: p.hover, colorNeutralBackground1Pressed: p.selected, colorNeutralBackground1Selected: p.selected,
    colorNeutralBackground2: p.bg, colorNeutralBackground3: p.nav, colorSubtleBackgroundHover: p.hover, colorSubtleBackgroundPressed: p.selected,
    colorNeutralForeground1: p.text, colorNeutralForeground2: p.text, colorNeutralForeground3: p.subtle,
    colorNeutralStroke1: p.border, colorNeutralStroke2: p.border, colorNeutralStrokeAccessible: p.subtle,
  };
}

export function gridThemeFor(id: ThemeId) {
  const p = PALETTES[id];
  const base = p.dark ? themeQuartz.withPart(colorSchemeDark) : themeQuartz;
  return base.withParams({
    accentColor: p.accent, fontFamily: '"Segoe UI Variable","Segoe UI",system-ui,sans-serif', fontSize: 12.5,
    backgroundColor: p.surface, foregroundColor: p.text, headerBackgroundColor: p.hdr, headerTextColor: p.text, headerFontWeight: 600,
    borderColor: p.border, borderRadius: 6, rowHoverColor: p.hover, selectedRowBackgroundColor: p.selected, spacing: 5,
  });
}
