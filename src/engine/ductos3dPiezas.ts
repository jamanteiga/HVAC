// Piezas de unión del visor 3D: codos en los cambios de dirección, reducciones en los cambios de sección y recorte de los ramales que nacen de la pared de un conducto.
// Todo es visual: la tabla conserva las longitudes de cada tramo; el recorte solo acorta el dibujo del tubo recto en cada nudo.
import { ejeAnchoBase, type Tramo3d } from './ductos3d';

type V3 = [number, number, number];
export interface Codo { uid: string; /** inicio del arco */ a: V3; /** dirección de entrada */ uA: V3; /** hacia el centro del arco */ n: V3; R: number; theta: number; A: Tramo3d; B: Tramo3d; /** el radio pedido no cabe y se ha reducido */ reducido?: boolean; /** tipo de codo y longitud de los tramos rectos propios de la pieza */ tipo?: 'arco' | 'recto' | 'dosRadios'; recto?: number }
export interface Reductor { uid: string; p0: V3; p1: V3; A: Tramo3d; B: Tramo3d; /** eje X (ancho) de la base local de la pieza: el del tramo A, perpendicular al sentido; Y = sentido × X */ ex: V3; /** giro (rad) de la sección final respecto a la inicial alrededor del eje (si B tiene el ancho girado respecto a A) */ rotB: number; /** desplazamiento del centro de la sección final respecto al eje, en la base local de la pieza (x, y) */ offL?: [number, number] }
/** Pieza de derivación rectangular (T con radio o zapato) que une el ramal con la pared del conducto principal. */
export interface Deriv { uid: string; p0: V3; dir: V3; /** eje del conducto principal (sentido del aire) */ fa: V3; L: number; wb: number; hb: number; /** radio de garganta */ r: number; /** giro (rad, |·| ≤ 45°) del ancho del ramal respecto a los ejes de la pieza; la sección gira linealmente hasta él en el extremo del ramal */ rotB?: number; tipo: 'zapato' | 'tRadio'; B: Tramo3d }
/** Pantalón (Y): cada salida arranca con la mitad de la sección del tramo y se desplaza lateralmente hasta su propio eje. */
export interface Pantalon { uid: string; p0: V3; dir: V3; /** desplazamiento lateral inicial del centro (hacia el lado de la salida) */ lat: V3; L: number; circ: boolean; w0: number; h0: number; wb: number; hb: number; /** giro (rad, |·| ≤ 45°) de la sección de salida respecto a los ejes de la pieza, cuando el ancho del ducto de salida no está alineado con el eje lateral */ rotB?: number; /** eje X de la pieza: lateral de la salida, siempre perpendicular a su sentido aunque el desplazamiento lateral sea paralelo a la salida (bifurcación a 90°) */ fa?: V3; /** sentido del ducto de origen: el anillo de arranque se apoya en su cara final (plano perpendicular a este eje) */ uA?: V3 }
/** Hueco que el ramal abre en la pared del ducto principal: centro en la pared, sentido de salida, ejes de la sección del ramal y medidas (circular: w = h = Ø) */
export interface Hueco { /** tramos cuya pared se recorta */ uids: string[]; c: V3; dir: V3; ex: V3; ey: V3; w: number; h: number; circ: boolean; /** distancia desde el eje (a lo largo de dir) a partir de la cual se recorta */ s0: number }
/** Codo que no se puede dibujar curvo (queda sin pieza): radio disponible R, mínimo necesario y si lo limita la longitud de los tramos */
export interface CodoOmitido { uid: string; theta: number; R: number; min: number; porLongitud: boolean; A: Tramo3d; B: Tramo3d }
export interface Piezas { omitidos: CodoOmitido[]; huecos: Hueco[]; /** tomas laterales cuyo punto cae sobre un codo, reducción o derivación de su tramo (no se les abre hueco) */ tomasEnCodo: string[]; trim: Map<string, [number, number]>; codos: Codo[]; reductores: Reductor[]; derivs: Deriv[]; pantalones: Pantalon[] }

/** Eje lateral unitario perpendicular a `dir`: la componente de `lat` perpendicular a `dir`; si `lat` es (casi) paralelo a `dir` (salida a 90° del tramo: el desplazamiento lateral coincide con la salida) esa componente es ruido numérico, y se toma un eje cualquiera perpendicular. */
export function ejeLateral(lat: readonly number[], dir: readonly number[]): V3 {
  const k = lat[0] * dir[0] + lat[1] * dir[1] + lat[2] * dir[2], q: V3 = [lat[0] - k * dir[0], lat[1] - k * dir[1], lat[2] - k * dir[2]], l = Math.hypot(...q), n = Math.hypot(lat[0], lat[1], lat[2]);
  if (l > 1e-6 * Math.max(1, n) && l > 1e-9) return [q[0] / l, q[1] / l, q[2] / l];
  const b = ejeAnchoBase(dir), kb = b[0] * dir[0] + b[1] * dir[1] + b[2] * dir[2], w: V3 = [b[0] - kb * dir[0], b[1] - kb * dir[1], b[2] - kb * dir[2]], lw = Math.hypot(...w) || 1;
  return [w[0] / lw, w[1] / lw, w[2] / lw];
}
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const tam = (t: Tramo3d) => Math.max(t.d, t.a, t.h);
const dirV = (t: Tramo3d): V3 => { const v: V3 = [t.p1[0] - t.p0[0], t.p1[1] - t.p0[1], t.p1[2] - t.p0[2]], L = Math.hypot(...v) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
/** ¿Se puede unir A con B por un reductor (misma familia de sección)? */
const compat = (A: Tramo3d, B: Tramo3d) => (A.forma === 'circ') === (B.forma === 'circ');
const dif = (A: Tramo3d, B: Tramo3d) => (A.forma === 'circ' ? Math.abs(A.d - B.d) : Math.max(Math.abs(A.a - B.a), Math.abs(A.h - B.h)));

/** Tramo recto libre de un tramo para una toma lateral: entre lo que ocupan los codos, reducciones y derivaciones de sus extremos (trim) y con `ancho` (mm) de ramal más 25 mm de holgura a cada lado.
 *  Si `ok` es falso, no cabe ninguna toma en ese tramo. Una toma fuera de [lo, hi] caería sobre un codo (la abertura se cortaría en la curva). */
export function rangoToma(long: number, trim: [number, number] | undefined, ancho: number): { lo: number; hi: number; ok: boolean } {
  const m = ancho / 2 + 25, lo = (trim?.[0] ?? 0) + m, hi = long - (trim?.[1] ?? 0) - m;
  return { lo, hi, ok: hi >= lo };
}
export function piezas3d(tr: Tramo3d[]): Piezas {
  const trim = new Map<string, [number, number]>(), codos: Codo[] = [], reductores: Reductor[] = [], derivs: Deriv[] = [], pantalones: Pantalon[] = [], huecos: Hueco[] = [], tomasEnCodo: string[] = [], omitidos: CodoOmitido[] = [], hijos = new Map<string, Tramo3d[]>();
  for (const t of tr) { trim.set(t.uid, [0, 0]); const up = t.cont || t.padre; if (up && !t.toma) { const a = hijos.get(up); if (a) a.push(t); else hijos.set(up, [t]); } }
  for (const A of tr) {
    const cs = hijos.get(A.uid); if (!cs?.length) continue; const uA = dirV(A);
    if (cs.length === 1) {
      const B = cs[0], uB = dirV(B), c = Math.max(-1, Math.min(1, dot(uA, uB))), th = Math.acos(c);
      if (th < 0.02) { // misma dirección: reducción si cambia la sección
        if (!compat(A, B) || dif(A, B) > 0.02 * Math.max(1, tam(A))) {
          const esTrans = B.comp === 'reduccion' || B.comp === 'transicion', Lr = esTrans ? B.long : Math.max(120, Math.min((compat(A, B) ? dif(A, B) : Math.max(Math.abs(tam(A) - tam(B)), 0.5 * Math.max(tam(A), tam(B)))) * 3, 0.4 * Math.min(A.long, B.long))); trim.get(B.uid)![0] += Lr; const of: V3 = [B.p0[0] - A.p1[0], B.p0[1] - A.p1[1], B.p0[2] - A.p1[2]], exA0 = (A.ex ?? ejeAnchoBase(uB)) as V3, pA = dot(exA0, uB), exq: V3 = [exA0[0] - pA * uB[0], exA0[1] - pA * uB[1], exA0[2] - pA * uB[2]], lq = Math.hypot(...exq) || 1, eX: V3 = [exq[0] / lq, exq[1] / lq, exq[2] / lq], eY: V3 = [uB[1] * eX[2] - uB[2] * eX[1], uB[2] * eX[0] - uB[0] * eX[2], uB[0] * eX[1] - uB[1] * eX[0]], exB0 = (B.ex ?? ejeAnchoBase(uB)) as V3, rotB = Math.atan2(dot(exB0, eY), dot(exB0, eX));
          // la base de la pieza es la del propio tramo A (su eje de ancho se arrastra al girar y no siempre es el horizontal): así la sección dibujada coincide con la de los ductos a ambos lados
          reductores.push({ uid: B.uid, p0: A.p1, p1: add(A.p1, uB, Lr), A, B, ex: eX, rotB: Math.abs(rotB) < 1e-3 ? 0 : rotB, offL: Math.hypot(...of) > 0.5 ? [dot(of, eX), dot(of, eY)] : undefined });
        }
      } else if (th < Math.PI - 0.05) { // codo
        // Con secciones distintas a cada lado, el radio sale de la mayor (la sección pasa de una a otra a lo largo del codo).
        let R = Math.max(100, Math.max(A.forma === 'circ' ? tam(A) : A.a, B.forma === 'circ' ? tam(B) : B.a) * (B.radK ?? 1)); const tipo = B.codoTipo ?? 'arco', Ls = tipo === 'recto' ? Math.max(100, 0.5 * (A.forma === 'circ' ? A.d : A.a)) : 0, R0 = R, tg = Math.tan(th / 2), disp = Math.min(A.long - trim.get(A.uid)![0], B.long) - 1 - Ls; if (R * tg > disp) R = disp / tg;
        /* dimensión de la sección en el plano de giro (circular: Ø; rectangular/oval: ancho o alto según cómo esté girada la sección respecto al plano del codo) */
        const dimPlano = (() => { if (A.forma === 'circ') return A.d; const kq: V3 = [uB[0] - c * uA[0], uB[1] - c * uA[1], uB[2] - c * uA[2]], lk = Math.hypot(...kq) || 1, ex = (A.ex ?? ejeAnchoBase(uA)) as V3, cc = Math.min(1, Math.abs(dot(ex, [kq[0] / lk, kq[1] / lk, kq[2] / lk]))); return cc * cc * A.a + (1 - cc * cc) * A.h; })();
        if (R < 0.3 * dimPlano) { omitidos.push({ uid: B.uid, theta: th, R, min: 0.3 * dimPlano, porLongitud: R < R0 - 0.5, A, B }); continue; }
        // Con secciones distintas, si el radio (reducido por la longitud disponible) es menor que la semi-dimensión mayor de las dos secciones, el barrido se cruzaría consigo mismo: sin codo curvo.
        const mayor = (t: Tramo3d) => (t.forma === 'circ' ? t.d : Math.max(t.a, t.h)), distinta = A.forma !== B.forma || Math.abs(mayor(A) - mayor(B)) > 0.5 || (A.forma !== 'circ' && Math.abs(Math.min(A.a, A.h) - Math.min(B.a, B.h)) > 0.5);
        if (distinta && R < 0.5 * Math.max(mayor(A), mayor(B))) { omitidos.push({ uid: B.uid, theta: th, R, min: 0.5 * Math.max(mayor(A), mayor(B)), porLongitud: R < R0 - 0.5, A, B }); continue; }
        const T = R * tg, k: V3 = [uB[0] - c * uA[0], uB[1] - c * uA[1], uB[2] - c * uA[2]], kl = Math.hypot(...k) || 1, n: V3 = [k[0] / kl, k[1] / kl, k[2] / kl];
        // Con cualquier sección, si el radio no supera la semi-dimensión de la sección en el plano del giro, el borde interior pasa al otro lado del centro del arco y el codo se pliega: sin codo curvo.
        const semi = (t: Tramo3d, u: V3): number => { if (t.forma === 'circ') return t.d / 2; const ex = (t.ex ?? ejeAnchoBase(u)) as V3, ey: V3 = [u[1] * ex[2] - u[2] * ex[1], u[2] * ex[0] - u[0] * ex[2], u[0] * ex[1] - u[1] * ex[0]]; return (Math.abs(dot(n, ex)) * t.a + Math.abs(dot(n, ey)) * t.h) / 2; };
        const semiMax = Math.max(semi(A, uA), semi(B, uB)) + 1;
        if (R <= semiMax) { omitidos.push({ uid: B.uid, theta: th, R, min: semiMax, porLongitud: R < R0 - 0.5, A, B }); continue; }
        trim.get(A.uid)![1] += T + Ls; trim.get(B.uid)![0] += T + Ls; codos.push({ uid: B.uid, a: add(A.p1, uA, -T), uA, n, R, theta: th, A, B, reducido: R < R0 - 0.5, tipo, recto: Ls });
      }
    } else if (cs.length === 2 && !cs.some(x => x.cont === A.uid) && cs.every(x => x.derivTipo === 'pantalon')) { // pantalón: dos salidas simétricas desde el extremo
      for (const r of cs) {
        const dr = dirV(r), cd = dot(dr, uA), perp: V3 = [dr[0] - cd * uA[0], dr[1] - cd * uA[1], dr[2] - cd * uA[2]], pl = Math.hypot(...perp) || 1, nL: V3 = [perp[0] / pl, perp[1] / pl, perp[2] / pl];
        const circ = A.forma === 'circ', exA = A.ex ?? ejeAnchoBase(uA), enPl = Math.abs(dot(exA as V3, nL)) > 0.7, W = circ ? A.d : enPl ? A.a : A.h, H = circ ? A.d : enPl ? A.h : A.a;
        const exR = r.ex ?? ejeAnchoBase(dr), latD: V3 = ejeLateral(nL, dr), obD: V3 = [dr[1] * latD[2] - dr[2] * latD[1], dr[2] * latD[0] - dr[0] * latD[2], dr[0] * latD[1] - dr[1] * latD[0]],
          giro = Math.atan2(dot(exR as V3, obD), dot(exR as V3, latD)), kq = Math.round(giro / (Math.PI / 2)), rotB = circ ? 0 : giro - kq * Math.PI / 2, impar = Math.abs(kq) % 2 === 1, // la salida se dibuja con los ejes de la pieza; el resto del giro (si no es múltiplo de 90°) se aplica a su anillo
          wb = circ ? r.d : impar ? r.h : r.a, hb = circ ? r.d : impar ? r.a : r.h, L = Math.max(150, Math.min(0.6 * W / Math.max(0.2, Math.sin(Math.acos(Math.max(-1, Math.min(1, cd))))), 0.4 * r.long));
        trim.get(r.uid)![0] += L; pantalones.push({ uid: r.uid, p0: A.p1, dir: dr, lat: [nL[0] * (W / 4), nL[1] * (W / 4), nL[2] * (W / 4)], L, circ, w0: W / 2, h0: H, wb, hb, rotB: Math.abs(rotB) < 1e-3 ? 0 : rotB, fa: latD, uA });
      }
    } else { // derivaciones: los ramales perpendiculares a la continuación arrancan en su pared
      const paso = cs.find(x => x.cont === A.uid); if (!paso) continue; const uC = dirV(paso), rC = tam(paso) / 2;
      for (const r of cs) if (r !== paso) { const cd = Math.abs(dot(dirV(r), uC)); if (cd < 0.7) {
          const dr0 = dirV(r), exC = paso.ex ?? ejeAnchoBase(uC), eyC: V3 = [uC[1] * exC[2] - uC[2] * exC[1], uC[2] * exC[0] - uC[0] * exC[2], uC[0] * exC[1] - uC[1] * exC[0]], cx = Math.abs(dot(dr0, exC as V3)), cy = Math.abs(dot(dr0, eyC));
          // la pared de la continuación está a la distancia que marca SU sección en la dirección del ramal (rectangular: a/2 según el ancho, h/2 según el alto), no a la mitad de su mayor dimensión
          const t0 = paso.forma === 'circ' ? rC / Math.max(0.5, Math.sqrt(1 - cd * cd)) : Math.min(cx > 1e-6 ? paso.a / 2 / cx : Infinity, cy > 1e-6 ? paso.h / 2 / cy : Infinity); trim.get(r.uid)![0] += t0;
          { const exR = (r.ex ?? ejeAnchoBase(dr0)) as V3, eyR: V3 = [dr0[1] * exR[2] - dr0[2] * exR[1], dr0[2] * exR[0] - dr0[0] * exR[2], dr0[0] * exR[1] - dr0[1] * exR[0]], cR = r.forma === 'circ'; huecos.push({ uids: [A.uid, paso.uid], c: add(A.p1, dr0, t0), dir: dr0, ex: exR, ey: eyR, w: cR ? r.d : r.a, h: cR ? r.d : r.h, circ: cR, s0: t0 * 0.5 }); }
          if ((r.derivTipo === 'zapato' || r.derivTipo === 'tRadio') && cd < 0.3 && r.forma !== 'circ' && paso.forma !== 'circ') {
            const dr = dirV(r), ex = (r.ex ?? ejeAnchoBase(dr)) as V3, fl = (paso.flujo ?? 1) as number;
            // ejes de la pieza (los de geoDeriv): X = flujo principal proyectado perpendicular al ramal, Y = ramal × X; el giro del ancho del ramal respecto a ellos se reparte en rotB
            const fq = dot(uC, dr), fx: V3 = [uC[0] - fq * dr[0], uC[1] - fq * dr[1], uC[2] - fq * dr[2]], fl2 = Math.hypot(...fx) || 1, fX: V3 = [fx[0] / fl2, fx[1] / fl2, fx[2] / fl2], fY: V3 = [dr[1] * fX[2] - dr[2] * fX[1], dr[2] * fX[0] - dr[0] * fX[2], dr[0] * fX[1] - dr[1] * fX[0]];
            const giro = Math.atan2(dot(ex, fY), dot(ex, fX)), kq = Math.round(giro / (Math.PI / 2)), rotB = giro - kq * Math.PI / 2, impar = Math.abs(kq) % 2 === 1, wb = impar ? r.h : r.a, hb = impar ? r.a : r.h, rr = Math.min(150, Math.max(40, 0.25 * wb));
            const fa: V3 = [uC[0] * fl, uC[1] * fl, uC[2] * fl]; trim.get(r.uid)![0] += rr; derivs.push({ uid: r.uid, p0: add(A.p1, dr, t0), dir: dr, fa, L: rr, wb, hb, r: rr, tipo: r.derivTipo, B: r, rotB: Math.abs(rotB) < 1e-3 ? 0 : rotB });
          } } } // en ramales oblicuos el recorte crece como 1/sen(ángulo)
    }
  }
  // Toma lateral a 90°: abertura en la cara del tramo padre, con la sección del ramal.
  const porU = new Map(tr.map(x => [x.uid, x] as [string, Tramo3d]));
  for (const t of tr) {
    if (!t.toma || !t.padre) continue; const A = porU.get(t.padre); if (!A || Math.abs(t.v[0] * A.v[0] + t.v[1] * A.v[1] + t.v[2] * A.v[2]) > 0.01) continue;
    const d = Math.max(0, Math.min(A.long, (t.p0[0] - A.p0[0]) * A.v[0] + (t.p0[1] - A.p0[1]) * A.v[1] + (t.p0[2] - A.p0[2]) * A.v[2])), eje: V3 = [A.p0[0] + A.v[0] * d, A.p0[1] + A.v[1] * d, A.p0[2] + A.v[2] * d], half = Math.hypot(t.p0[0] - eje[0], t.p0[1] - eje[1], t.p0[2] - eje[2]), dr = t.v as V3, ex = (t.ex ?? ejeAnchoBase(dr)) as V3, ey: V3 = [dr[1] * ex[2] - dr[2] * ex[1], dr[2] * ex[0] - dr[0] * ex[2], dr[0] * ex[1] - dr[1] * ex[0]], c = t.forma === 'circ';
    { const ancho = c ? t.d : Math.max(t.a, t.h), rg = rangoToma(A.long, trim.get(A.uid), ancho); if (!rg.ok || d < rg.lo - 0.5 || d > rg.hi + 0.5) { tomasEnCodo.push(t.uid); continue; } } // sobre un codo, reducción o derivación: no se abre hueco (se avisa en la revisión y la colocación lo impide)
    huecos.push({ uids: [A.uid], c: t.p0 as V3, dir: dr, ex, ey, w: c ? t.d : t.a, h: c ? t.d : t.h, circ: c, s0: half * 0.5 });
  }
  return { omitidos, huecos, tomasEnCodo, trim, codos, reductores, derivs, pantalones };
}
