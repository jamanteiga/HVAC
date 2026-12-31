import { useCallback, useEffect, useRef, useState } from 'react';
import { penetracion2De, bridaDeSub, taladros, tornilleriaDe, type BridaGeo, type UnionBrida } from '../engine/bridas3d';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AIRES, infoAire, vectorAE, aeDeVector, ejeCercano, comoEje, ejeAnchoBase } from '../engine/ductos3d';
import { PALETA } from '../engine/ductos3d';
import { bandasDe } from '../engine/colorMagnitud';
import { piezas3d } from '../engine/ductos3dPiezas';
import { conHuecos, type HuecoGl } from './huecos3d';
import { huecosDeObstaculos } from '../engine/huecosObst3d';
import { cajaDe, ejeN, obstaculoATramo, TIPO_OBST, type Obstaculo3d } from '../engine/obstaculos3d';
import { geoTramo, caraEn, mejorMarca, mejorArista, marcaCercana, resDeMarca, resDeArista, resDeCara, type GeoTramo, type GeoRes, type SnapTipo, type Proy } from '../engine/snap3d';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { alabesDe } from '../engine/mejoras3d';
import { geoAlabe, geoDeriv, geoPantalon, geoBrida, geoAnilloPen } from './geo3d';
import { etiquetaTexto, geoTuboUnit, geoSimbolo, geoAristas, geoCodo, geoReductor, geoEspiral, pasoEspiral, dimsT, PRESETS } from './geo3d';
import type { Preset } from './geo3d';
import { ViewCube } from './ViewCube';
import type { Tramo3d } from '../engine/ductos3d';

const cacheTor = new Map<string, THREE.BufferGeometry>();
const geoTor = (k: string, f: () => THREE.BufferGeometry) => { let g = cacheTor.get(k); if (!g) { g = f(); g.userData.c = true; cacheTor.set(k, g); } return g; };
const matTor = new Map<string, THREE.Material>(), getMatT = (k: string, f: () => THREE.Material) => { let m = matTor.get(k); if (!m) { m = f(); matTor.set(k, m); } return m; };
/** Tornillería de una unión embridada (tabla 6A-1): un tornillo hexagonal con su tuerca por cada taladro, atravesando el paquete brida-junta-brida. `origen` = centro del paquete en el eje, `q` = orientación del tramo, `u` = su eje; la cabeza va hacia +u. */
function ponTornillos(grupo: THREE.Group, bg: BridaGeo, origen: THREE.Vector3, q: THREE.Quaternion, grosor: number, ids?: { uid: string; pieza: string; sel: boolean; mallas?: THREE.Mesh[] }) {
  const tor = tornilleriaDe(bg), m = parseFloat(tor.m.replace(/\D/g, '')) || 10, pts = taladros(bg); if (!pts.length) return;
  // DIN 933 / 934 / 125: cabeza hexagonal (s = 1,7·d), tuerca hexagonal (m = 0,8·d), arandelas (Ø exterior 2·d, espesor 0,2·d)
  const r = m / 2, s = 1.7 * m, rh = s / Math.sqrt(3), hh = 0.65 * m, hn = 0.8 * m, rw = m, hw = Math.max(1.6, 0.2 * m), sobr = 0.35 * m, rx = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), qq = q.clone().multiply(rx);
  const zC = grosor / 2 + hw + hh, zF = -grosor / 2 - hw - hn - sobr, Ls = zC - zF; // la rosca sobresale de la tuerca
  const gV = geoTor(`v${m}|${Ls}`, () => new THREE.CylinderGeometry(r, r, Ls, 14)), gH = geoTor(`h${m}`, () => { const g = new THREE.CylinderGeometry(rh, rh, hh, 6); g.rotateY(Math.PI / 6); return g; }), gN = geoTor(`n${m}`, () => { const g = new THREE.CylinderGeometry(rh, rh, hn, 6); g.rotateY(Math.PI / 6); return g; }), gW = geoTor(`w${m}`, () => new THREE.CylinderGeometry(rw, rw, hw, 20));
  const mt = (k: string, c: number, me = 0.85, ro = 0.3) => getMatT(`tor|${k}|${ids?.sel ? 1 : 0}`, () => new THREE.MeshStandardMaterial({ color: ids?.sel ? 0xff66ff : c, metalness: me, roughness: ro, emissive: ids?.sel ? 0x772277 : 0x000000 }));
  const mk = (g: THREE.BufferGeometry, zl: number, ma: THREE.Material) => { const im = new THREE.InstancedMesh(g, ma, pts.length), M = new THREE.Matrix4(); pts.forEach(([tx, ty], i) => { M.compose(origen.clone().add(new THREE.Vector3(tx, ty, zl).applyQuaternion(q)), qq, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; im.userData.tornillo = true; if (ids) { im.userData.uid = ids.uid; im.userData.pieza = ids.pieza; ids.mallas?.push(im); } grupo.add(im); };
  mk(gV, (zC + zF) / 2, mt('vastago', 0xc4c8cf)); mk(gH, grosor / 2 + hw + hh / 2, mt('cabeza', 0x8d939c, 0.9, 0.35));
  mk(gW, grosor / 2 + hw / 2, mt('arandela', 0xe5e7eb, 0.7, 0.25)); mk(gW, -grosor / 2 - hw / 2, mt('arandela', 0xe5e7eb, 0.7, 0.25)); mk(gN, -grosor / 2 - hw - hn / 2, mt('tuerca', 0x7c828b, 0.9, 0.4));
}
import type { Dir3 } from '../engine/types';

const COL = { normal: 0x8fb4d9, sel: 0xd946ef, hijo: 0x5b8fc4 };
/** Color de cada componente de ficha (apartado Componentes) */ const COLCOMP: Record<string, number> = { damper: 0xd97706, valvula: 0xdc2626, junta: 0x7c3aed, juntaFlex: 0x7c3aed, acoplamiento: 0x0f766e, reduccion: 0x0891b2, transicion: 0x0891b2, tapon: 0x4b5563 };
const rotulo = (t: string, color: string, px = 64) => {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d')!;
  g.font = `bold ${px * 0.7}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, px / 2, px / 2 + 2);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); return sp;
};

export type ModoVis = 'sombreado-aristas' | 'sombreado' | 'alambrico' | 'ocultas' | 'simbolico';
export type FiltroSel = 'todo' | 'tramos' | 'flechas' | 'nodos';
export interface Api3d {
  /** cámara actual / restaurar una vista guardada */ getCam: () => { p: [number, number, number]; t: [number, number, number] }; setCam: (v: { p: [number, number, number]; t: [number, number, number] }) => void;
  vista: (v: 'planta' | 'alzado' | 'perfil' | 'iso') => void; zoomSel: () => void; /** zoom a una ventana dibujada en la zona gráfica (coordenadas de pantalla) */ zoomVentana: (x0: number, y0: number, x1: number, y1: number) => void; /** varias rutas candidatas a la vez, cada una de un color; la elegida más gruesa y con sus vértices numerados; null las quita */ previaRutas: (g: { puntos: number[][]; color: number; sel: boolean }[] | null, mover?: (k: number, p: [number, number, number], vert: boolean, libre: boolean) => void) => void; /** líneas de vista previa (segmentos [p0, p1]); null las quita */ previaSegs: (segs: [number[], number[]][] | null, color?: number) => void; captura: () => string | null;
  /** mira desde la dirección dada (vector desde el objetivo hacia la cámara), con movimiento animado */ irA: (dir: [number, number, number]) => void;
  /** vista normal a la cara del tramo seleccionado (pulsar de nuevo: cara contraria) */ normalA: () => void; anterior: () => void; siguiente: () => void;
  /** captura PNG a alta resolución (ancho en px, máx. 4096) */ capturaHD: (ancho: number) => string | null;
  /** animación de cámara; con grabar se graba un vídeo webm */ anima: (modo: 'orbita' | 'recorrido' | null, grabar?: boolean) => void; hayHistorial: () => [boolean, boolean];
  /** ratón 3D: 6 ejes (tx, ty, tz, rx, ry, rz) en −1…1 y sensibilidad */ espacio: (v: number[], sens: number) => void;
  /** tramo bajo el puntero (coordenadas de pantalla) con la distancia d (mm) de su inicio al punto proyectado sobre su eje, o null */ /** punto del plano horizontal z bajo el puntero (redondeado a `paso` mm; se imanta a extremos de tramo a menos de 150 mm), o null */ sondeaPlano: (cx: number, cy: number, z: number, paso: number) => [number, number, number] | null; sondea: (cx: number, cy: number) => { uid: string; d: number; long: number; p: [number, number, number] } | null;
  /** marca de imán en el modelo (null la quita); r = radio en mm */ fantasma: (p: [number, number, number] | null, r?: number) => void; /** punto pequeño de tamaño constante en pantalla que señala la pieza elegida en el árbol (null lo quita) */ marcaPieza: (p: [number, number, number] | null) => void;
}
export type ColorPor = 'ninguno' | 'aire' | 'diam' | 'linea' | 'espesor' | 'spool' | 'vel' | 'caudal' | 'perdida';
export interface Filtro3d { linea: string; aire: string; modo: 'atenuar' | 'ocultar' }
export interface InfoDibujo { uid: string | null; p: [number, number, number]; dir: Dir3; long: number; /** sentido libre (vector unitario); null si es un eje */ v?: [number, number, number] | null }
interface Ent { tipo: 'ext' | 'dib'; uid: string; p0: [number, number, number]; long: string; az: string; el: string }
const nu = (t: string) => Number(String(t).replace(',', '.'));
const r2 = (x: number) => String(Math.round(x * 100) / 100);
export interface Props3d {
  /** obstáculos del trazado (estructura, cenefa, tuberías…) */ obstaculos?: Obstaculo3d[]; /** tramos a menos de 50 mm de un obstáculo: 'pend' parpadea en violeta, 'ok' queda violeta fijo (visto bueno del diseñador) */ latentes?: Map<string, 'pend' | 'ok'>;
  /** herramienta de selección geométrica (vértice, arista, cara o punto con osnap): modo y marcas de objeto activas; clic = resultado */ geo?: { modo: 'punto' | 'vertice' | 'arista' | 'cara'; snaps: SnapTipo[]; /** sin marca de objeto cerca: punto libre sobre el plano Z = z, ajustado a una rejilla de `paso` mm */ libre?: { z: number; paso: number } | null } | null; onGeo?: (r: GeoRes) => void;
  /** uniones bridadas por uid del tramo que continúa (contrabrida en su inicio y junta de 3 mm) */ uniones?: Map<string, UnionBrida>;
  /** animación de partículas que siguen el sentido del aire, y velocidad de cada tramo (m/s) */ flujo?: boolean; velocidades?: Map<string, number>;
  /** medida terminada entre dos puntos (para guardarla) */ onMedida?: (a: [number, number, number], b: [number, number, number]) => void;
  /** paso de la malla del plano XY en mm (0 = sin malla) */ malla?: number; tramos: Tramo3d[]; etiquetas: Map<string, string>; seleccionado: string | null; seleccionados?: Set<string>;
  onSelect: (uid: string, multi?: boolean) => void; /** pieza concreta de una penetración sobre la que se ha hecho clic (null = el tramo entero) y la que está seleccionada */ onPieza?: (uid: string, pieza: string | null) => void; /** clic en un tramo (modo normal): punto 3D del clic (imantado al centro / punto medio cercano) y su descripción */ onClicPunto?: (uid: string, p: [number, number, number], txt: string) => void; piezaSel?: { uid: string; id: string } | null; ajustar: number; /** nodo imantado (inicio o final de un tramo) seleccionado, y clic sobre uno: tramo propietario (el que acaba ahí; en el origen de una línea principal, ella misma), si es el inicio de la línea, punto y posición del cursor */ nodoSel?: { uid: string; inicio: boolean } | null; onNodoClick?: (uid: string, inicio: boolean, p: [number, number, number], x: number, y: number) => void; /** mantener pulsado sobre un nodo imantado: abre la rueda de inserción */ onNodoRueda?: (uid: string, inicio: boolean, p: [number, number, number], x: number, y: number) => void; /** botón derecho sobre un tramo (sin arrastrar) */ onContext?: (uid: string, x: number, y: number) => void; /** botón derecho sobre el fondo (sin tramo) */ onContextVacio?: (x: number, y: number) => void;
  /** estado de cada tramo frente a ØDh y velocidad: rojo = no cumple (parpadea), azul = de acuerdo a diagrama */ estados?: Map<string, 'rojo' | 'azul'>; parpadeo?: boolean; /** líneas desactivadas: se dibujan atenuadas */ inactivos?: Set<string>; /** fondo del visor: color, degradado y foto opcional */ fondo?: Fondo3d; /** vista explosionada de los spools: 0 = off, 1 = separación media */ explosion?: number; /** nube de puntos de referencia (estructura, equipos…) importada: x,y,z en mm */ referencia?: number[] | null; /** eje de la explosión (radial = desde el centro de la red) y líneas guía entre la posición original y la separada */ explosionEje?: 'radial' | 'X' | 'Y' | 'Z'; explosionGuias?: boolean; /** rótulos de spool (posición y texto) */ etiquetasSpool?: { p: [number, number, number]; txt: string }[]; /** tramos marcados con un color fijo (colisiones, resultados de búsqueda…) */ marcados?: Map<string, number>;
  colorPor?: ColorPor; /** valor por tramo para colorPor='vel' (m/s) o 'caudal' (m³/h) */ valores?: Map<string, number>; /** spool de cada tramo (para colorPor='spool') */ spoolDe?: Map<string, string>; filtro?: Filtro3d; /** 0.15–1 */ opac?: number; /** planos de recorte [nx,ny,nz,const]: se oculta el lado negativo de cada uno */ planos?: number[][]; /** tramos cuya flecha es incongruente (se dibuja en rojo) */ flechasMal?: Set<string>; onFlecha?: (uid: string) => void; onEditar?: (uid: string) => void; onPunto?: (p: [number, number, number]) => void; /** líneas del tooltip que se muestra al dejar el puntero sobre un tramo */ info?: (uid: string) => string[];
  /** toma lateral: con la ventana abierta, un clic en una cara del tramo seleccionado fija la cara y la posición (se imanta al punto medio) */ onTomaPick?: (uid: string, cara: '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z', d: number) => void;
  /** selección tipo AutoCAD: arrastrar desde un hueco (sin Mayús) dibuja la ventana de selección */ selCaja?: boolean; modoVis?: ModoVis; material?: Preset; aislante?: boolean; sombras?: boolean; ao?: boolean; piezas?: boolean; detalle?: 'auto' | 'alto' | 'bajo'; filtroSel?: FiltroSel;
  /** selección por ventana (izq→der: dentro) o cruce (der→izq: toca); add = Ctrl */ onCaja?: (uids: string[], add: boolean) => void; /** posición del origen de la línea principal para el manipulador de movimiento (null: oculto) */ gizmo?: { uid: string; p: [number, number, number] } | null; onMoverRaiz?: (uid: string, p: [number, number, number]) => void; onAnimaFin?: (blob: Blob | null) => void;
  cotas?: boolean; onLong?: (uid: string, mm: number) => void; modo?: 'normal' | 'dibujo' | 'medir' | 'punto' | 'nota' | 'partir' | 'recortar' | 'arrastrar'; /** ángulo del dibujo y del arrastre del nodo: undefined/null = solo ejes; 0 = libre; N = libre con paso de N grados */ angulo?: number | null; /** clic sobre un tramo en los modos partir/recortar: distancia desde su inicio (mm, paso 25) y punto */ onPick?: (uid: string, mm: number, p: [number, number, number]) => void; /** arrastre del cuerpo de un tramo: eje (0 X, 1 Y, 2 Z) y desplazamiento (mm) */ onArrastre?: (uid: string, k: number, delta: number) => void; /** ejes por los que se puede arrastrar un tramo */ ejesArr?: (uid: string) => number[]; /** texto de ayuda fijo del modo activo */ ayuda?: string | null; /** notas de revisión: posición en 3D, número y estado */ notas?: { id: string; uid: string; n: number; p: [number, number, number]; estado: string }[]; onNota?: (id: string) => void; onNotaCrear?: (uid: string, t: number, p: [number, number, number]) => void; /** el nodo final se ha arrastrado a otro eje: nuevo sentido y longitud */ onNodo?: (uid: string, dir: Dir3, long: number, v?: [number, number, number] | null) => void; onDibujo?: (i: InfoDibujo) => void; avisos?: Set<string>; apiRef?: { current: Api3d | null };
}
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const tam = (t: Tramo3d) => Math.max(t.a, t.d, t.h);

/** Panel 3D de la red de conductos. Z hacia arriba; proa = +X, babor = +Y. Triada de ejes en la esquina inferior izquierda (X rojo, Y verde, Z azul). */

export interface Fondo3d { c1: string; c2?: string; dir?: 'v' | 'h' | 'rad'; img?: string; ajuste?: 'cubrir' | 'ajustar' | 'estirar' }
export const FONDO0: Fondo3d = { c1: '#ffffff' };
let fondoTex: THREE.CanvasTexture | null = null;
/** Pinta el fondo del visor (color liso, degradado y/o foto) como textura de la escena, de modo que también sale en capturas y PDF. */
function aplicaFondo(scene: THREE.Scene, f: Fondo3d | undefined, listo: () => void) {
  const F = f ?? FONDO0, W = 1024, H = 768, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const base = () => {
    if (F.c2 && F.dir === 'rad') { const q = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2); q.addColorStop(0, F.c1); q.addColorStop(1, F.c2); g.fillStyle = q; }
    else if (F.c2) { const q = F.dir === 'h' ? g.createLinearGradient(0, 0, W, 0) : g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, F.c1); q.addColorStop(1, F.c2); g.fillStyle = q; }
    else g.fillStyle = F.c1;
    g.fillRect(0, 0, W, H);
  };
  const poner = () => { fondoTex?.dispose(); fondoTex = new THREE.CanvasTexture(cv); fondoTex.colorSpace = THREE.SRGBColorSpace; scene.background = fondoTex; };
  base();
  if (!F.img) { poner(); return; }
  const im = new Image(); im.onload = () => {
    base(); const aj = F.ajuste ?? 'cubrir';
    if (aj === 'estirar') g.drawImage(im, 0, 0, W, H);
    else { const k = (aj === 'cubrir' ? Math.max : Math.min)(W / im.width, H / im.height), w = im.width * k, h = im.height * k; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
    poner(); listo();
  }; im.src = F.img; poner();
}
export function Ductos3dPanel(props: Props3d) {
  const { tramos, etiquetas, seleccionado, ajustar, malla = 1000, colorPor = 'ninguno', filtro, opac = 1, planos, cotas = false, modo = 'normal', avisos, seleccionados } = props;
  const host = useRef<HTMLDivElement>(null), ov = useRef<HTMLDivElement>(null);
  const st = useRef<{ fit: () => void; dibujar: () => void; irA: (d: [number, number, number]) => void; girarZ?: (grados: number) => void; setGizmo: (g: Props3d['gizmo']) => void; previa: (p0: [number, number, number], L: number, az: number, el: number) => void; quitaPrevia: () => void } | null>(null), cubeRef = useRef<((m: number[]) => void) | null>(null), regCubo = useCallback((fn: (m: number[]) => void) => { cubeRef.current = fn; }, []);
  const pr = useRef(props); pr.current = props;
  const [ent, setEntS] = useState<Ent | null>(null), entRef = useRef<Ent | null>(null), entLong = useRef<HTMLInputElement>(null), setEnt = (e: Ent | null) => { entRef.current = e; setEntS(e); };
  const [ley, setLey] = useState<[string, string][]>([]), [leyPos, setLeyPos] = useState<{ x: number; y: number } | null>(null), [tip, setTip] = useState<string | null>(null), [hov, setHov] = useState<{ uid: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = host.current!; const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.autoClear = false;
    renderer.setClearColor(0xffffff, 1); el.appendChild(renderer.domElement); renderer.domElement.style.display = 'block'; renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    renderer.localClippingEnabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, 1, 10, 1e7); cam.up.set(0, 0, 1); cam.position.set(-3000, -3000, 2400); // orientación por defecto: +X hacia la derecha, +Y hacia la izquierda, +Z arriba
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = false; ctl.zoomToCursor = true; ctl.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.PAN, RIGHT: null }; // como Autodesk Inventor: el botón izquierdo selecciona (no gira) y el derecho abre el menú
    // ── Navegación idéntica a Autodesk Inventor ──
    //  · Rueda: zoom sobre el cursor (por defecto, hacia delante aleja y hacia atrás acerca; «Invertir» lo cambia) · Botón central: encuadre · Mayús + botón central: órbita libre (sin límite de polos)
    //  · F2 encuadre, F3 zoom (arrastrar hacia abajo acerca), F4 órbita: la orden sigue activa hasta Esc, botón derecho u otra tecla F · F5 vista anterior · F6 vista inicial
    let navModo: 'pan' | 'zoom' | 'orbit' | null = null;
    const dom = renderer.domElement, upp = () => 2 * cam.position.distanceTo(ctl.target) * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, dom.clientHeight);
    const navCursor = () => { dom.style.cursor = navModo === 'pan' ? 'move' : navModo === 'zoom' ? 'ns-resize' : navModo === 'orbit' ? 'grab' : ''; };
    const navFin = () => ctl.dispatchEvent({ type: 'end' } as never);
    const ejesPantalla = () => ({ r: new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), u: new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion) });
    const orbitar = (dx: number, dy: number) => { // giro libre alrededor del punto de mira (sin fijar el «arriba»: se puede pasar por los polos y volcar la pieza)
      const k = 2 * Math.PI / Math.max(1, dom.clientHeight), { r, u } = ejesPantalla(), q = new THREE.Quaternion().setFromAxisAngle(u, -dx * k).multiply(new THREE.Quaternion().setFromAxisAngle(r, -dy * k));
      const off = cam.position.clone().sub(ctl.target).applyQuaternion(q); cam.position.copy(ctl.target).add(off); cam.up.copy(u).applyQuaternion(q).normalize(); cam.lookAt(ctl.target); ctl.update(); pintar();
    };
    const panear = (dx: number, dy: number) => { const { r, u } = ejesPantalla(), k = upp(), d = r.multiplyScalar(-dx * k).add(u.multiplyScalar(dy * k)); cam.position.add(d); ctl.target.add(d); ctl.update(); pintar(); };
    const zoomear = (dy: number) => { const off = cam.position.clone().sub(ctl.target); cam.position.copy(ctl.target).add(off.multiplyScalar(Math.exp(-dy * 0.005))); /* arrastrar hacia abajo acerca (aumenta la escala), hacia arriba aleja */ ctl.update(); ajustaPlanos(cam.position.distanceTo(ctl.target)); pintar(); };
    dom.addEventListener('pointerdown', e => {
      const orb = (e.button === 1 && e.shiftKey) || (navModo === 'orbit' && e.button === 0), pan = navModo === 'pan' && e.button === 0, zm = navModo === 'zoom' && e.button === 0;
      if (e.button === 2 && navModo) { navModo = null; navCursor(); return; } // botón derecho: termina la orden
      if (e.button === 2) { // ratón convencional sin botón central: arrastrar con el botón derecho gira (un clic derecho sin mover abre el menú)
        let x = e.clientX, y = e.clientY, ya = false; const x0 = x, y0 = y; menuRetenido = true; // en Linux y Mac el menú contextual salta al pulsar: se retiene hasta saber si fue clic o arrastre
        const mv = (m: PointerEvent) => { if (!ya) { if (Math.hypot(m.clientX - x0, m.clientY - y0) <= 4) return; ya = true; paraAnim(); } orbitar(m.clientX - x, m.clientY - y); x = m.clientX; y = m.clientY; };
        const up = (m: PointerEvent) => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); menuRetenido = false; if (ya) navFin(); else if (m.type === 'pointerup' && menuVisto) dom.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: m.clientX, clientY: m.clientY, button: 2 })); menuVisto = false; };
        window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); return;
      }
      if (!orb && !pan && !zm) return;
      e.stopImmediatePropagation(); e.preventDefault(); paraAnim(); try { dom.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
      let x = e.clientX, y = e.clientY; const mv = (m: PointerEvent) => { const dx = m.clientX - x, dy = m.clientY - y; x = m.clientX; y = m.clientY; if (orb) orbitar(dx, dy); else if (pan) panear(dx, dy); else zoomear(dy); };
      const up = (m: PointerEvent) => { dom.removeEventListener('pointermove', mv); dom.removeEventListener('pointerup', up); dom.removeEventListener('pointercancel', up); try { dom.releasePointerCapture(m.pointerId); } catch { /* ya liberado */ } navFin(); };
      dom.addEventListener('pointermove', mv); dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    }, true);
    let menuRetenido = false, menuVisto = false;
    dom.addEventListener('contextmenu', e => { if (!menuRetenido) return; menuVisto = true; e.stopImmediatePropagation(); e.preventDefault(); }, true);
    dom.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
    dom.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }, true); // evita el desplazamiento automático del navegador con el botón central
    // Rueda: en Inventor, hacia delante aleja y hacia atrás acerca (al revés que AutoCAD); la opción «Invertir» de Inventor lo deja al revés. OrbitControls hace zoom sobre el cursor.
    let rueda = false;
    dom.addEventListener('wheel', e => { if (rueda) return; let inv = false; try { inv = localStorage.getItem('hvac.d3.zoomInv') === '1'; } catch { /* sin almacenamiento */ }
      if (inv) return; e.stopImmediatePropagation(); e.preventDefault(); rueda = true; try { dom.dispatchEvent(new WheelEvent('wheel', { deltaY: -e.deltaY, deltaX: e.deltaX, deltaMode: e.deltaMode, clientX: e.clientX, clientY: e.clientY, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, bubbles: true, cancelable: true })); } finally { rueda = false; } }, { capture: true, passive: false });
    const teclasNav = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      const m = e.key === 'F2' ? 'pan' : e.key === 'F3' ? 'zoom' : e.key === 'F4' ? 'orbit' : null;
      if (m) { e.preventDefault(); navModo = navModo === m ? null : m; navCursor(); return; }
      if (e.key === 'Escape' && navModo) { navModo = null; navCursor(); return; }
      if (e.key === 'F5') { e.preventDefault(); apiObj.anterior(); } else if (e.key === 'F6') { e.preventDefault(); apiObj.vista('iso'); }
    };
    window.addEventListener('keydown', teclasNav, true);
    const pm = new THREE.PMREMGenerator(renderer), envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.55;
    const m3 = new THREE.Matrix3();
    scene.add(new THREE.AmbientLight(0xffffff, 0.7)); const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(-1, -2, 3); scene.add(dl, dl.target); const suelo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.25 })); suelo.visible = false; suelo.receiveShadow = true; scene.add(suelo); let composer: EffectComposer | null = null, gtao: GTAOPass | null = null;
    const grupo = new THREE.Group(); scene.add(grupo); const mallas: THREE.Mesh[] = [], manijas: THREE.Mesh[] = [], nodos: THREE.Mesh[] = [], ghost = new THREE.Group(), medG = new THREE.Group(); scene.add(ghost, medG);
    let redibujaObst: (() => void) | null = null, cotasEls: { el: HTMLInputElement; pos: THREE.Vector3 }[] = [], tramosAct: Tramo3d[] = [], rejMenor: THREE.LineSegments | null = null; const flechas: THREE.Mesh[] = [], puntos: { m: THREE.Mesh; uid: string; ini: boolean; p: THREE.Vector3 }[] = [], nodoGeo = new THREE.SphereGeometry(1, 10, 8), mNodo = new THREE.MeshBasicMaterial({ color: 0x0d9488, depthTest: false }), mNodoH = new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false }), mNodoS = new THREE.MeshBasicMaterial({ color: 0x1565c0, depthTest: false }); nodoGeo.userData.c = 1; let nodoH: (typeof puntos)[number] | null = null;
    let geoCache: GeoTramo[] | null = null, trimAct: Map<string, [number, number]> | null = null;
    // Triada de ejes (escena y cámara aparte, en la esquina inferior izquierda)
    const sc2 = new THREE.Scene(); const cam2 = new THREE.PerspectiveCamera(35, 1, 0.1, 100); cam2.up.set(0, 0, 1);
    ([['X', 0xe53935, [1, 0, 0]], ['Y', 0x2e9d44, [0, 1, 0]], ['Z', 0x1e63d6, [0, 0, 1]]] as [string, number, number[]][]).forEach(([n, c, v]) => {
      const dir = new THREE.Vector3(...v); sc2.add(new THREE.ArrowHelper(dir, new THREE.Vector3(), 1, c, 0.28, 0.16));
      const s = rotulo('+' + n, '#' + c.toString(16).padStart(6, '0'), 64); s.position.copy(dir.clone().multiplyScalar(1.45)); s.scale.set(0.8, 0.8, 0.8); sc2.add(s);
    });
    const rc = new THREE.Raycaster(); let w = 1, h = 1, hd = false;
    const medir = () => { w = Math.max(50, el.clientWidth); h = Math.max(50, el.clientHeight); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); composer?.setSize(w, h); };
    let marca: THREE.Mesh | undefined; // punto que señala la pieza elegida en el árbol
    const pintar = () => {
      if (marca?.visible) marca.scale.setScalar(cam.position.distanceTo(marca.position) * 0.006);
      { const kf = Math.tan(cam.fov * Math.PI / 360) / Math.tan(20 * Math.PI / 180); // rótulos y chinchetas de tamaño constante en pantalla aunque cambie el FOV (vistas casi ortogonales)
        scene.traverse(o => { const sp = o as THREE.Sprite; if (sp.isSprite && sp.material.sizeAttenuation === false) { const s0 = (sp.userData.s0 ??= sp.scale.clone()) as THREE.Vector3; sp.scale.set(s0.x * kf, s0.y * kf, s0.z); } }); }
      if (rejMenor) { const dist = cam.position.distanceTo(ctl.target), pxmm = h / (2 * dist * Math.tan(cam.fov * Math.PI / 360)); rejMenor.visible = (pr.current.malla ?? 0) * pxmm >= 5; } // la malla fina solo se ve si las líneas quedan separadas
      { const dd = cam.position.distanceTo(ctl.target), kdd = Math.tan(cam.fov * Math.PI / 360) / Math.tan(20 * Math.PI / 180); manijas.forEach(m => m.scale.setScalar(Math.max(1, dd * kdd * 0.0065))); nodos.forEach(m => m.scale.setScalar(Math.max(1, dd * kdd * 0.0055))); const ns = pr.current.nodoSel; for (const n of puntos) { const es = !!ns && ns.uid === pr.current.seleccionado && ns.uid === n.uid && ns.inicio === n.ini; n.m.material = n === nodoH ? mNodoH : es ? mNodoS : mNodo; n.m.scale.setScalar(Math.max(1, dd * kdd * 0.0032) * (n === nodoH ? 1.9 : es ? 1.7 : 1)); } } // el punto de inserción mantiene un tamaño pequeño y constante en pantalla
      renderer.clippingPlanes = (pr.current.planos ?? []).map(q => new THREE.Plane(new THREE.Vector3(q[0], q[1], q[2]), q[3]));
      renderer.setViewport(0, 0, w, h); renderer.setScissorTest(false); renderer.clear();
      if (composer && pr.current.ao && !hd) composer.render(); else renderer.render(scene, cam); renderer.clippingPlanes = [];
      const cubeSet = cubeRef.current; if (cubeSet) { const R = new THREE.Matrix4().extractRotation(cam.matrixWorldInverse).elements; /* css = F·R·W */ const W = [1, 0, 0, 0, 0, -1, 0, -1, 0]; const r3 = [R[0], R[4], R[8], R[1], R[5], R[9], R[2], R[6], R[10]]; const o: number[] = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[i * 3 + j] += r3[i * 3 + k] * W[k * 3 + j]; for (let j = 0; j < 3; j++) o[3 + j] = -o[3 + j]; void m3; cubeSet(o); }
      const T = Math.round(Math.min(150, h * 0.34)); renderer.setViewport(6, 6, T, T); renderer.setScissor(6, 6, T, T); renderer.setScissorTest(true); renderer.clearDepth();
      cam2.position.copy(cam.position).sub(ctl.target).normalize().multiplyScalar(5.6); cam2.quaternion.copy(cam.quaternion); renderer.render(sc2, cam2); renderer.setScissorTest(false);
      for (const c of cotasEls) { const v = c.pos.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) c.el.style.display = 'none'; else { c.el.style.display = ''; c.el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`; } }
    };
    ctl.addEventListener('change', pintar);
    const rejilla = new THREE.Group(); scene.add(rejilla);
    const limpiar = (g: THREE.Group) => { while (g.children.length) { const o = g.children.pop()! as THREE.Mesh; if (!o.geometry?.userData?.c) o.geometry?.dispose?.(); } };
    const parp: { m: THREE.Material; base: number; i: number; on?: number; emi?: number }[] = []; let faseP = 0; const timerP = window.setInterval(() => { if (!parp.length) return; faseP ^= 1; for (const q of parp) { const on = ((faseP + q.i) & 1) === 0, m = q.m as THREE.MeshStandardMaterial; m.color.setHex(on ? (q.on ?? 0xe53935) : q.base); if (m.emissive) m.emissive.setHex(on ? (q.emi ?? 0x6b0f0f) : 0x000000); } pintar(); }, 550);
    const notasMk: THREE.Sprite[] = []; let hovMesh: THREE.Mesh[] = []; const hovMats = new WeakMap<THREE.Material, THREE.Material>();
    let hovT = 0; const hoverDe = (m: THREE.Material) => { let r = hovMats.get(m); if (!r) { r = m.clone(); (r as THREE.MeshStandardMaterial).emissive?.setHex(0x3b4a5a); (r as THREE.MeshBasicMaterial).color?.offsetHSL(0, 0, -0.12); hovMats.set(m, r); } return r; };
        type FDat = { a: number[]; u: number[]; L: number; gap: number; n: number; v: number; flujo: number; col: number; tam: number };
    let fRaf = 0, fPts: THREE.Points | null = null, fDat: FDat[] = [];
    const paraFlujo = () => { if (fRaf) cancelAnimationFrame(fRaf); fRaf = 0; };
    const tickFlujo = (ms: number) => {
      if (!fPts || !pr.current.flujo) { fRaf = 0; return; }
      const pos = fPts.geometry.getAttribute('position') as THREE.BufferAttribute; let k = 0;
      for (const d of fDat) for (let i = 0; i < d.n; i++) { const s = (((i * d.gap + ms * d.v / 1000) % d.L) + d.L) % d.L, f = d.flujo > 0 ? s : d.L - s; pos.setXYZ(k++, d.a[0] + d.u[0] * f, d.a[1] + d.u[1] * f, d.a[2] + d.u[2] * f); }
      pos.needsUpdate = true; pintar(); fRaf = requestAnimationFrame(tickFlujo);
    };
    const dibujar = () => {
      const P = pr.current, tr = P.tramos, et = P.etiquetas, sel = P.seleccionado, paso = P.malla ?? 1000, multi = P.seleccionados, opc = P.opac ?? 1, f = P.filtro;
      limpiar(grupo); limpiar(rejilla); parp.length = 0; aplicaFondo(scene, P.fondo, () => pintar()); mallas.length = 0; manijas.length = 0; nodos.length = 0; flechas.length = 0; puntos.length = 0; nodoH = null; notasMk.length = 0; hovMesh = []; const mats = new Map<string, THREE.Material>(), getMat = (k: string, mk: () => THREE.Material) => { let m = mats.get(k); if (!m) { m = mk(); mats.set(k, m); } return m; };
      const lineal = (P.modoVis ?? '') === 'alambrico' || P.modoVis === 'ocultas', pz = (P.piezas ?? true) && P.modoVis !== 'simbolico' ? piezas3d(tr) : null, NT = tr.length, det = P.detalle ?? 'auto', seg = lineal ? 16 : det === 'alto' || (det === 'auto' && NT <= 150) ? 32 : 12, lod = det === 'bajo' || (det === 'auto' && NT > 150), mv = P.modoVis ?? 'sombreado-aristas', pre = PRESETS[P.material ?? 'galv'], matDe = new Map<string, THREE.Material>(), bbS = new THREE.Box3();
      const huecosPor = new Map<string, HuecoGl[]>(); if (pz) for (const h of pz.huecos) for (const u of h.uids) { const l = huecosPor.get(u) ?? []; l.push({ c: h.c, dir: h.dir, ex: h.ex, ey: h.ey, w: h.w, h: h.h, circ: h.circ, o: h.c.map((x, i) => x - h.dir[i] * h.s0 * 2) as number[], s0: h.s0 }); huecosPor.set(u, l); }
      renderer.shadowMap.enabled = !!P.sombras; dl.castShadow = !!P.sombras; rejMenor = null; cotasEls.forEach(c => c.el.remove()); cotasEls = []; tramosAct = tr; geoCache = null; redibujaObst?.(); trimAct = pz?.trim ?? null;
      // Malla del plano XY (z = 0), con paso editable; cubre la red y el origen
      if (paso > 0) {
        let m = 0; for (const t of tr) for (const p of [t.p0, t.p1]) m = Math.max(m, Math.abs(p[0]), Math.abs(p[1]));
        let half = Math.ceil((m + 4 * paso) / paso) * paso; const maxN = 400; if (half / paso > maxN) half = maxN * paso;
        const menor: number[] = [], mayor: number[] = [], eje: number[] = [], seg = (dst: number[], k: number) => dst.push(-half, k, 0, half, k, 0, k, -half, 0, k, half, 0);
        for (let i = -Math.round(half / paso); i <= Math.round(half / paso); i++) seg(i === 0 ? eje : i % 10 === 0 ? mayor : menor, i * paso);
        const mk = (arr: number[], color: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color })); rejilla.add(l); return l; };
        rejMenor = mk(menor, 0xe1e6ea); mk(mayor, 0xb0bec5); mk(eje, 0x78909c);
      }
      // Colores por categoría
      const cp = (P.colorPor ?? 'ninguno') === 'ninguno' ? 'aire' : P.colorPor!, clave = (t: Tramo3d) => (cp === 'diam' ? `Ø${Math.round(tam(t))}` : cp === 'linea' ? (t.linea || '(sin línea)') : cp === 'espesor' ? `e=${t.pared} mm` : cp === 'aire' ? t.aire : cp === 'spool' ? (P.spoolDe?.get(t.uid) ?? 'Accesorio') : mag ? (mag.banda.has(t.uid) ? mag.etiquetas[mag.banda.get(t.uid)!] : 'Sin dato') : '');
      const mag = cp === 'vel' || cp === 'caudal' || cp === 'perdida' ? bandasDe(P.valores ?? new Map(), cp === 'vel' ? 'm/s' : cp === 'caudal' ? 'm³/h' : 'Pa') : null;
      const cats = mag ? [...mag.etiquetas, ...(tr.some(t => !mag.banda.has(t.uid)) ? ['Sin dato'] : [])] : cp === 'diam' || cp === 'linea' || cp === 'espesor' || cp === 'spool' ? [...new Set(tr.map(clave))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })) : [], colCat = new Map(cats.map((c, i) => [c, mag ? (mag.colores[i] ?? 0x9e9e9e) : PALETA[i % PALETA.length]]));
      setLey(cats.map(c => [c, hex(colCat.get(c)!)]));
      const pasa = (t: Tramo3d) => (!f?.linea || t.linea === f.linea) && (!f?.aire || t.aire === f.aire);
      for (const t of tr) {
        const ok = pasa(t); if (!ok && f?.modo === 'ocultar') continue;
        const a = new THREE.Vector3(...t.p0), b = new THREE.Vector3(...t.p1), v = b.clone().sub(a), L = v.length(); if (L < 1e-6) continue; const u = v.clone().normalize();
        // Base del tramo: Z = sentido, X = ancho (se arrastra de tramo a tramo al girar; en una línea nueva, horizontal o, si es vertical, a lo largo de X), Y = alto
        const vert = Math.abs(u.z) > 0.9, ejeX = new THREE.Vector3(...(t.ex ?? ejeAnchoBase(u.toArray())));
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ejeX, new THREE.Vector3().crossVectors(u, ejeX), u)), { w: dw, h: dh } = dimsT(t);
        const trm = pz?.trim.get(t.uid) ?? [0, 0], Lr = L - trm[0] - trm[1], cen = a.clone().add(u.clone().multiplyScalar(trm[0] + Lr / 2)), mid = a.clone().add(b).multiplyScalar(0.5), simb = mv === 'simbolico';
        const geo = simb ? geoSimbolo() : geoTuboUnit(t.forma, dw, dh, t.pared, seg);
        const esSel = t.uid === sel || !!multi?.has(t.uid), neutro = cp === 'ninguno' && !esSel, col = t.comp && cp === 'ninguno' ? (COLCOMP[t.comp] ?? COL.normal) : cp === 'aire' ? infoAire(t.aire).color : cp === 'ninguno' ? (P.estados?.get(t.uid) === 'azul' ? 0x9cc8f0 : pre.color) : colCat.get(clave(t)) ?? COL.normal;
        const transp = !ok || opc < 1, op = !ok ? 0.1 : opc, roja = P.avisos?.has(t.uid);
        let mat = getMat(`m|${col}|${transp}|${op}|${mv}|${neutro}|${pre.nombre}|${!!P.sombras}|${esSel}`, () => mv === 'ocultas' ? new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: transp, opacity: op, depthWrite: !transp }) : new THREE.MeshStandardMaterial({ color: col, emissive: esSel ? COL.sel : 0x000000, emissiveIntensity: esSel ? 0.16 : 0, metalness: neutro ? pre.metal : 0.2, roughness: neutro ? pre.rough : 0.6, envMapIntensity: neutro ? 1 : 0.5, side: THREE.DoubleSide, transparent: transp, opacity: op, depthWrite: !transp, visible: mv !== 'alambrico', flatShading: simb }));
        if (P.inactivos?.has(t.uid)) { mat = mat.clone(); mat.transparent = true; mat.opacity = 0.15; mat.depthWrite = false; }
        else if (P.latentes?.has(t.uid)) { mat = mat.clone(); (mat as THREE.MeshStandardMaterial).color?.setHex(0x7c3aed); if (P.latentes.get(t.uid) === 'pend' && P.parpadeo !== false) parp.push({ m: mat, base: 0x7c3aed, i: parp.length, on: 0xe9d5ff, emi: 0x8b5cf6 }); }
        else if (P.marcados?.has(t.uid)) { mat = mat.clone(); (mat as THREE.MeshStandardMaterial).color?.setHex(P.marcados.get(t.uid)!); }
        else if (P.estados?.get(t.uid) === 'rojo' && P.parpadeo !== false && !esSel && ok) { mat = mat.clone(); parp.push({ m: mat, base: (mat as THREE.MeshStandardMaterial).color.getHex(), i: parp.length }); }
        matDe.set(t.uid, mat);
        // Tramos de tubo visibles: en una penetración el ducto se corta donde empieza su brida y dentro del anillo no hay ducto
        const gaps = (t.pts ?? []).filter(p => p.cat === 'pen').map(p => { const pn = penetracion2De(t, p.e1, null, p.estanca !== false), Lp = pn?.L ?? 208, bt = pn?.brida.t ?? 6, h = Lp / 2 + 3 + bt; return [p.d - h, p.d + h] as [number, number]; }).sort((x, y) => x[0] - y[0]);
        const partes: [number, number][] = []; if (!t.pen) { let c0 = trm[0]; const c1 = L - trm[1]; for (const [g0, g1] of gaps) { if (g0 > c0) partes.push([c0, Math.min(g0, c1)]); c0 = Math.max(c0, g1); } if (c1 > c0) partes.push([c0, c1]); }
        const parte = (f: (Lr: number, cen: THREE.Vector3) => void) => { for (const [s0, s1] of partes) { const Lp = s1 - s0; if (Lp >= 1) f(Lp, a.clone().add(u.clone().multiplyScalar(s0 + Lp / 2))); } };
        if (Lr >= 1) {
          parte((Lr, cen) => {
            const hu = huecosPor.get(t.uid), matT = hu ? conHuecos(mat, hu) : mat, mesh = new THREE.Mesh(geo, matT); mesh.quaternion.copy(q); mesh.position.copy(cen); mesh.scale.set(simb ? dw / 2 : 1, simb ? dh / 2 : 1, Lr); mesh.userData.uid = t.uid; mesh.userData.mat0 = matT; mesh.castShadow = !!P.sombras && ok; mesh.receiveShadow = !!P.sombras; grupo.add(mesh); if (ok) mallas.push(mesh); bbS.expandByObject(mesh);
            if (!simb && (mv !== 'sombreado' || roja)) { const ln = new THREE.LineSegments(geoAristas(geo, lineal ? 5 : 30), getMat(`l|${roja}|${ok}`, () => new THREE.LineBasicMaterial({ color: roja ? 0xdc2626 : 0x1f2937, transparent: !ok, opacity: !ok ? 0.12 : 1 })) as THREE.LineBasicMaterial); ln.quaternion.copy(q); ln.position.copy(cen); ln.scale.set(1, 1, Lr); grupo.add(ln); }
            if (t.espiro && !simb && (!lod || esSel)) { const es = new THREE.LineSegments(geoEspiral(t.d / 2, Lr, pasoEspiral(t.d)), getMat(`esp|${ok}`, () => new THREE.LineBasicMaterial({ color: 0x374151, transparent: true, opacity: ok ? 0.8 : 0.12 })) as THREE.LineBasicMaterial); es.quaternion.copy(q); es.position.copy(cen); grupo.add(es); }
          });
          if (t.comp && !simb && (!lod || esSel)) {
            // Componente de ficha: bridas en los extremos y un símbolo según su tipo (plato del damper, disco de la válvula, fuelle de la junta…)
            const cc = COLCOMP[t.comp] ?? 0x6b7280, mc = getMat(`cmp|${cc}|${ok}`, () => new THREE.MeshStandardMaterial({ color: cc, metalness: 0.3, roughness: 0.5, transparent: !ok, opacity: ok ? 1 : 0.12, side: THREE.DoubleSide }));
            const put = (g: THREE.BufferGeometry, lp: [number, number, number], lq?: THREE.Euler) => { const m = new THREE.Mesh(g, mc); const ql = lq ? new THREE.Quaternion().setFromEuler(lq) : new THREE.Quaternion(); m.quaternion.copy(q).multiply(ql); m.position.copy(cen).add(new THREE.Vector3(...lp).applyQuaternion(q)); grupo.add(m); };
            const rad = Math.max(dw, dh) / 2, circ = t.forma === 'circ', fl = (z: number, k = 1) => put(circ ? new THREE.CylinderGeometry(rad + 22 * k, rad + 22 * k, 10, 28, 1, false) : new THREE.BoxGeometry(dw + 44 * k, dh + 44 * k, 10), [0, 0, z], circ ? new THREE.Euler(Math.PI / 2, 0, 0) : undefined);
            const bgc = bridaDeSub(t, circ ? 'brCirc1' : 'brRect1'), flr = (z: number) => { const m = new THREE.Mesh(geoBrida(bgc), mat); m.quaternion.copy(q); m.position.copy(cen).add(new THREE.Vector3(0, 0, z).applyQuaternion(q)); m.userData.uid = t.uid; m.userData.mat0 = mat; grupo.add(m); if (ok) mallas.push(m); };
            void fl;
            if (t.pen) {
              // Penetración tipo 2 (7.14.3 / 8.2): [brida del ducto · junta · brida del anillo] · anillo rectangular de esquinas redondeadas · [brida del anillo · junta · brida del ducto]
              const pn = penetracion2De(t, t.pen.e1, null, t.pen.estanca !== false), circP = t.forma === 'circ', Lp = pn?.L ?? 208, bg0 = pn?.brida, eA = pn?.e ?? 8, e1P = pn?.e1 ?? 8, rExtA = (pn?.R ?? 0) + e1P, bg = bg0 && !circP && bg0.forma === 'rect' ? { ...bg0, R: rExtA + 1 } : bg0, bt = bg?.t ?? 6, cE = pn?.cExt ?? dw + 2 * 8, dE = pn?.dExt ?? dh + 2 * 8, qt = new Set(t.pen.quita ?? []), ps = P.piezaSel?.uid === t.uid ? P.piezaSel.id : null;
              const resalta = (m: THREE.Material, id: string) => (ps === id ? getMat(`penSel|${ok}`, () => new THREE.MeshStandardMaterial({ color: COL.sel, metalness: 0.2, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x551155 })) : m);
              const pon = (id: string, g: THREE.BufferGeometry, dz: number, m: THREE.Material) => { if (qt.has(id)) return; const me = new THREE.Mesh(g, resalta(m, id)); me.quaternion.copy(q); me.position.copy(cen).add(new THREE.Vector3(0, 0, dz).applyQuaternion(q)); me.userData.uid = t.uid; me.userData.pieza = id; me.userData.mat0 = me.material; grupo.add(me); if (ok) mallas.push(me); if (ps === id) { const th = id === 'anillo' ? Lp : id.startsWith('ju') ? 3 : bt; for (const dd of [dz - th / 2, dz + th / 2]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(3.5, 10, 8), getMat('pzPt', () => new THREE.MeshBasicMaterial({ color: 0xffd400, depthTest: false }))); sp.position.copy(cen).add(u.clone().multiplyScalar(dd)); sp.renderOrder = 9; grupo.add(sp); } } };
              // cE × dE son medidas EXTERIORES del anillo: interior = exterior − 2e, radio interior = R + e1 − e
              pon('anillo', geoAnilloPen(circP, cE - 2 * eA, dE - 2 * eA, eA, Math.max(0, rExtA - eA), Lp), 0, mc);
              if (bg) { const gb = geoBrida(bg, bt), gj = geoBrida(bg, 3, false), mB = getMat(`penB|${ok}`, () => new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.3, roughness: 0.55, transparent: !ok, opacity: ok ? 1 : 0.12, side: THREE.DoubleSide })), mJ = getMat(`penJ|${ok}`, () => new THREE.MeshStandardMaterial({ color: 0x111111, transparent: !ok, opacity: ok ? 1 : 0.12 }));
                [-1, 1].forEach((sg, k) => { pon(`br${k + 1}`, gb, sg * (Lp / 2 - bt / 2), mB); pon(`ju${k + 1}`, gj, sg * (Lp / 2 + 1.5), mJ); pon(`bd${k + 1}`, gb, sg * (Lp / 2 + 3 + bt / 2), mat); }); 
                if (ok && (!lod || esSel)) [-1, 1].forEach((sg, k) => { if (!qt.has(`tor${k + 1}`) && !qt.has(`br${k + 1}`) && !qt.has(`bd${k + 1}`)) ponTornillos(grupo, bg, cen.clone().add(u.clone().multiplyScalar(sg * (Lp / 2 + 1.5))), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sg > 0 ? 0 : Math.PI)), 2 * bt + 3, { uid: t.uid, pieza: `tor${k + 1}`, sel: ps === `tor${k + 1}`, mallas }); }); }
            } else if (!t.rej) { flr(-Lr / 2 + bgc.t / 2); flr(Lr / 2 - bgc.t / 2); }
            if (t.comp === 'damper' || t.comp === 'valvula') { const ang = t.comp === 'damper' ? 0.6 : 0.35; put(circ ? new THREE.CircleGeometry(rad * 0.94, 28) : new THREE.PlaneGeometry(dw * 0.94, dh * 0.94), [0, 0, 0], new THREE.Euler(circ ? ang : ang, 0, 0)); put(new THREE.CylinderGeometry(7, 7, rad + 90, 10), [0, (rad + 90) / 2, 0]); put(new THREE.BoxGeometry(t.comp === 'valvula' ? 90 : 50, 24, 24), [0, rad + 100, 0]); }
            else if (t.comp === 'junta' || t.comp === 'juntaFlex') { const n = t.comp === 'juntaFlex' ? 5 : 3; for (let i = 0; i < n; i++) put(circ ? new THREE.CylinderGeometry(rad + 12, rad + 12, 6, 24) : new THREE.BoxGeometry(dw + 24, dh + 24, 6), [0, 0, -Lr / 2 + 18 + (i * (Lr - 36)) / Math.max(1, n - 1)], circ ? new THREE.Euler(Math.PI / 2, 0, 0) : undefined); }
            else if (t.comp === 'acoplamiento') put(circ ? new THREE.CylinderGeometry(rad + 14, rad + 14, Lr * 0.8, 28, 1, true) : new THREE.BoxGeometry(dw + 28, dh + 28, Lr * 0.8), [0, 0, 0], circ ? new THREE.Euler(Math.PI / 2, 0, 0) : undefined);
            else if (t.rej) { // rejilla de impulsión (7.8.6): marco (L+28)×(H+28)×6 en la cara exterior, cuerpo (L−20)×(H−20) y aletas cada 20 mm
              const { L: rL, H: rH, aletas: al } = t.rej, z0 = Lr / 2 - 3;
              put(new THREE.BoxGeometry(rL + 28, rH + 28, 6), [0, 0, z0]);
              if (t.rej.marco) { // marco metálico MM empotrado en el paramento: cuatro perfiles de 8 mm alrededor del hueco L×H, detrás del marco visto
                const th = 8, dp = Math.min(50, Lr), zc = z0 - dp / 2;
                put(new THREE.BoxGeometry(rL + 2 * th, th, dp), [0, rH / 2 + th / 2, zc]); put(new THREE.BoxGeometry(rL + 2 * th, th, dp), [0, -rH / 2 - th / 2, zc]);
                put(new THREE.BoxGeometry(th, rH, dp), [rL / 2 + th / 2, 0, zc]); put(new THREE.BoxGeometry(th, rH, dp), [-rL / 2 - th / 2, 0, zc]);
              }
              put(new THREE.BoxGeometry(rL - 20, rH - 20, Math.max(2, Lr - 8)), [0, 0, -3]);
              const nb = Math.max(1, Math.floor(((al === 'H' ? rH : rL) - 20) / 20));
              for (let i = 0; i < nb; i++) { const o = (i - (nb - 1) / 2) * 20; put(al === 'H' ? new THREE.BoxGeometry(rL - 20, 2, 10) : new THREE.BoxGeometry(2, rH - 20, 10), al === 'H' ? [0, o, z0 + 6] : [o, 0, z0 + 6]); }
            }
            else if (t.comp === 'tapon') put(circ ? new THREE.CircleGeometry(rad + 10, 28) : new THREE.PlaneGeometry(dw + 20, dh + 20), [0, 0, Lr / 2 + 1]);
          }
          if (!simb && (t.brIni || t.brFin || t.pts?.length || P.uniones?.has(t.uid)) && (!lod || esSel)) {
            // Bridas en los extremos y penetraciones / tapas / sondas a su distancia del inicio
            const circ = t.forma === 'circ', rad = Math.max(dw, dh) / 2, mk = (col2: number, op2 = 1) => getMat(`pf|${col2}|${op2}|${ok}`, () => new THREE.MeshStandardMaterial({ color: col2, metalness: 0.3, roughness: 0.55, transparent: !ok || op2 < 1, opacity: ok ? op2 : 0.12, side: THREE.DoubleSide, depthWrite: op2 >= 1 }));
            const at = (d: number, lp: [number, number, number], g: THREE.BufferGeometry, m: THREE.Material, eu?: THREE.Euler) => { const me = new THREE.Mesh(g, m); me.quaternion.copy(q); if (eu) me.quaternion.multiply(new THREE.Quaternion().setFromEuler(eu)); me.position.copy(a).add(u.clone().multiplyScalar(d)).add(new THREE.Vector3(...lp).applyQuaternion(q)); grupo.add(me); };
            // Bridas reales (taladros, esquinas redondeadas, color del ducto), seleccionables como su tramo, en los extremos visibles del tubo (descontando codos y transiciones).
            // En una unión bridada, el tramo que continúa lleva la contrabrida en su inicio y, entre las dos caras, la junta de 3 mm en otro color.
            const JG = 1.5, un = P.uniones?.get(t.uid), ini = t.brIni ? bridaDeSub(t, t.brIni) : un ? un.caraB : null, fin = t.brFin ? bridaDeSub(t, t.brFin) : null;
            /** Las bridas estancas se dibujan con el borde exterior a ras del ducto (los datos técnicos de la brida no cambian). */
            const alBorde = (b0: BridaGeo): BridaGeo => { if (!b0.estanca) return b0; if (b0.forma === 'circ') { const De = t.d; return { ...b0, De, Di: Math.min(b0.Di ?? De - 40, De - 40), Db: De - 20 }; } const D = t.a, E = t.h; return { ...b0, D, E, B: Math.min(b0.B ?? D - 40, D - 40), C: Math.min(b0.C ?? E - 40, E - 40), M: D - 20, N: E - 20 }; };
            const pqT = new Set(t.pzQuita ?? []), psT = P.piezaSel?.uid === t.uid ? P.piezaSel.id : null;
            const mSelT = getMat('pzSel', () => new THREE.MeshStandardMaterial({ color: COL.sel, metalness: 0.2, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x551155 }));
            const ponBr = (bg0: BridaGeo, d: number, g0?: THREE.BufferGeometry, m0: THREE.Material = mat, grosor?: number, id?: string) => { if (id && pqT.has(id)) return; const m = id && psT === id ? mSelT : m0, bg = alBorde(bg0), g = g0 ?? geoBrida(bg, grosor); const me = new THREE.Mesh(g, m); me.quaternion.copy(q); me.position.copy(a).add(u.clone().multiplyScalar(d)); me.userData.uid = t.uid; if (id) me.userData.pieza = id; me.userData.mat0 = m; grupo.add(me); if (ok) mallas.push(me); if (id && psT === id) { const th = id === 'junta' ? 2 * JG : bg0.t; for (const dd of [d - th / 2, d + th / 2]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(3.5, 10, 8), getMat('pzPt', () => new THREE.MeshBasicMaterial({ color: 0xffd400, depthTest: false }))); sp.position.copy(a).add(u.clone().multiplyScalar(dd)); sp.renderOrder = 9; grupo.add(sp); } } };
            if (ini) ponBr(ini, trm[0] + ini.t / 2 + JG, undefined, mat, undefined, 'brIni');
            if (fin) ponBr(fin, L - trm[1] - fin.t / 2 - JG, undefined, mat, undefined, 'brFin');
            if (un && !t.brIni && trm[0] < 1e-6 && (pz?.trim.get(un.a)?.[1] ?? 0) < 1e-6) ponBr(un.caraA, 0, geoBrida(alBorde(un.caraA), 2 * JG), mk(0x111111), undefined, 'junta');
            if (un && !pqT.has('tor') && (!lod || esSel)) ponTornillos(grupo, alBorde(un.caraB), a.clone().add(u.clone().multiplyScalar((un.caraB.t - un.caraA.t) / 2)), q, un.caraA.t + un.caraB.t + 2 * JG, { uid: t.uid, pieza: 'tor', sel: psT === 'tor', mallas });
            for (const p of t.pts ?? []) {
              if (p.cat === 'pen') {
                // Penetración tipo 2 (7.14.3 y 8.2): anillo estanco (rectangular con esquinas redondeadas) con una brida estanca real en cada extremo y,
                // pegada a ella, la brida del ducto (con su junta). El ducto se corta ahí y dentro del anillo no hay ducto; la estructura que atraviesa no se dibuja.
                const pn = penetracion2De(t, p.e1, null, p.estanca !== false), e1p = pn?.e1 ?? 8, Lp = pn?.L ?? 208, cE = pn?.cExt ?? dw + 2 * e1p, dE = pn?.dExt ?? dh + 2 * e1p, eA = pn?.e ?? e1p, bg0 = pn?.brida;
                const pon = (g: THREE.BufferGeometry, d: number, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.quaternion.copy(q); me.position.copy(a).add(u.clone().multiplyScalar(d)); me.userData.uid = t.uid; me.userData.mat0 = m; grupo.add(me); if (ok) mallas.push(me); };
                const mAnillo = mk(0x92400e);
                // cE × dE son las medidas EXTERIORES del anillo (ducto + 2·e1): su interior es cE − 2e; el radio exterior de las esquinas es R + e1 (R = radio interior del ducto)
                const rExtA = (pn?.R ?? 0) + e1p, rIntA = Math.max(0, rExtA - eA);
                pon(geoAnilloPen(circ, cE - 2 * eA, dE - 2 * eA, eA, rIntA, Lp), p.d, mAnillo);
                if (bg0) {
                  const bg = !circ && bg0.forma === 'rect' ? { ...bg0, R: rExtA + 1 } : bg0, bt = bg.t;
                  const mB = mk(0x1e3a8a), gb = geoBrida(bg, bt), gj = geoBrida(bg, 3, false), mJ = mk(p.junta === 'fibra' ? 0xf5f5f4 : 0x111111);
                  for (const sg of [-1, 1]) { pon(gb, p.d + sg * (Lp / 2 - bt / 2), mB); pon(gj, p.d + sg * (Lp / 2 + 1.5), mJ); pon(gb, p.d + sg * (Lp / 2 + 3 + bt / 2), mat); }
                  if (!lod || esSel) for (const sg of [-1, 1]) ponTornillos(grupo, bg, a.clone().add(u.clone().multiplyScalar(p.d + sg * (Lp / 2 + 1.5))), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sg > 0 ? 0 : Math.PI)), 2 * bt + 3);
                }
              }
              else if (p.cat === 'tapa') at(p.d, [0, dh / 2 + 16, 0], new THREE.BoxGeometry(Math.min(260, dw * 0.8 + 80), 32, 160), mk(0x2563eb));
              else at(p.d, [0, dh / 2 + 75, 0], new THREE.CylinderGeometry(7, 7, 150, 10), mk(0x16a34a));
            }
          }
          if (P.aislante && t.ais && mv !== 'alambrico' && !simb && ok) parte((Lr, cen) => { const aisE = t.ais ?? 0, ais = new THREE.Mesh(geoTuboUnit(t.forma, dw + 2 * aisE, dh + 2 * aisE, aisE, seg), getMat(`aisl`, () => new THREE.MeshStandardMaterial({ color: 0xf4d35e, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 }))); ais.quaternion.copy(q); ais.position.copy(cen); ais.scale.set(1, 1, Lr); grupo.add(ais); });
        }
        if (P.filtroSel === 'nodos' && ok) for (const [pp, k] of [[t.p0, 0], [t.p1, 1]] as [number[], number][]) { if (k === 0 && (t.cont || t.padre)) continue; const nd = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), getMat('nodo', () => new THREE.MeshBasicMaterial({ color: 0x0d9488, depthTest: false }))); nd.position.set(pp[0], pp[1], pp[2]); nd.renderOrder = 8; nd.userData.uid = t.uid; grupo.add(nd); nodos.push(nd); }
        if (!ok) continue;
        const sz = tam(t), exv = t.ex ?? ejeAnchoBase(t.v), semi = (t.forma === 'circ' ? t.d : Math.abs(exv[2]) > 0.7 ? t.a : t.h) / 2, semiA = (t.forma === 'circ' ? t.d : Math.abs(exv[0]) > 0.7 ? t.a : t.h) / 2;
        // Flecha del sentido del aire, junto al conducto, del color de su clase
        const ai = infoAire(t.aire), wv = u.clone().multiplyScalar(t.flujo), La = Math.min(L * 0.9, Math.max(300, Math.min(900, L * 0.3))) * 0.5, rs = Math.min(28, Math.max(8, sz * 0.035)) * 0.5, hl = Math.min(La * 0.4, rs * 6);
        const off = vert ? new THREE.Vector3(1, 0, 0).multiplyScalar(semiA + rs * 4) : new THREE.Vector3(0, 0, semi + rs * 4);
        const amat = new THREE.MeshBasicMaterial({ color: P.flechasMal?.has(t.uid) ? 0xdc2626 : ai.color }), ini = mid.clone().add(off).sub(wv.clone().multiplyScalar(La / 2)), q2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), wv);
        const eje = new THREE.Mesh(new THREE.CylinderGeometry(rs, rs, La - hl, 12), amat); eje.quaternion.copy(q2); eje.position.copy(ini.clone().add(wv.clone().multiplyScalar((La - hl) / 2))); eje.userData.flecha = t.uid; grupo.add(eje); flechas.push(eje);
        const pta = new THREE.Mesh(new THREE.ConeGeometry(rs * 2.6, hl, 16), amat); pta.quaternion.copy(q2); pta.position.copy(ini.clone().add(wv.clone().multiplyScalar(La - hl / 2))); pta.userData.flecha = t.uid; grupo.add(pta); flechas.push(pta);
        const zona = new THREE.Mesh(new THREE.CylinderGeometry(rs * 3, rs * 3, La, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); zona.quaternion.copy(q2); zona.position.copy(ini.clone().add(wv.clone().multiplyScalar(La / 2))); zona.userData.flecha = t.uid; grupo.add(zona); flechas.push(zona); // zona de clic ampliada
        const e = et.get(t.uid); if (e && (!lod || esSel)) { const sp = etiquetaTexto(e); sp.position.copy(mid).add(off).add(new THREE.Vector3(0, 0, vert ? 0 : rs * 2 + 40)).add(vert ? new THREE.Vector3(rs * 3 + 30, 0, 0) : new THREE.Vector3()); grupo.add(sp); }
        // Cota editable: línea de cota paralela al tramo, con marcas en los extremos, y casilla con la longitud
        if (P.cotas && (!lod || esSel)) {
          const od = vert ? new THREE.Vector3(-(semiA + 160), 0, 0) : new THREE.Vector3(0, 0, -(semi + 160)), c0 = a.clone().add(od), c1 = b.clone().add(od), tk = vert ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 0, 60), tk2 = vert ? new THREE.Vector3(60, 0, 0) : tk;
          const pts = [c0, c1, c0.clone().sub(tk2), c0.clone().add(tk2), c1.clone().sub(tk2), c1.clone().add(tk2), a, c0, b, c1]; const g = new THREE.BufferGeometry().setFromPoints(pts);
          grupo.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1565c0 })));
          const inp = document.createElement('input'); inp.value = String(Math.round(t.long)); inp.title = 'Longitud (mm). Edítala aquí y pulsa Intro'; inp.dataset.testid = `cota-${t.uid}`; inp.setAttribute('data-testid', `cota-${t.uid}`);
          Object.assign(inp.style, { position: 'absolute', left: '0', top: '0', width: '58px', fontSize: '11px', padding: '0 2px', textAlign: 'center', border: '1px solid #1565c0', borderRadius: '3px', background: '#fff', color: '#000', pointerEvents: 'auto' });
          const conf = () => { const n = Number(inp.value.replace(',', '.')); if (Number.isFinite(n) && n > 0 && Math.round(n) !== Math.round(t.long)) { pr.current.onLong?.(t.uid, n); window.setTimeout(() => { if (inp.isConnected) inp.value = String(Math.round(t.long)); }, 50); } else inp.value = String(Math.round(t.long)); };
          inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') inp.blur(); else if (ev.key === 'Escape') { inp.value = String(Math.round(t.long)); inp.blur(); } }); inp.addEventListener('blur', conf); inp.addEventListener('pointerdown', ev => ev.stopPropagation());
          ov.current?.appendChild(inp); cotasEls.push({ el: inp, pos: c0.clone().add(c1).multiplyScalar(0.5) });
        }
      }
      // Nodos imantados: centro del inicio de cada línea principal y del final de cada tramo (el inicio de un tramo es el final de su origen)
      { const vistos = new Set<string>(); for (const t of tr) { if (!pasa(t)) continue; const pts: [number[], boolean][] = [[t.p1, false]]; if (!t.cont && !t.padre) pts.push([t.p0, true]);
        for (const [pp, ini] of pts) { const k = pp.map(Math.round).join(','); if (vistos.has(k)) continue; vistos.add(k); const m = new THREE.Mesh(nodoGeo, mNodo); m.position.set(pp[0], pp[1], pp[2]); m.renderOrder = 7; grupo.add(m); puntos.push({ m, uid: t.uid, ini, p: new THREE.Vector3(pp[0], pp[1], pp[2]) }); } } }
      // Codos (cambios de dirección) y reducciones (cambios de sección); se seleccionan como el tramo de salida
      if (pz) {
        const pieza = (g: THREE.BufferGeometry, uid: string, pos?: THREE.Vector3, q?: THREE.Quaternion) => {
          const mt = matDe.get(uid); if (!mt) return; const m = new THREE.Mesh(g, mt); if (pos) m.position.copy(pos); if (q) m.quaternion.copy(q); m.userData.uid = uid; m.userData.mat0 = mt; m.castShadow = !!P.sombras; m.receiveShadow = !!P.sombras; grupo.add(m); mallas.push(m); bbS.expandByObject(m);
          const roja = P.avisos?.has(uid); if (mv !== 'sombreado' && mv !== 'simbolico') { const ln = new THREE.LineSegments(geoAristas(g, lineal ? 5 : 30), getMat(`l|${roja}|true`, () => new THREE.LineBasicMaterial({ color: roja ? 0xdc2626 : 0x1f2937 })) as THREE.LineBasicMaterial); if (pos) ln.position.copy(pos); if (q) ln.quaternion.copy(q); grupo.add(ln); }
        };
        if (mv !== 'simbolico') {
          for (const c of pz.codos) {
            pieza(geoCodo(c, seg), c.uid);
            // álabes (deflectores) del codo rectangular según la tabla 1E-1
            const al = alabesDe(c); if (al.radios.length) for (const r of al.radios) { const g = geoAlabe(c, r, al.H, seg), m = new THREE.Mesh(g, getMat('alabe', () => new THREE.MeshStandardMaterial({ color: 0x64748b, side: THREE.DoubleSide, metalness: 0.3, roughness: 0.6 }))); m.userData.uid = c.uid; grupo.add(m); }
          }
          for (const dv of pz.derivs) pieza(geoDeriv(dv), dv.uid);
          for (const pa of pz.pantalones) pieza(geoPantalon(pa), pa.uid);
          for (const r of pz.reductores) { const uB = new THREE.Vector3(r.p1[0] - r.p0[0], r.p1[1] - r.p0[1], r.p1[2] - r.p0[2]).normalize(), eX = new THREE.Vector3(...r.ex); pieza(geoReductor(r, seg), r.uid, new THREE.Vector3(...r.p0), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(eX, new THREE.Vector3().crossVectors(uB, eX), uB))); }
        }
      }
      // Flujo de aire: partículas que recorren cada tramo en el sentido del aire (sin test de profundidad, para verlas dentro del conducto)
      fDat = []; fPts = null; if (!P.flujo) paraFlujo();
      if (P.flujo) {
        for (const t of tr) { if (!pasa(t) || t.long < 100) continue; const L = Math.hypot(t.p1[0] - t.p0[0], t.p1[1] - t.p0[1], t.p1[2] - t.p0[2]), gap = Math.max(250, Math.min(600, tam(t) * 1.2)), n = Math.max(1, Math.floor(L / gap)), v = Math.max(200, Math.min(3000, (P.velocidades?.get(t.uid) ?? 2.5) * 200)); fDat.push({ a: t.p0, u: [(t.p1[0] - t.p0[0]) / L, (t.p1[1] - t.p0[1]) / L, (t.p1[2] - t.p0[2]) / L], L, gap: L / n, n, v, flujo: t.flujo, col: infoAire(t.aire).color, tam: tam(t) }); }
        const N = fDat.reduce((a, d) => a + d.n, 0);
        if (N) { const g = new THREE.BufferGeometry(), col = new Float32Array(N * 3); let k = 0; for (const d of fDat) { const c = new THREE.Color(d.col); for (let i = 0; i < d.n; i++, k++) col.set([c.r, c.g, c.b], k * 3); }
          g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          const tm = fDat.reduce((a, d) => a + d.tam, 0) / fDat.length; fPts = new THREE.Points(g, new THREE.PointsMaterial({ size: Math.max(24, Math.min(90, tm * 0.3)), vertexColors: true, sizeAttenuation: true, depthTest: false, transparent: true, opacity: 0.95 })); fPts.renderOrder = 9; fPts.frustumCulled = false; grupo.add(fPts);
          if (!fRaf) fRaf = requestAnimationFrame(tickFlujo); }
        else paraFlujo();
      }
      // Sombras: suelo receptor justo bajo la red y luz direccional que la abarca
      suelo.visible = !!P.sombras && !bbS.isEmpty();
      if (suelo.visible) {
        const c = bbS.getCenter(new THREE.Vector3()), R = Math.max(500, bbS.getSize(new THREE.Vector3()).length() * 0.6); suelo.position.set(c.x, c.y, bbS.min.z - 20); suelo.scale.set(R * 3, R * 3, 1);
        dl.position.copy(c).add(new THREE.Vector3(-0.4, -0.7, 1.2).normalize().multiplyScalar(R * 3)); dl.target.position.copy(c); dl.shadow.mapSize.set(2048, 2048); const sc = dl.shadow.camera; sc.left = -R * 1.3; sc.right = R * 1.3; sc.top = R * 1.3; sc.bottom = -R * 1.3; sc.near = 1; sc.far = R * 8; sc.updateProjectionMatrix(); dl.shadow.bias = -0.0005;
      } else { dl.position.set(-1, -2, 3); dl.target.position.set(0, 0, 0); }
      // Oclusión ambiental (GTAO) opcional
      if (P.ao && !composer) { composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam)); gtao = new GTAOPass(scene, cam, w, h); gtao.output = GTAOPass.OUTPUT.Default; composer.addPass(gtao); composer.addPass(new OutputPass()); composer.setSize(w, h); }
      if (gtao) gtao.enabled = !!P.ao;
      // Notas de revisión: globos numerados de tamaño constante (ámbar = abierta, verde = resuelta)
      for (const n of P.notas ?? []) {
        const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, col = n.estado === 'resuelta' ? '#16a34a' : '#f59e0b';
        g.fillStyle = col; g.strokeStyle = '#1f2937'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 62); g.lineTo(22, 46); g.arc(32, 28, 24, Math.PI * 0.72, Math.PI * 0.28, false); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n.n), 32, 29);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false })); sp.scale.set(0.045, 0.045, 1); sp.center.set(0.5, 0); sp.position.set(...n.p); sp.renderOrder = 12; sp.userData.nota = n.id; grupo.add(sp); notasMk.push(sp);
      }
      // Manija de extremo (arrastrar para alargar o acortar) del tramo seleccionado
      const ts = tr.find(t => t.uid === sel);
      if (ts && P.modo !== 'medir' && pasa(ts)) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false })); m.position.set(...ts.p1); m.renderOrder = 10; m.userData.manija = ts.uid; grupo.add(m); manijas.push(m); }
      for (const e of P.etiquetasSpool ?? []) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#1f3a8a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(4, 8, 120, 48, 10); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.txt, 64, 33);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false })); sp.scale.set(0.075, 0.0375, 1); sp.position.set(...e.p); sp.renderOrder = 11; sp.userData.spool = e.txt; grupo.add(sp); }
      if (P.referencia && P.referencia.length >= 3) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.referencia, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x78909c, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8 })); pts.userData.referencia = true; pts.raycast = () => {}; grupo.add(pts); }
      // Vista explosionada: cada spool se separa del centro de la red en proporción a la distancia de su centro
      if ((P.explosion ?? 0) > 0 && P.spoolDe && tr.length) {
        const cen = new Map<string, { s: THREE.Vector3; n: number }>(), tot = new THREE.Vector3();
        for (const t of tr) { const k = P.spoolDe.get(t.uid) ?? P.spoolDe.get(t.uid.split('#')[0]); if (!k) continue; const m = new THREE.Vector3((t.p0[0] + t.p1[0]) / 2, (t.p0[1] + t.p1[1]) / 2, (t.p0[2] + t.p1[2]) / 2), c = cen.get(k) ?? { s: new THREE.Vector3(), n: 0 }; c.s.add(m); c.n++; cen.set(k, c); tot.add(m); }
        const n = [...cen.values()].reduce((a, c) => a + c.n, 0); if (n) { tot.divideScalar(n); const off = new Map<string, THREE.Vector3>(); const eje = P.explosionEje ?? 'radial', gp: number[] = []; cen.forEach((c, k) => { const o = c.s.clone().divideScalar(c.n).sub(tot).multiplyScalar(P.explosion!); if (eje !== 'radial') { const keep = eje === 'X' ? 0 : eje === 'Y' ? 1 : 2; const q = [0, 0, 0]; q[keep] = [o.x, o.y, o.z][keep]; o.set(q[0], q[1], q[2]); } off.set(k, o); if (P.explosionGuias) { const a = c.s.clone().divideScalar(c.n); gp.push(a.x, a.y, a.z, a.x + o.x, a.y + o.y, a.z + o.z); } });
          if (gp.length) { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); const ln = new THREE.LineSegments(gg, new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 60, gapSize: 40, depthTest: false, transparent: true })); ln.computeLineDistances(); ln.renderOrder = 9; grupo.add(ln); }
          for (const o of [...grupo.children]) { const u = o.userData?.uid as string | undefined, ks = o.userData?.spool as string | undefined; if (!u && !ks) continue; const k = ks ?? P.spoolDe.get(u!) ?? P.spoolDe.get(u!.split('#')[0]), v = k ? off.get(k) : undefined; if (v) o.position.add(v); } }
      }
      pintar();
    };
    const dirV = (dir: THREE.Vector3, rad = 0) => { void rad; return dir; };
    const calc = (bb: THREE.Box3, dir: THREE.Vector3) => {
      if (bb.isEmpty()) bb.set(new THREE.Vector3(-500, -500, -500), new THREE.Vector3(1500, 500, 500));
      const c = bb.getCenter(new THREE.Vector3()), r = Math.max(400, bb.getSize(new THREE.Vector3()).length() / 2), d = r / Math.sin((cam.fov * Math.PI / 180) / 2) * 0.9; return { c, d, dir: dir.clone().normalize() };
    };
    const ajustaPlanos = (d: number) => { cam.near = d / 500; cam.far = d * 50; cam.updateProjectionMatrix(); };
    const encuadrar = (bb: THREE.Box3, dir: THREE.Vector3) => { cam.up.set(0, 0, 1); const { c, d, dir: dn } = calc(bb, dir); ctl.target.copy(c); cam.position.copy(c).add(dn.multiplyScalar(d)); ajustaPlanos(d); ctl.update(); pintar(); };
    // ── Animación de cámara e historial de vistas (Anterior / Siguiente) ──
    let anim = 0; const hv: { p: THREE.Vector3; t: THREE.Vector3 }[] = []; let hi = -1, enAnim = false;
    const guardaVista = () => { const p = cam.position.clone(), t = ctl.target.clone(), u = hv[hi]; if (u && u.p.distanceTo(p) < 1e-3 && u.t.distanceTo(t) < 1e-3) return; hv.length = hi + 1; hv.push({ p, t }); if (hv.length > 60) hv.shift(); hi = hv.length - 1; };
    const paraAnim = () => { if (anim) { cancelAnimationFrame(anim); anim = 0; } enAnim = false; };
    const mover = (t1: THREE.Vector3, p1: THREE.Vector3, guardar = true, ms = 380) => {
      cam.up.set(0, 0, 1); paraAnim(); /* las vistas predefinidas vuelven a dejar la pieza derecha (Z arriba) */ enAnim = true; const t0 = performance.now(), tA = ctl.target.clone(), offA = cam.position.clone().sub(tA), dA = offA.length(), off1 = p1.clone().sub(t1), d1 = off1.length(), vA = offA.clone().normalize(), v1 = off1.clone().normalize();
      const qq = new THREE.Quaternion().setFromUnitVectors(vA, v1), id = new THREE.Quaternion();
      const paso = () => { const k = Math.min(1, (performance.now() - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, q = new THREE.Quaternion().slerpQuaternions(id, qq, e), tg = tA.clone().lerp(t1, e);
        ctl.target.copy(tg); cam.position.copy(tg).add(vA.clone().applyQuaternion(q).multiplyScalar(dA + (d1 - dA) * e)); ajustaPlanos(Math.max(1, dA + (d1 - dA) * e)); ctl.update(); pintar(); if (k < 1) anim = requestAnimationFrame(paso); else { anim = 0; enAnim = false; if (guardar) guardaVista(); } };
      paso();
    };
    ctl.addEventListener('end', () => { if (!enAnim) guardaVista(); });
    /** Vistas normalizadas (planta, alzado, perfil): proyección casi ortogonal (FOV 3°), sin la deformación de perspectiva; el resto de vistas, perspectiva (FOV 40°). La imagen no salta: se compensa la distancia. */
    const ponFov = (dir: THREE.Vector3) => { const n = dir.clone().normalize(), axial = [n.x, n.y, n.z].filter(c => Math.abs(c) > 0.02).length <= 1, f = axial ? 3 : 40; if (Math.abs(cam.fov - f) < 1e-6) return; const k = Math.tan(cam.fov * Math.PI / 360) / Math.tan(f * Math.PI / 360); const v = cam.position.clone().sub(ctl.target).multiplyScalar(k); cam.fov = f; cam.updateProjectionMatrix(); cam.position.copy(ctl.target).add(v); };
    const irA = (dir: THREE.Vector3) => { ponFov(dir); const d = cam.position.distanceTo(ctl.target); mover(ctl.target.clone(), ctl.target.clone().add(dir.clone().normalize().multiplyScalar(d))); };
    const bbTodo = () => { const bb = new THREE.Box3(); mallas.forEach(m => bb.expandByObject(m)); return bb; };
    const fit = () => { const dir = cam.position.clone().sub(ctl.target).normalize(); if (!isFinite(dir.x) || dir.lengthSq() < 0.1) dir.set(-0.5, -0.7, 0.5).normalize(); encuadrar(bbTodo(), dir); guardaVista(); };
    let normalAlt = false, sp = [0, 0, 0, 0, 0, 0], spSens = 1, spAnim = 0;
    // ── Animación continua: órbita y recorrido (con grabación de vídeo opcional) ──
    let animC = 0, rec: MediaRecorder | null = null, trozos: BlobPart[] = [];
    const pararAnima = () => { if (animC) { cancelAnimationFrame(animC); animC = 0; } ctl.enabled = true; if (rec && rec.state !== 'inactive') rec.stop(); else pr.current.onAnimaFin?.(null); };
    const anima = (modo: 'orbita' | 'recorrido' | null, grabar?: boolean) => {
      if (animC) { cancelAnimationFrame(animC); animC = 0; if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } rec = null; } paraAnim(); ctl.enabled = true; if (!modo) { pr.current.onAnimaFin?.(null); return; }
      if (grabar && typeof MediaRecorder !== 'undefined') { try { const r = new MediaRecorder(renderer.domElement.captureStream(30), { mimeType: 'video/webm' }); trozos = []; r.ondataavailable = ev => { if (ev.data.size) trozos.push(ev.data); }; r.onstop = () => { rec = null; pr.current.onAnimaFin?.(new Blob(trozos, { type: 'video/webm' })); }; r.start(); rec = r; } catch { rec = null; } }
      ctl.enabled = false; const t0 = performance.now(), off0 = cam.position.clone().sub(ctl.target), tg0 = ctl.target.clone();
      // trayecto del recorrido: desde el tramo seleccionado (o el primero) siguiendo continuaciones y, si no hay, el primer ramal
      let ruta: THREE.Vector3[] = [], long = 0;
      if (modo === 'recorrido') {
        let t = tramosAct.find(x => x.uid === pr.current.seleccionado) ?? tramosAct[0], n = 0; while (t && n++ < 500) { if (!ruta.length) ruta.push(new THREE.Vector3(...t.p0)); ruta.push(new THREE.Vector3(...t.p1)); const hijos = tramosAct.filter(x => (x.cont || x.padre) === t!.uid); t = hijos.find(x => x.cont === t!.uid) ?? hijos[0]; }
        if (ruta.length < 2) ruta = [new THREE.Vector3(), new THREE.Vector3(1000, 0, 0)]; for (let i = 1; i < ruta.length; i++) long += ruta[i].distanceTo(ruta[i - 1]);
      }
      const dur = modo === 'orbita' ? 12000 : Math.max(6000, long / 1.2), dz = Math.max(400, tam(tramosAct[0] ?? ({ d: 300, a: 300, h: 300 } as Tramo3d)) * 3);
      const en = (sv: number) => { let acc = 0; for (let i = 1; i < ruta.length; i++) { const l = ruta[i].distanceTo(ruta[i - 1]); if (sv <= acc + l || i === ruta.length - 1) { const k = Math.min(1, Math.max(0, (sv - acc) / (l || 1))); return { p: ruta[i - 1].clone().lerp(ruta[i], k), u: ruta[i].clone().sub(ruta[i - 1]).normalize() }; } acc += l; } return { p: ruta[0].clone(), u: new THREE.Vector3(1, 0, 0) }; };
      const paso = () => { const k = Math.min(1, (performance.now() - t0) / dur);
        if (modo === 'orbita') { cam.position.copy(tg0).add(off0.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), k * Math.PI * 2)); ctl.target.copy(tg0); }
        else { const a = en(k * long), b = en(Math.min(long, k * long + dz * 1.5)); cam.position.copy(a.p).sub(a.u.clone().multiplyScalar(dz)).add(new THREE.Vector3(0, 0, dz * 0.6)); ctl.target.copy(b.p); ajustaPlanos(dz * 4); }
        cam.lookAt(ctl.target); pintar(); if (k < 1) animC = requestAnimationFrame(paso); else { animC = 0; ctl.enabled = true; ctl.target.copy(tg0); cam.position.copy(tg0).add(off0); ctl.update(); if (rec && rec.state !== 'inactive') rec.stop(); else pr.current.onAnimaFin?.(null); } };
      paso();
    };
    void pararAnima;
    // Manipulador de movimiento (TransformControls) en el origen de la línea principal seleccionada
    let tc: TransformControls | null = null; const pivot = new THREE.Object3D(); scene.add(pivot);
    const setGizmo = (g: Props3d['gizmo']) => {
      if (tc) { tc.detach(); scene.remove(tc.getHelper()); tc.dispose(); tc = null; }
      if (!g) { pintar(); return; }
      pivot.position.set(...g.p); const t = new TransformControls(cam, renderer.domElement); tc = t; t.setMode('translate'); t.setSize(0.8); t.setTranslationSnap(25); t.attach(pivot); scene.add(t.getHelper());
      t.addEventListener('dragging-changed', ev => { ctl.enabled = !(ev as unknown as { value: boolean }).value; }); t.addEventListener('change', pintar);
      t.addEventListener('mouseUp', () => { const q = pivot.position, p: [number, number, number] = [Math.round(q.x / 25) * 25, Math.round(q.y / 25) * 25, Math.round(q.z / 25) * 25]; pivot.position.set(...p); pr.current.onMoverRaiz?.(g.uid, p); });
      pintar();
    };
    st.current = { fit, dibujar, irA: d => irA(new THREE.Vector3(...d)), girarZ: g => { const r = cam.position.clone().sub(ctl.target), a = g * Math.PI / 180, c = Math.cos(a), si = Math.sin(a); mover(ctl.target.clone(), ctl.target.clone().add(new THREE.Vector3(r.x * c - r.y * si, r.x * si + r.y * c, r.z))); }, setGizmo, previa: () => {}, quitaPrevia: () => {} };
    const apiObj: Api3d = { previaRutas: () => {}, sondea: () => null, sondeaPlano: () => null, fantasma: () => {}, marcaPieza: () => {}, previaSegs: () => {},
      getCam: () => ({ p: cam.position.toArray() as [number, number, number], t: ctl.target.toArray() as [number, number, number] }),
      setCam: v => mover(new THREE.Vector3(...v.t), new THREE.Vector3(...v.p), true),
      vista: v => { const dir = v === 'planta' ? new THREE.Vector3(0, -0.001, 1) : v === 'alzado' ? new THREE.Vector3(0, -1, 0) : v === 'perfil' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-1, -1, 0.75), { c, d, dir: dn } = (ponFov(dir), calc(bbTodo(), dir)); mover(c, c.clone().add(dn.multiplyScalar(d))); },
      zoomVentana: (x0, y0, x1, y1) => {
        const r = renderer.domElement.getBoundingClientRect(), cx = ((x0 + x1) / 2 - r.left) / r.width * 2 - 1, cy = -(((y0 + y1) / 2 - r.top) / r.height * 2 - 1), ratio = Math.max(Math.abs(x1 - x0) / r.width, Math.abs(y1 - y0) / r.height, 0.02);
        const dv = ctl.target.clone().sub(cam.position).normalize(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(cx, cy), cam); const hit = new THREE.Vector3();
        if (!ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(dv, ctl.target), hit)) return;
        mover(hit, hit.clone().sub(dv.multiplyScalar(cam.position.distanceTo(ctl.target) * ratio)));
      },
      zoomSel: () => { const bb = new THREE.Box3(), S = pr.current.seleccionados, u = pr.current.seleccionado; mallas.forEach(m => { if (m.userData.uid === u || S?.has(m.userData.uid)) bb.expandByObject(m); }); const dir = cam.position.clone().sub(ctl.target).normalize(); if (bb.isEmpty()) return fit(); const { c, d, dir: dn } = calc(bb, dir); mover(c, c.clone().add(dn.multiplyScalar(d))); },
      captura: () => { pintar(); try { return renderer.domElement.toDataURL('image/png'); } catch { return null; } },
      irA: d => irA(new THREE.Vector3(...d)),
      normalA: () => { const t = tramosAct.find(x => x.uid === pr.current.seleccionado); if (!t) return; const u = new THREE.Vector3(...t.p1).sub(new THREE.Vector3(...t.p0)).normalize(), vert = Math.abs(u.z) > 0.9, n = vert ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 0, 1)).normalize(); if (normalAlt) n.negate(); normalAlt = !normalAlt; irA(n); },
      anterior: () => { if (hi > 0) { hi--; mover(hv[hi].t.clone(), hv[hi].p.clone(), false); } },
      siguiente: () => { if (hi < hv.length - 1) { hi++; mover(hv[hi].t.clone(), hv[hi].p.clone(), false); } },
      hayHistorial: () => [hi > 0, hi < hv.length - 1],
      capturaHD: ancho => {
        const W = Math.min(4096, Math.max(400, Math.round(ancho))), H = Math.round(W * h / w), pr0 = renderer.getPixelRatio(), w0 = w, h0 = h; hd = true; renderer.setPixelRatio(1); renderer.setSize(W, H, false); w = W; h = H; cam.aspect = W / H; cam.updateProjectionMatrix(); pintar();
        let url: string | null = null; try { url = renderer.domElement.toDataURL('image/png'); } catch { url = null; }
        hd = false; w = w0; h = h0; renderer.setPixelRatio(pr0); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pintar(); return url;
      },
      anima,
      espacio: (v, sens) => {
        sp = v.map(x => (Math.abs(x) < 0.04 ? 0 : x)); spSens = sens; if (spAnim || sp.every(x => x === 0)) return; paraAnim(); let ult = performance.now(); spAnim = 1;
        const paso = () => {
          const ahora = performance.now(), dt = Math.min(0.05, (ahora - ult) / 1000); ult = ahora;
          if (sp.every(x => x === 0)) { spAnim = 0; guardaVista(); return; }
          const off = cam.position.clone().sub(ctl.target), dist = off.length(), k = spSens, Z = new THREE.Vector3(0, 0, 1);
          // giro: torsión (rz) → acimut alrededor de Z; inclinación adelante/atrás (rx) → elevación
          const az = sp[5] * 1.6 * k * dt + sp[4] * 1.6 * k * dt; if (az) off.applyAxisAngle(Z, az);
          const el = sp[3] * 1.6 * k * dt; if (el) { const ax = new THREE.Vector3().crossVectors(Z, off).normalize(), pol = Math.acos(Math.max(-1, Math.min(1, off.clone().normalize().z))), np = Math.max(0.03, Math.min(Math.PI - 0.03, pol - el)); off.applyAxisAngle(ax, pol - np); }
          // traslación: derecha/izquierda y arriba/abajo desplazan; adelante/atrás acerca o aleja
          cam.updateMatrixWorld(); const dr = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), mv = dr.multiplyScalar(sp[0]).add(up.multiplyScalar(-sp[2])).multiplyScalar(dist * 0.9 * k * dt);
          ctl.target.add(mv); off.multiplyScalar(Math.max(0.2, 1 + sp[1] * 1.2 * k * dt)); cam.position.copy(ctl.target).add(off); cam.lookAt(ctl.target); ajustaPlanos(off.length()); ctl.update(); pintar(); spAnim = requestAnimationFrame(paso);
        };
        spAnim = requestAnimationFrame(paso);
      },
    };
    const fan = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.85, depthTest: false })); fan.renderOrder = 999; fan.visible = false; scene.add(fan);
    const prevL = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xd946ef, depthTest: false, transparent: true, opacity: 0.9 })); prevL.renderOrder = 998; prevL.visible = false; prevL.frustumCulled = false; scene.add(prevL);
    const rutasG = new THREE.Group(); rutasG.renderOrder = 997; scene.add(rutasG);
    const rutaMan: THREE.Mesh[] = []; let rutaCb: ((k: number, p: [number, number, number], vert: boolean, libre: boolean) => void) | undefined, rutaPts: THREE.Vector3[] = [];
    apiObj.previaRutas = (g, mover) => {
      rutaMan.length = 0; rutaCb = mover; rutaPts = [];
      for (const ch of [...rutasG.children]) { rutasG.remove(ch); (ch as THREE.Mesh).geometry?.dispose?.(); const m = (ch as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m && !Array.isArray(m)) { (m as THREE.SpriteMaterial & { map?: THREE.Texture }).map?.dispose?.(); m.dispose(); } }
      if (!g?.length) { pintar(); return; }
      const orden = [...g].sort((a, b) => Number(a.sel) - Number(b.sel)), R = Math.max(40, cam.position.distanceTo(ctl.target) * 0.012);
      for (const r of orden) {
        const pts = r.puntos.map(p => new THREE.Vector3(...(p as [number, number, number])));
        const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: r.color, depthTest: false, transparent: true, opacity: r.sel ? 1 : 0.55 })); ln.renderOrder = 997; ln.frustumCulled = false; rutasG.add(ln);
        if (r.sel) rutaPts = pts;
        if (r.sel) pts.forEach((p, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(R, 12, 8), new THREE.MeshBasicMaterial({ color: r.color, depthTest: false })); m.position.copy(p); m.renderOrder = 999; m.userData.rvx = i; rutaMan.push(m); rutasG.add(m); const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = '#fff'; x.strokeText(String(i + 1), 32, 34); x.fillStyle = '#111'; x.fillText(String(i + 1), 32, 34); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(R * 3, R * 3, 1); sp.position.copy(p).add(new THREE.Vector3(0, 0, R * 2.2)); sp.renderOrder = 1000; rutasG.add(sp); });
      }
      pintar();
    };
    apiObj.previaSegs = (segs, color = 0xd946ef) => { if (!segs?.length) { prevL.visible = false; pintar(); return; } prevL.geometry.dispose(); prevL.geometry = new THREE.BufferGeometry().setFromPoints(segs.flatMap(([a, b]) => [new THREE.Vector3(...a), new THREE.Vector3(...b)])); (prevL.material as THREE.LineBasicMaterial).color.setHex(color); prevL.visible = true; pintar(); };
    apiObj.sondea = (cx, cy) => {
      const b = renderer.domElement.getBoundingClientRect(); if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) return null;
      rc.setFromCamera(new THREE.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1), cam); const hit = rc.intersectObjects(mallas, false)[0]; if (!hit) return null;
      const uid = hit.object.userData.uid as string, t = tramosAct.find(x => x.uid === uid); if (!t) return null;
      const a = new THREE.Vector3(...t.p0), v = new THREE.Vector3(...t.p1).sub(a), L = v.length(); if (L < 1e-6) return null; const u = v.clone().normalize(), d = Math.max(0, Math.min(L, hit.point.clone().sub(a).dot(u)));
      const q = a.clone().add(u.multiplyScalar(d)); return { uid, d, long: L, p: [q.x, q.y, q.z] };
    };
    apiObj.sondeaPlano = (cx, cy, z, paso) => {
      const b = renderer.domElement.getBoundingClientRect(); if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) return null;
      rc.setFromCamera(new THREE.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1), cam); const q = new THREE.Vector3(); if (!rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), q)) return null;
      const st = Math.max(1, paso); let P: [number, number, number] = [Math.round(q.x / st) * st, Math.round(q.y / st) * st, z], mejor = 150;
      for (const t of tramosAct) for (const e of [t.p0, t.p1]) { const dd = Math.hypot(e[0] - q.x, e[1] - q.y, e[2] - z); if (dd < mejor) { mejor = dd; P = [e[0], e[1], e[2]]; } }
      return P;
    };
    marca = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1e88e5, transparent: true, opacity: 0.95, depthTest: false })); marca.renderOrder = 998; marca.visible = false; scene.add(marca);
    apiObj.marcaPieza = q => { const m = marca; if (!m) return; if (!q) m.visible = false; else { m.position.set(q[0], q[1], q[2]); m.scale.setScalar(cam.position.distanceTo(m.position) * 0.006); m.visible = true; } pintar(); };
    apiObj.fantasma = (q, r = 120) => { if (!q) fan.visible = false; else { fan.position.set(q[0], q[1], q[2]); fan.scale.setScalar(r); fan.visible = true; } pintar(); };
    if (pr.current.apiRef) pr.current.apiRef.current = apiObj;
    // Solo para pruebas de verificación (Playwright): posición en pantalla del centro de un tramo y del extremo
    const w2 = window as unknown as { __d3Pos?: (u: string, fin?: boolean) => [number, number] | null };
    (w2 as unknown as { __d3Api?: Api3d }).__d3Api = apiObj;
    (window as unknown as { __d3Snap?: (u: string, tipo: string) => [number, number][] }).__d3Snap = (u, tipo) => { const g = geoTr().find(x => x.uid === u), b = renderer.domElement.getBoundingClientRect(); return (g?.snaps ?? []).filter(m => m.tipo === tipo).map(m => proyG(m.p)).filter((q): q is [number, number] => !!q).map(q => [b.left + q[0], b.top + q[1]] as [number, number]); };
    (window as unknown as { __d3RutaVx?: (i: number) => [number, number] | null }).__d3RutaVx = i => { const p = rutaPts[i]; if (!p) return null; const v = p.clone().project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    w2.__d3Pos = (u, fin) => { const m = mallas.find(x => x.userData.uid === u); if (!m) return null; const p = fin ? new THREE.Vector3(...tramosAct.find(t => t.uid === u)!.p1) : m.position.clone(), v = p.project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    (w2 as unknown as { __d3Nodo?: (u: string, ini?: boolean) => [number, number] | null }).__d3Nodo = (u, ini) => { const n = puntos.find(x => x.uid === u && x.ini === !!ini); if (!n) return null; const v = n.p.clone().project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    (w2 as unknown as { __d3Fl?: (u: string) => [number, number] | null }).__d3Fl = u => { const m = [...flechas].reverse().find(x => x.userData.flecha === u); if (!m) return null; const v = m.position.clone().project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    // ── Interacción ──
    const rayo = (e: MouseEvent) => { const b = renderer.domElement.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); return rc.ray; };
    const pickT = (e: MouseEvent) => { rayo(e); return rc.intersectObjects(mallas, false)[0]; };
    // ── Obstáculos (estructura, cenefa, tuberías, bandejas, equipos)
    const obsG = new THREE.Group(); obsG.name = 'obstaculos'; scene.add(obsG);
    let listaObst: Obstaculo3d[] = [], firmaHuecosObst = '';
    const dibujaObst = (lista: Obstaculo3d[]) => {
      listaObst = lista; const hOb = huecosDeObstaculos(tramosAct, lista); firmaHuecosObst = JSON.stringify([...hOb]);
      for (const c of [...obsG.children]) { obsG.remove(c); (c as THREE.Mesh).geometry?.dispose(); const mm = (c as THREE.Mesh).material as THREE.Material | undefined; mm?.dispose?.(); }
      for (const o of lista) {
        const col = TIPO_OBST[o.tipo].color, mat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.4, roughness: 0.55, transparent: true, opacity: o.tipo === 'mantenimiento' || o.tipo === 'montaje' ? 0.16 : o.atravesable ? 0.28 : 0.5, side: THREE.DoubleSide, depthWrite: false });
        let g: THREE.BufferGeometry, pos = new THREE.Vector3(), q = new THREE.Quaternion();
        if (o.forma === 'cilindro') { const a = new THREE.Vector3(...o.a), b = new THREE.Vector3(...o.b), L = Math.max(1, a.distanceTo(b)); g = new THREE.CylinderGeometry((o.d ?? 100) / 2 + (o.ais ?? 0), (o.d ?? 100) / 2 + (o.ais ?? 0), L, 24); pos = a.clone().add(b).multiplyScalar(0.5); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
        else if (o.or) { const r = o.or, n = ejeN(r); g = new THREE.BoxGeometry(Math.max(1, r.L), Math.max(1, r.W), Math.max(1, r.H)); pos.set(...r.c); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...r.u), new THREE.Vector3(...r.w), new THREE.Vector3(...n))); }
        else { const c = cajaDe(o); g = new THREE.BoxGeometry(Math.max(1, c.hi[0] - c.lo[0]), Math.max(1, c.hi[1] - c.lo[1]), Math.max(1, c.hi[2] - c.lo[2])); pos.set((c.lo[0] + c.hi[0]) / 2, (c.lo[1] + c.hi[1]) / 2, (c.lo[2] + c.hi[2]) / 2); }
        const hh = hOb.get(o.id), me = new THREE.Mesh(g, hh ? conHuecos(mat, hh.map(h => ({ c: h.c, dir: h.dir, ex: h.ex, ey: h.ey, w: h.w, h: h.h, circ: h.circ }))) : mat); me.position.copy(pos); me.quaternion.copy(q); me.userData.obstId = o.id; me.renderOrder = 2;
        const ed = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: o.tipo === 'mantenimiento' ? 0x6d28d9 : o.tipo === 'montaje' ? 0x0284c7 : o.atravesable ? 0x334155 : 0x1f2937 })); me.add(ed); obsG.add(me);
      }
      obsG.visible = true; pintar();
    };
    redibujaObst = () => { if (listaObst.length && JSON.stringify([...huecosDeObstaculos(tramosAct, listaObst)]) !== firmaHuecosObst) dibujaObst(listaObst); };
    // ── Selección geométrica (vértice / arista / cara / punto con osnap)
    const geoTr = () => (geoCache ??= [...tramosAct.map(t => geoTramo(t, trimAct?.get(t.uid) ?? [0, 0], pr.current.uniones?.get(t.uid))), ...(pr.current.obstaculos ?? []).map(o => geoTramo(obstaculoATramo(o)))]);
    const proyG: Proy = p => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(cam); if (v.z > 1) return null; return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; };
    const geoMk = document.createElement('div'); geoMk.setAttribute('data-testid', 'geo-marca'); Object.assign(geoMk.style, { position: 'absolute', pointerEvents: 'none', display: 'none', font: 'bold 12px/1 sans-serif', color: '#d9008f', textShadow: '0 0 3px #fff, 0 0 3px #fff', transform: 'translate(-50%,-50%)', zIndex: '6' }); ov.current?.appendChild(geoMk);
    const geoL = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xd946ef, depthTest: false, transparent: true, opacity: 0.95 })); geoL.renderOrder = 997; geoL.visible = false; geoL.frustumCulled = false; scene.add(geoL);
    const GLIFO: Record<SnapTipo, string> = { extremo: '□', medio: '△', centro: '○', cuadrante: '◇', cercano: '⌛' };
    const geoRes = (e: MouseEvent): GeoRes | null => {
      const g = pr.current.geo; if (!g) return null; const b = renderer.domElement.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top, gs = geoTr(), tipos = new Set(g.snaps);
      if (g.modo === 'punto') {
        const m = mejorMarca(gs, proyG, mx, my, tipos) ?? (tipos.has('cercano') ? marcaCercana(gs, proyG, mx, my) : null); if (m) return resDeMarca(m);
        if (g.libre) { const rr = rayo(e), pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -g.libre.z), q = new THREE.Vector3(); if (rr.intersectPlane(pl, q)) { const st = Math.max(1, g.libre.paso), x = Math.round(q.x / st) * st, y = Math.round(q.y / st) * st; return { modo: 'punto', uid: '', p: [x, y, g.libre.z], txt: `Plano Z=${g.libre.z}: X ${x}  Y ${y}` }; } }
        return null;
      }
      if (g.modo === 'vertice') { const m = mejorMarca(gs, proyG, mx, my, tipos, 16, 'vertices'); return m ? { ...resDeMarca(m), modo: 'vertice' } : null; }
      if (g.modo === 'arista') { const r = mejorArista(gs, proyG, mx, my, 10); return r ? resDeArista(r.arista, r.p) : null; }
      rayo(e); const ho = rc.intersectObjects(obsG.children, false)[0], ht0 = pickT(e), ht = ho && (!ht0 || ho.distance < ht0.distance) ? { point: ho.point, object: { userData: { uid: `obst:${ho.object.userData.obstId}` } } } : ht0;
      if (!ht) return null; const gt = gs.find(x => x.uid === ht.object.userData.uid), c = gt && caraEn(gt, [ht.point.x, ht.point.y, ht.point.z]); return c ? resDeCara(c) : null;
    };
    const geoLimpia = () => { geoMk.style.display = 'none'; geoL.visible = false; setTip(null); pintar(); };
    const geoMuestra = (r: GeoRes | null) => {
      if (!r) { geoMk.style.display = 'none'; geoL.visible = false; setTip(null); pintar(); return; }
      const q = proyG(r.modo === 'arista' ? (r.c ?? r.p) : r.p);
      if (q && r.modo !== 'cara') { geoMk.textContent = r.snap ? GLIFO[r.snap] : '+'; geoMk.style.left = `${q[0]}px`; geoMk.style.top = `${q[1]}px`; geoMk.style.display = ''; } else geoMk.style.display = 'none';
      const segs: THREE.Vector3[] = []; for (const pl of r.resaltado ?? []) for (let i = 0; i + 1 < pl.length; i++) segs.push(new THREE.Vector3(...pl[i]), new THREE.Vector3(...pl[i + 1]));
      geoL.geometry.dispose(); geoL.geometry = new THREE.BufferGeometry().setFromPoints(segs); geoL.visible = segs.length > 0; setTip(r.txt); pintar();
    };
    const uidDe = (o: THREE.Object3D) => (o.userData.uid ?? o.userData.flecha) as string;
    /** Con el filtro de selección: tramos, flechas, nodos o todo */
    const pick = (e: MouseEvent) => { rayo(e); const fs = pr.current.filtroSel ?? 'todo'; return rc.intersectObjects(fs === 'nodos' ? nodos : fs === 'flechas' ? flechas : fs === 'tramos' ? mallas : [...mallas, ...flechas], false)[0]; };
    const cajaEl = document.createElement('div'); Object.assign(cajaEl.style, { position: 'absolute', display: 'none', pointerEvents: 'none', zIndex: '4' }); ov.current?.appendChild(cajaEl);
    const pasaF = (t: Tramo3d) => { const f = pr.current.filtro; return (!f?.linea || t.linea === f.linea) && (!f?.aire || t.aire === f.aire); };
    const finCaja = (a: { x0: number; y0: number; x1: number; y1: number }, add: boolean) => {
      cajaEl.style.display = 'none'; const xa = Math.min(a.x0, a.x1), xb = Math.max(a.x0, a.x1), ya = Math.min(a.y0, a.y1), yb = Math.max(a.y0, a.y1), cruce = a.x1 < a.x0; if (xb - xa < 4 && yb - ya < 4) return;
      const b = renderer.domElement.getBoundingClientRect(), pj = (p: number[]) => { const v = new THREE.Vector3(...p).project(cam); return { x: (v.x + 1) / 2 * b.width, y: (1 - v.y) / 2 * b.height, z: v.z }; }, dentro = (q: { x: number; y: number }) => q.x >= xa && q.x <= xb && q.y >= ya && q.y <= yb, res: string[] = [];
      for (const t of tramosAct) {
        if (!pasaF(t)) continue; const A = pj(t.p0), B = pj(t.p1); if (A.z > 1 || B.z > 1) continue;
        if (!cruce) { if (dentro(A) && dentro(B)) res.push(t.uid); continue; }
        let t0 = 0, t1 = 1; const dx = B.x - A.x, dy = B.y - A.y; let ok = true;
        for (const [pp, qq] of [[-dx, A.x - xa], [dx, xb - A.x], [-dy, A.y - ya], [dy, yb - A.y]] as [number, number][]) { if (pp === 0) { if (qq < 0) ok = false; } else { const r = qq / pp; if (pp < 0) { if (r > t1) ok = false; else if (r > t0) t0 = r; } else { if (r < t0) ok = false; else if (r < t1) t1 = r; } } }
        if (ok) res.push(t.uid);
      }
      pr.current.onCaja?.(res, add);
    };
    let down: [number, number] | null = null, movido = false, pulsado = false, holdT = 0; const soltar = () => { pulsado = false; window.clearTimeout(holdT); }; window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', soltar, true);
    let arr: { k: 'caja'; x0: number; y0: number; x1: number; y1: number } | { k: 'dib'; uid: string | null; p0: THREE.Vector3; info: InfoDibujo | null; v: THREE.Vector3 | null } | { k: 'ext'; uid: string; p0: THREE.Vector3; u: THREE.Vector3; long: number; dir0: Dir3; dir: Dir3; libre0: boolean; v: THREE.Vector3 | null; movido: boolean } | { k: 'cuerpo'; uid: string; s: THREE.Vector3; ejes: number[]; kk: number; delta: number } | null = null;
    let medPts: THREE.Vector3[] = [];
    const lineaG = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, color: number, r: number) => {
      const v = b.clone().sub(a), L = v.length(); if (L < 1) return; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), new THREE.MeshBasicMaterial({ color, depthTest: false })); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.renderOrder = 9; g.add(m);
    };
    const punto = (g: THREE.Group, p: THREE.Vector3, color: number, r: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, depthTest: false })); m.position.copy(p); m.renderOrder = 9; g.add(m); };
    /** Dirección elegida en pantalla: entre las direcciones candidatas, la que mejor sigue al cursor (el mismo gesto vale para proa/popa, babor/estribor, arriba/abajo y los ángulos intermedios). */
    const pxDe = (p: THREE.Vector3) => { const v = p.clone().project(cam), b = renderer.domElement.getBoundingClientRect(); return { x: (v.x + 1) / 2 * b.width, y: (1 - v.y) / 2 * b.height, z: v.z }; };
    const candCache = new Map<number, THREE.Vector3[]>();
    const dirsPaso = (paso: number) => { let c = candCache.get(paso); if (c) return c; c = []; const vistos = new Set<string>(); for (let el = -90; el <= 90; el += paso) for (let az = 0; az < 360; az += paso) { const a = az * Math.PI / 180, e = el * Math.PI / 180, v = new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)), k = v.toArray().map(x => Math.round(x * 1e4)).join(','); if (!vistos.has(k)) { vistos.add(k); c.push(v); } } candCache.set(paso, c); return c; };
    const mejorDir = (e: MouseEvent, s0: THREE.Vector3, cands: THREE.Vector3[], minL = 50) => {
      const b = renderer.domElement.getBoundingClientRect(), P0 = pxDe(s0), mx = e.clientX - b.left - P0.x, my = e.clientY - b.top - P0.y, mm = Math.hypot(mx, my); if (mm < 6) return null;
      let best: THREE.Vector3 | null = null, bc = -2, bl = 0;
      for (const v of cands) { const P1 = pxDe(s0.clone().addScaledVector(v, 1000)); if (P1.z > 1) continue; const dx = P1.x - P0.x, dy = P1.y - P0.y, dl = Math.hypot(dx, dy); if (dl < 3) continue; const c = (mx * dx + my * dy) / (mm * dl); if (c > bc + 1e-3 || (Math.abs(c - bc) <= 1e-3 && dl > bl)) { bc = c; best = v; bl = dl; } }
      if (!best || bc < 0.3) return null; const paso = pasoSnap(), L = Math.max(minL, Math.round(mm * bc / (bl / 1000) / paso) * paso); const { az, el } = aeDeVector([best.x, best.y, best.z]); return { v: best.clone(), L, az, el };
    };
    const etq = (txt: string, color: string, h: number) => { const c = document.createElement('canvas'); c.width = 192; c.height = 56; const g = c.getContext('2d')!; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.strokeText(txt, 96, 29); g.fillStyle = color; g.fillText(txt, 96, 29); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(h * 3.4, h, 1); sp.renderOrder = 11; return sp; };
    /** Esfera al 50 % de transparencia con la tríada de ejes (proa/popa, babor/estribor, arriba/abajo) y las posiciones angulares: acimut en el plano horizontal y, con dirección elegida, elevación en su plano vertical. */
    const esferaTriada = (g: THREE.Group, s: THREE.Vector3, paso: number, v?: THREE.Vector3 | null) => {
      const R = Math.max(120, cam.position.distanceTo(s) * 0.11), h = R * 0.3;
      const sph = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 18), new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.5, depthWrite: false })); sph.position.copy(s); sph.renderOrder = 5; g.add(sph);
      const eje: [THREE.Vector3, number, string][] = [[new THREE.Vector3(1, 0, 0), 0xdc2626, 'proa +X'], [new THREE.Vector3(-1, 0, 0), 0xdc2626, 'popa −X'], [new THREE.Vector3(0, 1, 0), 0x16a34a, 'babor +Y'], [new THREE.Vector3(0, -1, 0), 0x16a34a, 'estribor −Y'], [new THREE.Vector3(0, 0, 1), 0x2563eb, 'arriba +Z'], [new THREE.Vector3(0, 0, -1), 0x2563eb, 'abajo −Z']];
      for (const [d, col, nom] of eje) { lineaG(g, s, s.clone().addScaledVector(d, R * 1.25), col, R * 0.012); const sp = etq(nom, '#' + col.toString(16).padStart(6, '0'), h); sp.position.copy(s).addScaledVector(d, R * 1.48); g.add(sp); }
      const marcas: number[] = [], pasoL = Math.max(paso, 15);
      for (let a = 0; a < 360; a += paso) { const r = a * Math.PI / 180, d = new THREE.Vector3(Math.cos(r), Math.sin(r), 0); marcas.push(...s.clone().addScaledVector(d, R * 0.92).toArray(), ...s.clone().addScaledVector(d, R * 1.06).toArray()); if (a % pasoL === 0 && a % 90 !== 0) { const sp = etq(`${a}°`, '#7c2d12', h * 0.8); sp.position.copy(s).addScaledVector(d, R * 1.22); g.add(sp); } }
      if (v) { const h0 = new THREE.Vector3(v.x, v.y, 0); if (h0.length() > 1e-3) { h0.normalize(); for (let e = -90; e <= 90; e += paso) { const r = e * Math.PI / 180, d = h0.clone().multiplyScalar(Math.cos(r)).add(new THREE.Vector3(0, 0, Math.sin(r))); marcas.push(...s.clone().addScaledVector(d, R * 0.92).toArray(), ...s.clone().addScaledVector(d, R * 1.06).toArray()); if (e % pasoL === 0 && e !== 0 && Math.abs(e) !== 90) { const sp = etq(`${e > 0 ? '+' : ''}${e}°`, '#1e3a8a', h * 0.8); sp.position.copy(s).addScaledVector(d, R * 1.22); g.add(sp); } } } }
      const ls = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(marcas, 3)), new THREE.LineBasicMaterial({ color: 0x1f2937, depthTest: false })); ls.renderOrder = 9; g.add(ls);
    };
    const pasoSnap = () => { const m = pr.current.malla ?? 0; return m > 0 ? Math.min(m, 100) : 50; };
    /** Nodo imantado más cercano al cursor (a menos de 13 px) */
    const nodoCerca = (e: MouseEvent) => { const b = renderer.domElement.getBoundingClientRect(), cx = e.clientX - b.left, cy = e.clientY - b.top; let mejor: (typeof puntos)[number] | null = null, bd = 13; for (const n of puntos) { const v = n.p.clone().project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * b.width - cx, (1 - v.y) / 2 * b.height - cy); if (d < bd) { bd = d; mejor = n; } } return mejor; };
    const clicNodo = (n: (typeof puntos)[number], e: MouseEvent) => pr.current.onNodoClick?.(n.uid, n.ini, [n.p.x, n.p.y, n.p.z], e.clientX, e.clientY);
    /** Sentido libre: el cursor fija el acimut en el plano horizontal (se conserva la elevación del tramo) o, con Shift (y siempre en tramos verticales), la elevación en un plano vertical alineado con X o Y (o con el acimut del tramo). Con paso angular se redondea. */
    const libre = (r: THREE.Ray, shift: boolean, s0: THREE.Vector3, v0: THREE.Vector3 | null) => {
      const paso = pr.current.angulo ?? 0, sn = (a: number) => (paso > 0 ? Math.round(a / paso) * paso : Math.round(a * 10) / 10), el0 = v0 ? Math.asin(Math.max(-1, Math.min(1, v0.z))) * 180 / Math.PI : 0, vertT = !!v0 && Math.abs(v0.z) > 0.9, usarVert = shift !== vertT;
      const plano = new THREE.Plane(); let h = new THREE.Vector3(1, 0, 0);
      if (usarVert) {
        if (v0 && !vertT) h.set(v0.x, v0.y, 0).normalize(); else { const f = cam.getWorldDirection(new THREE.Vector3()), d = new THREE.Vector3(f.y, -f.x, 0); h = Math.abs(d.x) >= Math.abs(d.y) ? new THREE.Vector3(Math.sign(d.x) || 1, 0, 0) : new THREE.Vector3(0, Math.sign(d.y) || 1, 0); }
        plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(-h.y, h.x, 0), s0);
      } else plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), s0);
      const q = r.intersectPlane(plano, new THREE.Vector3()); if (!q) return null; const o = q.sub(s0); let v: THREE.Vector3, L: number, az: number, el: number;
      if (usarVert) { const hh = o.dot(h), zz = o.z; el = sn(Math.atan2(zz, hh) * 180 / Math.PI); const e = el * Math.PI / 180; v = h.clone().multiplyScalar(Math.cos(e)).add(new THREE.Vector3(0, 0, Math.sin(e))); L = Math.hypot(hh, zz); az = Math.atan2(v.y, v.x) * 180 / Math.PI; }
      else { az = sn(Math.atan2(o.y, o.x) * 180 / Math.PI); el = Math.abs(el0) > 80 ? 0 : el0; const a = az * Math.PI / 180, e = el * Math.PI / 180; v = new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)); L = Math.hypot(o.x, o.y) / Math.max(0.2, Math.cos(e)); }
      L = Math.max(50, Math.round(L / pasoSnap()) * pasoSnap()); return { v, L, az, el };
    };
    const vArr = (v: THREE.Vector3): [number, number, number] | null => (comoEje([v.x, v.y, v.z]) ? null : [v.x, v.y, v.z]);
    /** distancia desde el inicio (paso 25 mm, sin pasar de 50 mm a cada extremo) del punto de un tramo más cercano al clic */
    const distSnap = (t: Tramo3d, pt: THREE.Vector3) => { const a = new THREE.Vector3(...t.p0), v = new THREE.Vector3(...t.p1).sub(a), d = Math.round(pt.clone().sub(a).dot(v) / v.length() / 25) * 25; return t.long >= 100 ? Math.max(50, Math.min(t.long - 50, d)) : t.long / 2; };
    const previa = (p0: [number, number, number], L: number, az: number, el: number) => { limpiar(ghost); if (!(L > 0) || !Number.isFinite(az) || !Number.isFinite(el)) { pintar(); return; } const s = new THREE.Vector3(...p0), v = new THREE.Vector3(...vectorAE(az, el)), f = s.clone().add(v.multiplyScalar(L)); lineaG(ghost, s, f, 0x1565c0, 14); punto(ghost, f, 0x1565c0, 40); pintar(); };
    st.current!.previa = previa; st.current!.quitaPrevia = () => { limpiar(ghost); setTip(null); pintar(); };
    const abreEnt = (tipo: 'ext' | 'dib', uid: string, p0: THREE.Vector3, v: THREE.Vector3, L: number, primera: string) => { const { az, el } = aeDeVector([v.x, v.y, v.z]); setEnt({ tipo, uid, p0: [p0.x, p0.y, p0.z], long: primera, az: r2(az), el: r2(el) }); previa([p0.x, p0.y, p0.z], nu(primera) || L, az, el); setTip(null); requestAnimationFrame(() => { const i = entLong.current; if (i) { i.focus(); const n = i.value.length; i.setSelectionRange(n, n); } }); };
    const dirNuevoRamal = (t: Tramo3d) => { const v = new THREE.Vector3(...t.v); return Math.abs(v.z) < 0.9 ? new THREE.Vector3(v.y, -v.x, 0).normalize() : new THREE.Vector3(1, 0, 0); };
    const teclas = (ev: KeyboardEvent) => {
      if (entRef.current || ev.ctrlKey || ev.metaKey || ev.altKey || !/^[0-9.,]$/.test(ev.key)) return; const tg = ev.target as HTMLElement; if (/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName) || tg.isContentEditable) return;
      const P = pr.current; let ini: { tipo: 'ext' | 'dib'; uid: string; p0: THREE.Vector3; v: THREE.Vector3; L: number } | null = null;
      if (arr && arr.k === 'ext') ini = { tipo: 'ext', uid: arr.uid, p0: arr.p0, v: arr.v ?? arr.u, L: arr.long };
      else if (arr && arr.k === 'dib' && arr.uid) { const au = arr.uid, t = tramosAct.find(x => x.uid === au); if (t) ini = { tipo: 'dib', uid: t.uid, p0: arr.p0, v: arr.v ?? dirNuevoRamal(t), L: arr.info?.long ?? 1000 }; }
      else if (!arr && P.modo === 'dibujo' && P.seleccionado) { const t = tramosAct.find(x => x.uid === P.seleccionado); if (t) ini = { tipo: 'dib', uid: t.uid, p0: new THREE.Vector3(...t.p1), v: dirNuevoRamal(t), L: 1000 }; }
      if (!ini) return; ev.preventDefault(); ev.stopPropagation(); if (arr) { arr = null; ctl.enabled = true; down = null; } abreEnt(ini.tipo, ini.uid, ini.p0, ini.v, ini.L, ev.key === ',' ? '.' : ev.key);
    };
    window.addEventListener('keydown', teclas, true);
    // arrastre de los vértices de la ruta elegida (Trazado auto): en horizontal; con Mayús, en vertical
    { let rvx: { i: number; plano: THREE.Plane; vert: boolean; id: number } | null = null;
      const alt = (v: number) => Math.round(v / 5) * 5;
      renderer.domElement.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !rutaCb || !rutaMan.length || pr.current.geo) return; rayo(e); const h = rc.intersectObjects(rutaMan, false)[0]; if (!h) return;
        const i = h.object.userData.rvx as number, p = rutaPts[i]; if (!p) return; const pl = new THREE.Plane();
        if (e.shiftKey) { const n = new THREE.Vector3(cam.position.x - p.x, cam.position.y - p.y, 0); if (n.lengthSq() < 1e-9) n.set(1, 0, 0); pl.setFromNormalAndCoplanarPoint(n.normalize(), p); } else pl.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), p);
        rvx = { i, plano: pl, vert: e.shiftKey, id: e.pointerId }; ctl.enabled = false; try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* */ } setTip(e.shiftKey ? `Vértice ${i + 1}: en vertical · codos a 15/30/45/60/90° (Ctrl = libre)` : `Vértice ${i + 1}: en horizontal (Mayús = vertical) · codos a 15/30/45/60/90° (Ctrl = libre)`); e.preventDefault(); e.stopImmediatePropagation();
      }, true);
      renderer.domElement.addEventListener('pointermove', e => {
        if (!rvx) return; e.stopImmediatePropagation(); rayo(e); const q = new THREE.Vector3(); if (!rc.ray.intersectPlane(rvx.plano, q)) return; const p = rutaPts[rvx.i]; if (!p) return;
        rutaCb?.(rvx.i, rvx.vert ? [p.x, p.y, alt(q.z)] : [alt(q.x), alt(q.y), p.z], rvx.vert, e.ctrlKey || e.metaKey);
      }, true);
      const fin = (e: PointerEvent) => { if (!rvx) return; try { renderer.domElement.releasePointerCapture(rvx.id); } catch { /* */ } rvx = null; ctl.enabled = true; setTip(null); down = null; e.stopImmediatePropagation(); };
      renderer.domElement.addEventListener('pointerup', fin, true); renderer.domElement.addEventListener('pointercancel', fin, true); }
    renderer.domElement.addEventListener('pointerdown', e => {
      down = [e.clientX, e.clientY]; movido = false; pulsado = e.button === 0; if (e.button !== 0) return;
      if (tc?.axis) return;
      if (pr.current.geo) return; // selección geométrica: el clic se resuelve al soltar (sin arrastres de nodos ni ruedas)
      // Mantener pulsado sobre un nodo imantado (sin mover) abre la rueda de inserción; un clic suelto sigue abriendo el menú de lista
      if (pr.current.modo === 'normal' && pr.current.onNodoRueda && !e.altKey && !e.shiftKey) { const nd = nodoCerca(e); if (nd) { const x0 = e.clientX, y0 = e.clientY, ptr = e.pointerId; window.clearTimeout(holdT); holdT = window.setTimeout(() => { if (!pulsado || movido) return; pulsado = false; down = null; if (arr) { arr = null; ctl.enabled = true; limpiar(ghost); setTip(null); pintar(); } try { renderer.domElement.releasePointerCapture(ptr); } catch { /* ya liberado */ } pr.current.onNodoRueda?.(nd.uid, nd.ini, [nd.p.x, nd.p.y, nd.p.z], x0, y0); }, 380); } }
      if (e.altKey) { const hit = pickT(e); if (hit) mover(hit.point.clone(), cam.position.clone().add(hit.point.clone().sub(ctl.target))); e.stopPropagation(); down = null; return; } // Alt+clic: centra la vista (y el giro) en el punto
      if ((e.shiftKey || (pr.current.selCaja && !pickT(e))) && pr.current.modo === 'normal') { const b = renderer.domElement.getBoundingClientRect(); arr = { k: 'caja', x0: e.clientX - b.left, y0: e.clientY - b.top, x1: e.clientX - b.left, y1: e.clientY - b.top }; ctl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation(); return; }
      const mh = pr.current.modo === 'dibujo' ? undefined : (rayo(e), rc.intersectObjects(manijas, false)[0]); // en Dibujar se crea un ramal desde el nodo, no se estira el tramo
      if (mh) { const t = tramosAct.find(x => x.uid === mh.object.userData.manija)!; arr = { k: 'ext', uid: t.uid, p0: new THREE.Vector3(...t.p0), u: new THREE.Vector3(...t.p1).sub(new THREE.Vector3(...t.p0)).normalize(), long: t.long, dir0: t.dir, dir: t.dir, libre0: t.libre, v: null, movido: false }; ctl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation(); return; }
      if (pr.current.modo === 'arrastrar') { const hit = pickT(e); if (hit) { const uid = hit.object.userData.uid as string; pr.current.onSelect(uid); arr = { k: 'cuerpo', uid, s: hit.point.clone(), ejes: pr.current.ejesArr?.(uid) ?? [0, 1, 2], kk: -1, delta: 0 }; ctl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation(); } return; }
      if (pr.current.modo === 'dibujo') { const nd = nodoCerca(e); if (nd && !nd.ini) { arr = { k: 'dib', uid: nd.uid, p0: nd.p.clone(), info: null, v: null }; ctl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation(); return; } const hit = pickT(e); if (hit) { const t = tramosAct.find(x => x.uid === hit.object.userData.uid)!; arr = { k: 'dib', uid: t.uid, p0: new THREE.Vector3(...t.p1), info: null, v: null }; ctl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation(); } }
    }, true);
    let hovUid = '';
    renderer.domElement.addEventListener('pointerleave', () => { hovUid = ''; setHov(null); if (hovMesh.length) { hovMesh.forEach(m => { m.material = m.userData.mat0; }); hovMesh = []; pintar(); } });
    renderer.domElement.addEventListener('pointerleave', () => { window.clearTimeout(hovT); hovUid = ''; setHov(null); });
    renderer.domElement.addEventListener('pointermove', e => {
      if (pr.current.geo && !e.buttons) { geoMuestra(geoRes(e)); return; }
      if (!arr) {
        if (pr.current.modo === 'partir' && !e.buttons) { const h = pickT(e); limpiar(ghost); if (h) { const t = tramosAct.find(x => x.uid === h.object.userData.uid)!, d = distSnap(t, h.point), a = new THREE.Vector3(...t.p0); punto(ghost, a.add(new THREE.Vector3(...t.v).multiplyScalar(d)), 0xdc2626, 55); setTip(`Partir a ${Math.round(d)} mm del inicio (${Math.round(t.long - d)} mm hasta el final)`); } else setTip(null); pintar(); }
        if (e.buttons) { if (hovUid) { hovUid = ''; setHov(null); } return; }
        { const nd = pr.current.modo === 'normal' || pr.current.modo === 'dibujo' ? nodoCerca(e) : null;
          if (nd !== nodoH) { nodoH = nd; renderer.domElement.style.cursor = nd ? 'pointer' : ''; if (!nd) setTip(null); pintar(); }
          if (nd) { if (hovUid) { hovUid = ''; setHov(null); } if (hovMesh.length) { hovMesh.forEach(m => { m.material = m.userData.mat0; }); hovMesh = []; } setTip(pr.current.modo === 'dibujo' ? 'Nodo: arrastra desde aquí para crear un ramal' : `Nodo ${nd.ini ? 'inicial' : 'final'} de ${pr.current.etiquetas.get(nd.uid) || 'la línea'} · clic: seleccionar e insertar ramal, continuación, bifurcación o trifurcación`); return; } }
        const hit = pick(e), u = (hit ? uidDe(hit.object) : '') ?? '', b = renderer.domElement.getBoundingClientRect();
        const nuevos = hit && hit.object.userData.mat0 ? mallas.filter(m => m.userData.uid === u) : [];
        if (nuevos.length !== hovMesh.length || nuevos.some((m, i) => m !== hovMesh[i])) { hovMesh.forEach(m => { m.material = m.userData.mat0; }); nuevos.forEach(m => { m.material = hoverDe(m.userData.mat0); }); hovMesh = nuevos; pintar(); }
        // el cuadro de características sale a los 2 s con el ratón quieto sobre el tramo; cualquier movimiento lo oculta
        window.clearTimeout(hovT); if (hovUid) setHov(null); hovUid = u;
        if (u) { const hx = e.clientX - b.left, hy = e.clientY - b.top; hovT = window.setTimeout(() => setHov({ uid: u, x: hx, y: hy }), 2000); }
        return;
      }
      if (hov !== null) setHov(null);
      if (arr.k === 'caja') { const b = renderer.domElement.getBoundingClientRect(); arr.x1 = e.clientX - b.left; arr.y1 = e.clientY - b.top; const cr = arr.x1 < arr.x0; Object.assign(cajaEl.style, { display: 'block', left: Math.min(arr.x0, arr.x1) + 'px', top: Math.min(arr.y0, arr.y1) + 'px', width: Math.abs(arr.x1 - arr.x0) + 'px', height: Math.abs(arr.y1 - arr.y0) + 'px', border: cr ? '1px solid #16a34a' : '1px dashed #1565c0', background: cr ? 'rgba(22,163,74,.12)' : 'rgba(21,101,192,.10)' }); setTip(cr ? 'Selección por cruce: todo lo que toca la ventana' : 'Selección por ventana: solo lo que queda dentro'); return; }
      const r = rayo(e);
      if (arr.k === 'cuerpo') {
        if (!arr.ejes.length) { setTip('Este tramo no se puede arrastrar: su tramo anterior no es paralelo a ningún eje perpendicular al tramo'); return; }
        const s = arr.s, cand = arr.ejes.flatMap(k => [1, -1].map(sg => new THREE.Vector3(k === 0 ? sg : 0, k === 1 ? sg : 0, k === 2 ? sg : 0))), o = mejorDir(e, s, cand, 0); limpiar(ghost); esferaTriada(ghost, s, 90, null);
        let kk = arr.kk >= 0 ? arr.kk : arr.ejes[0], delta = 0; if (o) { kk = Math.abs(o.v.x) > 0.5 ? 0 : Math.abs(o.v.y) > 0.5 ? 1 : 2; delta = (o.v.getComponent(kk) > 0 ? 1 : -1) * o.L; }
        arr.kk = kk; arr.delta = delta; const au = arr.uid, t = tramosAct.find(x => x.uid === au); if (t && delta) { const dv = new THREE.Vector3(kk === 0 ? delta : 0, kk === 1 ? delta : 0, kk === 2 ? delta : 0); lineaG(ghost, new THREE.Vector3(...t.p0).add(dv), new THREE.Vector3(...t.p1).add(dv), 0xf59e0b, 14); }
        setTip(delta ? `Desplazar ${'XYZ'[kk]} ${delta > 0 ? '+' : ''}${delta} mm` : 'Arrastra hacia proa/popa, babor/estribor o arriba/abajo'); pintar(); return;
      }
      if (arr.k === 'dib' && (pr.current.angulo ?? 90) > 0) {
        const s0 = arr.p0, paso = pr.current.angulo ?? 90, o = mejorDir(e, s0, dirsPaso(paso)); limpiar(ghost);
        if (!o) { arr.v = null; arr.info = null; esferaTriada(ghost, s0, paso); setTip('Mueve el cursor hacia donde quieres dibujar: proa, popa, babor, estribor, arriba o abajo' + (paso < 90 ? ` (pasos de ${paso}°)` : '')); pintar(); return; }
        arr.v = o.v; const f = s0.clone().addScaledVector(o.v, o.L); lineaG(ghost, s0, f, 0x1565c0, 14); punto(ghost, f, 0x1565c0, 40); esferaTriada(ghost, s0, paso, o.v);
        arr.info = { uid: arr.uid, p: [s0.x, s0.y, s0.z], dir: ejeCercano([o.v.x, o.v.y, o.v.z]), long: o.L, v: vArr(o.v) }; setTip(`Nuevo ramal · acimut ${Math.round(o.az * 10) / 10}° (0° = proa, + hacia babor) · elevación ${Math.round(o.el * 10) / 10}° · ${o.L} mm · teclea para precisar`); pintar(); return;
      }
      if (arr.k === 'ext' && pr.current.angulo != null) {
        arr.movido = true; const s0 = arr.p0, o = libre(r, e.shiftKey, s0, arr.u); if (!o) return; arr.v = o.v; arr.long = o.L; arr.dir = ejeCercano([o.v.x, o.v.y, o.v.z]); limpiar(ghost); const f = s0.clone().add(o.v.clone().multiplyScalar(o.L));
        lineaG(ghost, s0, f, 0xf59e0b, 14); punto(ghost, f, 0xf59e0b, 45); setTip(`Acimut ${Math.round(o.az * 10) / 10}° · elevación ${Math.round(o.el * 10) / 10}° · longitud ${o.L} mm${e.shiftKey ? '' : '  (Shift: plano vertical · teclea para precisar)'}`); pintar(); return;
      }
      if (arr.k === 'dib' && pr.current.angulo != null) {
        const s = arr.p0, o = libre(r, e.shiftKey, s, null); if (!o) return; arr.v = o.v; limpiar(ghost); const f = s.clone().add(o.v.clone().multiplyScalar(o.L)); lineaG(ghost, s, f, 0x1565c0, 14); punto(ghost, f, 0x1565c0, 40);
        arr.info = { uid: arr.uid, p: [s.x, s.y, s.z], dir: ejeCercano([o.v.x, o.v.y, o.v.z]), long: o.L, v: vArr(o.v) }; setTip(`Nuevo ramal · acimut ${Math.round(o.az * 10) / 10}° · elevación ${Math.round(o.el * 10) / 10}° · ${o.L} mm${e.shiftKey ? '' : '  (Shift: plano vertical · teclea para precisar)'}`); pintar(); return;
      }
      if (arr.k === 'ext') {
        arr.movido = true;
        // El nodo final se arrastra libremente: el tramo toma el eje dominante (sentido y longitud). En tramos verticales, o con Shift, se usa un plano vertical que mira a la cámara.
        const plano = new THREE.Plane(), s0 = arr.p0, vert = Math.abs(arr.u.z) > 0.9; if (vert !== e.shiftKey) { const f = cam.getWorldDirection(new THREE.Vector3()); f.z = 0; if (f.lengthSq() < 1e-6) f.set(0, 1, 0); plano.setFromNormalAndCoplanarPoint(f.normalize(), s0); } else plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), s0.clone().add(arr.u.clone().multiplyScalar(arr.long)));
        const q = r.intersectPlane(plano, new THREE.Vector3()); if (!q) return; const dl = q.clone().sub(s0), ab = [Math.abs(dl.x), Math.abs(dl.y), Math.abs(dl.z)];
        // los ejes en el plano elegido: fuera del plano la componente es ~0, así que gana el eje que se mueve
        const k = ab.indexOf(Math.max(...ab)); let L = Math.round(ab[k] / pasoSnap()) * pasoSnap(); if (L < 50) L = 50; const sg = [dl.x, dl.y, dl.z][k] >= 0 ? '+' : '-';
        // imán: alinea el extremo con la coordenada de otros nodos de la red (guía verde)
        let guiaE: THREE.Vector3 | null = null; { const cand = s0.getComponent(k) + (sg === '+' ? 1 : -1) * ab[k], tol = cam.position.distanceTo(ctl.target) * Math.tan(cam.fov * Math.PI / 360) / Math.tan(20 * Math.PI / 180) * 0.011; let mejor = tol;
          for (const t of tramosAct) { if (t.uid === arr.uid) continue; for (const pp of [t.p0, t.p1]) { const dd = Math.abs(pp[k] - cand); if (dd < mejor && Math.abs(pp[k] - s0.getComponent(k)) >= 50) { mejor = dd; guiaE = new THREE.Vector3(...pp); } } } if (guiaE) L = Math.round(Math.abs(guiaE.getComponent(k) - s0.getComponent(k))); }
        arr.long = L; arr.dir = (sg + 'XYZ'[k]) as Dir3; const uu = new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).multiplyScalar(sg === '+' ? 1 : -1); limpiar(ghost);
        lineaG(ghost, s0, s0.clone().add(uu.clone().multiplyScalar(L)), 0xf59e0b, 14); punto(ghost, s0.clone().add(uu.clone().multiplyScalar(L)), 0xf59e0b, 45); if (guiaE) { lineaG(ghost, guiaE, s0.clone().add(uu.clone().multiplyScalar(L)), 0x16a34a, 5); punto(ghost, guiaE, 0x16a34a, 30); } setTip(`${arr.dir !== arr.dir0 ? `Nuevo sentido ${arr.dir} · ` : ''}Longitud ${L} mm${guiaE ? ' · alineado con un nodo' : ''}${vert || e.shiftKey ? '' : '  (Shift: plano vertical)'}`); pintar();
      } else {
        const plano = new THREE.Plane(), s = arr.p0;
        if (e.shiftKey) { const f = cam.getWorldDirection(new THREE.Vector3()); f.z = 0; if (f.lengthSq() < 1e-6) f.set(0, 1, 0); plano.setFromNormalAndCoplanarPoint(f.normalize(), s); } else plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), s);
        const q = r.intersectPlane(plano, new THREE.Vector3()); if (!q) return; const dl = q.clone().sub(s), ab = [Math.abs(dl.x), Math.abs(dl.y), Math.abs(dl.z)], k = ab.indexOf(Math.max(...ab));
        let long = Math.round(ab[k] / pasoSnap()) * pasoSnap(); const sg = [dl.x, dl.y, dl.z][k] >= 0 ? '+' : '-', dir = (sg + 'XYZ'[k]) as Dir3; limpiar(ghost);
        // Referencias: alineación con las coordenadas de otros nodos de la red
        const cand = s.getComponent(k) + (sg === '+' ? 1 : -1) * ab[k], tol = cam.position.distanceTo(ctl.target) * 0.011; let guia: THREE.Vector3 | null = null, mejor = tol;
        for (const t of tramosAct) for (const pp of [t.p0, t.p1]) { const dd = Math.abs(pp[k] - cand); if (dd < mejor && Math.abs(pp[k] - s.getComponent(k)) >= 50) { mejor = dd; guia = new THREE.Vector3(...pp); } }
        if (guia) long = Math.round(Math.abs(guia.getComponent(k) - s.getComponent(k)));
        if (long >= 50) { const fin = s.clone().add(new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).multiplyScalar(sg === '+' ? long : -long)); lineaG(ghost, s, fin, 0x1565c0, 14); punto(ghost, fin, 0x1565c0, 40); if (guia) { lineaG(ghost, guia, fin, 0x16a34a, 5); punto(ghost, guia, 0x16a34a, 30); } arr.info = { uid: arr.uid, p: [s.x, s.y, s.z], dir, long }; setTip(`Nuevo ramal ${dir} · ${long} mm${guia ? ' · alineado con un nodo' : ''}${e.shiftKey ? '' : '  (Shift: plano vertical)'}`); } else { arr.info = null; setTip('Arrastra para fijar sentido y longitud'); }
        pintar();
      }
    });
    renderer.domElement.addEventListener('contextmenu', e => { e.preventDefault(); if (movido) return; const hit = pick(e); if (!hit) { pr.current.onContextVacio?.(e.clientX, e.clientY); return; } if (pr.current.onContext) { pr.current.onSelect(uidDe(hit.object)); pr.current.onContext(uidDe(hit.object), e.clientX, e.clientY); } });
    renderer.domElement.addEventListener('pointerup', e => {
      if (arr) { const a = arr; arr = null; ctl.enabled = true; limpiar(ghost); setTip(null); pintar(); if (a.k === 'caja') { finCaja(a, e.ctrlKey || e.metaKey); down = null; return; } if (a.k === 'cuerpo') { if (a.kk >= 0 && a.delta !== 0) pr.current.onArrastre?.(a.uid, a.kk, a.delta); return; } if (a.k === 'ext') { if (!a.movido) { const nd = puntos.find(n => n.uid === a.uid && !n.ini); if (nd && pr.current.modo === 'normal') clicNodo(nd, e); return; } if (a.v) pr.current.onNodo?.(a.uid, a.dir, a.long, vArr(a.v)); else if (a.dir !== a.dir0 || a.libre0) pr.current.onNodo?.(a.uid, a.dir, a.long, null); else if (Math.round(a.long) !== 0) pr.current.onLong?.(a.uid, a.long); return; } if (a.info) { pr.current.onDibujo?.(a.info); down = null; return; } }
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) movido = true;
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return; down = null; if (e.button !== 0) return;
      if (tc?.axis) return;
      { rayo(e); const hn = rc.intersectObjects(notasMk, false)[0]; if (hn) { pr.current.onNota?.(hn.object.userData.nota as string); return; } }
      if (pr.current.geo) { const r = geoRes(e); if (r) pr.current.onGeo?.(r); return; }
      if (pr.current.modo === 'nota') { const h = pickT(e); if (!h) return; const t = tramosAct.find(x => x.uid === h.object.userData.uid)!, a = new THREE.Vector3(...t.p0), v = new THREE.Vector3(...t.p1).sub(a), k = Math.min(1, Math.max(0, h.point.clone().sub(a).dot(v) / v.lengthSq())), pt = a.clone().add(v.multiplyScalar(k)); pr.current.onNotaCrear?.(t.uid, Math.round(k * 1000) / 1000, [pt.x, pt.y, pt.z]); return; }
      if (pr.current.modo === 'normal' && pr.current.onTomaPick && pr.current.seleccionado) { // toma lateral: clic en una cara del tramo seleccionado
        const h = pickT(e), t = h && tramosAct.find(x => x.uid === h.object.userData.uid);
        if (h && t && t.uid === pr.current.seleccionado && h.face) {
          const a = new THREE.Vector3(...t.p0), v = new THREE.Vector3(...t.p1).sub(a).normalize(), nw = h.face.normal.clone().transformDirection(h.object.matrixWorld), ax = [Math.abs(nw.x), Math.abs(nw.y), Math.abs(nw.z)], k = ax.indexOf(Math.max(...ax));
          if (Math.abs(nw.dot(v)) > 0.7) { setTip('Toma lateral: haz clic en una cara lateral del tramo, no en el extremo'); return; }
          let d = Math.min(t.long, Math.max(0, h.point.clone().sub(a).dot(v))); const mitad = t.long / 2; if (Math.abs(d - mitad) < Math.max(60, 0.06 * t.long)) d = mitad;
          const cara = `${[nw.x, nw.y, nw.z][k] >= 0 ? '+' : '-'}${'XYZ'[k]}` as '+X'; pr.current.onTomaPick(t.uid, cara, Math.round(d)); setTip(`Toma lateral: cara ${cara}, a ${Math.round(d)} mm del inicio${d === mitad ? ' (punto medio)' : ''}`); return;
        }
      }
      if (pr.current.modo === 'normal') { const nd = nodoCerca(e); if (nd) { clicNodo(nd, e); return; } }
      if (pr.current.modo === 'partir' || pr.current.modo === 'recortar') { const h = pickT(e); if (!h) return; const t = tramosAct.find(x => x.uid === h.object.userData.uid)!; limpiar(ghost); pr.current.onPick?.(t.uid, distSnap(t, h.point), [h.point.x, h.point.y, h.point.z]); pintar(); return; }
      const hit = (pr.current.modo === 'punto' || pr.current.modo === 'medir') ? pickT(e) : pick(e);
      if (pr.current.modo === 'punto' || pr.current.modo === 'medir') {
        if (!hit) return; const t = tramosAct.find(x => x.uid === hit.object.userData.uid)!, cand = [new THREE.Vector3(...t.p0), new THREE.Vector3(...t.p1), new THREE.Vector3(...t.p0).add(new THREE.Vector3(...t.p1)).multiplyScalar(0.5)];
        let p = hit.point.clone(), best = Math.max(150, t.long * 0.2); for (const c of cand) { const dd = c.distanceTo(hit.point); if (dd < best) { best = dd; p = c.clone(); } }
        if (pr.current.modo === 'punto') { pr.current.onPunto?.([p.x, p.y, p.z]); return; }
        if (medPts.length >= 2) medPts = []; medPts.push(p); limpiar(medG); medPts.forEach(q => punto(medG, q, 0xd32f2f, 28));
        if (medPts.length === 2) { const [A, B] = medPts; lineaG(medG, A, B, 0xd32f2f, 8); const d = B.clone().sub(A); pr.current.onMedida?.([A.x, A.y, A.z], [B.x, B.y, B.z]); setTip(`Distancia ${Math.round(d.length())} mm  ·  ΔX ${Math.round(d.x)}  ΔY ${Math.round(d.y)}  ΔZ ${Math.round(d.z)}`); } else setTip('Medir: elige el segundo punto'); pintar(); return;
      }
      if (hit && pr.current.onClicPunto) { const uid0 = uidDe(hit.object), g = geoTr().find(x => x.uid === uid0); let mejor: { p: number[]; txt: string } | null = null, md = 80; for (const m of g?.snaps ?? []) { const d = Math.hypot(m.p[0] - hit.point.x, m.p[1] - hit.point.y, m.p[2] - hit.point.z); if (d < md) { md = d; mejor = m; } } pr.current.onClicPunto(uid0, mejor ? [mejor.p[0], mejor.p[1], mejor.p[2]] : [hit.point.x, hit.point.y, hit.point.z], mejor?.txt ?? 'Punto del clic'); }
      if (hit) { pr.current.onPieza?.(uidDe(hit.object), (hit.object.userData.pieza as string | undefined) ?? null); pr.current.onSelect(uidDe(hit.object), e.ctrlKey || e.metaKey); }
    });
    renderer.domElement.addEventListener('dblclick', e => {
      if (pr.current.modo !== 'normal') return; rayo(e); const hit = rc.intersectObjects([...flechas, ...mallas], false)[0]; if (!hit) return;
      const f = hit.object.userData.flecha as string | undefined; if (f) pr.current.onFlecha?.(f); else pr.current.onEditar?.(hit.object.userData.uid);
    });
    const ro = new ResizeObserver(() => { medir(); pintar(); }); ro.observe(el); medir(); pintar();
    (st.current as { limpiarMedida?: () => void }).limpiarMedida = () => { medPts = []; limpiar(medG); pintar(); };
    (st.current as { geoLimpia?: () => void }).geoLimpia = geoLimpia; (st.current as { obstaculos?: (l: Obstaculo3d[]) => void }).obstaculos = (l) => { dibujaObst(l); geoCache = null; };
    return () => { window.removeEventListener('keydown', teclasNav, true); window.removeEventListener('keydown', teclas, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', soltar, true); window.clearTimeout(holdT); window.clearTimeout(hovT); paraFlujo(); window.clearInterval(timerP); ro.disconnect(); paraAnim(); if (spAnim) cancelAnimationFrame(spAnim); if (animC) cancelAnimationFrame(animC); if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } tc?.dispose(); composer?.dispose(); pm.dispose(); cajaEl.remove(); geoMk.remove(); ctl.dispose(); renderer.dispose(); renderer.domElement.remove(); cotasEls.forEach(c => c.el.remove()); st.current = null; if (pr.current.apiRef) pr.current.apiRef.current = null; };
  }, []);

  const firma = useRef('');
  useEffect(() => {
    (st.current as { obstaculos?: (l: Obstaculo3d[]) => void } | null)?.obstaculos?.(props.obstaculos ?? []);
    st.current?.dibujar();
    // se reencuadra al añadir/quitar tramos o mover una línea principal (no al seleccionar)
    const f = `${tramos.length}|${tramos.filter(t => t.uid).map(t => t.p0.join(',')).slice(0, 1).join('')}|${tramos.reduce((n, t) => n + t.p1[0] + t.p1[1] + t.p1[2], 0)}`;
    if (tramos.length && f !== firma.current) { firma.current = f; st.current?.fit(); }
  }, [tramos, etiquetas, seleccionado, seleccionados, malla, colorPor, props.valores, filtro, opac, planos, cotas, avisos, props.flechasMal, props.modoVis, props.material, props.aislante, props.sombras, props.ao, props.piezas, props.detalle, props.obstaculos, props.latentes, props.filtroSel, props.notas, props.nodoSel, props.piezaSel, props.spoolDe, props.estados, props.parpadeo, props.inactivos, props.fondo, props.explosion, props.explosionEje, props.explosionGuias, props.referencia, props.etiquetasSpool, props.marcados, props.flujo, props.velocidades, props.uniones]);
  useEffect(() => { if (ajustar) st.current?.fit(); }, [ajustar]);
  useEffect(() => { st.current?.setGizmo(props.gizmo ?? null); }, [props.gizmo?.uid, props.gizmo?.p.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!props.geo) (st.current as { geoLimpia?: () => void } | null)?.geoLimpia?.(); }, [props.geo?.modo, props.geo?.snaps.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { st.current?.quitaPrevia?.(); if (modo !== 'medir') { (st.current as { limpiarMedida?: () => void } | null)?.limpiarMedida?.(); if (modo === 'normal') setTip(null); } if (modo === 'medir') setTip('Medir: elige el primer punto (se ajusta a extremos y centro)'); if (modo === 'punto') setTip('Designa el punto: haz clic sobre un tramo (se ajusta a extremos y centro)'); if (modo === 'dibujo') setTip('Dibujar: arrastra desde un tramo para crear un ramal (teclea la longitud para precisarla)'); if (modo === 'nota') setTip('Nota: haz clic en un punto de un tramo'); }, [modo]);
  return <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 120, overflow: 'hidden' }}>
    <div ref={host} data-testid="ductos3d-canvas" style={{ width: '100%', height: '100%', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 4, overflow: 'hidden', cursor: modo === 'normal' ? undefined : 'crosshair' }} />
    {hov && props.info && <div data-testid="tooltip3d" style={{ position: 'absolute', left: Math.min(hov.x + 14, Math.max(0, (host.current?.clientWidth ?? 600) - 250)), top: hov.y + 16, background: 'rgba(30,30,30,.93)', color: '#fff', fontSize: 12, lineHeight: 1.45, padding: '6px 10px', borderRadius: 6, pointerEvents: 'none', whiteSpace: 'pre', zIndex: 5, boxShadow: '0 2px 8px rgba(0,0,0,.35)' }}>{props.info(hov.uid).join('\n')}</div>}
    <div ref={ov} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }} />
    <ViewCube reg={regCubo} onVista={d => st.current?.irA(d)} onGiro={g => st.current?.girarZ?.(g)} />
    {(tip ?? props.ayuda) && !ent && <div data-testid="tip3d" style={{ position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', background: 'rgba(0,0,0,.78)', color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 6, pointerEvents: 'none', whiteSpace: 'nowrap' }}>{tip ?? props.ayuda}</div>}
    {ent && (() => {
      const cierra = () => { st.current?.quitaPrevia(); setEnt(null); };
      const prev = (n: Ent) => { const L = nu(n.long), az = nu(n.az), el = nu(n.el); if (L > 0 && Number.isFinite(az) && Number.isFinite(el)) st.current?.previa(n.p0, L, az, el); };
      const cambia = (k: 'long' | 'az' | 'el', v: string) => { const n = { ...ent, [k]: v }; setEnt(n); prev(n); };
      const ok = () => { const L = nu(ent.long), az = nu(ent.az), el = nu(ent.el); if (!(L >= 50) || !Number.isFinite(az) || !Number.isFinite(el)) return; const v = vectorAE(az, el), eje = comoEje(v), dir = eje ?? ejeCercano(v); cierra(); if (ent.tipo === 'ext') pr.current.onNodo?.(ent.uid, dir, L, eje ? null : v); else pr.current.onDibujo?.({ uid: ent.uid, p: ent.p0, dir, long: L, v: eje ? null : v }); };
      const inp: React.CSSProperties = { width: 64, padding: '2px 4px', fontSize: 12, textAlign: 'right' };
      const campo = (k: 'long' | 'az' | 'el', t: string, u: string, ref?: React.Ref<HTMLInputElement>) => <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{t}<input ref={ref} data-testid={`ent-${k}`} style={inp} value={ent[k]} inputMode="decimal" onChange={e => cambia(k, e.target.value)} onFocus={e => e.currentTarget.select()} />{u}</label>;
      return <div data-testid="ent3d" onPointerDown={e => e.stopPropagation()} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter') ok(); else if (e.key === 'Escape') cierra(); }} style={{ position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', background: 'rgba(255,255,255,.97)', border: '1px solid #1565c0', borderRadius: 6, padding: '6px 10px', fontSize: 12, color: '#000', display: 'flex', gap: 10, alignItems: 'center', boxShadow: '0 2px 10px rgba(0,0,0,.25)', zIndex: 7 }}>
        <b>{ent.tipo === 'ext' ? 'Tramo' : 'Nuevo ramal'}</b>{campo('long', 'Longitud', 'mm', entLong)}{campo('az', 'Acimut', '°')}{campo('el', 'Elevación', '°')}
        <span style={{ color: '#555' }} title="Acimut: 0° = proa (+X), 90° = babor (+Y). Elevación: +90° = arriba (+Z)">Tab: siguiente · Intro: aplicar · Esc: cancelar</span></div>;
    })()}
    <div data-testid="leyenda-aire" style={{ position: 'absolute', ...(leyPos ? { left: leyPos.x, top: leyPos.y } : { bottom: 34, right: 8 }), background: 'rgba(255,255,255,.92)', border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px 10px', fontSize: 14.3, color: '#000', cursor: 'move', touchAction: 'none', userSelect: 'none', maxHeight: '75%', overflow: 'hidden', zIndex: 5 }} title="Arrastra para mover la leyenda" onPointerDown={e => { const el = e.currentTarget, r = el.getBoundingClientRect(), pr = el.parentElement!.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; el.setPointerCapture(e.pointerId); const mv = (ev: PointerEvent) => setLeyPos({ x: Math.max(0, Math.min(pr.width - 40, ev.clientX - pr.left - dx)), y: Math.max(0, Math.min(pr.height - 30, ev.clientY - pr.top - dy)) }); const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); }}>
      <div style={{ fontWeight: 700, marginBottom: 2 }}>Sentido del aire</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 10, background: hex(COL.sel), display: 'inline-block', borderRadius: 2 }} />Tramo seleccionado</div>{AIRES.map(a => <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 10, background: hex(a.color), display: 'inline-block', borderRadius: 2 }} /><span style={{ color: hex(a.color), fontWeight: 700 }}>➔</span>{a.nombre} ({a.abr})</div>)}
      {props.estados && props.estados.size > 0 && <><div style={{ fontWeight: 700, margin: '6px 0 2px' }}>Comprobación (ØDh / velocidad)</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 16, background: '#e53935', display: 'inline-block' }} />Rojo parpadeante: no cumple</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 16, background: '#9cc8f0', display: 'inline-block' }} />Azul: de acuerdo a Cliente</div></>}
      {ley.length > 0 && <><div style={{ fontWeight: 700, margin: '6px 0 2px' }}>Color por {colorPor === 'diam' ? 'diámetro' : colorPor === 'linea' ? 'línea' : colorPor === 'spool' ? 'spool' : colorPor === 'vel' ? 'velocidad' : colorPor === 'caudal' ? 'caudal' : colorPor === 'perdida' ? 'pérdida acumulada (informativa)' : 'espesor'}</div>
        {ley.map(([n, c]) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 16, background: c, display: 'inline-block', borderRadius: 2 }} />{n}</div>)}</>}
    </div>
  </div>;
}
