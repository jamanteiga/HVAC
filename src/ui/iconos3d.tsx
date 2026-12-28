import React from 'react';
/** Iconos duotono (azul oscuro + azul claro) de la barra del visor 3D: icono arriba, texto debajo. */
const D = '#1f3a8a', L = '#6aa6dc', W = '#ffffff';
const g = (c: React.ReactNode) => c;
/** Rellenos con degradado vertical (luz arriba, sombra abajo) para dar volumen; las claves antiguas (L, D, W, colores sueltos) se traducen a su degradado. */
const GRAD: Record<string, [string, string]> = { A: ['#b4dbfa', '#3f86cc'], D: ['#6b8cf0', '#1f3a8a'], W: ['#ffffff', '#d3dce8'], C: ['#eaf4fd', '#a6c8e6'], G: ['#9be8b0', '#2c9a58'], R: ['#ffa8a8', '#cf3030'], O: ['#ffd985', '#ee861a'], Y: ['#fff8bc', '#ffd23f'], K: ['#f5f8fb', '#b8c8d9'], N: ['#5a5f66', '#1b1d20'], P: ['#e2b8ff', '#8e44c9'] };
const CLAVE: Record<string, string> = { [L]: 'A', [D]: 'D', [W]: 'W', '#cfe3f7': 'C', '#ffd54f': 'O', '#fff3a8': 'Y', '#ffe066': 'Y', '#e6eef8': 'K', '#2b2b2b': 'N' };
const relleno = (f: string) => (f.startsWith('url') || f === 'none' ? f : `url(#hv${CLAVE[f] ?? (GRAD[f] ? f : 'A')})`);
/** Definiciones de los degradados (se repiten en cada svg: mismos ids y mismo contenido). */
const DEFS = <defs>{Object.entries(GRAD).map(([k, [a, b]]) => <linearGradient key={k} id={`hv${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}</defs>;
const T = (d: string, f = L) => <path d={d} fill={relleno(f)} stroke={D} strokeWidth="1.3" strokeLinejoin="round" />;
const S = (d: string, c = D) => <path d={d} fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />;
const O = (cx: number, cy: number, r: number, f = 'C') => <circle cx={cx} cy={cy} r={r} fill={relleno(f)} stroke={D} strokeWidth="1.4" />;
const Tx = (x: number, y: number, t: string, sz = 9, c = D) => <text x={x} y={y} fontSize={sz} fontWeight="700" fill={c} textAnchor="middle" fontFamily="Segoe UI, Arial, sans-serif">{t}</text>;
const tubo = <>{T('M2 8h14l3 4-3 4H2z')}{<path d="M3.5 10h11" stroke="#fff" strokeOpacity=".75" strokeWidth="1.4" strokeLinecap="round" fill="none" />}<ellipse cx="19" cy="12" rx="1.6" ry="3" fill={D} /></>;
const mas = <>{<circle cx="18.5" cy="6" r="4.6" fill={relleno('G')} stroke={D} strokeWidth="1.2" />}{S('M18.5 3.6v4.8M16.1 6h4.8', '#fff')}</>;
export const ICONOS: Record<string, React.ReactNode> = {
  ramal: <>{tubo}{T('M8 9V3h5v6', L)}{mas}</>,
  cont: <>{T('M2 8h9v8H2z')}{T('M13 8h9v8h-9z', D)}</>,
  bif: <>{T('M2 10h9v4H2z')}{S('M11 12l8-6M11 12l8 6')}</>,
  trif: <>{T('M2 10h8v4H2z')}{S('M10 12l9-8M10 12h11M10 12l9 8')}</>,
  principal: <>{tubo}{<circle cx="4" cy="12" r="2.4" fill={D} />}</>,
  rep: <>{T('M2 5h12v6H2z')}{T('M8 13h12v6H8z', D)}</>,
  copiar: <>{T('M3 3h11v13H3z')}{T('M9 8h12v13H9z', W)}</>,
  pegar: <>{T('M4 5h16v16H4z', 'O')}{T('M8 2h8v5H8z', D)}{T('M8 11h8v7H8z', 'W')}</>,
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
  zoomsel: <>{O(10, 10, 6.5)}{S('M15 15l6 6M10 7v6M7 10h6')}</>,
  normal: <>{T('M4 14h14v5H4z')}{S('M11 14V3M8 6l3-3 3 3')}</>,
  vant: <>{T('M3 12l9-8v5h9v6h-9v5z')}</>,
  vsig: <>{T('M21 12l-9-8v5H3v6h9v5z')}</>,
  dibujo: <>{T('M3 20l2-6L17 2l5 5L10 19z')}{S('M13 6l5 5')}</>,
  recortar: <>{S('M3 12h8M13 12h8')}{T('M9 8h6v8H9z')}{S('M6 6l3 3M6 18l3-3')}</>,
  arrastrar: <>{T('M3 9h12v6H3z')}{S('M17 12h5M19 9l3 3-3 3')}</>,
  medir: <>{T('M2 14L14 2l8 8L10 22z')}{S('M6 14l2 2M9 11l2 2M12 8l2 2')}</>,
  cotas: <>{S('M3 18V8M21 18V8M3 13h18M6 10l-3 3 3 3M18 10l3 3-3 3')}</>,
  corte: <>{T('M3 8h18v8H3z')}{S('M12 2v20')}{O(12, 12, 2, 'W')}</>,
  vista: <>{T('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', '#cfe3f7')}{<circle cx="12" cy="12" r="3.5" fill={D} />}</>,
  avisos: <>{T('M12 3l10 18H2z', 'O')}{S('M12 9v5.5M12 17.6v.4', '#5a2d00')}</>,
  mover: <>{S('M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3')}</>,
  captura: <>{T('M3 7h4l2-3h6l2 3h4v13H3z')}{O(12, 13, 4, 'C')}</>,
  raton3d: <>{T('M6 3h12v18H6z')}{S('M12 3v7M6 10h12')}</>,
  nota: <>{T('M4 3h16v14l-5 4H4z', '#fff3a8')}{S('M8 8h8M8 12h5')}</>,
  notas: <>{T('M3 5h14v14H3z', '#fff3a8')}{T('M8 2h14v14H8z', '#ffe066')}</>,
  matriz: <>{T('M2 2h8v8H2z')}{T('M14 2h8v8h-8z')}{T('M2 14h8v8H2z')}{T('M14 14h8v8h-8z')}</>,
  atajos: <>{T('M2 7h20v11H2z', '#e6eef8')}{S('M6 11h2M10 11h2M14 11h2M18 11h.5M7 15h10')}</>,
  historial: <>{O(12, 12, 9)}{S('M12 6v6l4 2')}</>,
  undo: <>{S('M9 5L4 10l5 5', '#d9822b')}{S('M4 10h10a6 6 0 010 12h-3', '#d9822b')}</>,
  redo: <>{S('M15 5l5 5-5 5', '#2e9d57')}{S('M20 10H10a6 6 0 000 12h3', '#2e9d57')}</>,
  spools: <>{T('M2 5h9v5H2z')}{T('M13 5h9v5h-9z', D)}{T('M2 14h9v5H2z', D)}{T('M13 14h9v5h-9z')}</>,
  pdf: <>{T('M5 2h10l5 5v15H5z', 'K')}{S('M15 2v5h5')}{T('M5 12h15v6H5z', 'R')}{Tx(12.5, 17, 'PDF', 6, '#fff')}</>,
  bom: <>{T('M4 3h16v18H4z', 'K')}{S('M8 8h8M8 12h8M8 16h5')}{T('M14 14h8v8h-8z', 'G')}</>,
  revision: <>{O(10, 10, 6.5)}{S('M15 15l6 6M7 10l2 2 4-4')}</>,
  calc: <>{T('M5 3h14v18H5z', 'K')}{T('M7.5 5.5h9v3h-9z', 'G')}{S('M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4')}</>,
  mas: <>{T('M4 4h7v7H4z')}{T('M13 4h7v7h-7z')}{T('M4 13h7v7H4z')}{S('M16.5 13v7M13 16.5h7')}</>,
  lote: <>{T('M3 3h8v8H3z')}{T('M13 3h8v8h-8z')}{T('M3 13h8v8H3z')}{T('M13 13h8v8h-8z', 'G')}{S('M5.5 7l2 2 3-3.5')}</>,
  ruta: <>{S('M4 20h8V8h8')}{<circle cx="4" cy="20" r="2.2" fill={D} />}{<circle cx="20" cy="8" r="2.2" fill={L} stroke={D} />}</>,
  redNuevo: <>{<path d="M6 3h8l4 4v14H6z" fill="#fff" stroke={D} strokeWidth="1.4" strokeLinejoin="round" />}{S('M14 3v4h4')}</>,
  redGuardar: <>{<path d="M4 3h13l3 3v15H4z" fill={L} stroke={D} strokeWidth="1.4" strokeLinejoin="round" />}{<rect x="7" y="3" width="8" height="6" fill="#fff" stroke={D} strokeWidth="1.2" />}{<rect x="7" y="13" width="10" height="8" fill="#fff" stroke={D} strokeWidth="1.2" />}</>,
  redCerrar: <>{<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#c62828" strokeWidth="3.6" strokeLinecap="round" />}</>,
  vistas: <>{T('M3 5h8v7H3z')}{T('M13 5h8v7h-8z', D)}{T('M3 14h8v6H3z')}{T('M13 14h8v6h-8z')}</>,
  explosion: <>{T('M2 9h6v6H2z')}{T('M9 9h6v6H9z', D)}{T('M16 9h6v6h-6z')}{S('M8.5 4l-1 2M15.5 4l1 2')}</>,

  barrasoc: <>{T('M2 4h20v5H2z', 'K')}{O(6, 6.5, 1.5, 'A')}{O(11, 6.5, 1.5, 'G')}{T('M2 12h20v5H2z', 'K')}{O(6, 14.5, 1.5, 'O')}{O(11, 14.5, 1.5, 'R')}{T('M16 14l5 5-2 .5-.5 2z', 'W')}</>,
  zoom: <>{O(10, 10, 6.5)}{S('M15 15l6.5 6.5', '#8a4a00')}{S('M7 9.5l3-2 3 2', '#2e9d57')}{<path d="M6.5 7.5a4.6 4.6 0 0 1 4-2.4" stroke="#fff" strokeOpacity=".9" strokeWidth="1.3" strokeLinecap="round" fill="none" />}</>,
  ajuste: <>{tubo}{S('M2 4h5M2 4l2-2M2 4l2 2M22 20h-5M22 20l-2-2M22 20l-2 2', '#d9822b')}</>,
  selcaja: <>{<rect x="3" y="4" width="14" height="12" rx="1" fill="#6aa6dc" fillOpacity=".18" stroke={D} strokeWidth="1.5" strokeDasharray="3 2" />}{T('M12 11l9 3.5-4 1.5-1.5 4z', 'W')}</>,
  paleta: <>{T('M3 4h18v16H3z', 'K')}{T('M5.5 6.5h5v5h-5z', 'A')}{O(16, 9, 2.6, 'R')}{T('M5.5 14h5v4h-5z', 'O')}{T('M13 14h5.5v4H13z', 'G')}</>,
  flot: <>{T('M3 9h18v7H3z', 'K')}{O(7, 12.5, 1.9, 'A')}{O(12, 12.5, 1.9, 'G')}{O(17, 12.5, 1.9, 'O')}{T('M15 3l3 3-2 2-3-3z', 'R')}{S('M16 8l-3 3')}</>,
  variantes: <>{S('M3 6h18M3 12h18M3 18h18', '#9fb3c8')}{O(8, 6, 2.6, 'A')}{O(16, 12, 2.6, 'G')}{O(10, 18, 2.6, 'O')}</>,
  geo: <>{T('M12 2l8 4.5v9L12 20l-8-4.5v-9z', 'C')}{S('M12 11l8-4.5M12 11v9M12 11L4 6.5')}{O(12, 11, 2.4, 'R')}</>,
  obst: <>{T('M3 8h18v12H3z', 'O')}{S('M3 14l6-6M9 20l6-12M15 20l6-6', '#8a4a00')}{T('M7 3h10v5H7z', 'R')}</>,
  barraObst: <>{T('M2 3h20v6H2z', 'K')}{O(6, 6, 1.6, 'A')}{O(11, 6, 1.6, 'G')}{T('M5 12h14v9H5z', 'O')}{S('M5 18l5-6M10 21l6-9', '#8a4a00')}</>,
  interf: <>{T('M2 4h13v11H2z', 'A')}{T('M9 9h13v11H9z', 'G')}{T('M9 9h6v6H9z', 'R')}</>,
  girarPiv: <>{S('M20 12a8 8 0 1 1-3-6.2', '#2e9d57')}{S('M17 2.5v4h-4', '#2e9d57')}{O(12, 12, 2.6, 'R')}</>,
  toma: <>{T('M2 12h20v7H2z')}{T('M9 3h6v9H9z', 'A')}{T('M8 2h8v3H8z', 'D')}{<path d="M3.5 14h17" stroke="#fff" strokeOpacity=".7" strokeWidth="1.3" strokeLinecap="round" fill="none" />}</>,
  holg: <>{T('M2 5h20v4H2z')}{T('M2 15h20v4H2z')}{S('M7 9.5v5M5 11l2-2 2 2M5 13l2 2 2-2', '#d9822b')}{Tx(16.5, 13.8, '50', 7, '#8a4a00')}</>,
  movpz: <>{T('M7 8h10v8H7z', 'A')}{S('M12 1.5v4M10 3.5l2-2 2 2M12 22.5v-4M10 20.5l2 2 2-2M1.5 12h4M3.5 10l-2 2 2 2M22.5 12h-4M20.5 10l2 2-2 2', '#2e9d57')}</>,
  selec: <>{T('M4 3l14 8-6 1.8L9.5 19z', 'W')}{T('M14 14h8v8h-8z', 'G')}{S('M16 18l1.7 1.7L20.5 16.3', '#fff')}</>,
  cad: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'C')}{S('M12 12l9-5M12 12v10M12 12L3 7')}{T('M14 14h9v6h-9z', 'D')}{Tx(18.5, 19, 'STEP', 4.4, '#fff')}</>,
  angulos: <>{S('M3 20h18')}{S('M3 20L16 5')}{S('M10 20a7 7 0 0 0-2-4.9', '#d9822b')}{Tx(15, 18, '90°', 6.5, '#8a4a00')}</>,
  alinear: <>{S('M3 2v20', '#d9822b')}{T('M5 4h12v4H5z', 'A')}{T('M5 10h8v4H5z', 'G')}{T('M5 16h15v4H5z', 'O')}</>,
  giro: <>{tubo}{S('M5 4a8 8 0 0 1 14 0', '#2e9d57')}{S('M19 1v3.5h-3.5', '#2e9d57')}</>,
  pincel: <>{T('M14 3l7 7-3 3-7-7z', 'O')}{T('M10 7l7 7-8 6-5 1 1-5z', 'A')}{S('M5 20l3-3', '#fff')}</>,
  marcas: <>{T('M6 2h12v20l-6-5-6 5z', 'R')}{S('M10 8h4', '#fff')}</>,
  vertodo: <>{T('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'C')}{O(12, 12, 3.6, 'D')}{S('M2 7V2h5M17 2h5v5M22 17v5h-5M7 22H2v-5', '#2e9d57')}</>,
  cpv: <>{O(12, 12, 4.2, 'W')}{T('M10.5 2h3l.6 3 2.4 1.1 2.6-1.7 2.1 2.1-1.7 2.6L20 11h3v3l-3 .6-1.1 2.4 1.7 2.6-2.1 2.1-2.6-1.7-2.4 1.1-.6 3h-3l-.6-3-2.4-1.1-2.6 1.7-2.1-2.1 1.7-2.6L4 14.6 1 14v-3l3-.6 1.1-2.4-1.7-2.6 2.1-2.1 2.6 1.7L10 5z', 'K')}{O(12, 12.5, 3.2, 'A')}</>,
  guardar3d: <>{T('M4 3h13l3 3v15H4z', 'A')}{T('M7 3h8v6H7z', 'W')}{T('M7 13h10v8H7z', 'K')}{T('M12 14.5l3.5 2v3l-3.5 2-3.5-2v-3z', 'G')}</>,
  'guardar-est': <>{T('M4 3h13l3 3v15H4z', 'A')}{T('M7 3h8v6H7z', 'W')}{T('M7 13h10v8H7z', 'K')}{S('M9 15h6M9 18h6M12 14v5', '#2c9a58')}</>,
  ayuda: <>{O(12, 12, 10, 'A')}{Tx(12, 17.2, '?', 15, '#fff')}</>,
  compLinea: <>{tubo}{O(18, 18, 5, 'G')}{S('M15.5 18l2 2 3.8-4', '#fff')}</>,

  ok: <>{O(12, 12, 10, 'G')}{S('M7 12.5l3.4 3.4L17 9', '#fff')}</>,
  cancel: <>{O(12, 12, 10, 'R')}{S('M8 8l8 8M16 8l-8 8', '#fff')}</>,
  eliminar: <>{T('M5 7h14l-1.2 14H6.2z', 'R')}{T('M3 4.5h18v2.5H3z', 'K')}{T('M9 2h6v2.5H9z', 'K')}{S('M10 10.5v7M14 10.5v7', '#fff')}</>,
  descarga: <>{T('M3 15h18v6H3z', 'K')}{S('M12 3v10M7.5 9l4.5 4.5L16.5 9', '#2e9d57')}{O(17.5, 18, 1, 'A')}</>,
  excel: <>{T('M4 2h12l4 4v16H4z', 'K')}{S('M16 2v4h4')}{T('M3 11h11v9H3z', 'G')}{Tx(8.5, 18, 'X', 9, '#fff')}</>,
  csv: <>{T('M4 2h12l4 4v16H4z', 'K')}{S('M16 2v4h4')}{S('M8 11h8M8 14h8M8 17h8M11 10v8M14 10v8', '#2c9a58')}</>,
  json: <>{T('M4 2h12l4 4v16H4z', 'K')}{S('M16 2v4h4')}{Tx(12, 18, '{ }', 9, '#6b3fa0')}</>,
  ifc: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'C')}{S('M12 12l9-5M12 12v10M12 12L3 7')}{T('M2 13h12v7H2z', 'D')}{Tx(8, 19, 'IFC', 5.6, '#fff')}</>,
  step: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'C')}{S('M12 12l9-5M12 12v10M12 12L3 7')}{T('M2 13h14v7H2z', 'O')}{Tx(9, 19, 'STP', 5.6, '#5a2d00')}</>,
  gltf: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'G')}{S('M12 12l9-5M12 12v10M12 12L3 7')}{Tx(12, 14.8, 'glTF', 5.2, '#fff')}</>,
  obj: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'P')}{S('M12 12l9-5M12 12v10M12 12L3 7')}{Tx(12, 14.8, 'OBJ', 5.4, '#fff')}</>,
  dxf: <>{T('M4 2h12l4 4v16H4z', 'K')}{S('M16 2v4h4')}{S('M7 18l4-8 4 8z', '#d9822b')}{Tx(12, 21, 'DXF', 4.6)}</>,
  png: <>{T('M3 4h18v16H3z', 'C')}{T('M3 20l6-8 4 5 3-3 5 6z', 'G')}{O(16.5, 9, 2, 'O')}</>,
  quitar: <>{O(12, 12, 10, 'K')}{S('M7 12h10', '#cf3030')}</>,
  apagar: <>{S('M12 3v8', '#cf3030')}{S('M6.5 6.5a8 8 0 1 0 11 0', '#cf3030')}</>,
  ficha: <>{T('M4 2h12l4 4v16H4z', 'K')}{S('M16 2v4h4')}{O(10, 11, 2.2, 'A')}{S('M6.5 17c.8-3 6.2-3 7 0M14 11h3M14 14h3')}</>,
  similar: <>{T('M2 4h9v7H2z', 'A')}{T('M13 4h9v7h-9z', 'A')}{S('M6 17h12M6 20h12', '#2e9d57')}</>,
  ninguno: <>{<rect x="3" y="3" width="18" height="18" rx="1.5" fill="none" stroke={D} strokeWidth="1.5" strokeDasharray="3 2" />}{S('M8 8l8 8M16 8l-8 8', '#cf3030')}</>,
  play: <>{O(12, 12, 10, 'G')}{<path d="M10 7.5v9l7-4.5z" fill="#fff" />}</>,
  parar: <>{O(12, 12, 10, 'R')}{<rect x="8" y="8" width="8" height="8" rx="1" fill="#fff" />}</>,
  orbita: <>{<ellipse cx="12" cy="12" rx="10" ry="4.5" fill="none" stroke={D} strokeWidth="1.6" />}{O(12, 12, 3.5, 'A')}{S('M19 5.5l2.5 2-3 1', '#2e9d57')}{Tx(12, 14.2, '360', 4.6, '#fff')}</>,
  conectar: <>{T('M6 3h12v18H6z')}{S('M12 3v7M6 10h12')}{S('M12 21v2', '#2e9d57')}{O(12, 23, .6, 'G')}</>,
  desconectar: <>{T('M6 3h12v18H6z', 'K')}{S('M12 3v7M6 10h12')}{S('M3 21L21 3', '#cf3030')}</>,
  reset: <>{S('M4 12a8 8 0 1 0 2.6-5.9', '#d9822b')}{S('M4 3v5h5', '#d9822b')}</>,
  insertar: <>{T('M3 8h18v8H3z')}{O(18.5, 6, 4.4, 'G')}{S('M18.5 3.8v4.4M16.3 6h4.4', '#fff')}</>,
  punto3d: <>{O(12, 12, 8, 'C')}{S('M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5')}{O(12, 12, 2, 'R')}</>,
  distribuir: <>{S('M3 2v20M21 2v20', '#d9822b')}{T('M6 4h4v5H6z', 'A')}{T('M10 10h4v5h-4z', 'G')}{T('M14 16h4v5h-4z', 'O')}</>,
  mostrar: <>{T('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'C')}{O(12, 12, 3.4, 'D')}</>,
  arbol: <>{T('M9 2h6v5H9z', 'A')}{T('M2 17h6v5H2z', 'G')}{T('M16 17h6v5h-6z', 'G')}{S('M12 7v5M5 17v-5h14v5')}</>,
  cancelar: <>{O(12, 12, 10, 'K')}{S('M8 8l8 8M16 8l-8 8', '#cf3030')}</>,
  rama: <>{T('M2 14h20v6H2z')}{T('M9 3h6v11H9z', 'A')}</>,
  marcaIr: <>{T('M6 2h12v20l-6-5-6 5z', 'A')}{S('M9 9h6M12 6l3 3-3 3', '#fff')}</>,
  mecha: <>{T('M3 3h18v18H3z', 'K')}{S('M7 12h10M13 8l4 4-4 4', '#2e9d57')}</>,
  montaje: <>{T('M2 10h6v6H2z', 'A')}{T('M9 10h6v6H9z', 'D')}{T('M16 10h6v6h-6z', 'A')}{S('M8.5 5l-1 3M15.5 5l1 3', '#d9822b')}{<path d="M10 3.5l2-2 2 2" fill="none" stroke="#2e9d57" strokeWidth="1.6" strokeLinecap="round" />}</>,
  accesorios: <>{T('M3 9h18v6H3z', 'A')}{T('M8 4h3v16H8z', 'W')}{T('M14 4h3v16h-3z', 'W')}</>,
  nota_del: <>{T('M4 3h16v14l-5 4H4z', 'Y')}{S('M8 8l6 6M14 8l-6 6', '#cf3030')}</>,
  geoArista: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'C')}{S('M12 12l9-5M12 12v10M12 12L3 7')}{S('M12 12v10', '#cf3030')}<path d="M12 12v10" stroke="#cf3030" strokeWidth="3" strokeLinecap="round" fill="none" /></>,
  geoCara: <>{T('M12 2l9 5v10l-9 5-9-5V7z', 'C')}{T('M12 12l9-5v10l-9 5z', 'R')}{S('M12 12l9-5M12 12v10M12 12L3 7')}</>,
};
/** Órdenes del buscador (Ctrl+K) y otros ids → icono propio de la barra. */
export const ALIAS: Record<string, string> = { repetir: 'rep', dibujar: 'dibujo', angulo: 'angulos', comp: 'paleta', geoPunto: 'punto3d', geoVertice: 'geo', geoArista: 'geoArista', geoCara: 'geoCara', obstaculos: 'obst', trazadoAuto: 'ruta', holgura50: 'holg', tomaLateral: 'toma', girarPivote: 'girarPiv', interferencias: 'interf', dibujarObst: 'barraObst', moverPieza: 'movpz', nuevoRed: 'redNuevo', cerrarRed: 'redCerrar', guardarRed: 'redGuardar', deshacer: 'undo', rehacer: 'redo', crear: 'redNuevo', 'guardar-est': 'guardar-est' };
const BASE = ICONOS.principal;
/** Icono 26×26 para una orden de la barra (por su id). */
export function Ico3d({ id, size = 26 }: { id: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>{DEFS}{g(ICONOS[ALIAS[id] ?? id] ?? ICONOS[id] ?? BASE)}</svg>;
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
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 4, flexShrink: 0 }}>{DEFS}{d}</svg>;
}
