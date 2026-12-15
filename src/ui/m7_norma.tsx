import React from 'react';
import { usePS } from '../calcState';
import * as N from '../engine/penNorma';
import { Hoja, num } from './m6_reg';
import { C, Fila3D, Row, field, fotoVal, fotoJ, selJ, cellT } from './m6common';
import { escenaRefPrimario, escenaTaladro, escenaHuecoPuerta, escenaPenProximidad } from '../engine/escena3d_b';

const inp = (v: string, set: (s: string) => void, ph = '') => <input value={v} placeholder={ph} onChange={e => set(e.target.value)} inputMode="decimal" style={field} />;
const lista = (items: [string, string][]) => <tr><td colSpan={3} style={{ ...cellT, fontSize: 13 }}>{items.map(([k, t]) => <div key={k} style={{ marginBottom: 6 }}><b>{k}</b> {t}</div>)}</td></tr>;
const aviso = (t: string) => <tr><td colSpan={3} style={{ background: '#fff3cd', color: '#5c4700', fontWeight: 600, padding: '6px 8px' }}>{t}</td></tr>;
const nz = (s: string) => { const v = num(s); return v != null ? f(v) : undefined; };
const q = (n: string, v?: string, u = '') => (v != null ? (v.startsWith('≥') ? `${n} ${v}${u}` : `${n} = ${v}${u}`) : undefined);
const f = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
const ICO: Record<N.Estado, string> = { ok: '✔ cumple', cond: '⚠ condicionado', no: '✖ NO cumple' };
const resumen = (e: N.Estado, ok = 'Cumple todas las comprobaciones', cond = 'Cumple con condiciones (ver avisos)', no = 'NO CUMPLE') => <Row label="Resultado" color={C.out} unit="" bold>{e === 'ok' ? ok : e === 'cond' ? cond : no}</Row>;
const reglas = (rs: N.Regla[]) => <>
  {rs.map(r => <Row key={r.id} label={r.txt} color={C.mid} unit="mm">{`${r.valor} (${r.lim}) ${ICO[r.est]}`}</Row>)}
  {rs.filter(r => r.nota).map(r => aviso(r.nota!))}
</>;
const sel = (v: string, set: (s: string) => void, op: [string, string][], id?: string) => <select data-testid={id} value={v} onChange={e => set(e.target.value)} style={selJ}>{op.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;
const COL: Record<N.Zona, string> = { roja: '#e53935', azul: '#00bcd4', gris: '#bdbdbd' };

/** Reparto de la clara L en zonas con la penetración marcada. */
function EsquemaL({ tr, L, x, A }: { tr: N.Tramo[]; L: number; x?: number; A?: number }) {
  const W = 900, k = W / L;
  return <tr><td colSpan={3} style={{ ...cellT, background: '#fff' }}>
    <svg viewBox={`0 0 ${W + 40} 120`} style={{ width: '100%', maxWidth: 900, background: '#fff' }}>
      {tr.map((t, i) => <g key={i}><rect x={20 + t.x0 * k} y={30} width={(t.x1 - t.x0) * k} height={36} fill={COL[t.zona]} stroke="#000" strokeWidth={0.8} />
        <text x={20 + (t.x0 + t.x1) / 2 * k} y={52} textAnchor="middle" fontSize={11} fill="#000">{t.zona}</text></g>)}
      {Array.from({ length: 11 }, (_, i) => <g key={i}><line x1={20 + i * L / 10 * k} x2={20 + i * L / 10 * k} y1={26} y2={70} stroke="#000" strokeWidth={0.5} /><text x={20 + i * L / 10 * k} y={84} textAnchor="middle" fontSize={9}>{f(i * L / 10)}</text></g>)}
      {x != null && A != null && <g><rect x={20 + (x - A / 2) * k} y={36} width={A * k} height={24} rx={8} fill="none" stroke="#000" strokeWidth={2} strokeDasharray="4 2" /><text x={20 + x * k} y={106} textAnchor="middle" fontSize={11} fontWeight={700}>penetración (A = {f(A)})</text></g>}
      <text x={20} y={16} fontSize={11}>L = {f(L)} mm</text>
    </svg></td></tr>;
}

// ───────────────────────── Refuerzos primarios ─────────────────────────
export function NormaRefuerzos() {
  const [caso, setCaso] = usePS<N.CasoL>('pn.caso', 'A'), [Ls, setL] = usePS('pn.L', ''), [xts, setXt] = usePS('pn.xt', ''), [xs, setX] = usePS('pn.x', '');
  const [H, setH] = usePS('pn.H', ''), [t, setT] = usePS('pn.t', ''), [s, setS] = usePS('pn.s', ''), [D, setD] = usePS('pn.D', ''), [A, setA] = usePS('pn.A', ''), [t1, setT1] = usePS('pn.t1', '');
  const L = num(Ls) ?? 0, xt = num(xts) ?? undefined, x = num(xs), Av = num(A) ?? 0;
  const tr = N.zonasL(caso, L, xt), zona = tr && x != null && Av > 0 ? N.zonaPenetracion(tr, x, Av) : null;
  const m = N.refuerzoMin({ H: num(H) ?? undefined, t: num(t) ?? undefined, s: num(s) ?? undefined, D: num(D) ?? undefined, A: Av, zona, t1: num(t1) ?? undefined });
  const Hn = num(H) ?? 0, Dn = num(D) ?? 0, pl = m.pletina === 'obligatoria', rEf = pl ? m.rMinPletina : m.rMin;
  // Holgura mínima a la plancha asociada y al ala: b (15 % H) y, con pletina, su ancho b1 (para que no interfiera). D1 se recoloca dentro de ese margen.
  const marg = Math.max(m.bMin ?? 0, pl && m.b1Min ? m.b1Min : 0), D1c = m.D1Rec != null ? Math.min(Math.max(m.D1Rec, marg), Hn - Dn - marg) : null;
  const cabe = Hn > 0 && Dn > 0 && Hn - Dn - 2 * marg >= 0;
  const escena = zona !== 'roja' && cabe && Av > 0 && D1c != null ? escenaRefPrimario({ H: Hn, t: num(t) || 8, D: Dn, A: Av, D1: Math.round(D1c * 10) / 10, r: rEf ?? 25, b1: pl && m.b1Min ? m.b1Min : undefined, t1: pl && m.t1 ? m.t1 : undefined }) : null;
  const mq = (n: string, v: number | null, pre = '') => (v != null ? q(n, pre + f(v)) : undefined), fv = (v: number | null, pre = '') => (v != null ? pre + f(v) : '');
  return (
    <Hoja titulo="PENETRACIONES EN REFUERZOS PRIMARIOS (BAOS Y ESLORAS)">
      {fotoJ(fotoVal('pn-ref1', 'Geometría de la penetración en un refuerzo primario', '90%', [
        { x: 67, y: 17, t: q('S', nz(s)), ent: true }, { x: 28, y: 49, t: mq('D1', D1c) }, { x: 33.6, y: 66, t: mq('r', rEf, '≥ ') },
        { x: 0.5, y: 62, t: q('H', nz(H)), a: 'l', ent: true }, { x: 22, y: 73, t: q('D', nz(D)), a: 'l', ent: true }, { x: 16, y: 92, t: mq('b', m.bMin) }, { x: 32, y: 91, t: q('A', nz(A)), ent: true },
        { x: 49.7, y: 91, t: mq('dp', m.dpMin) }, { x: 87.7, y: 89, t: mq('de', m.deMin, '≥ ') }, { x: 92, y: 71, t: mq('dh', m.dMin, '≥ ') }]))}
      <Row label="Caso del refuerzo" color={C.in} unit="">{sel(caso, v2 => setCaso(v2 as N.CasoL), [['A', 'A · apoyado en dos mamparos o puntales'], ['B', 'B · apoyado en dos mamparos, con elemento transversal'], ['C', 'C · tramo con un elemento transversal en cada extremo'], ['D', 'D · apoyado en un extremo y transversal en el otro']], 'pn-caso')}</Row>
      <Row label={caso === 'C' ? 'L · distancia entre los dos transversales' : caso === 'D' ? 'L · distancia del apoyo al transversal' : 'L · clara del refuerzo'} color={C.in} unit="mm">{inp(Ls, setL)}</Row>
      {caso === 'B' && <Row label="xt · posición del elemento transversal (desde el origen de L)" color={C.in} unit="mm">{inp(xts, setXt)}</Row>}
      <Row label="x · posición del centro de la penetración (desde el origen de L)" color={C.in} unit="mm">{inp(xs, setX)}</Row>
      <Row label="A · longitud de la penetración" color={C.in} unit="mm">{inp(A, setA)}</Row>
      <Row label="D · altura de la penetración" color={C.in} unit="mm">{inp(D, setD)}</Row>
      {tr && <EsquemaL tr={tr} L={L} x={x ?? undefined} A={Av || undefined} />}
      {zona && <Row label="Zona más restrictiva que toca la penetración" color={C.mid} unit="">{zona === 'roja' ? 'roja · INVIOLABLE' : zona === 'azul' ? 'azul · avisar a Estructuras' : 'gris'}</Row>}
      <Row label="H · canto del refuerzo" color={C.in} unit="mm">{inp(H, setH)}</Row>
      <Row label="t · espesor del alma" color={C.in} unit="mm">{inp(t, setT)}</Row>
      <Row label="s · separación entre longitudinales (vacío si no aplica)" color={C.in} unit="mm">{inp(s, setS)}</Row>
      {reglas(m.reglas)}
      <Row label="dp · distancia a la penetración contigua (dp = A)" color={C.out} unit="mm" bold>{fv(m.dpMin)}</Row>
      <Row label="b · distancia al ala (b = 15 % H)" color={C.out} unit="mm" bold>{fv(m.bMin)}</Row>
      {m.conLongitudinales ? <Row label="de · distancia mínima al longitudinal (de ≥ s/5, mín. 75 mm)" color={C.out} unit="mm" bold>{fv(m.deMin, '≥ ')}</Row> : <Row label="de · distancia al longitudinal" color={C.mid} unit="">no aplica (sin longitudinales)</Row>}
      {m.conLongitudinales ? <Row label="d (dh) · distancia al paso del longitudinal (d ≥ 0)" color={C.out} unit="mm" bold>{fv(m.dMin, '≥ ')}</Row> : <Row label="d (dh) · distancia al paso del longitudinal" color={C.mid} unit="">no aplica (sin longitudinales)</Row>}
      <Row label={`r · radio mínimo de las esquinas${pl ? ' (con pletina: mayor de D/8, 25 mm y 0,2·D)' : ' (r ≥ D/8, mín. 25 mm)'}`} color={C.out} unit="mm" bold>{fv(rEf, '≥ ')}</Row>
      <Row label="D1 · posición recomendada del paso (eje del paso en H/3 desde la plancha asociada)" color={C.mid} unit="mm">{fv(D1c)}</Row>
      {m.pletina && <Row label="Compensación tipo pletina" color={C.mid} unit="">{zona === 'azul' ? 'obligatoria en zona azul' : 'opcional en zona gris'}</Row>}
      <Row label="t1 · espesor de la pletina (≥ t; opcional, por defecto t)" color={C.in} unit="mm">{inp(t1, setT1, fv(m.t1))}</Row>
      <Row label="b1 · ancho mínimo de la pletina: Sc = b1·t1 ≥ 0,25·D·t" color={C.out} unit="mm" bold>{fv(m.b1Min, '≥ ')}</Row>
      {m.est && resumen(m.est, 'Cumple', 'Cumple con condiciones: avisar a Estructuras y compensar con pletina', 'NO CUMPLE')}
      {zona === 'azul' && aviso('Zona azul: se puede tocar, pero hay que avisar a Estructuras para que analicen la penetración.')}
      {m.conLongitudinales && aviso('Si d < 0 (hasta −30 mm) o de < s/5 (hasta 60 mm), se cierra el paso del longitudinal con corbata estanca.')}
      {!zona && aviso('Para conocer la zona (roja / azul / gris) indica L, x y A. Los valores dp, b, r… se calculan en cuanto tienen sus datos.')}
      {Hn > 0 && Dn > 0 && !cabe && aviso(`No cabe: con D = ${f(Dn)} mm, H = ${f(Hn)} mm y un margen de ${f(marg)} mm a cada lado (b${pl ? ' / b1' : ''}) no hay espacio. Reduce D o la pletina, o aumenta H.`)}
      {cabe && m.D1Rec != null && D1c != null && Math.abs(D1c - m.D1Rec) > 0.05 && aviso(`D1 recolocado a ${f(D1c)} mm (la posición H/3 − D/2 = ${f(m.D1Rec)} mm dejaría la penetración o la pletina sin margen a la plancha asociada o al ala).`)}
      <Fila3D id="pnRef" escena={escena} />
      {fotoJ(fotoVal('pn-pletina1', 'Compensación tipo pletina', '75%', [
        { x: 36, y: 7, t: q('S', nz(s)), ent: true }, { x: 36, y: 30, t: mq('D1', D1c) }, { x: 19, y: 47, t: mq('d', m.dMin, '≥ ') }, { x: 44, y: 51, t: q('D', nz(D)), ent: true },
        { x: 36, y: 77, t: q('A', nz(A)), ent: true }, { x: 46, y: 84, t: mq('de', m.deMin, '≥ ') }, { x: 87, y: 28, t: q('t', nz(t)), ent: true }, { x: 76, y: 52, t: mq('b1', m.b1Min, '≥ '), a: 'r' }, { x: 90, y: 58, t: mq('t1', m.t1) }]))}
      {fotoJ(fotoVal('pn-pletina2', 'Compensación tipo pletina con paso redondeado', '75%', [
        { x: 39, y: 9, t: q('S', nz(s)), ent: true }, { x: 7.5, y: 42, t: q('H', nz(H)), a: 'l', ent: true }, { x: 46, y: 23, t: mq('de', m.deMin, '≥ ') }, { x: 24, y: 45, t: mq('d', m.dMin, '≥ '), a: 'r' },
        { x: 27, y: 47, t: q('D', nz(D)), a: 'l', ent: true }, { x: 39, y: 80, t: q('A', nz(A)), ent: true }, { x: 85, y: 49, t: mq('t1', m.t1) }, { x: 85, y: 71, t: mq('b1', m.b1Min, '≥ ') }]))}
      {fotoJ(fotoVal('pn-alt', 'Alternativa a la compensación tipo pletina', '75%', [
        { x: 25, y: 5, t: q('S', nz(s)), ent: true }, { x: 7.5, y: 32, t: q('H', nz(H)), a: 'l', ent: true }, { x: 14, y: 17, t: mq('d', m.dMin, '≥ ') }, { x: 16, y: 69, t: mq('b', m.bMin) }]))}
      {lista([
        ['Reglas.–', '1) Centrar la penetración entre longitudinales. 3) A ≤ 2·D. 4) dp ≥ A; de ≥ s/5 (mín. 75 mm). 5) b ≥ 15 % H. 6) d (dh) ≥ 0. 7) r ≥ D/8 (mín. 25 mm). (La regla 2, D ≤ H/2 en gris y D ≤ H/3 en azul, no se comprueba.) Si se plantean varias posibilidades, se escoge la más conservadora.'],
        ['Compensación.–', 't1 ≥ t. Si d < 0 se cierra el paso del longitudinal con corbata estanca (d mín. = −30 mm). Si de < s/5 se cierra con corbata estanca (de mín. = 60 mm). La pletina compensa el módulo perdido: Sc = 0,25·Sp con Sp = D·t y Sc = b1·t1. Alternativa: pletina mínima 60×6, a 10–20 mm según espesor.'],
        ['Eje neutro.–', 'Es muy recomendable centrar las penetraciones con el eje neutro del refuerzo, que suele coincidir con H/3 medido desde la plancha asociada.'],
        ['Zonas.–', 'A, C y D: rojo en el primer y último L/10, azul en el 2.º y 3.º y en el 8.º y 9.º, gris el resto (en D, más allá del transversal no aplica). B: rojo en los extremos y a L/10 a cada lado del transversal; azul en el L/10 contiguo a cada rojo. Aplica a baos y esloras.'],
      ])}
      {aviso('Zona roja inviolable; zona azul: se puede tocar avisando a Estructuras y con pletina obligatoria (criterio conservador); en gris, opcional. Con pletina, r mínimo = mayor de D/8 (25 mm) y 0,2·D. Los valores dp, b, de, d y r son los que fija la norma, calculados.')}
    </Hoja>
  );
}

// ───────────────────────── Taladros ─────────────────────────
export function NormaTaladros() {
  const [el, setEl] = usePS<N.ElemT>('pn.tel', 'ala'), [dia, setDia] = usePS('pn.tdia', ''), [c, setC] = usePS('pn.tc', ''), [so, setSo] = usePS('pn.tso', ''), [al, setAl] = usePS('pn.tal', ''), [re, setRe] = usePS('pn.tre', ''), [ra, setRa] = usePS('pn.tra', 'no');
  const ala = el === 'ala';
  const res = N.taladro({ elem: el, dia: num(dia) ?? 0, canto: num(c) ?? 0, soldadura: num(so) ?? undefined, alma: ala ? num(al) ?? undefined : undefined, refuerzo: num(re) ?? undefined, rayada: ra === 'si' });
  const esc = escenaTaladro({ dia: num(dia) ?? 0, canto: num(c) ?? 0, alma: num(al) ?? undefined });
  return (
    <Hoja titulo="TALADROS EN ALAS DE BAOS Y ESLORAS Y EN MARCOS ESTRUCTURALES">
      {fotoJ(fotoVal('pn-tal-alas', 'Taladros en alas de baos y esloras', '75%', [{ x: 74, y: 57, t: q('canto', nz(c)), ent: true }, { x: 86, y: 63, t: q('Ø', nz(dia)), ent: true }]))}
      {fotoJ(fotoVal('pn-tal-ala2', 'Taladros en alas de baos y esloras', '55%', [{ x: 33, y: 4.5, t: q('canto', nz(c)), ent: true }, { x: 58, y: 37, t: q('soldadura', nz(so)), ent: true }, { x: 30, y: 49, t: q('refuerzo', nz(re)), ent: true }, { x: 50, y: 76, t: ala ? q('alma', nz(al)) : undefined, ent: true }, { x: 21, y: 44.5, t: q('Ø', nz(dia)), ent: true }]))}
      {fotoJ(fotoVal('pn-tal-marco', 'Detalle de taladros en marcos estructurales', '75%', [{ x: 58, y: 14, t: q('canto', nz(c)), ent: true }, { x: 96, y: 30, t: q('soldadura', nz(so)), a: 'r', ent: true }, { x: 76, y: 82, t: q('refuerzo', nz(re)), ent: true }, { x: 80, y: 3, t: q('Ø', nz(dia)), ent: true }]))}
      <Row label="Elemento" color={C.in} unit="">{sel(el, v => setEl(v as N.ElemT), [['ala', 'Ala de bao o eslora'], ['marco', 'Marco estructural']], 'pn-tel')}</Row>
      <Row label="Ø · diámetro del taladro" color={C.in} unit="mm">{inp(dia, setDia)}</Row>
      <Row label="Distancia al canto" color={C.in} unit="mm">{inp(c, setC)}</Row>
      <Row label="Distancia a un cordón de soldadura (opcional)" color={C.in} unit="mm">{inp(so, setSo)}</Row>
      {ala && <Row label="Distancia al alma (opcional)" color={C.in} unit="mm">{inp(al, setAl)}</Row>}
      <Row label="Distancia a un refuerzo (opcional)" color={C.in} unit="mm">{inp(re, setRe)}</Row>
      <Row label="¿El taladro cae en la zona rayada de la figura?" color={C.in} unit="">{sel(ra, setRa, [['no', 'No'], ['si', 'Sí']], 'pn-tra')}</Row>
      {res && <>{reglas(res.reglas)}{resumen(res.est)}</>}
      <Fila3D id="pnTal" escena={esc} />
      {lista([
        ['Alas.–', 'Distancia mínima al canto = diámetro del taladro, y siempre ≥ 10 mm. No taladrar a menos de ±20 mm de cordones de soldadura, ni a menos de 20 mm del alma o de un refuerzo.'],
        ['Marcos estructurales.–', 'No taladrar a ±25 mm de una soldadura; dejar libres 30 mm a cada lado de un refuerzo.'],
        ['Zonas rayadas.–', 'Solo se pueden taladrar con una broca de 8 mm como máximo.'],
      ])}
      {aviso('Supuesto: las zonas rayadas se marcan a mano (sí / no) porque las cotas de la figura no son concluyentes; dentro de ellas solo se admite Ø ≤ 8 mm. Las distancias a soldadura y a refuerzo son 20/20 mm en alas y 25/30 mm en marcos, según la figura de cada caso.')}
    </Hoja>
  );
}

// ───────────────────────── Mamparos, cubiertas y forro ─────────────────────────
export function NormaMamparos() {
  const [d1, setD1] = usePS('pn.m.d1', ''), [d2, setD2] = usePS('pn.m.d2', ''), [bo, setBo] = usePS('pn.m.bo', ''), [rf, setRf] = usePS('pn.m.rf', ''), [dp, setDp] = usePS('pn.m.dp', ''), [pu, setPu] = usePS('pn.m.pu', '');
  const [B, setB] = usePS('pn.m.B', ''), [H, setH] = usePS('pn.m.H', ''), [L, setL] = usePS('pn.m.L', ''), [L2, setL2] = usePS('pn.m.L2', ''), [bh, setBh] = usePS('pn.m.bh', ''), [hh, setHh] = usePS('pn.m.hh', '');
  const g = N.mamparoGeneral({ D1: num(d1) ?? 0, D2: num(d2) ?? undefined, borde: num(bo) ?? undefined, refuerzo: num(rf) ?? undefined, dp: num(dp) ?? undefined, puntal: num(pu) ?? undefined });
  const pz = N.puertaZonas(num(B) ?? 0, num(H) ?? 0), em = N.empotramiento(num(L) ?? 0, num(L2) ?? undefined), og = N.orificioGrande(num(bh) ?? 0, num(hh) ?? 0);
  const eG = num(d1) ? escenaPenProximidad({ cfg: 'refuerzo', e: 8, D: num(d1)!, d: num(rf) || 50 }) : null;
  return (
    <Hoja titulo="PENETRACIONES EN MAMPAROS, CUBIERTAS Y FORRO · PUERTAS · HUECOS · PUNTALES">
      {fotoJ(fotoVal('pn-mamp', 'Penetraciones de mamparos, cubiertas y forro. Norma general', '75%', [{ x: 52, y: 62.5, t: q('D1', nz(d1)), ent: true }, { x: 51, y: 71, t: q('D2', nz(d2)), ent: true }, { x: 17, y: 34, t: q('borde', nz(bo)), ent: true }, { x: 80, y: 46, t: q('refuerzo', nz(rf)), ent: true }, { x: 43, y: 78, t: q('dp', nz(dp)), ent: true }]))}
      <Row label="D1 · diámetro de la penetración" color={C.in} unit="mm">{inp(d1, setD1)}</Row>
      <Row label="D2 · diámetro de la penetración contigua (opcional)" color={C.in} unit="mm">{inp(d2, setD2)}</Row>
      <Row label="Distancia al borde (forro, cubierta o mamparo)" color={C.in} unit="mm">{inp(bo, setBo)}</Row>
      <Row label="Distancia al refuerzo" color={C.in} unit="mm">{inp(rf, setRf)}</Row>
      <Row label="dp · distancia a la penetración contigua" color={C.in} unit="mm">{inp(dp, setDp)}</Row>
      <Row label="Distancia al puntal (opcional)" color={C.in} unit="mm">{inp(pu, setPu)}</Row>
      {g && g.reglas.length > 0 && <>{reglas(g.reglas)}{resumen(g.est)}</>}
      <Fila3D id="pnMamp" escena={eG} />
      {lista([['Norma general.–', 'Franjas de 150 mm junto al forro, cubierta o mamparo y de 50 mm a cada lado de los refuerzos; dp (mín.) = D; 200 mm mínimo al borde del puntal. Prevalecerán las zonas definidas en los reglamentos de la sociedad de clasificación, si existen.']])}

      {fotoJ(fotoVal('pn-puntal', 'Apoyo de puntales en cubierta', '60%', [{ x: 42, y: 79, t: q('dist.', nz(pu)), ent: true }]))}

      {fotoJ(fotoVal('pn-puerta', 'Puertas y accesos', '70%', [
        { x: 45, y: 29.5, t: q('B', nz(B)), ent: true }, { x: 46.5, y: 33.5, t: q('H', nz(H)), a: 'l', ent: true }, { x: 62, y: 18.5, t: pz && q('L', f(pz.L)) }, { x: 41, y: 11.5, t: pz && q('P', f(pz.P)) }]))}
      <Row label="B · ancho del hueco de puerta o acceso" color={C.in} unit="mm">{inp(B, setB)}</Row>
      <Row label="H · alto del hueco" color={C.in} unit="mm">{inp(H, setH)}</Row>
      {pz && <><Row label="L · banda junto al hueco" color={C.out} unit="mm" bold>{f(pz.L)}</Row><Row label="P · banda en las esquinas" color={C.out} unit="mm" bold>{f(pz.P)}</Row></>}
      <Fila3D id="pnPuerta" escena={escenaHuecoPuerta({ B: num(B) ?? 0, H: num(H) ?? 0 })} />
      {lista([['Puertas.–', 'Huecos B × H hasta 800 × 2000: L = 150 mm, P = 300 mm. Por encima de 800 × 2000: L = 250 mm, P = 500 mm.']])}

      {fotoJ(fotoVal('pn-empot', 'Empotramientos de refuerzos primarios en mamparos', '75%', [{ x: 15, y: 25, t: em && f(em.l20) }, { x: 22, y: 25, t: em && f(em.l20) }, { x: 28, y: 25, t: em && f(em.l10) }, { x: 37.5, y: 25, t: em && em.l210 != null ? f(em.l210) : undefined }]))}
      <Row label="L · clara del refuerzo" color={C.in} unit="mm">{inp(L, setL)}</Row>
      <Row label="L2 · clara contigua (opcional)" color={C.in} unit="mm">{inp(L2, setL2)}</Row>
      {em && <><Row label="L/20" color={C.out} unit="mm" bold>{f(em.l20)}</Row><Row label="L/10" color={C.out} unit="mm" bold>{f(em.l10)}</Row>{em.l210 != null && <Row label="L2/10" color={C.out} unit="mm" bold>{f(em.l210)}</Row>}</>}

      {fotoJ(fotoVal('pn-hueco', 'Orificios de grandes dimensiones', '90%', [{ x: 27, y: 52, t: q('B', nz(bh)), ent: true }, { x: 58.6, y: 28, t: q('H', nz(hh)), ent: true }, { x: 30, y: 32, t: og && q('B/2', f(og.b2)) }, { x: 66, y: 30, t: og && q('B/4', f(og.b4)) }, { x: 29, y: 69, t: og && q('B/8', f(og.b8)) }]))}
      <Row label="B · dimensión mayor del orificio" color={C.in} unit="mm">{inp(bh, setBh)}</Row>
      <Row label="H · dimensión de referencia" color={C.in} unit="mm">{inp(hh, setHh)}</Row>
      {og && <><Row label="Zona" color={C.out} unit="" bold>{og.zona === 'baja' ? 'H ≤ B/2' : og.zona === 'dos' ? 'Zona 2: B/2 < H < B' : 'Zona 1: H > B'}</Row><Row label="B/2 · B/4 · B/8" color={C.out} unit="mm" bold>{`${f(og.b2)} · ${f(og.b4)} · ${f(og.b8)}`}</Row></>}
      {aviso('Supuestos: puertas, 800 × 2000 exactos se tratan como «hasta» (L = 150, P = 300) y basta una dimensión mayor para pasar a L = 250. En orificios grandes y empotramientos solo se calculan las cotas de la figura (L2 es dato tuyo); las comprobaciones dependen de las zonas rayadas de la figura.')}
    </Hoja>
  );
}

// ───────────────────────── Uniones de planchas ─────────────────────────
export function NormaUniones() {
  const [dist, setDist] = usePS('pn.u.d', ''), [sg, setSg] = usePS('pn.u.s', ''), [tu, setTu] = usePS('pn.u.t', ''), [Dd, setDd] = usePS('pn.u.D', '');
  const r = dist.trim() === '' ? null : N.unionPlanchas({ dist: num(dist) ?? NaN, sigma: num(sg) ?? undefined, tubo: num(tu) ?? undefined });
  const esc = num(Dd) ? escenaPenProximidad({ cfg: 'union', e: 10, D: num(Dd)!, d: Math.max(num(dist) ?? 40, 5) }) : null;
  return (
    <Hoja titulo="PENETRACIONES EN LA PROXIMIDAD DE JUNTAS SOLDADAS (UNIONES DE PLANCHAS)">
      {fotoJ(fotoVal('pn-union', 'Uniones de planchas', '85%', [{ x: 95, y: 35, t: q('dist.', nz(dist)), a: 'r', ent: true }, { x: r?.zona === 1 ? 24 : r?.zona === 2 ? 33 : 50, y: r?.zona === 1 ? 21 : r?.zona === 2 ? 34 : 52, t: r ? `zona ${r.zona}` : undefined }, { x: 45, y: 8, t: q('σ', nz(sg), ' MPa'), ent: true }, { x: 45, y: 15, t: q('tubo', nz(tu)), ent: true }]))}
      <Row label="Distancia libre del borde del paso a la unión (≤ 0 si la cruza)" color={C.in} unit="mm">{inp(dist, setDist)}</Row>
      <Row label="σ VON MISES en la zona (opcional)" color={C.in} unit="MPa">{inp(sg, setSg)}</Row>
      <Row label="Espesor del tubo soldado (opcional)" color={C.in} unit="mm">{inp(tu, setTu)}</Row>
      <Row label="ØD del paso (opcional, solo 3D)" color={C.in} unit="mm">{inp(Dd, setDd)}</Row>
      {r && <><Row label="Zona" color={C.out} unit="" bold>{`${r.zona} · ${ICO[r.est]}`}</Row>{aviso(r.txt)}</>}
      <Fila3D id="pnUnion" escena={esc} />
      {lista([['Franja de 40 mm.–', 'En la zona de los 40 mm alrededor de la unión, la penetración está autorizada (*) si los esfuerzos (VON MISES) son menores de 120 MPa o si el tubo soldado tiene un espesor igual o mayor a 6 mm.']])}
      {aviso('Supuestos: más de 40 mm = zona 1 libre; entre 0 y 40 mm = zona 2 condicionada; si toca o cruza la unión = zona 3, no permitida (la nota (**) de la figura no tiene texto en la norma).')}
    </Hoja>
  );
}
