// Piezas de unión del visor 3D: codos en los cambios de dirección, reducciones en los cambios de sección y recorte de los ramales que nacen de la pared de un conducto.
// Todo es visual: la tabla conserva las longitudes de cada tramo; el recorte solo acorta el dibujo del tubo recto en cada nudo.
import { ejeAnchoBase, type Tramo3d } from './ductos3d';

type V3 = [number, number, number];
export interface Codo { uid: string; /** inicio del arco */ a: V3; /** dirección de entrada */ uA: V3; /** hacia el centro del arco */ n: V3; R: number; theta: number; A: Tramo3d; B: Tramo3d; /** el radio pedido no cabe y se ha reducido */ reducido?: boolean; /** tipo de codo y longitud de los tramos rectos propios de la pieza */ tipo?: 'arco' | 'recto' | 'dosRadios'; recto?: number }
export interface Reductor { uid: string; p0: V3; p1: V3; A: Tramo3d; B: Tramo3d; /** desplazamiento del centro de la sección final respecto al eje, en la base local de la pieza (x, y) */ offL?: [number, number] }
/** Pieza de derivación rectangular (T con radio o zapato) que une el ramal con la pared del conducto principal. */
export interface Deriv { uid: string; p0: V3; dir: V3; /** eje del conducto principal (sentido del aire) */ fa: V3; L: number; wb: number; hb: number; /** radio de garganta */ r: number; tipo: 'zapato' | 'tRadio'; B: Tramo3d }
/** Pantalón (Y): cada salida arranca con la mitad de la sección del tramo y se desplaza lateralmente hasta su propio eje. */
export interface Pantalon { uid: string; p0: V3; dir: V3; /** desplazamiento lateral inicial del centro (hacia el lado de la salida) */ lat: V3; L: number; circ: boolean; w0: number; h0: number; wb: number; hb: number }
export interface Piezas { trim: Map<string, [number, number]>; codos: Codo[]; reductores: Reductor[]; derivs: Deriv[]; pantalones: Pantalon[] }

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const tam = (t: Tramo3d) => Math.max(t.d, t.a, t.h);
const dirV = (t: Tramo3d): V3 => { const v: V3 = [t.p1[0] - t.p0[0], t.p1[1] - t.p0[1], t.p1[2] - t.p0[2]], L = Math.hypot(...v) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
/** ¿Se puede unir A con B por un reductor (misma familia de sección)? */
const compat = (A: Tramo3d, B: Tramo3d) => (A.forma === 'circ') === (B.forma === 'circ');
const dif = (A: Tramo3d, B: Tramo3d) => (A.forma === 'circ' ? Math.abs(A.d - B.d) : Math.max(Math.abs(A.a - B.a), Math.abs(A.h - B.h)));

export function piezas3d(tr: Tramo3d[]): Piezas {
  const trim = new Map<string, [number, number]>(), codos: Codo[] = [], reductores: Reductor[] = [], derivs: Deriv[] = [], pantalones: Pantalon[] = [], hijos = new Map<string, Tramo3d[]>();
  for (const t of tr) { trim.set(t.uid, [0, 0]); const up = t.cont || t.padre; if (up && !t.toma) { const a = hijos.get(up); if (a) a.push(t); else hijos.set(up, [t]); } }
  for (const A of tr) {
    const cs = hijos.get(A.uid); if (!cs?.length) continue; const uA = dirV(A);
    if (cs.length === 1) {
      const B = cs[0], uB = dirV(B), c = Math.max(-1, Math.min(1, dot(uA, uB))), th = Math.acos(c);
      if (th < 0.02) { // misma dirección: reducción si cambia la sección
        if (!compat(A, B) || dif(A, B) > 0.02 * Math.max(1, tam(A))) {
          const Lr = Math.max(120, Math.min((compat(A, B) ? dif(A, B) : Math.max(Math.abs(tam(A) - tam(B)), 0.5 * Math.max(tam(A), tam(B)))) * 3, 0.4 * Math.min(A.long, B.long))); trim.get(B.uid)![0] += Lr; const of: V3 = [B.p0[0] - A.p1[0], B.p0[1] - A.p1[1], B.p0[2] - A.p1[2]], vv = Math.abs(uB[2]) > 0.9, eX: V3 = vv ? [1, 0, 0] : (() => { const c: V3 = [uB[1], -uB[0], 0], l = Math.hypot(...c) || 1; return [c[0] / l, c[1] / l, 0]; })(), eY: V3 = [uB[1] * eX[2] - uB[2] * eX[1], uB[2] * eX[0] - uB[0] * eX[2], uB[0] * eX[1] - uB[1] * eX[0]];
          reductores.push({ uid: B.uid, p0: A.p1, p1: add(A.p1, uB, Lr), A, B, offL: Math.hypot(...of) > 0.5 ? [dot(of, eX), dot(of, eY)] : undefined });
        }
      } else if (th < Math.PI - 0.05) { // codo
        let R = Math.max(100, (A.forma === 'circ' ? tam(A) : A.a) * (B.radK ?? 1)); const tipo = B.codoTipo ?? 'arco', Ls = tipo === 'recto' ? Math.max(100, 0.5 * (A.forma === 'circ' ? A.d : A.a)) : 0, R0 = R, tg = Math.tan(th / 2), disp = Math.min(A.long - trim.get(A.uid)![0], B.long) - 1 - Ls; if (R * tg > disp) R = disp / tg;
        if (R < 0.3 * tam(A)) continue;
        const T = R * tg, k: V3 = [uB[0] - c * uA[0], uB[1] - c * uA[1], uB[2] - c * uA[2]], kl = Math.hypot(...k) || 1, n: V3 = [k[0] / kl, k[1] / kl, k[2] / kl];
        trim.get(A.uid)![1] += T + Ls; trim.get(B.uid)![0] += T + Ls; codos.push({ uid: B.uid, a: add(A.p1, uA, -T), uA, n, R, theta: th, A, B, reducido: R < R0 - 0.5, tipo, recto: Ls });
      }
    } else if (cs.length === 2 && !cs.some(x => x.cont === A.uid) && cs.every(x => x.derivTipo === 'pantalon')) { // pantalón: dos salidas simétricas desde el extremo
      for (const r of cs) {
        const dr = dirV(r), cd = dot(dr, uA), perp: V3 = [dr[0] - cd * uA[0], dr[1] - cd * uA[1], dr[2] - cd * uA[2]], pl = Math.hypot(...perp) || 1, nL: V3 = [perp[0] / pl, perp[1] / pl, perp[2] / pl];
        const circ = A.forma === 'circ', exA = A.ex ?? ejeAnchoBase(uA), enPl = Math.abs(dot(exA as V3, nL)) > 0.7, W = circ ? A.d : enPl ? A.a : A.h, H = circ ? A.d : enPl ? A.h : A.a;
        const exR = r.ex ?? ejeAnchoBase(dr), enR = Math.abs(dot(exR as V3, nL)) > 0.7, wb = circ ? r.d : enR ? r.a : r.h, hb = circ ? r.d : enR ? r.h : r.a, L = Math.max(150, Math.min(0.6 * W / Math.max(0.2, Math.sin(Math.acos(Math.max(-1, Math.min(1, cd))))), 0.4 * r.long));
        trim.get(r.uid)![0] += L; pantalones.push({ uid: r.uid, p0: A.p1, dir: dr, lat: [nL[0] * (W / 4), nL[1] * (W / 4), nL[2] * (W / 4)], L, circ, w0: W / 2, h0: H, wb, hb });
      }
    } else { // derivaciones: los ramales perpendiculares a la continuación arrancan en su pared
      const paso = cs.find(x => x.cont === A.uid); if (!paso) continue; const uC = dirV(paso), rC = tam(paso) / 2;
      for (const r of cs) if (r !== paso) { const cd = Math.abs(dot(dirV(r), uC)); if (cd < 0.7) {
          const dr0 = dirV(r), exC = paso.ex ?? ejeAnchoBase(uC), eyC: V3 = [uC[1] * exC[2] - uC[2] * exC[1], uC[2] * exC[0] - uC[0] * exC[2], uC[0] * exC[1] - uC[1] * exC[0]], cx = Math.abs(dot(dr0, exC as V3)), cy = Math.abs(dot(dr0, eyC));
          // la pared de la continuación está a la distancia que marca SU sección en la dirección del ramal (rectangular: a/2 según el ancho, h/2 según el alto), no a la mitad de su mayor dimensión
          const t0 = paso.forma === 'circ' ? rC / Math.max(0.5, Math.sqrt(1 - cd * cd)) : Math.min(cx > 1e-6 ? paso.a / 2 / cx : Infinity, cy > 1e-6 ? paso.h / 2 / cy : Infinity); trim.get(r.uid)![0] += t0;
          if ((r.derivTipo === 'zapato' || r.derivTipo === 'tRadio') && cd < 0.3 && r.forma !== 'circ' && paso.forma !== 'circ') {
            const dr = dirV(r), ex = r.ex ?? ejeAnchoBase(dr), wb = Math.abs(dot(ex as V3, uC)) > 0.7 ? r.a : r.h, hb = Math.abs(dot(ex as V3, uC)) > 0.7 ? r.h : r.a, rr = Math.min(150, Math.max(40, 0.25 * wb)), fl = (paso.flujo ?? 1) as number;
            const fa: V3 = [uC[0] * fl, uC[1] * fl, uC[2] * fl]; trim.get(r.uid)![0] += rr; derivs.push({ uid: r.uid, p0: add(A.p1, dr, t0), dir: dr, fa, L: rr, wb, hb, r: rr, tipo: r.derivTipo, B: r });
          } } } // en ramales oblicuos el recorte crece como 1/sen(ángulo)
    }
  }
  return { trim, codos, reductores, derivs, pantalones };
}
