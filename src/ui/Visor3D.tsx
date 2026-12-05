import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Escena, Forma, Pieza } from '../engine/escena3d';

function shapeDe(f: Forma): THREE.Shape {
  const s = new THREE.Shape();
  if (f.t === 'circ') { s.absarc(0, 0, f.d / 2, 0, Math.PI * 2, false); return s; }
  const w = f.w / 2, h = f.h / 2;
  if (f.t === 'oval') {
    const r = Math.min(w, h);
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI * 1.5, false); return s;
  }
  const r = Math.min(f.r ?? 0, w, h);
  if (r <= 0.01) { s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.closePath(); return s; }
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false); return s;
}
const TRAMO = '#8fb4d9';
const hueco = (f: Forma): THREE.Path => shapeDe(f);
const mat = (c: string, doble = false) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.35, roughness: 0.55, side: doble ? THREE.DoubleSide : THREE.FrontSide });
const borde = (g: THREE.BufferGeometry) => new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: 0x333333 }));

function extrusion(outer: THREE.Shape, holes: THREE.Path[], depth: number) {
  outer.holes = holes;
  return new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 48 });
}

function objetoPieza(p: Pieza): THREE.Object3D {
  const g = new THREE.Group();
  if (p.k === 'placa') {
    const holes: THREE.Path[] = [];
    if (p.hueco) holes.push(hueco(p.hueco));
    (p.agujeros ?? []).forEach(a => { const h = new THREE.Path(); h.absarc(a.x, a.y, a.d / 2, 0, Math.PI * 2, true); holes.push(h); });
    const geo = extrusion(shapeDe(p.forma), holes, p.t); geo.translate(0, 0, p.z - p.t / 2);
    g.add(new THREE.Mesh(geo, mat(p.color)), borde(geo));
  } else if (p.k === 'tubo') {
    const geo = extrusion(shapeDe(p.forma), [hueco(reducir(p.forma, p.pared))], p.largo); geo.translate(0, 0, p.z - p.largo / 2);
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
  } else if (p.k === 'codoRect') {
    // sección W×H barrida sobre un arco de radio R (a eje) y ángulo X, en el plano XZ
    const X = p.X * Math.PI / 180;
    const Rc = p.R;
    class Arco extends THREE.Curve<THREE.Vector3> { constructor() { super(); } getPoint(t: number, o = new THREE.Vector3()) { return o.set(Rc * (1 - Math.cos(t * X)), 0, Rc * Math.sin(t * X)); } }
    const curva = new Arco();
    const sh = shapeDe({ t: 'rect', w: p.W, h: p.H });
    const geo = extrusionCurva(sh, hueco({ t: 'rect', w: p.W - 2 * p.pared, h: p.H - 2 * p.pared }), curva, Math.max(24, Math.round(p.X / 2)));
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
    // tramos rectos de conducto en ambos extremos, para ver el encaje
    const Lt = Math.max(p.W, p.H) * 1.5, E = new THREE.Vector3(Rc * (1 - Math.cos(X)), 0, Rc * Math.sin(X)), tg = new THREE.Vector3(Math.sin(X), 0, Math.cos(X));
    const ext = hueco({ t: 'rect', w: p.W - 2 * p.pared, h: p.H - 2 * p.pared });
    [new THREE.LineCurve3(new THREE.Vector3(0, 0, -Lt), new THREE.Vector3(0, 0, 0)), new THREE.LineCurve3(E, E.clone().addScaledVector(tg, Lt))].forEach(c => {
      const gg = extrusionCurva(sh, ext, c, 1); g.add(new THREE.Mesh(gg, mat(TRAMO, true)), borde(gg));
    });
  } else if (p.k === 'alabe') {
    const X = p.X * Math.PI / 180, n = Math.max(12, Math.round(p.X / 3)), pts: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) { const a = X * i / n, x = p.r * (1 - Math.cos(a)) + 0 , z = p.r * Math.sin(a); pts.push(x, -p.H / 2, z, x, p.H / 2, z); }
    for (let i = 0; i < n; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat(p.color, true)));
  } else if (p.k === 'gajos') {
    return gajos(p);
  }
  return g;
}

/** Contorno interior de una forma reducida en `t` por cada lado. */
function reducir(f: Forma, t: number): Forma {
  if (f.t === 'circ') return { t: 'circ', d: Math.max(1, f.d - 2 * t) };
  if (f.t === 'oval') return { t: 'oval', w: Math.max(1, f.w - 2 * t), h: Math.max(1, f.h - 2 * t) };
  return { t: 'rect', w: Math.max(1, f.w - 2 * t), h: Math.max(1, f.h - 2 * t), r: Math.max(0, (f.r ?? 0) - t) };
}

/** Barrido de un anillo (forma exterior − hueco) a lo largo de una curva en el plano XZ. */
function extrusionCurva(outer: THREE.Shape, inner: THREE.Path, curva: THREE.Curve<THREE.Vector3>, pasos: number) {
  const anillo = (pts: THREE.Vector2[], invertir: boolean) => {
    const pos: number[] = [], idx: number[] = []; const m = pts.length;
    for (let i = 0; i <= pasos; i++) {
      const t = i / pasos, c = curva.getPoint(t), tg = curva.getTangent(t);
      // eje Y global como "alto"; eje lateral en el plano de curvatura
      const lat = new THREE.Vector3(tg.z, 0, -tg.x).normalize();
      pts.forEach(q => { const v = c.clone().addScaledVector(lat, q.x).add(new THREE.Vector3(0, q.y, 0)); pos.push(v.x, v.y, v.z); });
    }
    for (let i = 0; i < pasos; i++) for (let j = 0; j < m; j++) {
      const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m;
      if (invertir) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const e = anillo(outer.getPoints(12), false), i = anillo(inner.getPoints(12), true);
  const fusion = new THREE.BufferGeometry();
  const pe = e.getAttribute('position'), pi = i.getAttribute('position'), off = pe.count;
  fusion.setAttribute('position', new THREE.Float32BufferAttribute([...Array.from(pe.array), ...Array.from(pi.array)], 3));
  fusion.setIndex([...Array.from(e.getIndex()!.array), ...Array.from(i.getIndex()!.array).map(v => v + off)]);
  fusion.computeVertexNormals(); return fusion;
}

/** Codo por gajos: cilindros recortados a inglete a lo largo de la línea media. */
function gajos(p: Extract<Pieza, { k: 'gajos' }>): THREE.Object3D {
  const g = new THREE.Group(), n = Math.max(2, p.n), Z = p.Z * Math.PI / 180, a = Z / (n - 1), R = p.R;
  const V = (j: number) => { const ang = (2 * j - 1) * a / 2, r = R / Math.cos(a / 2); return new THREE.Vector3(r * Math.cos(ang), 0, r * Math.sin(ang)); };
  // Puntos de la poligonal: T0, V1..V(n-1), fin
  const poli: THREE.Vector3[] = [new THREE.Vector3(R, 0, 0)];
  for (let j = 1; j < n; j++) poli.push(V(j));
  poli.push(new THREE.Vector3(R * Math.cos(Z), 0, R * Math.sin(Z)));
  const m = mat(p.color, true), Y = new THREE.Vector3(0, 1, 0);
  const dirs = Array.from({ length: n }, (_, j) => poli[j + 1].clone().sub(poli[j]).normalize());
  const normal = (k: number) => (k === 0 ? dirs[0].clone() : k === n ? dirs[n - 1].clone() : dirs[k - 1].clone().add(dirs[k]).normalize());
  for (let j = 0; j < n; j++) {
    // cilindro de eje d entre los planos de junta de sus dos extremos (corte a inglete)
    const d = dirs[j], u = new THREE.Vector3().crossVectors(d, Y).normalize(), w = new THREE.Vector3().crossVectors(d, u).normalize();
    const nA = normal(j), nB = normal(j + 1), N = 48, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i < N; i++) {
      const th = 2 * Math.PI * i / N, c = poli[j].clone().addScaledVector(u, p.D / 2 * Math.cos(th)).addScaledVector(w, p.D / 2 * Math.sin(th));
      const tA = poli[j].clone().sub(c).dot(nA) / d.dot(nA), tB = poli[j + 1].clone().sub(c).dot(nB) / d.dot(nB);
      const PA = c.clone().addScaledVector(d, tA), PB = c.clone().addScaledVector(d, tB);
      pos.push(PA.x, PA.y, PA.z, PB.x, PB.y, PB.z);
    }
    for (let i = 0; i < N; i++) { const a0 = 2 * i, b0 = 2 * ((i + 1) % N); idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, m), borde(geo));
  }
  const Lt = p.D * 1.5;
  [[poli[0], dirs[0].clone().negate()], [poli[n], dirs[n - 1]]].forEach(([o, d]) => {
    const cil = new THREE.CylinderGeometry(p.D / 2, p.D / 2, Lt, 48, 1, true), me = new THREE.Mesh(cil, mat(TRAMO, true));
    me.position.copy(o).addScaledVector(d, Lt / 2); me.quaternion.setFromUnitVectors(Y, d);
    const l = borde(cil); l.position.copy(me.position); l.quaternion.copy(me.quaternion); g.add(me, l);
  });
  return g;
}

const VISTAS: { n: string; d: [number, number, number] }[] = [
  { n: 'Isométrica', d: [1, 0.7, 1.2] }, { n: 'Cara de acoplamiento', d: [0.25, 0.2, -1] }, { n: 'Lateral', d: [1, 0, 0] }, { n: 'Planta', d: [0, 1, 0.001] }, { n: 'Alzado', d: [0, 0, 1] },
];
export function Visor3D({ escena, alto = 360 }: { escena: Escena; alto?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const vista = useRef<((d: [number, number, number]) => void) | null>(null);
  useEffect(() => {
    const el = ref.current!; const W = () => el.clientWidth || 600;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(W(), alto); el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xeef1f4);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x778899, 1.1));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.6); d1.position.set(300, 400, 500); scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffffff, 0.8); d2.position.set(-400, -200, -300); scene.add(d2);
    const grupo = new THREE.Group(); escena.piezas.forEach(p => grupo.add(objetoPieza(p))); scene.add(grupo);
    const box = new THREE.Box3().setFromObject(grupo), c = box.getCenter(new THREE.Vector3()), tam = box.getSize(new THREE.Vector3()).length() || 500;
    const cam = new THREE.PerspectiveCamera(35, W() / alto, tam / 100, tam * 20);
    cam.position.copy(c).add((escena.piezas.some(q => q.k === 'placa') ? new THREE.Vector3(1, 0.7, 1.2) : new THREE.Vector3(0.8, 0.6, 1.1)).normalize().multiplyScalar(tam * 1.5)); cam.lookAt(c);
    const oc = new OrbitControls(cam, renderer.domElement); oc.target.copy(c); oc.enableDamping = true; oc.update();
    vista.current = d => { cam.position.copy(oc.target).add(new THREE.Vector3(...d).normalize().multiplyScalar(tam * 1.5)); cam.lookAt(oc.target); oc.update(); };
    let raf = 0; const loop = () => { oc.update(); renderer.render(scene, cam); raf = requestAnimationFrame(loop); }; loop();
    const ro = new ResizeObserver(() => { renderer.setSize(W(), alto); cam.aspect = W() / alto; cam.updateProjectionMatrix(); }); ro.observe(el);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); oc.dispose();
      scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach(x => x.dispose()); });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [escena, alto]);
  return <div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 6 }}>
      {VISTAS.map(v => <button key={v.n} type="button" onClick={() => vista.current?.(v.d)} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #bbb', borderRadius: 4, background: '#fff' }}>{v.n}</button>)}
    </div>
    <div ref={ref} data-testid="visor3d" style={{ width: '100%', height: alto, borderRadius: 4, overflow: 'hidden', cursor: 'grab' }} />
    <div style={{ fontSize: 12, opacity: 0.7, padding: '4px 2px' }}>Arrastrar: girar · rueda: zoom · botón derecho: desplazar. Modelo esquemático generado con los datos del formulario.{escena.nota ? ' ' + escena.nota : ''}</div>
  </div>;
}
