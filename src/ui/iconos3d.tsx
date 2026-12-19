import React from 'react';
/** Iconos duotono (azul oscuro + azul claro) de la barra del visor 3D: icono arriba, texto debajo. */
const D = '#1f3a8a', L = '#6aa6dc', W = '#ffffff';
const g = (c: React.ReactNode) => c;
const T = (d: string, f = L) => <path d={d} fill={f} stroke={D} strokeWidth="1.4" strokeLinejoin="round" />;
const S = (d: string) => <path d={d} fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />;
const tubo = <>{T('M2 9h14l3 3-3 3H2z')}<ellipse cx="19" cy="12" rx="1.6" ry="3" fill={D} /></>;
const mas = <>{S('M18 4v6M15 7h6')}</>;
export const ICONOS: Record<string, React.ReactNode> = {
  ramal: <>{tubo}{T('M8 9V3h5v6', L)}{mas}</>,
  cont: <>{T('M2 8h9v8H2z')}{T('M13 8h9v8h-9z', D)}</>,
  bif: <>{T('M2 10h9v4H2z')}{S('M11 12l8-6M11 12l8 6')}</>,
  trif: <>{T('M2 10h8v4H2z')}{S('M10 12l9-8M10 12h11M10 12l9 8')}</>,
  principal: <>{tubo}{<circle cx="4" cy="12" r="2.4" fill={D} />}</>,
  rep: <>{T('M2 5h12v6H2z')}{T('M8 13h12v6H8z', D)}</>,
  copiar: <>{T('M3 3h11v13H3z')}{T('M9 8h12v13H9z', W)}</>,
  pegar: <>{T('M4 5h16v16H4z')}{T('M8 2h8v5H8z', D)}</>,
  espejo: <>{S('M12 2v20')}{T('M3 7h6v10H3z')}{T('M15 7h6v10h-6z', W)}</>,
  editar: <>{T('M3 17l1-5 10-10 4 4L8 16z')}{S('M3 21h18')}</>,
  invertir: <>{S('M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4')}</>,
  partir: <>{T('M2 8h8v8H2z')}{T('M14 8h8v8h-8z')}{S('M12 3v18')}</>,
  unir: <>{T('M2 8h9v8H2z')}{T('M13 8h9v8h-9z')}{S('M11 12h2')}</>,
  encajar: <>{S('M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5')}{T('M8 8h8v8H8z')}</>,
  planta: <>{T('M3 3h18v18H3z', '#cfe3f7')}{T('M7 7h10v10H7z')}</>,
  alzado: <>{T('M3 6h18v14H3z', '#cfe3f7')}{T('M7 10h10v6H7z')}</>,
  perfil: <>{T('M6 3h14v18H6z', '#cfe3f7')}{T('M10 7h6v10h-6z')}</>,
  iso: <>{T('M12 2l9 5v10l-9 5-9-5V7z')}{S('M12 12l9-5M12 12v10M12 12L3 7')}</>,
  zoomsel: <>{<circle cx="10" cy="10" r="6.5" fill="#cfe3f7" stroke={D} strokeWidth="1.6" />}{S('M15 15l6 6M10 7v6M7 10h6')}</>,
  normal: <>{T('M4 14h14v5H4z')}{S('M11 14V3M8 6l3-3 3 3')}</>,
  vant: <>{T('M3 12l9-8v5h9v6h-9v5z')}</>,
  vsig: <>{T('M21 12l-9-8v5H3v6h9v5z')}</>,
  dibujo: <>{T('M3 20l2-6L17 2l5 5L10 19z')}{S('M13 6l5 5')}</>,
  recortar: <>{S('M3 12h8M13 12h8')}{T('M9 8h6v8H9z')}{S('M6 6l3 3M6 18l3-3')}</>,
  arrastrar: <>{T('M3 9h12v6H3z')}{S('M17 12h5M19 9l3 3-3 3')}</>,
  medir: <>{T('M2 14L14 2l8 8L10 22z')}{S('M6 14l2 2M9 11l2 2M12 8l2 2')}</>,
  cotas: <>{S('M3 18V8M21 18V8M3 13h18M6 10l-3 3 3 3M18 10l3 3-3 3')}</>,
  corte: <>{T('M3 8h18v8H3z')}{S('M12 2v20')}{<circle cx="12" cy="12" r="2" fill={W} stroke={D} />}</>,
  vista: <>{T('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', '#cfe3f7')}{<circle cx="12" cy="12" r="3.5" fill={D} />}</>,
  avisos: <>{T('M12 3l10 18H2z', '#ffd54f')}{S('M12 9v6M12 18v.5')}</>,
  mover: <>{S('M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3')}</>,
  captura: <>{T('M3 7h4l2-3h6l2 3h4v13H3z')}{<circle cx="12" cy="13" r="4" fill={W} stroke={D} strokeWidth="1.6" />}</>,
  raton3d: <>{T('M6 3h12v18H6z')}{S('M12 3v7M6 10h12')}</>,
  nota: <>{T('M4 3h16v14l-5 4H4z', '#fff3a8')}{S('M8 8h8M8 12h5')}</>,
  notas: <>{T('M3 5h14v14H3z', '#fff3a8')}{T('M8 2h14v14H8z', '#ffe066')}</>,
  matriz: <>{T('M2 2h8v8H2z')}{T('M14 2h8v8h-8z')}{T('M2 14h8v8H2z')}{T('M14 14h8v8h-8z')}</>,
  atajos: <>{T('M2 7h20v11H2z', '#e6eef8')}{S('M6 11h2M10 11h2M14 11h2M18 11h.5M7 15h10')}</>,
  historial: <>{<circle cx="12" cy="12" r="9" fill="#cfe3f7" stroke={D} strokeWidth="1.6" />}{S('M12 6v6l4 2')}</>,
  undo: <>{S('M9 5L4 10l5 5')}{S('M4 10h10a6 6 0 010 12h-3')}</>,
  redo: <>{S('M15 5l5 5-5 5')}{S('M20 10H10a6 6 0 000 12h3')}</>,
  spools: <>{T('M2 5h9v5H2z')}{T('M13 5h9v5h-9z', D)}{T('M2 14h9v5H2z', D)}{T('M13 14h9v5h-9z')}</>,
  pdf: <>{T('M5 2h10l5 5v15H5z', '#e6eef8')}{S('M15 2v5h5M8 14h8M8 18h8')}</>,
  bom: <>{T('M4 3h16v18H4z', '#e6eef8')}{S('M8 8h8M8 12h8M8 16h5')}{T('M14 14h8v8h-8z', D)}</>,
  revision: <>{<circle cx="10" cy="10" r="6.5" fill="#cfe3f7" stroke={D} strokeWidth="1.6" />}{S('M15 15l6 6M7 10l2 2 4-4')}</>,
  calc: <>{T('M5 3h14v18H5z')}{S('M8 7h8')}{S('M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4')}</>,
  mas: <>{T('M4 4h7v7H4z')}{T('M13 4h7v7h-7z')}{T('M4 13h7v7H4z')}{S('M16.5 13v7M13 16.5h7')}</>,
  lote: <>{T('M3 3h8v8H3z')}{T('M13 3h8v8h-8z')}{T('M3 13h8v8H3z')}{T('M13 13h8v8h-8z', D)}{S('M6 7l2 2 3-3')}</>,
  ruta: <>{S('M4 20h8V8h8')}{<circle cx="4" cy="20" r="2.2" fill={D} />}{<circle cx="20" cy="8" r="2.2" fill={L} stroke={D} />}</>,
  redNuevo: <>{<path d="M6 3h8l4 4v14H6z" fill="#fff" stroke={D} strokeWidth="1.4" strokeLinejoin="round" />}{S('M14 3v4h4')}</>,
  redGuardar: <>{<path d="M4 3h13l3 3v15H4z" fill={L} stroke={D} strokeWidth="1.4" strokeLinejoin="round" />}{<rect x="7" y="3" width="8" height="6" fill="#fff" stroke={D} strokeWidth="1.2" />}{<rect x="7" y="13" width="10" height="8" fill="#fff" stroke={D} strokeWidth="1.2" />}</>,
  redCerrar: <>{<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#c62828" strokeWidth="3.6" strokeLinecap="round" />}</>,
  vistas: <>{T('M3 5h8v7H3z')}{T('M13 5h8v7h-8z', D)}{T('M3 14h8v6H3z')}{T('M13 14h8v6h-8z')}</>,
  explosion: <>{T('M2 9h6v6H2z')}{T('M9 9h6v6H9z', D)}{T('M16 9h6v6h-6z')}{S('M8.5 4l-1 2M15.5 4l1 2')}</>,
};
const BASE = ICONOS.principal;
/** Icono 26×26 para una orden de la barra (por su id). */
export function Ico3d({ id, size = 26 }: { id: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>{g(ICONOS[id] ?? BASE)}</svg>;
}

/** Miniatura (14 px) del tipo de elemento del árbol, deducida de su nombre. */
export function IcoPieza({ txt, size = 14 }: { txt: string; size?: number }) {
  const t = txt.toLowerCase(); let d: React.ReactNode;
  if (/codo/.test(t)) d = <>{S('M4 20v-9a7 7 0 0 1 7-7h9')}</>;
  else if (/reducci|transici/.test(t)) d = <>{T('M3 7l18 4v2L3 17z')}</>;
  else if (/pantal|bifurc/.test(t)) d = <>{S('M3 12h6l6-6h6M9 12l6 6h6')}</>;
  else if (/deriva|\bte\b|toma/.test(t)) d = <>{S('M3 14h18M12 14V4')}{T('M3 14h18v4H3z')}</>;
  else if (/tornill|perno|tuerca/.test(t)) d = <>{T('M8 3h8l2 3H6z')}{S('M12 6v15')}</>;
  else if (/brida|contrabrida|anillo/.test(t)) d = <>{T('M9 3h6v18H9z')}{<circle cx="12" cy="7" r="1.2" fill={D} />}{<circle cx="12" cy="17" r="1.2" fill={D} />}</>;
  else if (/junta|goma/.test(t)) d = <>{T('M10 3h4v18h-4z', '#2b2b2b')}</>;
  else if (/damper|compuerta|regulador/.test(t)) d = <>{T('M3 6h18v12H3z', W)}{S('M6 16L18 8')}</>;
  else if (/penetra/.test(t)) d = <>{T('M3 9h18v6H3z')}{T('M10 3h4v18h-4z', D)}</>;
  else if (/tapa|inspecci/.test(t)) d = <>{T('M4 6h16v12H4z', W)}{S('M8 10h8M8 14h8')}</>;
  else d = <>{T('M2 8h20v8H2z')}{S('M6 8v8M18 8v8')}</>;
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 4, flexShrink: 0 }}>{d}</svg>;
}
