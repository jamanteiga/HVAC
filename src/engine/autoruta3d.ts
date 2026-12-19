// Trazado automático de ductos: búsqueda A* ortogonal sobre una rejilla comprimida (las líneas pasan por las caras de los obstáculos ensanchadas por la sección y la holgura).
import { cajaDe, ejeFino, esZona, type Obstaculo3d, type Caja, type V3 } from './obstaculos3d';

export interface BloqueExtra { id: string; nombre: string; caja: Caja }
export interface PedidoRuta {
  origen: V3; /** sentido en que sale el ducto (null = libre) */ dirOrigen?: V3 | null; destino: V3; /** sentido con el que llega (null = libre) */ dirDestino?: V3 | null; via: V3[];
  /** sección: ancho y alto (circular: ambos = Ø) */ a: number; h: number; /** holgura mínima a todo obstáculo (mm) */ holgura: number; /** tramo mínimo (mm) */ minTramo: number; /** recto antes y después de atravesar un obstáculo (mm, medido desde su cara) */ margenPen: number;
  /** puntos intermedios con tramo recto forzado (cambio de sección): sentido de paso y recto mínimo antes/después (mm); null = punto de paso normal */ viaRecto?: ({ v: V3; antes: number; despues: number } | null)[];
  obst: Obstaculo3d[]; /** otros ductos existentes u objetos ya como cajas (no atravesables) */ extra?: BloqueExtra[]; maxNodos?: number;
}
export interface Cruce { obst: string; nombre: string; eje: 0 | 1 | 2; entra: V3; sale: V3 }
export interface Alternativa { clave: 'corta' | 'codos' | 'cota'; nombre: string; puntos: V3[]; legs: { v: V3; len: number }[]; codos: number; longitud: number; cruces: Cruce[]; holguraUsada: number; avisos: string[] }
export interface ResultadoRuta { alternativas: Alternativa[]; error?: string; nodos?: number }

const EPS = 0.01, DIRS: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const dirIdx = (v: V3) => { const a = [Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])], m = Math.max(...a), i = a.indexOf(m); return i * 2 + (v[i] >= 0 ? 0 : 1); };

interface Bloq { id: string; nombre: string; caja: Caja; pas: boolean; t: number }
class Heap {
  k: number[] = []; v: number[] = [];
  get n() { return this.k.length; }
  push(key: number, val: number) { const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val); while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; }
  pop(): number { const k = this.k, v = this.v, top = v[0], lk = k.pop()!, lv = v.pop()!, n = k.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; } return top; }
}

interface Malla { xs: number[][]; nx: number; ny: number; nz: number; bloqueo: Uint8Array[]; zona: Int8Array; nb: number }
const nodo = (m: Malla, i: number, j: number, k: number) => (i * m.ny + j) * m.nz + k;
const idxEn = (arr: number[], x: number) => { let lo = 0, hi = arr.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < x - EPS) lo = mid + 1; else hi = mid; } return lo; };

function construir(p: PedidoRuta, hol: number): { m: Malla; bloques: Bloq[] } | string {
  const r = Math.max(p.a, p.h) / 2, inf = r + hol, bloques: Bloq[] = [];
  const caja = (id: string, nombre: string, c: Caja, pas: boolean, zona = false) => {
    const ii = zona ? r : inf; // zonas de mantenimiento/montaje: el ducto puede rozar la cara (sin holgura), no entrar
    if (!pas) bloques.push({ id, nombre, caja: { lo: c.lo.map(x => x - ii) as V3, hi: c.hi.map(x => x + ii) as V3 }, pas, t: -1 });
    else { const t = ejeFino(c), lo = c.lo.map((x, i) => x - (i === t ? p.margenPen : inf)) as V3, hi = c.hi.map((x, i) => x + (i === t ? p.margenPen : inf)) as V3; bloques.push({ id, nombre, caja: { lo, hi }, pas, t }); }
  };
  for (const o of p.obst) caja(o.id, o.nombre, cajaDe(o), o.atravesable && !esZona(o), esZona(o));
  for (const e of p.extra ?? []) caja(e.id, e.nombre, e.caja, false);
  const xs: number[][] = [[], [], []]; const add = (e: number, x: number) => xs[e].push(Math.round(x * 100) / 100);
  for (const b of bloques) for (let e = 0; e < 3; e++) { add(e, b.caja.lo[e]); add(e, b.caja.hi[e]); }
  const pts = [p.origen, p.destino, ...p.via]; p.via.forEach((v, k) => { const vr = p.viaRecto?.[k]; if (vr) pts.push([v[0] - vr.v[0] * vr.antes, v[1] - vr.v[1] * vr.antes, v[2] - vr.v[2] * vr.antes], [v[0] + vr.v[0] * vr.despues, v[1] + vr.v[1] * vr.despues, v[2] + vr.v[2] * vr.despues]); }); for (const q of pts) for (let e = 0; e < 3; e++) add(e, q[e]);
  for (let e = 0; e < 3; e++) { const mn = Math.min(...xs[e]), mx = Math.max(...xs[e]); add(e, mn - 1500); add(e, mx + 1500); xs[e] = [...new Set(xs[e])].sort((q, w) => q - w); }
  const nx = xs[0].length, ny = xs[1].length, nz = xs[2].length, nn = nx * ny * nz; if (nn > (p.maxNodos ?? 1_400_000)) return `Demasiados obstáculos para esta zona (${nn.toLocaleString('es')} nodos): reduce la zona o agrupa obstáculos`;
  const m: Malla = { xs, nx, ny, nz, bloqueo: [new Uint8Array(nn), new Uint8Array(nn), new Uint8Array(nn)], zona: new Int8Array(nn), nb: bloques.length };
  for (const b of bloques) {
    const i0 = [0, 1, 2].map(e => idxEn(xs[e], b.caja.lo[e])), i1 = [0, 1, 2].map(e => idxEn(xs[e], b.caja.hi[e]));
    // nodos estrictamente dentro: índices (i0, i1) exclusivos; aristas dentro: intervalos [i0, i1-1] y resto estrictamente dentro
    for (let a = 0; a < 3; a++) {
      if (b.pas && a === b.t) continue; // atravesable: se permite avanzar por el eje fino
      const o1 = (a + 1) % 3, o2 = (a + 2) % 3;
      for (let i = i0[a]; i < i1[a]; i++) for (let j = i0[o1] + 1; j < i1[o1]; j++) for (let k = i0[o2] + 1; k < i1[o2]; k++) { const id = [0, 0, 0]; id[a] = i; id[o1] = j; id[o2] = k; m.bloqueo[a][nodo(m, id[0], id[1], id[2])] = 1; }
    }
    if (b.pas) for (let i = i0[0] + 1; i < i1[0]; i++) for (let j = i0[1] + 1; j < i1[1]; j++) for (let k = i0[2] + 1; k < i1[2]; k++) m.zona[nodo(m, i, j, k)] = b.t + 1;
  }
  return { m, bloques };
}

interface Param { giro: number; multZ: number; cruce: number; minTramo: number }
/** Una búsqueda A* entre dos nodos. dirIni: índice de sentido forzado al salir (−1 libre); llegada: ejes permitidos al llegar ([] = cualquiera) */
function buscar(m: Malla, s: V3, g: V3, dirIni: number, dirFin: number, ejesFin: number[], prm: Param, tablas: { gs: Float32Array; par: Int32Array; cerr: Uint8Array }): { nodos: number[]; dirs: number[] } | null {
  const { gs, par, cerr } = tablas; gs.fill(Infinity); par.fill(-1); cerr.fill(0);
  const ii = [0, 1, 2].map(e => idxEn(m.xs[e], s[e])), gi = [0, 1, 2].map(e => idxEn(m.xs[e], g[e])), N = [m.nx, m.ny, m.nz];
  const gn = nodo(m, gi[0], gi[1], gi[2]), gx = m.xs[0][gi[0]], gy = m.xs[1][gi[1]], gz = m.xs[2][gi[2]];
  const heur = (i: number, j: number, k: number) => Math.abs(m.xs[0][i] - gx) + Math.abs(m.xs[1][j] - gy) + Math.abs(m.xs[2][k] - gz);
  const heap = new Heap(), dec = (st: number) => { const d = st % 6, n = (st - d) / 6, k = n % m.nz, j = ((n - k) / m.nz) % m.ny, i = (n - k - j * m.nz) / (m.ny * m.nz); return [i, j, k, d] as const; };
  const mov = (i: number, j: number, k: number, d: number, gPrev: number, from: number, giro: boolean): void => {
    const a = d >> 1, sg = d & 1 ? -1 : 1, id = [i, j, k]; const ni = id[a] + sg; if (ni < 0 || ni >= N[a]) return;
    const edge = sg > 0 ? nodo(m, i, j, k) : nodo(m, ...(id.map((x, q) => (q === a ? ni : x)) as [number, number, number])); if (m.bloqueo[a][edge]) return;
    const len = Math.abs(m.xs[a][ni] - m.xs[a][id[a]]), n2 = id.slice(); n2[a] = ni; const nn = nodo(m, n2[0], n2[1], n2[2]);
    let c = gPrev + len * (a === 2 ? prm.multZ : 1) + (giro ? prm.giro : 0); const z0 = m.zona[nodo(m, i, j, k)], z1 = m.zona[nn]; if (z1 && !z0) c += prm.cruce;
    const st = nn * 6 + d; if (c < gs[st] - 1e-9) { gs[st] = c; par[st] = from; heap.push(c + heur(n2[0], n2[1], n2[2]), st); }
  };
  for (let d = 0; d < 6; d++) { if (dirIni >= 0 && d !== dirIni) continue; mov(ii[0], ii[1], ii[2], d, 0, -2, false); }
  while (heap.n) {
    const st = heap.pop(); if (cerr[st]) continue; cerr[st] = 1; const [i, j, k, d] = dec(st), n = nodo(m, i, j, k), gCur = gs[st];
    if (n === gn && (dirFin < 0 ? (ejesFin.length === 0 || ejesFin.includes(d >> 1)) : d === dirFin)) { const ns: number[] = [], ds: number[] = []; let c = st; while (c >= 0) { const dd = c % 6; ns.push((c - dd) / 6); ds.push(dd); c = par[c]; } ns.push(nodo(m, ii[0], ii[1], ii[2])); return { nodos: ns.reverse(), dirs: ds.reverse() }; }
    for (let d2 = 0; d2 < 6; d2++) { if ((d2 >> 1) === (d >> 1) && d2 !== d) continue; mov(i, j, k, d2, gCur, st, d2 !== d); }
  }
  return null;
}

const coord = (m: Malla, n: number): V3 => { const k = n % m.nz, j = ((n - k) / m.nz) % m.ny, i = (n - k - j * m.nz) / (m.ny * m.nz); return [m.xs[0][i], m.xs[1][j], m.xs[2][k]]; };

function unePuntos(pts: V3[]): V3[] { // quita puntos intermedios colineales y duplicados
  const o: V3[] = []; for (const p of pts) { if (o.length && o[o.length - 1].every((x, i) => Math.abs(x - p[i]) < EPS)) continue; o.push(p); }
  for (let i = o.length - 2; i >= 1; i--) { const a = o[i - 1], b = o[i], c = o[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; if (Math.abs(u[1] * v[2] - u[2] * v[1]) + Math.abs(u[2] * v[0] - u[0] * v[2]) + Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-3 && u[0] * v[0] + u[1] * v[1] + u[2] * v[2] > 0) o.splice(i, 1); }
  return o;
}

function buscaConHolgura(p: PedidoRuta, hol: number, prm: Param): { puntos: V3[]; nodos: number } | string {
  const c = construir(p, hol); if (typeof c === 'string') return c; const { m, bloques } = c, nn = m.nx * m.ny * m.nz, tablas = { gs: new Float32Array(nn * 6), par: new Int32Array(nn * 6), cerr: new Uint8Array(nn * 6) };
  // lista de puntos a visitar: un punto con recto forzado se expande en antes · punto · después (mismo sentido de paso)
  interface Pt { g: V3; ejes: number[]; salida: number }
  const lista: Pt[] = [{ g: p.origen, ejes: [], salida: p.dirOrigen ? dirIdx(p.dirOrigen) : -1 }];
  p.via.forEach((v, k) => {
    const vr = p.viaRecto?.[k]; if (vr) { const e = vr.v.findIndex(x => Math.abs(x) > 0.5), u = vr.v, di = dirIdx(u);
      lista.push({ g: [v[0] - u[0] * vr.antes, v[1] - u[1] * vr.antes, v[2] - u[2] * vr.antes], ejes: [], salida: di }, { g: v, ejes: [e], salida: di }, { g: [v[0] + u[0] * vr.despues, v[1] + u[1] * vr.despues, v[2] + u[2] * vr.despues], ejes: [e], salida: di }); return; }
    lista.push({ g: v, ejes: [], salida: -1 }); });
  lista.push({ g: p.destino, ejes: [], salida: -1 });
  const todos: V3[] = [lista[0].g]; let dIni = lista[0].salida;
  for (let q = 0; q < lista.length - 1; q++) {
    const sig = lista[q + 1], ult = q === lista.length - 2, g = sig.g, dFin = ult && p.dirDestino ? dirIdx(p.dirDestino) : -1; let ejes = sig.ejes;
    if (!ult && !ejes.length) { const ni = [0, 1, 2].map(e => idxEn(m.xs[e], g[e])), z = m.zona[nodo(m, ni[0], ni[1], ni[2])]; if (z) ejes = [z - 1]; } // punto intermedio dentro de un obstáculo atravesable: pasa recto por su eje fino
    if (lista[q].salida >= 0) dIni = lista[q].salida;
    const r = buscar(m, lista[q].g, g, dIni, dFin, ejes, prm, tablas); if (!r) return `No hay recorrido ${q === 0 ? 'desde el origen' : `desde el punto intermedio ${q}`} ${ult ? 'hasta el destino' : `hasta el punto intermedio ${q + 1}`} con ${hol} mm de holgura`;
    for (const n of r.nodos.slice(1)) todos.push(coord(m, n)); dIni = ejes.length ? r.dirs[r.dirs.length - 1] : -1; void dFin; void bloques;
  }
  return { puntos: unePuntos(todos), nodos: nn };
}

function aLegs(puntos: V3[]): { v: V3; len: number }[] { const l: { v: V3; len: number }[] = []; for (let i = 0; i + 1 < puntos.length; i++) { const a = puntos[i], b = puntos[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(d[0], d[1], d[2]); if (len < EPS) continue; l.push({ v: [Math.round(d[0] / len), Math.round(d[1] / len), Math.round(d[2] / len)] as V3, len: Math.round(len * 100) / 100 }); } return l; }

function crucesDe(puntos: V3[], p: PedidoRuta): Cruce[] {
  const out: Cruce[] = []; for (let i = 0; i + 1 < puntos.length; i++) { const a = puntos[i], b = puntos[i + 1]; for (const o of p.obst) if (o.atravesable) {
    const c = cajaDe(o), t = ejeFino(c); const mov = [0, 1, 2].filter(e => Math.abs(b[e] - a[e]) > EPS); if (mov.length !== 1 || mov[0] !== t) continue;
    const dentro = [0, 1, 2].every(e => e === t || (a[e] >= c.lo[e] - EPS && a[e] <= c.hi[e] + EPS)); if (!dentro) continue; const s = Math.sign(b[t] - a[t]), t0 = Math.min(a[t], b[t]), t1 = Math.max(a[t], b[t]);
    if (t0 <= c.lo[t] + EPS && t1 >= c.hi[t] - EPS) { const e1: V3 = [...a] as V3, e2: V3 = [...a] as V3; e1[t] = s > 0 ? c.lo[t] : c.hi[t]; e2[t] = s > 0 ? c.hi[t] : c.lo[t]; out.push({ obst: o.id, nombre: o.nombre, eje: t as 0 | 1 | 2, entra: e1, sale: e2 }); } } }
  return out;
}

const PERFILES: { clave: Alternativa['clave']; nombre: string; prm: Param }[] = [
  { clave: 'corta', nombre: 'Más corta', prm: { giro: 150, multZ: 1, cruce: 300, minTramo: 100 } },
  { clave: 'codos', nombre: 'Menos codos', prm: { giro: 6000, multZ: 1, cruce: 300, minTramo: 100 } },
  { clave: 'cota', nombre: 'Menos cambios de altura', prm: { giro: 500, multZ: 5, cruce: 300, minTramo: 100 } },
];

/** Calcula hasta tres alternativas de trazado ortogonal. Si con la holgura pedida no hay paso, reintenta sin holgura y lo avisa. */
export function buscarRutas(p: PedidoRuta): ResultadoRuta {
  const alt: Alternativa[] = []; let error: string | undefined, nodos: number | undefined;
  for (const pf of PERFILES) {
    const mt = Math.max(p.minTramo, Math.ceil(0.6 * Math.max(p.a, p.h) + 30)); // entre dos codos el tramo debe alojar ambas curvas (radio reducido ≥ 0,3·sección)
    let hol = p.holgura, r = buscaConHolgura(p, hol, { ...pf.prm, minTramo: mt }); const aviso: string[] = [];
    if (typeof r === 'string' && p.holgura > 0 && /No hay recorrido/.test(r)) { const r0 = buscaConHolgura(p, 0, { ...pf.prm, minTramo: mt }); if (typeof r0 !== 'string') { r = r0; hol = 0; aviso.push(`No hay paso con ${p.holgura} mm de holgura: se ha trazado sin holgura y algunos tramos incumplirán`); } }
    if (typeof r === 'string') { error ??= r; continue; } nodos = r.nodos;
    const legs = aLegs(r.puntos), cortos = legs.filter(l => l.len < mt - EPS); if (cortos.length) aviso.push(`${cortos.length} tramo(s) de menos de ${mt} mm (${cortos.map(c => Math.round(c.len)).join(', ')} mm): ajusta origen, destino o puntos intermedios`);
    const key = legs.map(l => `${l.v.join(',')}:${Math.round(l.len)}`).join('|'); if (alt.some(a => a.legs.map(l => `${l.v.join(',')}:${Math.round(l.len)}`).join('|') === key)) continue;
    alt.push({ clave: pf.clave, nombre: pf.nombre, puntos: r.puntos, legs, codos: Math.max(0, legs.length - 1), longitud: Math.round(legs.reduce((s, l) => s + l.len, 0)), cruces: crucesDe(r.puntos, p), holguraUsada: hol, avisos: aviso });
  }
  return alt.length ? { alternativas: alt, nodos } : { alternativas: [], error: error ?? 'Sin recorrido', nodos };
}

/** Parte la ruta en tramos y marca los que acaban en un punto marcado (p. ej. cambio de sección). `marcas[k].p` debe estar sobre la ruta. */
export function legsConMarcas<T>(puntos: V3[], marcas: { p: V3; tag: T }[]): { v: V3; len: number; finTag?: T }[] {
  const out: { v: V3; len: number; finTag?: T }[] = []; const usadas = new Set<number>();
  for (let i = 0; i + 1 < puntos.length; i++) {
    const a = puntos[i], b = puntos[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < EPS) continue; const u = d.map(x => x / L) as V3, v = u.map(x => Math.round(x * 1e6) / 1e6 + 0) as V3; // cualquier ángulo: el sentido es el real del segmento
    const en: { t: number; tag: T; k: number }[] = []; marcas.forEach((m, k) => { if (usadas.has(k)) return; const w = [m.p[0] - a[0], m.p[1] - a[1], m.p[2] - a[2]], t = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], perp = Math.hypot(w[0] - u[0] * t, w[1] - u[1] * t, w[2] - u[2] * t); if (perp < 0.5 && t > EPS && t < L + EPS) en.push({ t, tag: m.tag, k }); });
    en.sort((x, y) => x.t - y.t); let t0 = 0;
    for (const e of en) { usadas.add(e.k); out.push({ v, len: Math.round((e.t - t0) * 100) / 100, finTag: e.tag }); t0 = e.t; }
    if (L - t0 > EPS) out.push({ v, len: Math.round((L - t0) * 100) / 100 });
  }
  return out;
}
