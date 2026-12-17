// Piezas de unión del visor 3D: codos en los cambios de dirección, reducciones en los cambios de sección y recorte de los ramales que nacen de la pared de un conducto.
// Todo es visual: la tabla conserva las longitudes de cada tramo; el recorte solo acorta el dibujo del tubo recto en cada nudo.
import type { Tramo3d } from './ductos3d';

type V3 = [number, number, number];
export interface Codo { uid: string; /** inicio del arco */ a: V3; /** dirección de entrada */ uA: V3; /** hacia el centro del arco */ n: V3; R: number; theta: number; A: Tramo3d; B: Tramo3d; /** el radio pedido no cabe y se ha reducido */ reducido?: boolean }
export interface Reductor { uid: string; p0: V3; p1: V3; A: Tramo3d; B: Tramo3d }
export interface Piezas { trim: Map<string, [number, number]>; codos: Codo[]; reductores: Reductor[] }

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const tam = (t: Tramo3d) => Math.max(t.d, t.a, t.h);
const dirV = (t: Tramo3d): V3 => { const v: V3 = [t.p1[0] - t.p0[0], t.p1[1] - t.p0[1], t.p1[2] - t.p0[2]], L = Math.hypot(...v) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
/** ¿Se puede unir A con B por un reductor (misma familia de sección)? */
const compat = (A: Tramo3d, B: Tramo3d) => (A.forma === 'circ') === (B.forma === 'circ');
const dif = (A: Tramo3d, B: Tramo3d) => (A.forma === 'circ' ? Math.abs(A.d - B.d) : Math.max(Math.abs(A.a - B.a), Math.abs(A.h - B.h)));

export function piezas3d(tr: Tramo3d[]): Piezas {
  const trim = new Map<string, [number, number]>(), codos: Codo[] = [], reductores: Reductor[] = [], hijos = new Map<string, Tramo3d[]>();
  for (const t of tr) { trim.set(t.uid, [0, 0]); const up = t.cont || t.padre; if (up) { const a = hijos.get(up); if (a) a.push(t); else hijos.set(up, [t]); } }
  for (const A of tr) {
    const cs = hijos.get(A.uid); if (!cs?.length) continue; const uA = dirV(A);
    if (cs.length === 1) {
      const B = cs[0], uB = dirV(B), c = Math.max(-1, Math.min(1, dot(uA, uB))), th = Math.acos(c);
      if (th < 0.02) { // misma dirección: reducción si cambia la sección
        if (compat(A, B) && dif(A, B) > 0.02 * Math.max(1, tam(A))) {
          const Lr = Math.max(120, Math.min(dif(A, B) * 3, 0.4 * Math.min(A.long, B.long))); trim.get(B.uid)![0] += Lr; reductores.push({ uid: B.uid, p0: A.p1, p1: add(A.p1, uB, Lr), A, B });
        }
      } else if (th < Math.PI - 0.05) { // codo
        let R = Math.max(100, (A.forma === 'circ' ? tam(A) : A.a) * (B.radK ?? 1)); const R0 = R, tg = Math.tan(th / 2), disp = Math.min(A.long - trim.get(A.uid)![0], B.long) - 30; if (R * tg > disp) R = disp / tg;
        if (R < 0.3 * tam(A)) continue;
        const T = R * tg, k: V3 = [uB[0] - c * uA[0], uB[1] - c * uA[1], uB[2] - c * uA[2]], kl = Math.hypot(...k) || 1, n: V3 = [k[0] / kl, k[1] / kl, k[2] / kl];
        trim.get(A.uid)![1] += T; trim.get(B.uid)![0] += T; codos.push({ uid: B.uid, a: add(A.p1, uA, -T), uA, n, R, theta: th, A, B, reducido: R < R0 - 0.5 });
      }
    } else { // derivaciones: los ramales perpendiculares a la continuación arrancan en su pared
      const paso = cs.find(x => x.cont === A.uid); if (!paso) continue; const uC = dirV(paso), rC = tam(paso) / 2;
      for (const r of cs) if (r !== paso) { const cd = Math.abs(dot(dirV(r), uC)); if (cd < 0.7) trim.get(r.uid)![0] += rC / Math.max(0.5, Math.sqrt(1 - cd * cd)); } // en ramales oblicuos el recorte crece como 1/sen(ángulo)
    }
  }
  return { trim, codos, reductores };
}
