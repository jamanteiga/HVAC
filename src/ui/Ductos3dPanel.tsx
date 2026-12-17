import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AIRES, infoAire } from '../engine/ductos3d';
import { PALETA } from '../engine/ductos3d';
import type { Tramo3d } from '../engine/ductos3d';
import type { Dir3 } from '../engine/types';

const COL = { normal: 0x8fb4d9, sel: 0xf59e0b, hijo: 0x5b8fc4 };
const rotulo = (t: string, color: string, px = 64) => {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d')!;
  g.font = `bold ${px * 0.7}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, px / 2, px / 2 + 2);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); return sp;
};

/** Rótulo de línea: texto pequeño y negro intenso, de tamaño constante en pantalla. */
const etiquetaTexto = (t: string) => {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; g.font = 'bold 44px sans-serif'; const w = Math.ceil(g.measureText(t).width) + 12; c.width = w; c.height = 60;
  const g2 = c.getContext('2d')!; g2.font = 'bold 44px sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = '#000'; g2.fillText(t, w / 2, 32);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false }));
  const h = 0.016; sp.scale.set(h * w / 60, h, 1); sp.renderOrder = 5; return sp;
};
/** Contorno (rectángulo de esquinas redondeadas, círculo u óvalo) para el hueco del conducto. */
function trazar(p: THREE.Path, forma: Tramo3d['forma'], w: number, h: number) {
  if (forma === 'circ') { p.absarc(0, 0, w / 2, 0, Math.PI * 2, false); return; }
  const r = forma === 'oval' ? Math.min(w, h) / 2 : 0, x = -w / 2, y = -h / 2;
  if (r < 0.01) { p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.lineTo(x, y); return; }
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); p.lineTo(x + w, y + h - r); p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  p.lineTo(x + r, y + h); p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); p.lineTo(x, y + r); p.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
}
/** Conducto hueco: chapa de espesor `pared`, abierto por los dos extremos; eje local Z de longitud L (centrado). */
function geoHueco(t: Tramo3d, L: number): THREE.BufferGeometry {
  const w = t.forma === 'circ' ? t.d : t.a, h = t.forma === 'circ' ? t.d : t.h, e = Math.max(0.05, Math.min(t.pared, Math.min(w, h) / 4));
  const sh = new THREE.Shape(); trazar(sh, t.forma, w, h);
  const ho = new THREE.Path(); trazar(ho, t.forma, w - 2 * e, h - 2 * e); sh.holes.push(ho);
  const g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 48 }); g.translate(0, 0, -L / 2); return g;
}

export interface Api3d { vista: (v: 'planta' | 'alzado' | 'perfil' | 'iso') => void; zoomSel: () => void; captura: () => string | null }
export type ColorPor = 'ninguno' | 'aire' | 'diam' | 'linea' | 'espesor';
export interface Filtro3d { linea: string; aire: string; modo: 'atenuar' | 'ocultar' }
export interface InfoDibujo { uid: string | null; p: [number, number, number]; dir: Dir3; long: number }
export interface Props3d {
  /** paso de la malla del plano XY en mm (0 = sin malla) */ malla?: number; tramos: Tramo3d[]; etiquetas: Map<string, string>; seleccionado: string | null; seleccionados?: Set<string>;
  onSelect: (uid: string, multi?: boolean) => void; ajustar: number; /** botón derecho sobre un tramo (sin arrastrar) */ onContext?: (uid: string, x: number, y: number) => void;
  colorPor?: ColorPor; filtro?: Filtro3d; /** 0.15–1 */ opac?: number; /** planos de recorte [nx,ny,nz,const]: se oculta el lado negativo de cada uno */ planos?: number[][]; /** tramos cuya flecha es incongruente (se dibuja en rojo) */ flechasMal?: Set<string>; onFlecha?: (uid: string) => void; onEditar?: (uid: string) => void; onPunto?: (p: [number, number, number]) => void; /** líneas del tooltip que se muestra al dejar el puntero sobre un tramo */ info?: (uid: string) => string[];
  cotas?: boolean; onLong?: (uid: string, mm: number) => void; modo?: 'normal' | 'dibujo' | 'medir' | 'punto'; onDibujo?: (i: InfoDibujo) => void; avisos?: Set<string>; apiRef?: { current: Api3d | null };
}
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const tam = (t: Tramo3d) => Math.max(t.a, t.d, t.h);

/** Panel 3D de la red de conductos. Z hacia arriba; proa = +X, babor = +Y. Triada de ejes en la esquina inferior izquierda (X rojo, Y verde, Z azul). */
export function Ductos3dPanel(props: Props3d) {
  const { tramos, etiquetas, seleccionado, ajustar, malla = 1000, colorPor = 'ninguno', filtro, opac = 1, planos, cotas = false, modo = 'normal', avisos, seleccionados } = props;
  const host = useRef<HTMLDivElement>(null), ov = useRef<HTMLDivElement>(null);
  const st = useRef<{ fit: () => void; dibujar: () => void } | null>(null);
  const pr = useRef(props); pr.current = props;
  const [ley, setLey] = useState<[string, string][]>([]), [tip, setTip] = useState<string | null>(null), [hov, setHov] = useState<{ uid: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = host.current!; const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.autoClear = false;
    renderer.setClearColor(0xffffff, 1); el.appendChild(renderer.domElement); renderer.domElement.style.display = 'block'; renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    renderer.localClippingEnabled = true;
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, 1, 10, 1e7); cam.up.set(0, 0, 1); cam.position.set(-3000, -3000, 2400); // orientación por defecto: +X hacia la derecha, +Y hacia la izquierda, +Z arriba
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = false;
    scene.add(new THREE.AmbientLight(0xffffff, 0.7)); const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(-1, -2, 3); scene.add(dl);
    const grupo = new THREE.Group(); scene.add(grupo); const mallas: THREE.Mesh[] = [], manijas: THREE.Mesh[] = [], ghost = new THREE.Group(), medG = new THREE.Group(); scene.add(ghost, medG);
    let cotasEls: { el: HTMLInputElement; pos: THREE.Vector3 }[] = [], tramosAct: Tramo3d[] = [], rejMenor: THREE.LineSegments | null = null; const flechas: THREE.Mesh[] = [];
    // Triada de ejes (escena y cámara aparte, en la esquina inferior izquierda)
    const sc2 = new THREE.Scene(); const cam2 = new THREE.PerspectiveCamera(35, 1, 0.1, 100); cam2.up.set(0, 0, 1);
    ([['X', 0xe53935, [1, 0, 0]], ['Y', 0x2e9d44, [0, 1, 0]], ['Z', 0x1e63d6, [0, 0, 1]]] as [string, number, number[]][]).forEach(([n, c, v]) => {
      const dir = new THREE.Vector3(...v); sc2.add(new THREE.ArrowHelper(dir, new THREE.Vector3(), 1, c, 0.28, 0.16));
      const s = rotulo('+' + n, '#' + c.toString(16).padStart(6, '0'), 64); s.position.copy(dir.clone().multiplyScalar(1.45)); s.scale.set(0.8, 0.8, 0.8); sc2.add(s);
    });
    const rc = new THREE.Raycaster(); let w = 1, h = 1;
    const medir = () => { w = Math.max(50, el.clientWidth); h = Math.max(50, el.clientHeight); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const pintar = () => {
      if (rejMenor) { const dist = cam.position.distanceTo(ctl.target), pxmm = h / (2 * dist * Math.tan(cam.fov * Math.PI / 360)); rejMenor.visible = (pr.current.malla ?? 0) * pxmm >= 5; } // la malla fina solo se ve si las líneas quedan separadas
      { const dd = cam.position.distanceTo(ctl.target); manijas.forEach(m => m.scale.setScalar(Math.max(1, dd * 0.0065))); } // el punto de inserción mantiene un tamaño pequeño y constante en pantalla
      renderer.clippingPlanes = (pr.current.planos ?? []).map(q => new THREE.Plane(new THREE.Vector3(q[0], q[1], q[2]), q[3]));
      renderer.setViewport(0, 0, w, h); renderer.setScissorTest(false); renderer.clear(); renderer.render(scene, cam); renderer.clippingPlanes = [];
      const T = Math.round(Math.min(150, h * 0.34)); renderer.setViewport(6, 6, T, T); renderer.setScissor(6, 6, T, T); renderer.setScissorTest(true); renderer.clearDepth();
      cam2.position.copy(cam.position).sub(ctl.target).normalize().multiplyScalar(5.6); cam2.quaternion.copy(cam.quaternion); renderer.render(sc2, cam2); renderer.setScissorTest(false);
      for (const c of cotasEls) { const v = c.pos.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) c.el.style.display = 'none'; else { c.el.style.display = ''; c.el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`; } }
    };
    ctl.addEventListener('change', pintar);
    const rejilla = new THREE.Group(); scene.add(rejilla);
    const limpiar = (g: THREE.Group) => { while (g.children.length) { const o = g.children.pop()! as THREE.Mesh; o.geometry?.dispose?.(); } };
    const dibujar = () => {
      const P = pr.current, tr = P.tramos, et = P.etiquetas, sel = P.seleccionado, paso = P.malla ?? 1000, multi = P.seleccionados, opc = P.opac ?? 1, f = P.filtro;
      limpiar(grupo); limpiar(rejilla); mallas.length = 0; manijas.length = 0; flechas.length = 0; rejMenor = null; cotasEls.forEach(c => c.el.remove()); cotasEls = []; tramosAct = tr;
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
      const cp = P.colorPor ?? 'ninguno', clave = (t: Tramo3d) => (cp === 'diam' ? `Ø${Math.round(tam(t))}` : cp === 'linea' ? (t.linea || '(sin línea)') : cp === 'espesor' ? `e=${t.pared} mm` : cp === 'aire' ? t.aire : '');
      const cats = cp === 'diam' || cp === 'linea' || cp === 'espesor' ? [...new Set(tr.map(clave))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })) : [], colCat = new Map(cats.map((c, i) => [c, PALETA[i % PALETA.length]]));
      setLey(cats.map(c => [c, hex(colCat.get(c)!)]));
      const pasa = (t: Tramo3d) => (!f?.linea || t.linea === f.linea) && (!f?.aire || t.aire === f.aire);
      for (const t of tr) {
        const ok = pasa(t); if (!ok && f?.modo === 'ocultar') continue;
        const a = new THREE.Vector3(...t.p0), b = new THREE.Vector3(...t.p1), v = b.clone().sub(a), L = v.length(); if (L < 1e-6) continue; const u = v.clone().normalize();
        // Base del tramo: Z = sentido, X = ancho (horizontal; en tramos verticales, a lo largo de X), Y = alto
        const vert = Math.abs(u.z) > 0.9, ejeX = vert ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 0, 1)).normalize();
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ejeX, new THREE.Vector3().crossVectors(u, ejeX), u)), geo = geoHueco(t, L);
        const esSel = t.uid === sel || !!multi?.has(t.uid), col = esSel ? COL.sel : cp === 'aire' ? infoAire(t.aire).color : cp === 'ninguno' ? COL.normal : colCat.get(clave(t)) ?? COL.normal;
        const transp = !ok || opc < 1, mat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide, transparent: transp, opacity: !ok ? 0.1 : opc, depthWrite: !transp });
        const mesh = new THREE.Mesh(geo, mat), mid = a.clone().add(b).multiplyScalar(0.5); mesh.quaternion.copy(q); mesh.position.copy(mid); mesh.userData.uid = t.uid; grupo.add(mesh); if (ok) mallas.push(mesh);
        const roja = P.avisos?.has(t.uid); const ln = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: roja ? 0xdc2626 : 0x1f2937, transparent: !ok, opacity: !ok ? 0.12 : 1 })); ln.quaternion.copy(q); ln.position.copy(mid); grupo.add(ln);
        if (!ok) continue;
        const sz = tam(t), semi = (t.forma === 'circ' ? t.d : t.h) / 2, semiA = (t.forma === 'circ' ? t.d : t.a) / 2;
        // Flecha del sentido del aire, junto al conducto, del color de su clase
        const ai = infoAire(t.aire), wv = u.clone().multiplyScalar(t.flujo), La = Math.min(L * 0.9, Math.max(300, Math.min(900, L * 0.3))) * 0.5, rs = Math.min(28, Math.max(8, sz * 0.035)) * 0.5, hl = Math.min(La * 0.4, rs * 6);
        const off = vert ? new THREE.Vector3(1, 0, 0).multiplyScalar(semiA + rs * 4) : new THREE.Vector3(0, 0, semi + rs * 4);
        const amat = new THREE.MeshBasicMaterial({ color: P.flechasMal?.has(t.uid) ? 0xdc2626 : ai.color }), ini = mid.clone().add(off).sub(wv.clone().multiplyScalar(La / 2)), q2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), wv);
        const eje = new THREE.Mesh(new THREE.CylinderGeometry(rs, rs, La - hl, 12), amat); eje.quaternion.copy(q2); eje.position.copy(ini.clone().add(wv.clone().multiplyScalar((La - hl) / 2))); eje.userData.flecha = t.uid; grupo.add(eje); flechas.push(eje);
        const pta = new THREE.Mesh(new THREE.ConeGeometry(rs * 2.6, hl, 16), amat); pta.quaternion.copy(q2); pta.position.copy(ini.clone().add(wv.clone().multiplyScalar(La - hl / 2))); pta.userData.flecha = t.uid; grupo.add(pta); flechas.push(pta);
        const zona = new THREE.Mesh(new THREE.CylinderGeometry(rs * 3, rs * 3, La, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); zona.quaternion.copy(q2); zona.position.copy(ini.clone().add(wv.clone().multiplyScalar(La / 2))); zona.userData.flecha = t.uid; grupo.add(zona); flechas.push(zona); // zona de clic ampliada
        const e = et.get(t.uid); if (e) { const sp = etiquetaTexto(e); sp.position.copy(mid).add(off).add(new THREE.Vector3(0, 0, vert ? 0 : rs * 2 + 40)).add(vert ? new THREE.Vector3(rs * 3 + 30, 0, 0) : new THREE.Vector3()); grupo.add(sp); }
        // Cota editable: línea de cota paralela al tramo, con marcas en los extremos, y casilla con la longitud
        if (P.cotas) {
          const od = vert ? new THREE.Vector3(-(semiA + 160), 0, 0) : new THREE.Vector3(0, 0, -(semi + 160)), c0 = a.clone().add(od), c1 = b.clone().add(od), tk = vert ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 0, 60), tk2 = vert ? new THREE.Vector3(60, 0, 0) : tk;
          const pts = [c0, c1, c0.clone().sub(tk2), c0.clone().add(tk2), c1.clone().sub(tk2), c1.clone().add(tk2), a, c0, b, c1]; const g = new THREE.BufferGeometry().setFromPoints(pts);
          grupo.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1565c0 })));
          const inp = document.createElement('input'); inp.value = String(Math.round(t.long)); inp.title = 'Longitud (mm). Edítala aquí y pulsa Intro'; inp.dataset.testid = `cota-${t.uid}`; inp.setAttribute('data-testid', `cota-${t.uid}`);
          Object.assign(inp.style, { position: 'absolute', left: '0', top: '0', width: '58px', fontSize: '11px', padding: '0 2px', textAlign: 'center', border: '1px solid #1565c0', borderRadius: '3px', background: '#fff', color: '#000', pointerEvents: 'auto' });
          const conf = () => { const n = Number(inp.value.replace(',', '.')); if (Number.isFinite(n) && n > 0 && Math.round(n) !== Math.round(t.long)) pr.current.onLong?.(t.uid, n); else inp.value = String(Math.round(t.long)); };
          inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') inp.blur(); else if (ev.key === 'Escape') { inp.value = String(Math.round(t.long)); inp.blur(); } }); inp.addEventListener('blur', conf); inp.addEventListener('pointerdown', ev => ev.stopPropagation());
          ov.current?.appendChild(inp); cotasEls.push({ el: inp, pos: c0.clone().add(c1).multiplyScalar(0.5) });
        }
      }
      // Manija de extremo (arrastrar para alargar o acortar) del tramo seleccionado
      const ts = tr.find(t => t.uid === sel);
      if (ts && P.modo !== 'medir' && pasa(ts)) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false })); m.position.set(...ts.p1); m.renderOrder = 10; m.userData.manija = ts.uid; grupo.add(m); manijas.push(m); }
      pintar();
    };
    const dirV = (dir: THREE.Vector3, rad = 0) => { void rad; return dir; };
    const encuadrar = (bb: THREE.Box3, dir: THREE.Vector3) => {
      if (bb.isEmpty()) bb.set(new THREE.Vector3(-500, -500, -500), new THREE.Vector3(1500, 500, 500));
      const c = bb.getCenter(new THREE.Vector3()), r = Math.max(400, bb.getSize(new THREE.Vector3()).length() / 2), d = r / Math.sin((cam.fov * Math.PI / 180) / 2) * 0.9;
      ctl.target.copy(c); cam.position.copy(c).add(dirV(dir.clone().normalize()).multiplyScalar(d)); cam.near = d / 500; cam.far = d * 50; cam.updateProjectionMatrix(); ctl.update(); pintar();
    };
    const bbTodo = () => { const bb = new THREE.Box3(); mallas.forEach(m => bb.expandByObject(m)); return bb; };
    const fit = () => { const dir = cam.position.clone().sub(ctl.target).normalize(); if (!isFinite(dir.x) || dir.lengthSq() < 0.1) dir.set(-0.5, -0.7, 0.5).normalize(); encuadrar(bbTodo(), dir); };
    st.current = { fit, dibujar };
    const apiObj: Api3d = {
      vista: v => encuadrar(bbTodo(), v === 'planta' ? new THREE.Vector3(0, -0.001, 1) : v === 'alzado' ? new THREE.Vector3(0, -1, 0) : v === 'perfil' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-1, -1, 0.75)),
      zoomSel: () => { const bb = new THREE.Box3(), S = pr.current.seleccionados, u = pr.current.seleccionado; mallas.forEach(m => { if (m.userData.uid === u || S?.has(m.userData.uid)) bb.expandByObject(m); }); const dir = cam.position.clone().sub(ctl.target).normalize(); if (bb.isEmpty()) return fit(); encuadrar(bb, dir); },
      captura: () => { pintar(); try { return renderer.domElement.toDataURL('image/png'); } catch { return null; } },
    };
    if (pr.current.apiRef) pr.current.apiRef.current = apiObj;
    // Solo para pruebas de verificación (Playwright): posición en pantalla del centro de un tramo y del extremo
    const w2 = window as unknown as { __d3Pos?: (u: string, fin?: boolean) => [number, number] | null };
    w2.__d3Pos = (u, fin) => { const m = mallas.find(x => x.userData.uid === u); if (!m) return null; const p = fin ? new THREE.Vector3(...tramosAct.find(t => t.uid === u)!.p1) : m.position.clone(), v = p.project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    (w2 as unknown as { __d3Fl?: (u: string) => [number, number] | null }).__d3Fl = u => { const m = [...flechas].reverse().find(x => x.userData.flecha === u); if (!m) return null; const v = m.position.clone().project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    // ── Interacción ──
    const rayo = (e: MouseEvent) => { const b = renderer.domElement.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); return rc.ray; };
    const pick = (e: MouseEvent) => { rayo(e); return rc.intersectObjects(mallas, false)[0]; };
    let down: [number, number] | null = null, movido = false;
    let arr: { k: 'dib'; uid: string | null; p0: THREE.Vector3; info: InfoDibujo | null } | { k: 'ext'; uid: string; p0: THREE.Vector3; u: THREE.Vector3; long: number } | null = null;
    let medPts: THREE.Vector3[] = [];
    const lineaG = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, color: number, r: number) => {
      const v = b.clone().sub(a), L = v.length(); if (L < 1) return; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), new THREE.MeshBasicMaterial({ color, depthTest: false })); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.renderOrder = 9; g.add(m);
    };
    const punto = (g: THREE.Group, p: THREE.Vector3, color: number, r: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, depthTest: false })); m.position.copy(p); m.renderOrder = 9; g.add(m); };
    const pasoSnap = () => 50;
    renderer.domElement.addEventListener('pointerdown', e => {
      down = [e.clientX, e.clientY]; movido = false; if (e.button !== 0) return;
      const mh = (rayo(e), rc.intersectObjects(manijas, false)[0]);
      if (mh) { const t = tramosAct.find(x => x.uid === mh.object.userData.manija)!; arr = { k: 'ext', uid: t.uid, p0: new THREE.Vector3(...t.p0), u: new THREE.Vector3(...t.p1).sub(new THREE.Vector3(...t.p0)).normalize(), long: t.long }; ctl.enabled = false; e.stopPropagation(); return; }
      if (pr.current.modo === 'dibujo') { const hit = pick(e); if (hit) { const t = tramosAct.find(x => x.uid === hit.object.userData.uid)!; arr = { k: 'dib', uid: t.uid, p0: new THREE.Vector3(...t.p1), info: null }; ctl.enabled = false; e.stopPropagation(); } }
    }, true);
    let hovUid = '';
    renderer.domElement.addEventListener('pointerleave', () => { hovUid = ''; setHov(null); });
    renderer.domElement.addEventListener('pointermove', e => {
      if (!arr) {
        if (e.buttons) { if (hovUid) { hovUid = ''; setHov(null); } return; }
        const hit = pick(e), u = (hit?.object.userData.uid as string | undefined) ?? '', b = renderer.domElement.getBoundingClientRect();
        if (u) { hovUid = u; setHov({ uid: u, x: e.clientX - b.left, y: e.clientY - b.top }); } else if (hovUid) { hovUid = ''; setHov(null); }
        return;
      }
      if (hov !== null) setHov(null);
      const r = rayo(e);
      if (arr.k === 'ext') {
        const o = r.origin, d = r.direction, rr = arr.p0.clone().sub(o), bb = arr.u.dot(d), c = arr.u.dot(rr), f = d.dot(rr), den = 1 - bb * bb; if (den < 1e-6) return;
        let L = (bb * f - c) / den; L = Math.max(50, Math.round(L / pasoSnap()) * pasoSnap()); arr.long = L; limpiar(ghost);
        lineaG(ghost, arr.p0, arr.p0.clone().add(arr.u.clone().multiplyScalar(L)), 0xf59e0b, 14); punto(ghost, arr.p0.clone().add(arr.u.clone().multiplyScalar(L)), 0xf59e0b, 45); setTip(`Longitud ${L} mm`); pintar();
      } else {
        const plano = new THREE.Plane(), s = arr.p0;
        if (e.shiftKey) { const f = cam.getWorldDirection(new THREE.Vector3()); f.z = 0; if (f.lengthSq() < 1e-6) f.set(0, 1, 0); plano.setFromNormalAndCoplanarPoint(f.normalize(), s); } else plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), s);
        const q = r.intersectPlane(plano, new THREE.Vector3()); if (!q) return; const dl = q.clone().sub(s), ab = [Math.abs(dl.x), Math.abs(dl.y), Math.abs(dl.z)], k = ab.indexOf(Math.max(...ab));
        const long = Math.round(ab[k] / pasoSnap()) * pasoSnap(), sg = [dl.x, dl.y, dl.z][k] >= 0 ? '+' : '-', dir = (sg + 'XYZ'[k]) as Dir3; limpiar(ghost);
        if (long >= 50) { const fin = s.clone().add(new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).multiplyScalar(sg === '+' ? long : -long)); lineaG(ghost, s, fin, 0x1565c0, 14); punto(ghost, fin, 0x1565c0, 40); arr.info = { uid: arr.uid, p: [s.x, s.y, s.z], dir, long }; setTip(`Nuevo ramal ${dir} · ${long} mm${e.shiftKey ? '' : '  (Shift: plano vertical)'}`); } else { arr.info = null; setTip('Arrastra para fijar sentido y longitud'); }
        pintar();
      }
    });
    renderer.domElement.addEventListener('contextmenu', e => { e.preventDefault(); if (movido) return; const hit = pick(e); if (hit && pr.current.onContext) { pr.current.onSelect(hit.object.userData.uid); pr.current.onContext(hit.object.userData.uid, e.clientX, e.clientY); } });
    renderer.domElement.addEventListener('pointerup', e => {
      if (arr) { const a = arr; arr = null; ctl.enabled = true; limpiar(ghost); setTip(null); pintar(); if (a.k === 'ext') { if (Math.round(a.long) !== 0) pr.current.onLong?.(a.uid, a.long); return; } if (a.info) { pr.current.onDibujo?.(a.info); down = null; return; } }
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) movido = true;
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return; down = null; if (e.button !== 0) return;
      const hit = pick(e);
      if (pr.current.modo === 'punto' || pr.current.modo === 'medir') {
        if (!hit) return; const t = tramosAct.find(x => x.uid === hit.object.userData.uid)!, cand = [new THREE.Vector3(...t.p0), new THREE.Vector3(...t.p1), new THREE.Vector3(...t.p0).add(new THREE.Vector3(...t.p1)).multiplyScalar(0.5)];
        let p = hit.point.clone(), best = Math.max(150, t.long * 0.2); for (const c of cand) { const dd = c.distanceTo(hit.point); if (dd < best) { best = dd; p = c.clone(); } }
        if (pr.current.modo === 'punto') { pr.current.onPunto?.([p.x, p.y, p.z]); return; }
        if (medPts.length >= 2) medPts = []; medPts.push(p); limpiar(medG); medPts.forEach(q => punto(medG, q, 0xd32f2f, 28));
        if (medPts.length === 2) { const [A, B] = medPts; lineaG(medG, A, B, 0xd32f2f, 8); const d = B.clone().sub(A); setTip(`Distancia ${Math.round(d.length())} mm  ·  ΔX ${Math.round(d.x)}  ΔY ${Math.round(d.y)}  ΔZ ${Math.round(d.z)}`); } else setTip('Medir: elige el segundo punto'); pintar(); return;
      }
      if (hit) pr.current.onSelect(hit.object.userData.uid, e.ctrlKey || e.metaKey);
    });
    renderer.domElement.addEventListener('dblclick', e => {
      if (pr.current.modo !== 'normal') return; rayo(e); const hit = rc.intersectObjects([...flechas, ...mallas], false)[0]; if (!hit) return;
      const f = hit.object.userData.flecha as string | undefined; if (f) pr.current.onFlecha?.(f); else pr.current.onEditar?.(hit.object.userData.uid);
    });
    const ro = new ResizeObserver(() => { medir(); pintar(); }); ro.observe(el); medir(); pintar();
    (st.current as { limpiarMedida?: () => void }).limpiarMedida = () => { medPts = []; limpiar(medG); pintar(); };
    return () => { ro.disconnect(); ctl.dispose(); renderer.dispose(); renderer.domElement.remove(); cotasEls.forEach(c => c.el.remove()); st.current = null; if (pr.current.apiRef) pr.current.apiRef.current = null; };
  }, []);

  const firma = useRef('');
  useEffect(() => {
    st.current?.dibujar();
    // se reencuadra al añadir/quitar tramos o mover una línea principal (no al seleccionar)
    const f = `${tramos.length}|${tramos.filter(t => t.uid).map(t => t.p0.join(',')).slice(0, 1).join('')}|${tramos.reduce((n, t) => n + t.p1[0] + t.p1[1] + t.p1[2], 0)}`;
    if (tramos.length && f !== firma.current) { firma.current = f; st.current?.fit(); }
  }, [tramos, etiquetas, seleccionado, seleccionados, malla, colorPor, filtro, opac, planos, cotas, avisos, props.flechasMal]);
  useEffect(() => { if (ajustar) st.current?.fit(); }, [ajustar]);
  useEffect(() => { if (modo !== 'medir') { (st.current as { limpiarMedida?: () => void } | null)?.limpiarMedida?.(); if (modo === 'normal') setTip(null); } if (modo === 'medir') setTip('Medir: elige el primer punto (se ajusta a extremos y centro)'); if (modo === 'punto') setTip('Designa el punto: haz clic sobre un tramo (se ajusta a extremos y centro)'); if (modo === 'dibujo') setTip('Dibujar: arrastra desde un tramo para crear un ramal'); }, [modo]);
  return <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 120, overflow: 'hidden' }}>
    <div ref={host} data-testid="ductos3d-canvas" style={{ width: '100%', height: '100%', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 4, overflow: 'hidden', cursor: modo === 'normal' ? undefined : 'crosshair' }} />
    {hov && props.info && <div data-testid="tooltip3d" style={{ position: 'absolute', left: Math.min(hov.x + 14, Math.max(0, (host.current?.clientWidth ?? 600) - 250)), top: hov.y + 16, background: 'rgba(30,30,30,.93)', color: '#fff', fontSize: 12, lineHeight: 1.45, padding: '6px 10px', borderRadius: 6, pointerEvents: 'none', whiteSpace: 'pre', zIndex: 5, boxShadow: '0 2px 8px rgba(0,0,0,.35)' }}>{props.info(hov.uid).join('\n')}</div>}
    <div ref={ov} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }} />
    {tip && <div data-testid="tip3d" style={{ position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', background: 'rgba(0,0,0,.78)', color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 6, pointerEvents: 'none', whiteSpace: 'nowrap' }}>{tip}</div>}
    <div data-testid="leyenda-aire" style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,.92)', border: '1px solid #cbd5e1', borderRadius: 6, padding: '4px 8px', fontSize: 11, color: '#000', pointerEvents: 'none', maxHeight: '60%', overflow: 'hidden' }}>
      <div style={{ fontWeight: 700, marginBottom: 2 }}>Sentido del aire</div>
      {AIRES.map(a => <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: hex(a.color), fontWeight: 700 }}>➔</span>{a.nombre} ({a.abr})</div>)}
      {ley.length > 0 && <><div style={{ fontWeight: 700, margin: '6px 0 2px' }}>Color por {colorPor === 'diam' ? 'diámetro' : colorPor === 'linea' ? 'línea' : 'espesor'}</div>
        {ley.map(([n, c]) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, background: c, display: 'inline-block', borderRadius: 2 }} />{n}</div>)}</>}
    </div>
  </div>;
}
