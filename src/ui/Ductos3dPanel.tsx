import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AIRES, infoAire } from '../engine/ductos3d';
import type { Tramo3d } from '../engine/ductos3d';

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

/** Panel 3D de la red de conductos. Z hacia arriba; proa = +X, estribor = +Y. Triada de ejes en la esquina inferior izquierda (X rojo, Y verde, Z azul). */
export function Ductos3dPanel({ tramos, etiquetas, seleccionado, onSelect, ajustar, onContext, malla = 1000 }: { /** paso de la malla del plano XY en mm (0 = sin malla) */ malla?: number; tramos: Tramo3d[]; etiquetas: Map<string, string>; seleccionado: string | null; onSelect: (uid: string) => void; ajustar: number; /** botón derecho sobre un tramo (sin arrastrar): uid y posición en pantalla */ onContext?: (uid: string, x: number, y: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const st = useRef<{ fit: () => void; dibujar: (t: Tramo3d[], e: Map<string, string>, s: string | null, malla: number) => void } | null>(null);
  const cb = useRef(onSelect); cb.current = onSelect; const cx = useRef(onContext); cx.current = onContext;

  useEffect(() => {
    const el = host.current!; const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.autoClear = false;
    renderer.setClearColor(0xffffff, 1); el.appendChild(renderer.domElement); renderer.domElement.style.display = 'block'; renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, 1, 10, 1e7); cam.up.set(0, 0, 1); cam.position.set(-3000, -3000, 2400); // orientación por defecto: +X hacia la derecha, +Y hacia la izquierda, +Z arriba
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = false;
    scene.add(new THREE.AmbientLight(0xffffff, 0.7)); const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(-1, -2, 3); scene.add(dl);
    const grupo = new THREE.Group(); scene.add(grupo); const mallas: THREE.Mesh[] = [];
    // Triada de ejes (escena y cámara aparte, en la esquina inferior izquierda)
    const sc2 = new THREE.Scene(); const cam2 = new THREE.PerspectiveCamera(35, 1, 0.1, 100); cam2.up.set(0, 0, 1);
    ([['X', 0xe53935, [1, 0, 0]], ['Y', 0x2e9d44, [0, 1, 0]], ['Z', 0x1e63d6, [0, 0, 1]]] as [string, number, number[]][]).forEach(([n, c, v]) => {
      const dir = new THREE.Vector3(...v); sc2.add(new THREE.ArrowHelper(dir, new THREE.Vector3(), 1, c, 0.28, 0.16));
      const s = rotulo('+' + n, '#' + c.toString(16).padStart(6, '0'), 64); s.position.copy(dir.clone().multiplyScalar(1.45)); s.scale.set(0.8, 0.8, 0.8); sc2.add(s);
    });
    const rc = new THREE.Raycaster(); let w = 1, h = 1;
    const medir = () => { w = Math.max(50, el.clientWidth); h = Math.max(50, el.clientHeight); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const pintar = () => {
      renderer.setViewport(0, 0, w, h); renderer.setScissorTest(false); renderer.clear(); renderer.render(scene, cam);
      const T = Math.round(Math.min(150, h * 0.34)); renderer.setViewport(6, 6, T, T); renderer.setScissor(6, 6, T, T); renderer.setScissorTest(true); renderer.clearDepth();
      cam2.position.copy(cam.position).sub(ctl.target).normalize().multiplyScalar(5.6); cam2.quaternion.copy(cam.quaternion); renderer.render(sc2, cam2); renderer.setScissorTest(false);
    };
    ctl.addEventListener('change', pintar);
    const rejilla = new THREE.Group(); scene.add(rejilla);
    const dibujar = (tr: Tramo3d[], et: Map<string, string>, sel: string | null, paso: number) => {
      while (grupo.children.length) { const o = grupo.children.pop()!; (o as any).geometry?.dispose?.(); }
      while (rejilla.children.length) { const o = rejilla.children.pop()!; (o as any).geometry?.dispose?.(); }
      mallas.length = 0;
      // Malla del plano XY (z = 0), con paso editable; cubre la red y el origen
      if (paso > 0) {
        let m = 0; for (const t of tr) for (const p of [t.p0, t.p1]) m = Math.max(m, Math.abs(p[0]), Math.abs(p[1]));
        let half = Math.ceil((m + 2 * paso) / paso) * paso; const maxN = 150; if (half / paso > maxN) half = maxN * paso;
        const pos: number[] = [], eje: number[] = [];
        for (let k = -half; k <= half + 1e-6; k += paso) { const dst = Math.abs(k) < 1e-6 ? eje : pos; dst.push(-half, k, 0, half, k, 0, k, -half, 0, k, half, 0); }
        const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rejilla.add(new THREE.LineSegments(g1, new THREE.LineBasicMaterial({ color: 0xcfd8dc })));
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(eje, 3)); rejilla.add(new THREE.LineSegments(g2, new THREE.LineBasicMaterial({ color: 0x78909c })));
      }
      for (const t of tr) {
        const a = new THREE.Vector3(...t.p0), b = new THREE.Vector3(...t.p1), v = b.clone().sub(a), L = v.length(); if (L < 1e-6) continue; const u = v.clone().normalize();
        // Base del tramo: Z = sentido, X = ancho (horizontal; en tramos verticales, a lo largo de X), Y = alto
        const vert = Math.abs(u.z) > 0.9, ejeX = vert ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 0, 1)).normalize();
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ejeX, new THREE.Vector3().crossVectors(u, ejeX), u)), geo = geoHueco(t, L);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: t.uid === sel ? COL.sel : COL.normal, metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide }));
        const mid = a.clone().add(b).multiplyScalar(0.5); mesh.quaternion.copy(q); mesh.position.copy(mid); mesh.userData.uid = t.uid; grupo.add(mesh); mallas.push(mesh);
        const ln = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x1f2937 })); ln.quaternion.copy(q); ln.position.copy(mid); grupo.add(ln);
        const tam = Math.max(t.a, t.d, t.h), semi = (t.forma === 'circ' ? t.d : t.h) / 2;
        // Flecha del sentido del aire, junto al conducto, del color de su clase
        const ai = infoAire(t.aire), w = u.clone().multiplyScalar(t.flujo), La = Math.min(L * 0.9, Math.max(300, Math.min(900, L * 0.3))), rs = Math.min(28, Math.max(8, tam * 0.035)), hl = Math.min(La * 0.4, rs * 6);
        const off = vert ? new THREE.Vector3(1, 0, 0).multiplyScalar((t.forma === 'circ' ? t.d : t.a) / 2 + rs * 4) : new THREE.Vector3(0, 0, semi + rs * 4);
        const mat = new THREE.MeshBasicMaterial({ color: ai.color }), ini = mid.clone().add(off).sub(w.clone().multiplyScalar(La / 2));
        const q2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), w);
        const eje = new THREE.Mesh(new THREE.CylinderGeometry(rs, rs, La - hl, 12), mat); eje.quaternion.copy(q2); eje.position.copy(ini.clone().add(w.clone().multiplyScalar((La - hl) / 2))); grupo.add(eje);
        const pta = new THREE.Mesh(new THREE.ConeGeometry(rs * 2.6, hl, 16), mat); pta.quaternion.copy(q2); pta.position.copy(ini.clone().add(w.clone().multiplyScalar(La - hl / 2))); grupo.add(pta);
        const e = et.get(t.uid); if (e) { const sp = etiquetaTexto(e); sp.position.copy(mid).add(off).add(new THREE.Vector3(0, 0, vert ? 0 : rs * 6 + 20)).add(vert ? new THREE.Vector3(rs * 6, 0, 0) : new THREE.Vector3()); grupo.add(sp); }
      }
      pintar();
    };
    const fit = () => {
      const bb = new THREE.Box3(); mallas.forEach(m => bb.expandByObject(m)); if (bb.isEmpty()) { bb.set(new THREE.Vector3(-500, -500, -500), new THREE.Vector3(1500, 500, 500)); }
      const c = bb.getCenter(new THREE.Vector3()), r = Math.max(600, bb.getSize(new THREE.Vector3()).length() / 2); const d = r / Math.sin((cam.fov * Math.PI / 180) / 2) * 0.9;
      const dir = cam.position.clone().sub(ctl.target).normalize(); if (!isFinite(dir.x) || dir.lengthSq() < 0.1) dir.set(-0.5, -0.7, 0.5).normalize();
      ctl.target.copy(c); cam.position.copy(c).add(dir.multiplyScalar(d)); cam.near = d / 500; cam.far = d * 50; cam.updateProjectionMatrix(); ctl.update(); pintar();
    };
    st.current = { fit, dibujar };
    // Solo para pruebas de verificación (Playwright): posición en pantalla del centro de un tramo
    (window as unknown as { __d3Pos?: (u: string) => [number, number] | null }).__d3Pos = u => { const m = mallas.find(x => x.userData.uid === u); if (!m) return null; const v = m.position.clone().project(cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };
    let down: [number, number] | null = null, movido = false;
    const pick = (e: MouseEvent) => { const b = renderer.domElement.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); return rc.intersectObjects(mallas, false)[0]; };
    renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; movido = false; });
    // Botón derecho: menú del tramo (si el botón derecho se usó para desplazar la vista, no se abre)
    renderer.domElement.addEventListener('contextmenu', e => { e.preventDefault(); if (movido) return; const hit = pick(e); if (hit && cx.current) { cb.current(hit.object.userData.uid); cx.current(hit.object.userData.uid, e.clientX, e.clientY); } });
    renderer.domElement.addEventListener('pointerup', e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) movido = true;
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return; down = null;
      const b = renderer.domElement.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam);
      const hit = rc.intersectObjects(mallas, false)[0]; if (hit) cb.current(hit.object.userData.uid);
    });
    const ro = new ResizeObserver(() => { medir(); pintar(); }); ro.observe(el); medir(); pintar();
    return () => { ro.disconnect(); ctl.dispose(); renderer.dispose(); renderer.domElement.remove(); st.current = null; };
  }, []);

  const firma = useRef('');
  useEffect(() => {
    st.current?.dibujar(tramos, etiquetas, seleccionado, malla);
    // se reencuadra al añadir/quitar tramos o mover una línea principal (no al seleccionar)
    const f = `${tramos.length}|${tramos.filter(t => t.uid).map(t => t.p0.join(',')).slice(0, 1).join('')}|${tramos.reduce((n, t) => n + t.p1[0] + t.p1[1] + t.p1[2], 0)}`;
    if (tramos.length && f !== firma.current) { firma.current = f; st.current?.fit(); }
  }, [tramos, etiquetas, seleccionado, malla]);
  useEffect(() => { if (ajustar) st.current?.fit(); }, [ajustar]);
  return <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 120 }}>
    <div ref={host} data-testid="ductos3d-canvas" style={{ width: '100%', height: '100%', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 4, overflow: 'hidden' }} />
    <div data-testid="leyenda-aire" style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,.92)', border: '1px solid #cbd5e1', borderRadius: 6, padding: '4px 8px', fontSize: 11, color: '#000', pointerEvents: 'none' }}>
      <div style={{ fontWeight: 700, marginBottom: 2 }}>Sentido del aire</div>
      {AIRES.map(a => <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#' + a.color.toString(16).padStart(6, '0'), fontWeight: 700 }}>➔</span>{a.nombre} ({a.abr})</div>)}
    </div>
  </div>;
}
