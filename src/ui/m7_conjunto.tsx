import React from 'react';
import { Button } from '@fluentui/react-components';
import { usePS } from '../calcState';
import { useNav } from '../nav';
import { SECCIONES } from './seccionesM6';
import { numVista } from './numVista';
import { C, Fila3D, Row, selJ, cellT, field } from './m6common';
import { escenaConjuntoEstanco } from '../engine/escena3d_b';
import { ESPIRO_DIAMETROS, PEN_E1 } from '../engine/components';
import { TIPOS_CC, TipoCC, conjuntoPenetracion, informeConjuntoHtml, FICHA_BRIDA_PEN, InfPen } from '../engine/penConjunto';

const f = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
const OPC = Object.keys(TIPOS_CC) as TipoCC[];
export interface PenConj { A: number; h: number; X?: number | null; zona?: string | null; r?: number | null }

/** Datos del contraconducto de cada penetración (tipo de ducto, Ø y zona de fuego): van justo debajo del número de penetraciones. */
export function FilasTipoConducto({ n: np }: { n: number }) {
  const k = [0, 1, 2].map(i => ({ tipo: usePS<TipoCC>(`pn.cj${i + 1}.tipo`, 'rectE6'), dn: usePS(`pn.cj${i + 1}.dn`, ''), fu: usePS(`pn.cj${i + 1}.fuego`, '0') }));
  return <>{k.slice(0, np).map((_, i) => { const cfg = TIPOS_CC[k[i].tipo[0]], n = i + 1; return <React.Fragment key={i}>
        <Row label={`Penetración ${n} · tipo de ducto del contraconducto`} color={C.in} unit=""><select data-testid={`cj-tipo-${n}`} value={k[i].tipo[0]} onChange={e => k[i].tipo[1](e.target.value as TipoCC)} style={selJ}>{OPC.map(o => <option key={o} value={o}>{`${TIPOS_CC[o].txt} · ${TIPOS_CC[o].ficha}`}</option>)}</select></Row>
        {cfg.circ && <Row label={`Penetración ${n} · ${k[i].tipo[0] === 'espiro' ? 'Ø nominal del espirotubo' : 'Ø exterior del ducto circular'}`} color={C.in} unit="mm">{k[i].tipo[0] === 'espiro'
          ? <select value={k[i].dn[0]} onChange={e => k[i].dn[1](e.target.value)} style={field}><option value="">—</option>{ESPIRO_DIAMETROS.map(d => <option key={d} value={String(d)}>{d}</option>)}</select>
          : <input value={k[i].dn[0]} onChange={e => k[i].dn[1](e.target.value)} inputMode="decimal" style={field} />}</Row>}
        <Row label={`Penetración ${n} · ¿atraviesa zona de fuego? (junta de fibra de vidrio; si no, goma)`} color={C.in} unit=""><select data-testid={`cj-fuego-${n}`} value={k[i].fu[0]} onChange={e => k[i].fu[1](e.target.value)} style={selJ}><option value="0">No · línea (junta de goma)</option><option value="1">Sí · zona de fuego (fibra de vidrio)</option></select></Row>
      </React.Fragment>; })}</>;
}

/** Filas del conjunto estanco por penetración: brida estanca (6.2.6), contraconducto, contrabrida (6.2.x), junta, y enlaces con 6.14.3 e informe. */
export function ConjuntoEstanco({ pens, t, ed, L, H }: { pens: PenConj[]; t: number; ed: number; L: number; H: number }) {
  const ir = useNav(s => s.setModule);
  const k = [0, 1, 2].map(i => ({ tipo: usePS<TipoCC>(`pn.cj${i + 1}.tipo`, 'rectE6'), dn: usePS(`pn.cj${i + 1}.dn`, ''), fu: usePS(`pn.cj${i + 1}.fuego`, '0') }));
  const [selPen, setSelPen] = usePS('pn.pen62', '1'), [link, setLink] = usePS('pn.link', '0');
  const [, setC] = usePS('pen2.c', ''), [, setD] = usePS('pen2.d', ''), [, setE1] = usePS('pen2.e1', ''), [, setEe] = usePS('pen2.ee', ''), [, setThk] = usePS('pen2.thk', ''), [tipoP] = usePS('pen2.tipo', 'rectangular');
  const [, setTrab] = usePS<{ d: string; a: string; b: string; auto: boolean }>('m6.trab', { d: '', a: '', b: '', auto: true }); // dimensión de trabajo de 6.x: se mantiene igual para que no pise C y D al abrir 6.14.3
  const sp = Math.min(pens.length, Math.max(1, parseInt(selPen) || 1)) - 1, ps = pens[sp];
  const enviar = React.useCallback(() => {
    if (!ps || !(ps.A > 0 && ps.h > 0 && t > 0)) return;
    // se respeta el tipo de ducto de 7.14.3 (rectangular, oval o circular); en circular solo hay un Ø
    setC(String(ps.A - 2 * t)); if (tipoP[0] !== 'circular') setD(String(ps.h - 2 * t)); setThk(''); setTrab(p => ({ ...p, a: String(ps.A - 2 * t), b: String(ps.h - 2 * t) }));
    if (PEN_E1.includes(t)) { setE1(String(t)); setEe(String(t)); }
  }, [ps?.A, ps?.h, t]); // eslint-disable-line react-hooks/exhaustive-deps
  // 6.14.3 se adapta a A y h de la penetración considerada mientras el enlace esté activo (no en el primer montaje).
  const primera = React.useRef(true);
  React.useEffect(() => { if (primera.current) { primera.current = false; return; } if (link === '1') enviar(); }, [ps?.A, ps?.h, t, sp, link]); // eslint-disable-line react-hooks/exhaustive-deps
  const datos = pens.map((p, i) => { const c = conjuntoPenetracion({ A: p.A, h: p.h, t, ed, tipo: k[i].tipo[0], dDucto: parseFloat(k[i].dn[0].replace(',', '.')) || null, fuego: k[i].fu[0] === '1', r: p.r ?? undefined }); return { p, i, c }; });
  const ok = datos.filter(d => d.c) as { p: PenConj; i: number; c: NonNullable<ReturnType<typeof conjuntoPenetracion>> }[];
  const informe = () => {
    const pensInf: InfPen[] = ok.map(d => ({ i: d.i, X: d.p.X, A: d.p.A, h: d.p.h, zona: d.p.zona, r: d.p.r, tipo: k[d.i].tipo[0], dDucto: parseFloat(k[d.i].dn[0].replace(',', '.')) || null, fuego: k[d.i].fu[0] === '1', c: d.c }));
    const html = informeConjuntoHtml({ L, H, t, ed, pens: pensInf, fecha: new Date().toLocaleDateString('es-ES') });
    window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' })), '_blank');
  };
  if (!pens.some(p => p.A > 0 && p.h > 0) || !(t > 0)) return <tr><td colSpan={3} style={{ ...cellT, fontSize: 13 }}><b>Conjunto estanco (brida, contrabrida y junta):</b> indica t, A y h de la penetración para calcularlo.</td></tr>;
  return <>
    <tr><td colSpan={3} style={{ background: '#e8e8e8', fontWeight: 700, padding: '6px 8px', borderTop: '2px solid #555' }} data-testid="conjunto-estanco">Conjunto estanco por penetración · brida {FICHA_BRIDA_PEN} · contrabrida · junta (3 mm)</td></tr>
    {datos.map(({ p, i, c }) => {
      const n = i + 1;
      return <React.Fragment key={i}>
        {c && <>
          <Row label={`Brida estanca ${n} (${FICHA_BRIDA_PEN}) · B × C hueco · D × E exterior`} color={C.out} unit="mm" bold>{`${f(c.brida.B)} × ${f(c.brida.C)} · ${f(c.brida.D)} × ${f(c.brida.E)}`}</Row>
          <Row label={`Brida estanca ${n} · M × N entre ejes · nº de taladros · espesor`} color={C.out} unit="mm" bold>{`${f(c.brida.M)} × ${f(c.brida.N)} · ${c.brida.n} · ${c.brida.espesor} mm`}</Row>
          {c.contra && <Row label={`Contrabrida ${n} (${c.contra.ficha}) · ${c.contra.circ ? 'ØDi · ØDe' : 'B × C hueco · D × E exterior'}${c.contra.n != null ? ' · nº de taladros' : ''}`} color={C.out} unit="mm" bold>{c.contra.circ ? `${f(c.contra.Di ?? 0)} · ${f(c.contra.De ?? 0)} · ${c.contra.n}` : `${f(c.contra.B)} × ${f(c.contra.C)} · ${f(c.contra.D)} × ${f(c.contra.E)} · ${c.contra.n}`}</Row>}
          <Row label={`Junta ${n} · espesor · material · exterior D × E · hueco`} color={C.out} unit="mm" bold>{`${c.junta.espesor} mm · ${c.junta.material} · ${f(c.junta.D)} × ${f(c.junta.E)} · ${c.junta.hueco}`}</Row>
          <Fila3D id={`pnConj${n}`} escena={escenaConjuntoEstanco({ A: p.A, h: p.h, t, r: p.r ?? undefined, brida: c.brida, contra: c.contra ? { circ: c.contra.circ, B: c.contra.B, C: c.contra.C, D: c.contra.D, E: c.contra.E, espesor: c.contra.espesor } : null, fuego: k[i].fu[0] === '1' })} />
          {c.avisos.map((a, j) => <tr key={j}><td colSpan={3} style={{ background: '#fff3cd', color: '#5c4700', fontWeight: 600, padding: '6px 8px' }}>{`Penetración ${n}: ${a}`}</td></tr>)}
        </>}
      </React.Fragment>;
    })}
    <tr><td colSpan={3} style={{ ...cellT, fontSize: 13 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button appearance="primary" data-testid="btn-informe-conj" disabled={ok.length === 0} onClick={informe} title="Abre un informe imprimible con las medidas de la penetración, la brida estanca, la contrabrida y la junta">Informe del conjunto</Button>
        {pens.length > 1 && <label style={{ fontSize: 13 }}>Penetración para 7.14.3: <select value={String(sp + 1)} onChange={e => setSelPen(e.target.value)} style={selJ}>{pens.map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>}
        <Button data-testid="btn-a-6143" onClick={() => { setLink('1'); enviar(); }} title="Rellena C y D de 7.14.3 con A y h de la penetración considerada (C = A − 2t, D = h − 2t; el anillo exterior queda A × h)">Adaptar 7.14.3 a esta penetración</Button>
        <Button data-testid="btn-ir-6143" appearance="subtle" onClick={() => ir(SECCIONES.find(x => x.sub === 'pT2')?.num ?? '6.14.3')}>Abrir 7.14.3</Button>
        {link === '1' && <span style={{ fontSize: 12 }}>Enlace con 7.14.3 activo: C y D se adaptan al cambiar A, h o t.</span>}
      </div>
    </td></tr>
  </>;
}
