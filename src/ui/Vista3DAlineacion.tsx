import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface VAlin { x1: number; y1: number; z1: number; x2: number; y2: number; z2: number; theta: number; q1?: { x: number; y: number } | null }
const fmt = (v: number, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function etiqueta(txt: string, color = '#111', esc = 1): THREE.Sprite {
  const c = document.createElement('canvas'); c.width = 640; c.height = 128;
  const g = c.getContext('2d')!; g.font = 'bold 64px Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(txt, 320, 64); g.fillStyle = color; g.fillText(txt, 320, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  s.scale.set(5 * esc, esc, 1); s.renderOrder = 10; return s;
}

/** Vista 3D de P1, P2, la normal a la cara de P1 y (si se pide) el P1 corregido. Escala real (sin exagerar). Controles tipo CAD. */
export function Vista3DAlineacion({ d }: { d: VAlin }) {
  const host = useRef<HTMLDivElement>(null);
  const orient = useRef<{ dir: THREE.Vector3; up: THREE.Vector3 } | null>(null);
  const api = useRef<{ vista: (v: 'planta' | 'alzado' | 'perfil' | 'iso' | 'todo') => void } | null>(null);

  useEffect(() => {
    const el = host.current!; const W = el.clientWidth || 600, H = 460;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H);
    renderer.setClearColor(0xf7f7f7); el.innerHTML = ''; el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, 0.5, 1e6); cam.up.set(0, 0, 1);
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.zoomToCursor = true;
    ctl.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };

    const cx = (d.x1 + d.x2) / 2, cy = (d.y1 + d.y2) / 2, cz = (d.z1 + d.z2) / 2;
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x - cx, y - cy, z - cz);
    const t = d.theta * Math.PI / 180, n = new THREE.Vector3(Math.cos(t), Math.sin(t), 0), tt = new THREE.Vector3(-Math.sin(t), Math.cos(t), 0);
    const p1 = P(d.x1, d.y1, d.z1), p2 = P(d.x2, d.y2, d.z2), p2s = P(d.x2, d.y2, d.z1);
    const dv = new THREE.Vector3().subVectors(p2, p1), along = dv.dot(n), lat = dv.dot(tt);
    const L = Math.max(Math.hypot(dv.x, dv.y), Math.abs(dv.z), 200), u = L / 40;

    const linea = (pts: THREE.Vector3[], color: number, dash = false) => {
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const m = dash ? new THREE.LineDashedMaterial({ color, dashSize: u * 1.5, gapSize: u }) : new THREE.LineBasicMaterial({ color });
      const l = new THREE.Line(g, m); if (dash) l.computeLineDistances(); scene.add(l); return l;
    };
    const punto = (p: THREE.Vector3, color: number, r = 0.8) => { const m = new THREE.Mesh(new THREE.SphereGeometry(u * r, 16, 12), new THREE.MeshBasicMaterial({ color })); m.position.copy(p); scene.add(m); };
    const txt = (s: string, p: THREE.Vector3, color?: string, k = 5) => { const sp = etiqueta(s, color, u * k); sp.position.copy(p); scene.add(sp); };
    const arriba = new THREE.Vector3(0, 0, u * 3);

    // cara de P1: plano perpendicular a la normal
    const S = L * 0.45, cara = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    cara.setRotationFromMatrix(new THREE.Matrix4().makeBasis(tt, new THREE.Vector3(0, 0, 1), n)); cara.position.copy(p1); scene.add(cara);
    const borde = new THREE.LineSegments(new THREE.EdgesGeometry(cara.geometry), new THREE.LineBasicMaterial({ color: 0xe08a00 })); borde.quaternion.copy(cara.quaternion); borde.position.copy(p1); scene.add(borde);

    // normal a la cara (recta que sale de P1), a la cota de P1
    const ext = Math.max(Math.abs(along), L * 0.5) * 1.15, s = along >= 0 ? 1 : -1;
    linea([p1.clone().addScaledVector(n, -s * L * 0.2), p1.clone().addScaledVector(n, s * ext)], 0xe08a00, true);
    txt('normal a la cara', p1.clone().addScaledVector(n, -s * L * 0.2).add(arriba), '#e08a00', 3.5);
    // proyección de P2 en planta y desviación lateral
    const pn = p1.clone().addScaledVector(n, along);   // punto de la normal a la altura de P2'
    linea([p2, p2s], 0x888888, true); linea([p1, p2s], 0x999999, true);
    punto(p2s, 0x999999, 0.45); txt("P2'", p2s.clone().sub(arriba), '#777', 3.5);
    linea([pn, p2s], Math.abs(lat) < 0.001 ? 0x2e9e2e : 0xd00000);
    if (Math.abs(lat) > 0.005) txt('desv. ' + fmt(lat, 3), pn.clone().add(p2s).multiplyScalar(0.5).addScaledVector(tt, u * 7).sub(arriba), Math.abs(lat) < 0.001 ? '#2e9e2e' : '#d00000', 3.5);
    txt('ΔZ ' + fmt(d.z2 - d.z1), p2.clone().add(p2s).multiplyScalar(0.5).add(tt.clone().multiplyScalar(u * 8)), '#555', 3.5);

    // tubo P1–P2
    const dir = new THREE.Vector3().subVectors(p2, p1), tubo = new THREE.Mesh(new THREE.CylinderGeometry(u * 0.35, u * 0.35, dir.length(), 12), new THREE.MeshBasicMaterial({ color: 0x1f6fd1 }));
    tubo.position.copy(p1).add(p2).multiplyScalar(0.5); tubo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); scene.add(tubo);
    punto(p1, 0x000000); punto(p2, 0xd00000);
    txt('P1', p1.clone().add(arriba), '#000', 6); txt('P2', p2.clone().add(arriba), '#d00000', 6);

    // P1 corregido (opción A): P2 queda sobre la normal y a α°
    const box: THREE.Vector3[] = [p1, p2, p2s, pn, p1.clone().addScaledVector(n, s * ext)];
    if (d.q1) {
      const q = P(d.q1.x, d.q1.y, d.z1); punto(q, 0x2e9e2e, 0.7); linea([q, p2], 0x2e9e2e);
      linea([p1, q], 0x2e9e2e, true); txt('P1 corregido', q.clone().add(arriba), '#2e9e2e', 4.5); box.push(q);
    }
    // ejes X rojo, Y verde, Z azul
    const o = P(Math.min(d.x1, d.x2) - L * 0.1, Math.min(d.y1, d.y2) - L * 0.1, Math.min(d.z1, d.z2));
    [[1, 0, 0, 0xff0000, 'X'], [0, 1, 0, 0x00a000, 'Y'], [0, 0, 1, 0x0050ff, 'Z']].forEach(([x, y, z, c, nm]: any) => {
      const e = o.clone().add(new THREE.Vector3(x, y, z).multiplyScalar(L * 0.2)); linea([o, e], c); txt(nm, e.clone().add(new THREE.Vector3(x, y, z).multiplyScalar(u * 2)), '#' + c.toString(16).padStart(6, '0'), 3.5); box.push(e);
    });
    box.push(o);
    const rej = new THREE.GridHelper(L * 2, 20, 0xbbbbbb, 0xe0e0e0); rej.rotateX(Math.PI / 2); rej.position.set(0, 0, p1.z); scene.add(rej);

    const caja = new THREE.Box3(); box.forEach(v => caja.expandByPoint(v)); caja.expandByPoint(p1.clone().addScaledVector(tt, S / 2)); caja.expandByPoint(p1.clone().addScaledVector(tt, -S / 2));
    const centro = caja.getCenter(new THREE.Vector3()), radio = caja.getBoundingSphere(new THREE.Sphere()).radius * 1.15;
    const vfov = cam.fov * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * (W / H)), dist = radio / Math.sin(Math.min(vfov, hfov) / 2);
    const ajustar = (dr: THREE.Vector3, up: THREE.Vector3) => { cam.up.copy(up); cam.position.copy(centro).add(dr.clone().normalize().multiplyScalar(dist)); ctl.target.copy(centro); ctl.update(); };
    const vista = (v: 'planta' | 'alzado' | 'perfil' | 'iso' | 'todo') => {
      if (v === 'todo') { ajustar(cam.position.clone().sub(ctl.target), cam.up.clone()); return; }
      const dr = { planta: [0, 0, 1], alzado: [0, -1, 0.25], perfil: [1, 0, 0.25], iso: [0.9, -1, 1.1] }[v];
      ajustar(new THREE.Vector3(...(dr as [number, number, number])), new THREE.Vector3(...(v === 'planta' ? [0, 1, 0] : [0, 0, 1]) as [number, number, number]));
    };
    api.current = { vista };
    ctl.addEventListener('change', () => { orient.current = { dir: cam.position.clone().sub(ctl.target), up: cam.up.clone() }; });
    if (orient.current) ajustar(orient.current.dir, orient.current.up); else vista('iso');
    const dbl = () => vista('todo'); renderer.domElement.addEventListener('dblclick', dbl);   // doble clic = zoom extensión

    let raf = 0; const loop = () => { raf = requestAnimationFrame(loop); ctl.update(); renderer.render(scene, cam); }; loop();
    return () => { cancelAnimationFrame(raf); renderer.domElement.removeEventListener('dblclick', dbl); ctl.dispose(); renderer.dispose(); el.innerHTML = ''; };
  }, [d.x1, d.y1, d.z1, d.x2, d.y2, d.z2, d.theta, d.q1?.x, d.q1?.y]);

  const btn: React.CSSProperties = { padding: '3px 10px', border: '1px solid #888', borderRadius: 4, background: '#fff', color: '#111', cursor: 'pointer', fontSize: 12 };
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, padding: 6, flexWrap: 'wrap' }}>
        {(['iso', 'planta', 'alzado', 'perfil', 'todo'] as const).map(v => <button key={v} style={btn} onClick={() => api.current?.vista(v)}>{{ iso: 'Isométrica', planta: 'Planta', alzado: 'Alzado', perfil: 'Perfil', todo: 'Zoom todo' }[v]}</button>)}
        <span style={{ fontSize: 11, color: '#555', alignSelf: 'center' }}>Clic izq. girar · rueda zoom (hacia el cursor) · botón central o derecho desplazar · doble clic = zoom todo</span>
      </div>
      <div ref={host} style={{ width: '100%', height: 460 }} />
    </div>
  );
}
