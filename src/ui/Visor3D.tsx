import { useEffect, useRef, useState } from 'react';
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
    const geo = extrusion(shapeDe(p.forma), holes, p.t); geo.translate(p.ox ?? 0, p.oy ?? 0, p.z - p.t / 2);
    if (p.ejeX) geo.rotateY(Math.PI / 2); // eje X: z → x
    g.add(new THREE.Mesh(geo, mat(p.color)), borde(geo));
  } else if (p.k === 'tubo') {
    const geo = extrusion(shapeDe(p.forma), [hueco(reducir(p.forma, p.pared))], p.largo); geo.translate(0, 0, p.z - p.largo / 2);
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
  } else if (p.k === 'espiral') {
    const geo = extrusion(shapeDe({ t: 'circ', d: p.d }), [hueco(reducir({ t: 'circ', d: p.d }, p.pared))], p.largo); geo.translate(0, 0, p.z - p.largo / 2);
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
    const R = p.d / 2, n = Math.max(40, Math.round(p.largo / p.paso * 48)), pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, th = 2 * Math.PI * (t * p.largo) / p.paso; pts.push(new THREE.Vector3(R * Math.cos(th), R * Math.sin(th), p.z - p.largo / 2 + t * p.largo)); }
    const tubo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 2, 8, false); g.add(new THREE.Mesh(tubo, mat(p.color, true)));
  } else if (p.k === 'barra') {
    // pletina de sección ancho (a lo largo de Z) × espesor (en el plano XY, perpendicular al eje), de a a b
    const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], dz = p.b[2] - p.a[2], len = Math.hypot(dx, dy, dz) || 1e-6;
    const geo = new THREE.BoxGeometry(p.esp, len, p.ancho), me = new THREE.Mesh(geo, mat(p.color, true)), l = borde(geo);
    [me, l].forEach(o => { o.rotation.z = Math.atan2(-dx, dy); o.position.set((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2); });
    g.add(me, l);
  } else if (p.k === 'cil') {
    const geo = p.di ? extrusion(shapeDe({ t: 'circ', d: p.d }), [hueco({ t: 'circ', d: p.di })], p.largo) : new THREE.CylinderGeometry(p.d / 2, p.d / 2, p.largo, 48, 1, !p.tapas);
    if (p.di) geo.translate(0, 0, -p.largo / 2); // extrusión a lo largo de Z, centrada
    const me = new THREE.Mesh(geo, mat(p.color, true)), l = borde(geo);
    [me, l].forEach(o => {
      if (p.di) { if (p.eje === 'x') o.rotation.y = Math.PI / 2; else if (p.eje === 'y') o.rotation.x = -Math.PI / 2; }
      else if (p.eje === 'z') o.rotation.x = Math.PI / 2; else if (p.eje === 'x') o.rotation.z = Math.PI / 2;
      o.position.set(...p.c);
    });
    g.add(me, l);
  } else if (p.k === 'cordon') {
    const c = cordon(p.d / 2, p.ancho, p.color); c.rotation.x = Math.PI / 2; c.position.z = p.z; g.add(c);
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
  } else if (p.k === 'codoLiso') {
    // toro parcial en el plano XZ (misma disposición que los gajos: entrada en (R,0,0) hacia +z), pared exterior, interior y dos coronas de extremo
    const Z = p.Z * Math.PI / 180, ro = p.De / 2, ri = Math.max(0.1, ro - p.e), m = mat(p.color, true);
    const toro = (r: number) => { const t = new THREE.TorusGeometry(p.R, r, 48, 64, Z); t.rotateX(Math.PI / 2); return t; };
    [toro(ro), toro(ri)].forEach(t => g.add(new THREE.Mesh(t, m), borde(t)));
    [0, 1].forEach(i => { const ring = new THREE.RingGeometry(ri, ro, 64), me = new THREE.Mesh(ring, m); me.position.set(p.R, 0, 0); const o = new THREE.Group(); o.add(me); if (i) o.rotation.y = -Z; g.add(o); });
    return g;
  } else if (p.k === 'gajos') {
    return gajos(p);
  } else if (p.k === 'deriv') {
    return derivacion3d(p);
  } else if (p.k === 'secciones') {
    const rings = p.secs.map(q => anilloSec(q.s)), m = rings[0].length, pos: number[] = [], idx: number[] = [];
    rings.forEach((r, i) => r.forEach(([a, b]) => (p.eje === 'x' ? pos.push(p.secs[i].z, a, b) : pos.push(a, b, p.secs[i].z))));
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < m; j++) { const b = (j + 1) % m, a0 = k * m + j, b0 = k * m + b, a1 = (k + 1) * m + j, b1 = (k + 1) * m + b; idx.push(a0, b0, a1, b0, b1, a1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
  } else if (p.k === 'revol') {
    const geo = new THREE.LatheGeometry(p.perfil.map(([r, z]) => new THREE.Vector2(r, z)), 64); geo.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
  } else if (p.k === 'tronco') {
    const r1 = anilloSec(p.s1), r2 = anilloSec(p.s2), m = r1.length, pos: number[] = [], idx: number[] = [];
    [[r1, p.z1], [r2, p.z2]].forEach(([r, z]) => (r as [number, number][]).forEach(([a, b]) => pos.push(a + (p.cx ?? 0), b, z as number)));
    for (let j = 0; j < m; j++) { const b = (j + 1) % m; idx.push(j, b, m + j, b, m + b, m + j); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
  } else if (p.k === 'loft') {
    return loft3d(p);
  } else if (p.k === 'grupo') {
    p.piezas.forEach(q => g.add(objetoPieza(q))); g.rotation.y = p.giro ? Math.PI : 0; if (p.rotX) g.rotation.x = p.rotX; g.position.z = p.dz; if (p.dy) g.position.y = p.dy;
  } else if (p.k === 'codo2r') {
    return codo2r3d(p);
  }
  return g;
}

/** Anillo de 4·k puntos (z, y) de una sección, empezando en la esquina superior derecha y en sentido antihorario. */
function anilloSec(sc: Extract<Pieza, { k: 'loft' }>['s1'], k = 16): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 4 * k; i++) {
    const u = i / k, lado = Math.floor(u), f = u - lado;
    if (sc.t === 'circ') { const th = Math.PI / 4 + Math.PI / 2 * u; out.push([sc.d / 2 * Math.cos(th), sc.cy + sc.d / 2 * Math.sin(th)]); }
    else {
      const w = sc.w / 2, h = sc.h / 2, c: [number, number][] = [[w, h], [-w, h], [-w, -h], [w, -h]], a = c[lado % 4], b = c[(lado + 1) % 4];
      out.push([a[0] + (b[0] - a[0]) * f, sc.cy + a[1] + (b[1] - a[1]) * f]);
    }
  }
  return out;
}
/** Cordón (rizado) anular de ancho w y perfil semicircular, con eje en Y. */
function cordon(r: number, w: number, color: string): THREE.Object3D {
  const h = 0.15 * r, c = Math.min(3, w / 3), q = w / 2; // diámetro exterior un 15 % mayor, extremos achaflanados
  const pts = [[r - 0.5, -q], [r + h - c, -q], [r + h, -q + c], [r + h, q - c], [r + h - c, q], [r - 0.5, q]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 64), g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat(color, true)), borde(geo)); return g;
}
/** Transición (loft) entre dos secciones a lo largo del eje X, con tramos rectos en ambos extremos. */
function loft3d(p: Extract<Pieza, { k: 'loft' }>): THREE.Object3D {
  const g = new THREE.Group(), r1 = anilloSec(p.s1), r2 = anilloSec(p.s2), m = r1.length;
  const st2 = p.stub2 ?? p.stub, sec: { x: number; r: [number, number][] }[] = [{ x: -p.stub, r: r1 }, { x: 0, r: r1 }, { x: p.L, r: r2 }, { x: p.L + st2, r: r2 }];
  const pos: number[] = [], idx: number[] = [];
  sec.forEach(q => q.r.forEach(([z, y]) => pos.push(q.x, y, z)));
  for (let s = 0; s < sec.length - 1; s++) for (let j = 0; j < m; j++) { const a = s * m + j, b = s * m + (j + 1) % m, c = (s + 1) * m + j, d = (s + 1) * m + (j + 1) % m; idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mat(p.color, true)), borde(geo));
  const eje = (cy0: number, cy1: number) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-p.stub, cy0, 0), new THREE.Vector3(p.L + st2, cy1, 0)]), new THREE.LineDashedMaterial({ color: 0x555555, dashSize: 10, gapSize: 7 })); l.computeLineDistances(); return l; };
  g.add(eje(p.s1.cy, p.s2.cy));
  if (p.cordones && p.s1.t === 'circ' && p.s2.t === 'circ') {
    const b1 = cordon(p.s1.d / 2, 10, p.color), b2 = cordon(p.s2.d / 2, 10, p.color);
    b1.rotation.z = -Math.PI / 2; b1.position.set(-5, p.s1.cy, 0); b2.rotation.z = -Math.PI / 2; b2.position.set(p.L + 5, p.s2.cy, 0); g.add(b1); if (p.cordones !== 'mayor') g.add(b2); // 'mayor': solo el cordón del tope del extremo mayor
  }
  return g;
}
/** Codo de 90° de dos radios (en el plano XY, ancho B en Z): entrada horizontal A, salida vertical A1. */
function codo2r3d(p: Extract<Pieza, { k: 'codo2r' }>): THREE.Object3D {
  const g = new THREE.Group(), { A, B, A1, R1 } = p, R2 = A + R1, xc2 = A1 - A, st = Math.max(A, A1) * 0.8, n = 40;
  // coordenadas de dibujo: y hacia abajo → se invierte al crear los puntos
  const arco = (cx: number, cy: number, R: number, a0: number, a1: number) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return new THREE.Vector2(cx + R * Math.cos(a), -(cy + R * Math.sin(a))); });
  const ext = [new THREE.Vector2(-st, 0), ...arco(xc2, A + R1, R2, -Math.PI / 2, 0), new THREE.Vector2(xc2 + R2, -(A + R1 + st))];
  const int = [new THREE.Vector2(-st, -A), ...arco(0, A + R1, R1, -Math.PI / 2, 0), new THREE.Vector2(R1, -(A + R1 + st))];
  const mp = mat(p.color, true);
  const placa = (z: number) => { const sh = new THREE.Shape([...ext, ...int.slice().reverse()]); const geo = new THREE.ShapeGeometry(sh); geo.translate(0, 0, z); g.add(new THREE.Mesh(geo, mp)); };
  placa(-B / 2); placa(B / 2);
  [ext, int].forEach(pl => { const pos: number[] = [], idx: number[] = []; pl.forEach(v => pos.push(v.x, v.y, -B / 2, v.x, v.y, B / 2)); for (let i = 0; i < pl.length - 1; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, mp), borde(geo)); });
  return g;
}

/** Derivación inclinada X° sobre un conducto principal (rectangular, circular o cónico) con el recorte de la pared del principal. */
function derivacion3d(p: Extract<Pieza, { k: 'deriv' }>): THREE.Object3D {
  const g = new THREE.Group(), rad = p.X * Math.PI / 180, sX = Math.sin(rad), cX = Math.cos(rad);
  const rect = p.tipo === 'rr' || p.tipo === 'rc', rectBr = p.tipo === 'rr';
  const exc = p.tipo === 'ccr' && !!p.exc;
  const altoP = rect ? p.A : p.tipo === 'ccr' && !exc ? (p.D1 + p.D2) / 2 : p.D1, anchoP = rect ? p.B : altoP;
  const wBr = rectBr ? p.A1 : p.D3, anchoBr = rectBr ? p.B1 : p.D3, mx = Math.max(wBr, anchoBr);
  const x0 = altoP / 2 / Math.tan(rad), abertura = wBr / sX;
  // conducto principal
  // Det. 4E-2 (cc con «a»): L = distancia entre topes del principal; el eje de la derivación corta la generatriz superior en el punto medio de L (L2/2 a cada lado)
  const det = (p.tipo === 'cc' || p.tipo === 'ccr') && !!p.a, ox = det ? -altoP / 2 / Math.tan(rad) : 0;
  const stub = det ? p.a! + 5 : Math.max(altoP, anchoP) * 0.75, Lm = p.tipo === 'ccr' ? p.L : det ? p.L + 2 * p.a! : 2 * (x0 + abertura / 2) + 1.5 * Math.max(altoP, anchoP);
  const r1 = p.D1 / 2, r2 = p.tipo === 'ccr' ? p.D2 / 2 : r1;
  const radioEn = (x: number) => (p.tipo === 'ccr' ? r1 + (r2 - r1) * Math.min(1, Math.max(0, (x + Lm / 2) / Lm)) : r1);
  // excéntrica: la generatriz superior (y = r1) es recta; el centro baja r1 − r
  const centroEn = (x: number) => (exc ? r1 - radioEn(x) : 0);
  const mP = mat(p.color, true);
  if (rect) {
    const geo = extrusion(shapeDe({ t: 'rect', w: p.B, h: p.A }), [hueco({ t: 'rect', w: p.B - 2, h: p.A - 2 })], Lm);
    geo.translate(0, 0, -Lm / 2); geo.rotateY(Math.PI / 2); g.add(new THREE.Mesh(geo, mP), borde(geo));
  } else if (exc) {
    // tronco cónico excéntrico: secciones circulares a lo largo de X (tramo recto, cono y tramo recto)
    const xs = [-Lm / 2 - stub, -Lm / 2, Lm / 2, Lm / 2 + stub], nS = 64, pos: number[] = [], idx: number[] = [];
    xs.forEach((x) => { const r = radioEn(x), cy = centroEn(x); for (let i = 0; i < nS; i++) { const t = 2 * Math.PI * i / nS; pos.push(x, cy + r * Math.cos(t), r * Math.sin(t)); } });
    for (let k = 0; k < xs.length - 1; k++) for (let i = 0; i < nS; i++) { const a0 = k * nS + i, a1 = k * nS + (i + 1) % nS, b0 = a0 + nS, b1 = a1 + nS; idx.push(a0, b0, a1, a1, b0, b1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mP), borde(geo));
  } else {
    const ext = p.tipo === 'ccr' ? stub : 0, pts = [new THREE.Vector2(r1, -Lm / 2 - ext), new THREE.Vector2(r1, -Lm / 2), new THREE.Vector2(r2, Lm / 2), new THREE.Vector2(r2, Lm / 2 + ext)];
    const geo = new THREE.LatheGeometry(p.tipo === 'ccr' ? pts : [new THREE.Vector2(r1, -Lm / 2), new THREE.Vector2(r1, Lm / 2)], 64);
    geo.rotateZ(-Math.PI / 2); g.add(new THREE.Mesh(geo, mP), borde(geo));
  }
  // derivación: sección en el plano perpendicular a su eje (u = en el plano del dibujo, w = eje Z)
  const d = new THREE.Vector3(cX, sX, 0), u = new THREE.Vector3(-sX, cX, 0), w = new THREE.Vector3(0, 0, 1);
  const sec: [number, number][] = [];
  if (rectBr) {
    const a = p.A1 / 2, b = p.B1 / 2, k = 14;
    for (let i = 0; i < k; i++) sec.push([-a + 2 * a * i / k, -b]); for (let i = 0; i < k; i++) sec.push([a, -b + 2 * b * i / k]);
    for (let i = 0; i < k; i++) sec.push([a - 2 * a * i / k, b]); for (let i = 0; i < k; i++) sec.push([-a, b - 2 * b * i / k]);
  } else for (let i = 0; i < 64; i++) { const t = 2 * Math.PI * i / 64; sec.push([p.D3 / 2 * Math.cos(t), p.D3 / 2 * Math.sin(t)]); }
  const inicio = (c: THREE.Vector3): number => {
    if (rect) return d.y > 1e-9 ? (p.A / 2 - c.y) / d.y : 0;
    const f = (t: number) => { const P = c.clone().addScaledVector(d, t); return Math.hypot(P.y - centroEn(P.x + ox), P.z) - radioEn(P.x + ox); };
    if (f(0) >= 0) return 0;
    let hi = 1; while (f(hi) < 0 && hi < 1e6) hi *= 2; let lo = 0;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2;
  };
  const cs = sec.map(([a, b]) => u.clone().multiplyScalar(a).addScaledVector(w, b)), ts = cs.map(inicio), Lb = p.H != null ? p.H + (p.a ?? 0) + 5 : Math.max(...ts) + 1.8 * mx;
  const pos: number[] = [], idx: number[] = [], m = cs.length;
  cs.forEach((c, i) => { const A = c.clone().addScaledVector(d, ts[i]), B = c.clone().addScaledVector(d, Lb); pos.push(A.x, A.y, A.z, B.x, B.y, B.z); });
  for (let i = 0; i < m; i++) { const a0 = 2 * i, b0 = 2 * ((i + 1) % m); idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); geo.translate(ox, 0, 0);
  g.add(new THREE.Mesh(geo, mat(p.color2, true)), borde(geo));
  // ejes de referencia (trazos)
  const eje = (a: THREE.Vector3, b: THREE.Vector3) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineDashedMaterial({ color: 0x555555, dashSize: 12, gapSize: 8 })); l.computeLineDistances(); return l; };
  if (p.a) {
    const ext = p.tipo === 'ccr' ? stub : 0, tope = (r: number, pos: THREE.Vector3, dir: THREE.Vector3) => { const c = cordon(r, 10, p.color); c.position.copy(pos); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(c); };
    const X = new THREE.Vector3(1, 0, 0);
    tope(r1, new THREE.Vector3(-Lm / 2 - ext + p.a + 5, 0, 0), X); tope(r2, new THREE.Vector3(Lm / 2 + ext - p.a - 5, exc ? r1 - r2 : 0, 0), X);
    tope(p.D3 / 2, d.clone().multiplyScalar(Lb - p.a - 5).add(new THREE.Vector3(ox, 0, 0)), d);
  }
  g.add(eje(new THREE.Vector3(-Lm / 2 - (p.tipo === 'ccr' ? stub : 0), 0, 0), new THREE.Vector3(Lm / 2 + (p.tipo === 'ccr' ? stub : 0), exc ? r1 - r2 : 0, 0)), eje(new THREE.Vector3(ox, 0, 0), d.clone().multiplyScalar(Lb).add(new THREE.Vector3(ox, 0, 0))));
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
  const Lt = p.a ?? p.D * 1.5;
  [[poli[0], dirs[0].clone().negate()], [poli[n], dirs[n - 1]]].forEach(([o, d], ie) => {
    const zoc = ie === 0 && !!p.D0 && p.D0 !== p.D, Dx = zoc ? p.D0! : p.D, Ls = Lt + (zoc && p.tope ? 10 : 0);
    if (Ls > 0) {
      const cil = new THREE.CylinderGeometry(Dx / 2, Dx / 2, Ls, 48, 1, true), me = new THREE.Mesh(cil, mat(p.cierre ? p.color : TRAMO, true));
      me.position.copy(o).addScaledVector(d, Ls / 2); me.quaternion.setFromUnitVectors(Y, d);
      const l = borde(cil); l.position.copy(me.position); l.quaternion.copy(me.quaternion); g.add(me, l);
    }
    if (zoc) { // escalón entre el cuerpo (Ø) y el casquillo (ØD): cierra el hueco anular
      const rg = new THREE.RingGeometry(Math.min(p.D, Dx) / 2, Math.max(p.D, Dx) / 2, 64), anillo = new THREE.Mesh(rg, mat(p.color, true));
      anillo.position.copy(o); anillo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); g.add(anillo);
    }
    if (p.cierre) { // tapa anular del aislamiento entre ØD y Ød
      const rg = new THREE.RingGeometry(p.cierre / 2, p.D / 2, 64), an = new THREE.Mesh(rg, mat(p.color, true));
      an.position.copy(o).addScaledVector(d, Lt); an.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); g.add(an);
    }
    if (p.tope) { const c = cordon(Dx / 2, 10, p.color); c.position.copy(o).addScaledVector(d, zoc ? 5 : p.cierre ? Lt - 5 : -5); c.quaternion.setFromUnitVectors(Y, d); g.add(c); }
  });
  return g;
}

const VISTAS: { n: string; d: [number, number, number] }[] = [
  { n: 'Isométrica', d: [1, 0.7, 1.2] }, { n: 'Cara de acoplamiento', d: [0.25, 0.2, -1] }, { n: 'Lateral', d: [1, 0, 0] }, { n: 'Planta', d: [0, 1, 0.001] }, { n: 'Alzado', d: [0, 0, 1] },
];
/** Une escenas de varias fichas a lo largo de Z: «cara a cara» hace coincidir el plano z = 0 (cara de acoplamiento) con el de la pieza anterior; «a continuación» la coloca tras ella. */
export interface ItemMontaje { escena: Escena; giro: boolean; modo: 'cara' | 'seguido'; sep: number }
export function montarEscenas(items: ItemMontaje[]): Escena {
  const piezas: Pieza[] = []; let fin = -Infinity, plano = 0;
  items.forEach((it, i) => {
    const b = new THREE.Box3().setFromObject(grupoDeEscena(it.escena));
    const mn = it.giro ? -b.max.z : b.min.z, mx = it.giro ? -b.min.z : b.max.z;
    const dz = i === 0 ? 0 : it.modo === 'cara' ? plano : fin + (it.sep || 0) - mn;
    plano = dz; fin = Math.max(fin, dz + mx);
    piezas.push({ k: 'grupo', nombre: `${i + 1}`, piezas: it.escena.piezas, dz, giro: it.giro });
  });
  return { piezas, nota: 'Montaje esquemático de fichas: ejes alineados en Z; la cara de acoplamiento de cada ficha está en z = 0.' };
}
export function Visor3D({ escena, alto = 360 }: { escena: Escena; alto?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const vista = useRef<((d: [number, number, number]) => void) | null>(null);
  const vistaFoco = useRef<((d?: [number, number, number]) => void) | null>(null);
  // Sección (plano de corte) y vista explosionada: se aplican sobre la escena ya construida, sin reconstruirla
  const [corte, setCorte] = useState({ on: false, eje: 'z' as 'x' | 'y' | 'z', pos: 50, inv: false });
  const [expl, setExpl] = useState(0);
  const estado = useRef({ corte, expl }); estado.current = { corte, expl };
  const aplicar = useRef<(() => void) | null>(null);
  // Medir: dos toques sobre el modelo (se imantan a vértices y puntos medios de aristas); cadena de medidas con ΔX/ΔY/ΔZ
  const [midiendo, setMidiendo] = useState(false);
  const [medidas, setMedidas] = useState<string[]>([]);
  const midiendoRef = useRef(false); midiendoRef.current = midiendo;
  const limpiarMedidas = useRef<(() => void) | null>(null);
  useEffect(() => {
    const el = ref.current!; const W = () => el.clientWidth || 600;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(W(), alto); el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xeef1f4);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x778899, 1.1));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.6); d1.position.set(300, 400, 500); scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffffff, 0.8); d2.position.set(-400, -200, -300); scene.add(d2);
    const grupo = new THREE.Group(); escena.piezas.forEach(p => grupo.add(objetoPieza(p))); if (escena.rotZ) grupo.rotation.z = escena.rotZ; scene.add(grupo);
    // explosión: cada pieza se aleja del centro del conjunto en la dirección de su propio centro
    const box0 = new THREE.Box3().setFromObject(grupo), c0 = box0.getCenter(new THREE.Vector3());
    const partes = grupo.children.map(o => { const b = new THREE.Box3().setFromObject(o); return { o, base: o.position.clone(), dir: b.getCenter(new THREE.Vector3()).sub(c0) }; });
    const mats: THREE.Material[] = []; grupo.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { if (!mats.includes(x)) mats.push(x); }); });
    const lados = new Map(mats.map(m => [m, m.side]));
    renderer.localClippingEnabled = true;
    const plano = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    aplicar.current = () => {
      const { corte: k, expl: e } = estado.current;
      partes.forEach(q => q.o.position.copy(q.base).addScaledVector(q.dir, e / 100));
      const i = k.eje === 'x' ? 0 : k.eje === 'y' ? 1 : 2, lo = box0.min.getComponent(i), hi = box0.max.getComponent(i), v = lo + (hi - lo) * (k.pos / 100);
      plano.normal.set(0, 0, 0).setComponent(i, k.inv ? 1 : -1); plano.constant = k.inv ? -v : v;
      mats.forEach(m => { m.clippingPlanes = k.on ? [plano] : null; m.side = k.on ? THREE.DoubleSide : lados.get(m)!; m.needsUpdate = true; });
    };
    aplicar.current();
    const box = new THREE.Box3().setFromObject(grupo), c = box.getCenter(new THREE.Vector3()), tam = box.getSize(new THREE.Vector3()).length() || 500;
    const cam = new THREE.PerspectiveCamera(35, W() / alto, tam / 100, tam * 20);
    cam.position.copy(c).add((escena.piezas.some(q => q.k === 'placa') ? new THREE.Vector3(1, 0.7, 1.2) : new THREE.Vector3(0.8, 0.6, 1.1)).normalize().multiplyScalar(tam * 1.5)); cam.lookAt(c);
    const oc = new OrbitControls(cam, renderer.domElement); oc.target.copy(c); oc.enableDamping = true; oc.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    // iOS Safari: sin esto el arrastre con el dedo lo toma el desplazamiento de la página/diálogo y el modelo no gira
    const cv = renderer.domElement; cv.style.touchAction = 'none'; cv.style.webkitUserSelect = 'none'; cv.style.userSelect = 'none'; el.style.touchAction = 'none'; el.style.overscrollBehavior = 'contain';
    const noScroll = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); }; el.addEventListener('touchmove', noScroll, { passive: false }); el.addEventListener('touchstart', noScroll, { passive: false }); (cv.style as unknown as Record<string, string>).webkitTouchCallout = 'none'; (el.style as unknown as Record<string, string>).webkitTouchCallout = 'none'; el.style.userSelect = 'none'; (el.style as unknown as Record<string, string>).webkitUserSelect = 'none'; el.addEventListener('gesturestart', noScroll as EventListener);
    oc.update();
    const fc = escena.foco ? grupo.localToWorld(new THREE.Vector3(...escena.foco.c)) : null, rf = escena.foco?.r ?? 0;
    vistaFoco.current = d => { if (!fc) return; oc.target.copy(fc); cam.position.copy(fc).add(new THREE.Vector3(...(d ?? [1, 0.7, 1.2])).normalize().multiplyScalar(rf / Math.tan((35 / 2) * Math.PI / 180))); cam.lookAt(fc); oc.update(); };
    if (fc) vistaFoco.current();
    vista.current = d => { oc.target.copy(c); cam.position.copy(oc.target).add(new THREE.Vector3(...d).normalize().multiplyScalar(tam * 1.5)); cam.lookAt(oc.target); oc.update(); };
    // ---- medir ----
    const capa = new THREE.Group(); scene.add(capa);
    const ray = new THREE.Raycaster(), rojo = 0xd62828, rad = tam * 0.008, snap = tam * 0.025;
    const marca = (v: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 8), new THREE.MeshBasicMaterial({ color: rojo, depthTest: false })); m.position.copy(v); m.renderOrder = 10; capa.add(m); };
    const etiqueta = (txt: string, v: THREE.Vector3) => {
      const cn = document.createElement('canvas'); cn.width = 256; cn.height = 64; const g2 = cn.getContext('2d')!;
      g2.fillStyle = 'rgba(255,255,255,0.92)'; g2.fillRect(0, 0, 256, 64); g2.strokeStyle = '#d62828'; g2.lineWidth = 3; g2.strokeRect(1.5, 1.5, 253, 61); g2.fillStyle = '#111'; g2.font = 'bold 30px sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(txt, 128, 34);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cn), depthTest: false, sizeAttenuation: false })); sp.scale.set(0.2, 0.05, 1); sp.position.copy(v); sp.renderOrder = 11; capa.add(sp);
    };
    let pendiente: THREE.Vector3 | null = null;
    limpiarMedidas.current = () => { pendiente = null; capa.children.slice().forEach(o => { capa.remove(o); const m = o as THREE.Mesh; m.geometry?.dispose?.(); }); setMedidas([]); };
    const punto = (cx: number, cy: number) => {
      const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), cam);
      const h = ray.intersectObject(grupo, true).find(x => (x.object as THREE.Mesh).isMesh && x.face); if (!h) return null;
      const pos = (h.object as THREE.Mesh).geometry.getAttribute('position'), f = h.face!, vs = [f.a, f.b, f.c].map(i => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(h.object.matrixWorld));
      const cand = [...vs, ...[[0, 1], [1, 2], [2, 0]].map(([i, j]) => vs[i].clone().add(vs[j]).multiplyScalar(0.5))];
      let best = h.point.clone(), bd = snap; cand.forEach(q => { const d = q.distanceTo(h.point); if (d < bd) { bd = d; best = q; } }); return best;
    };
    let down: [number, number] | null = null;
    const onDown = (e: PointerEvent) => { down = [e.clientX, e.clientY]; };
    const onUp = (e: PointerEvent) => {
      if (!midiendoRef.current || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
      const q = punto(e.clientX, e.clientY); if (!q) return; marca(q);
      if (!pendiente) { pendiente = q; return; }
      const a = pendiente; pendiente = null; const d = q.clone().sub(a);
      capa.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, q]), new THREE.LineBasicMaterial({ color: rojo, depthTest: false }))); capa.children[capa.children.length - 1].renderOrder = 10;
      const f1 = (n: number) => n.toFixed(1).replace('.', ','); etiqueta(`${f1(d.length())} mm`, a.clone().add(q).multiplyScalar(0.5));
      setMedidas(m => [...m, `${f1(d.length())} mm  (ΔX ${f1(Math.abs(d.x))} · ΔY ${f1(Math.abs(d.y))} · ΔZ ${f1(Math.abs(d.z))})`]);
    };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointerup', onUp);
    // Triada de ejes (X rojo, Y verde, Z azul) en la esquina inferior izquierda; gira con la cámara
    const gscene = new THREE.Scene(), gcam = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
    const eje = (dir: THREE.Vector3, color: number, letra: string) => {
      const m = new THREE.MeshBasicMaterial({ color }), g = new THREE.Group();
      const cil = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 12), m); cil.position.y = 0.4; g.add(cil);
      const cono = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 16), m); cono.position.y = 0.92; g.add(cono);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); gscene.add(g);
      const cvs = document.createElement('canvas'); cvs.width = cvs.height = 64; const cx = cvs.getContext('2d')!; cx.font = 'bold 48px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#' + color.toString(16).padStart(6, '0'); cx.fillText(letra, 32, 34);
      const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false })); sp.scale.set(0.5, 0.5, 1); sp.position.copy(dir).multiplyScalar(1.3); gscene.add(sp);
    };
    eje(new THREE.Vector3(1, 0, 0), 0xe53935, 'X'); eje(new THREE.Vector3(0, 1, 0), 0x2e9d3a, 'Y'); eje(new THREE.Vector3(0, 0, 1), 0x1e66e6, 'Z');
    const dibujaTriada = () => {
      const t = Math.min(110, W() / 3, alto / 2.5), m = 6;
      renderer.autoClear = false; renderer.clearDepth(); renderer.setScissorTest(true); renderer.setViewport(m, m, t, t); renderer.setScissor(m, m, t, t);
      gcam.position.copy(cam.position).sub(oc.target).normalize().multiplyScalar(5.6); gcam.up.copy(cam.up); gcam.lookAt(0, 0, 0); renderer.render(gscene, gcam);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, W(), alto); renderer.autoClear = true;
    };
    let raf = 0; const loop = () => { oc.update(); renderer.render(scene, cam); dibujaTriada(); raf = requestAnimationFrame(loop); }; loop();
    const ro = new ResizeObserver(() => { renderer.setSize(W(), alto); cam.aspect = W() / alto; cam.updateProjectionMatrix(); }); ro.observe(el);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); oc.dispose(); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointerup', onUp); limpiarMedidas.current = null; el.removeEventListener('touchmove', noScroll); el.removeEventListener('touchstart', noScroll); el.removeEventListener('gesturestart', noScroll as EventListener);
      scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach(x => x.dispose()); });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [escena, alto]);
  useEffect(() => { aplicar.current?.(); }, [corte, expl]);
  const f = { fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 } as const;
  return <div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 6 }}>
      {escena.foco && <button type="button" data-testid="vista-foco" onClick={() => vistaFoco.current?.()} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #1565c0', borderRadius: 4, background: '#e3f0ff', fontWeight: 600 }}>{escena.foco.nombre ?? 'Detalle'}</button>}
      {escena.foco && <button type="button" data-testid="vista-foco-alzado" onClick={() => vistaFoco.current?.([0, 0, 1])} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #1565c0', borderRadius: 4, background: '#e3f0ff' }}>Detalle · alzado</button>}
      {VISTAS.map(v => <button key={v.n} type="button" onClick={() => vista.current?.(v.d)} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #bbb', borderRadius: 4, background: '#fff' }}>{v.n}</button>)}
    </div>
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', paddingBottom: 6, alignItems: 'center' }}>
      <label style={f}><input type="checkbox" data-testid="corte-on" checked={corte.on} onChange={e => setCorte({ ...corte, on: e.target.checked })} />Sección</label>
      {corte.on && <>
        <select data-testid="corte-eje" value={corte.eje} onChange={e => setCorte({ ...corte, eje: e.target.value as 'x' | 'y' | 'z' })} style={{ fontSize: 12 }}><option value="x">Plano ⟂ X</option><option value="y">Plano ⟂ Y</option><option value="z">Plano ⟂ Z</option></select>
        <input type="range" data-testid="corte-pos" min={0} max={100} value={corte.pos} onChange={e => setCorte({ ...corte, pos: +e.target.value })} style={{ width: 130 }} />
        <label style={f}><input type="checkbox" checked={corte.inv} onChange={e => setCorte({ ...corte, inv: e.target.checked })} />Invertir</label>
      </>}
      <button type="button" data-testid="medir" onClick={() => setMidiendo(v => !v)} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #bbb', borderRadius: 4, background: midiendo ? '#d62828' : '#fff', color: midiendo ? '#fff' : '#000' }}>Medir</button>
      {medidas.length > 0 && <button type="button" onClick={() => limpiarMedidas.current?.()} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #bbb', borderRadius: 4, background: '#fff' }}>Borrar medidas</button>}
      <label style={f}>Explosión<input type="range" data-testid="expl" min={0} max={150} value={expl} onChange={e => setExpl(+e.target.value)} style={{ width: 130 }} /></label>
      {(corte.on || expl > 0) && <button type="button" onClick={() => { setCorte({ ...corte, on: false }); setExpl(0); }} style={{ padding: '2px 10px', fontSize: 12, cursor: 'pointer', border: '1px solid #bbb', borderRadius: 4, background: '#fff' }}>Restablecer</button>}
    </div>
    <div ref={ref} data-testid="visor3d" style={{ width: '100%', height: alto, borderRadius: 4, overflow: 'hidden', cursor: 'grab' }} />
    {midiendo && <div style={{ fontSize: 12, color: '#d62828', padding: '2px' }}>Medir: toca dos puntos del modelo (se imantan a esquinas y puntos medios de aristas). Girar sigue funcionando arrastrando.</div>}
    {medidas.length > 0 && <div data-testid="medidas" style={{ fontSize: 12, padding: '2px' }}>{medidas.map((m, i) => <div key={i}>{i + 1}. {m}</div>)}</div>}
    <div style={{ fontSize: 12, opacity: 0.7, padding: '4px 2px' }}>Arrastrar: girar · rueda: zoom · botón derecho: desplazar. Modelo esquemático generado con los datos del formulario.{escena.nota ? ' ' + escena.nota : ''}</div>
  </div>;
}

/** Grupo de three.js con todas las piezas de la escena (también lo usan los planos 2D en PDF). */
export function grupoDeEscena(escena: Escena): THREE.Group {
  const g = new THREE.Group(); escena.piezas.forEach(p => g.add(objetoPieza(p))); if (escena.rotZ) g.rotation.z = escena.rotZ; return g;
}
