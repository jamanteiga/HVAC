// Exportación del modelo 3D de una ficha a glTF binario (.glb) u OBJ, para visores y programas de modelado (mm → m, eje Z del conducto → Y arriba).
import * as THREE from 'three';
import type { Escena } from '../engine/escena3d';

const nombreSeguro = (t: string) => t.replace(/[\\/:*?"<>|\s·]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'componente';
function descargar(blob: Blob, nombre: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function raiz(escena: Escena): Promise<THREE.Group> {
  const { grupoDeEscena } = await import('../ui/Visor3D');
  const g = grupoDeEscena(escena); const r = new THREE.Group(); r.add(g); r.scale.setScalar(0.001); r.rotation.x = -Math.PI / 2; r.updateMatrixWorld(true);
  // las líneas de borde no se exportan (solo mallas)
  const lineas: THREE.Object3D[] = []; r.traverse(o => { if ((o as THREE.Line).isLine || (o as THREE.LineSegments).isLineSegments) lineas.push(o); }); lineas.forEach(o => o.parent?.remove(o));
  return r;
}
export async function exportarGlb(escena: Escena, titulo: string): Promise<string> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const r = await raiz(escena);
  const buf = await new Promise<ArrayBuffer>((ok, ko) => new GLTFExporter().parse(r, res => (res instanceof ArrayBuffer ? ok(res) : ko(new Error('GLB no binario'))), ko, { binary: true }));
  const n = nombreSeguro(titulo) + '.glb'; descargar(new Blob([buf], { type: 'model/gltf-binary' }), n); return n;
}
export async function exportarObj(escena: Escena, titulo: string): Promise<string> {
  const { OBJExporter } = await import('three/examples/jsm/exporters/OBJExporter.js');
  const r = await raiz(escena); const txt = new OBJExporter().parse(r);
  const n = nombreSeguro(titulo) + '.obj'; descargar(new Blob([txt], { type: 'text/plain' }), n); return n;
}
