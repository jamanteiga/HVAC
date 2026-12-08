import React, { useEffect, useRef, useState } from 'react';
import { RENDER3D } from './render3d';
import type { Escena } from '../engine/escena3d';

type THREE_ = typeof import('three');
interface Motor { T: THREE_; renderer: import('three').WebGLRenderer; grupo: (e: Escena) => import('three').Group }
let motor: Promise<Motor> | null = null;
const cache = new Map<string, Promise<Escena | null>>();
let turno = 0; // solo anima la tarjeta que tiene el ratón encima

/** Un único contexto WebGL compartido por todas las tarjetas. */
function cargarMotor(): Promise<Motor> {
  motor ??= Promise.all([import('three'), import('./Visor3D')]).then(([T, v]) => {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    return { T, renderer, grupo: v.grupoDeEscena };
  });
  return motor;
}
const cargarEscena = (nombre: string) => {
  if (!cache.has(nombre)) cache.set(nombre, fetch(`./img/t3d/${nombre}.json`).then(r => (r.ok ? (r.json() as Promise<Escena>) : null)).catch(() => null));
  return cache.get(nombre)!;
};

/** Envuelve la miniatura de una tarjeta: al pasar el ratón (o enfocar/tocar) el modelo 3D de la ficha gira sobre sí mismo. */
export function Giro3D({ sub, children }: { sub: string; children: React.ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const parar = useRef<(() => void) | null>(null);
  const [activo, setActivo] = useState(false);
  const nombre = RENDER3D[sub];
  useEffect(() => () => parar.current?.(), []);
  if (!nombre || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return <>{children}</>;

  const entrar = async () => {
    const yo = ++turno; setActivo(true);
    try {
      const [m, esc] = await Promise.all([cargarMotor(), cargarEscena(nombre)]);
      const el = caja.current; if (!el || !esc || yo !== turno) return;
      const { T, renderer } = m; const W = el.clientWidth || 300, H = el.clientHeight || 170;
      renderer.setSize(W, H); Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      el.appendChild(renderer.domElement);
      const scene = new T.Scene(); scene.background = new T.Color(0xffffff);
      scene.add(new T.HemisphereLight(0xffffff, 0x778899, 1.1));
      const d1 = new T.DirectionalLight(0xffffff, 1.6); d1.position.set(300, 400, 500); scene.add(d1);
      const d2 = new T.DirectionalLight(0xffffff, 0.8); d2.position.set(-400, -200, -300); scene.add(d2);
      const g = m.grupo(esc); const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()), tam = box.getSize(new T.Vector3()).length() || 500;
      g.position.sub(c); const pivote = new T.Group(); pivote.add(g); scene.add(pivote);
      const cam = new T.PerspectiveCamera(35, W / H, tam / 100, tam * 20);
      cam.position.set(0.8, 0.6, 1.1).normalize().multiplyScalar(tam * 1.5); cam.lookAt(0, 0, 0);
      let raf = 0, t0 = performance.now(), vivo = true;
      const bucle = (t: number) => { if (!vivo) return; pivote.rotation.y = ((t - t0) / 1000) * 0.9; renderer.render(scene, cam); raf = requestAnimationFrame(bucle); };
      raf = requestAnimationFrame(bucle);
      parar.current = () => {
        vivo = false; cancelAnimationFrame(raf); renderer.domElement.remove();
        scene.traverse(o => { const me = o as import('three').Mesh; me.geometry?.dispose?.(); const mt = me.material as import('three').Material | import('three').Material[] | undefined; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach(x => x.dispose()); });
        parar.current = null;
      };
    } catch { /* sin WebGL: se queda la miniatura estática */ }
  };
  const salir = () => { turno++; parar.current?.(); setActivo(false); };
  return (
    <div ref={caja} data-testid={'giro3d-' + sub} data-activo={activo ? '1' : '0'} onPointerEnter={entrar} onPointerLeave={salir} onFocus={entrar} onBlur={salir}
      style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
  );
}
