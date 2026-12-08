import React, { useMemo } from 'react';
import { Button, Text } from '@fluentui/react-components';
import { usePS } from '../calcState';
import { useNav } from '../nav';
import { TIPOS_CORTE, cortarTramos, type TipoCorte } from '../engine/tramos';
import type { ElLinea } from '../engine/compat';
import { escenaLinea } from '../engine/escena3d_b';
import { useDn, useDa, useDb } from './dimTrabajo';
import { SECCIONES } from './seccionesM6';
import { C, Fila3D, cell, fmt } from './m6common';

const inp: React.CSSProperties = { padding: '3px 6px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit' };
const th: React.CSSProperties = { background: C.head, color: '#fff', padding: '4px 8px', textAlign: 'left' };
const num = (s: string) => { const n = Number(String(s).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };

/** Corte de un recorrido en tramos unidos con bridas y junta: longitud máxima y masa máxima por tramo. */
export function CorteTramos() {
  const [tipo, setTipo] = usePS<TipoCorte>('m6.cor.tipo', 'espiro');
  const [ds, setD] = useDn('m6.cor.d', '200'), [as, setA] = useDa('m6.cor.a', '400'), [bs, setB] = useDb('m6.cor.b', '300');
  const [ls, setL] = usePS('m6.cor.l', '6000'), [ml, setML] = usePS('m6.cor.ml', '1500'), [mm, setMM] = usePS('m6.cor.mm', '80');
  const [ext, setExt] = usePS<boolean>('m6.cor.ext', false), [fs, setF] = usePS('m6.cor.f', '35');
  const [, setEls] = usePS<ElLinea[]>('m6.lin.els', []); const [, setBase] = usePS<TipoCorte>('m6.lin.tipo', 'espiro');
  const ir = useNav(x => x.setModule);
  const T = TIPOS_CORTE.find(x => x.id === tipo)!;
  const r = useMemo(() => cortarTramos({ tipo, d: num(ds), a: num(as), b: num(bs), longitud: num(ls) ?? 0, maxL: num(ml) ?? 0, maxM: num(mm) ?? 0, bridasExtremos: ext, f: num(fs) ?? 35 }), [tipo, ds, as, bs, ls, ml, mm, ext, fs]);
  const dimTxt = T.circ ? String(num(ds) ?? '') : `${num(as) ?? ''}x${num(bs) ?? ''}`;
  const escena = useMemo(() => {
    if (!r.ok) return null; const dim = T.circ ? { t: 'circ' as const, d: num(ds)! } : { t: 'rect' as const, a: num(as)!, b: num(bs)! };
    const els: Parameters<typeof escenaLinea>[0] = [];
    r.tramos.slice(0, 6).forEach((t, i, v) => { els.push({ kind: 'ducto', entrada: dim, salida: dim, largo: t.largo }); if (i < v.length - 1) els.push({ kind: 'brida', entrada: dim, salida: dim, largo: 6 }, { kind: 'junta', entrada: dim, salida: dim, largo: 3 }, { kind: 'brida', entrada: dim, salida: dim, largo: 6 }); });
    const e = escenaLinea(els); if (e && r.tramos.length > 6) e.nota = `Se dibujan los 6 primeros tramos de ${r.tramos.length}. ` + (e.nota ?? ''); return e;
  }, [r, T.circ, ds, as, bs]);
  const enviar = () => {
    if (!r.ok) return; const l: ElLinea[] = [];
    r.tramos.forEach((t, i) => { l.push({ kind: 'ducto', dim: i === 0 ? dimTxt : '', dim2: '', largo: Math.round(t.largo * 10) / 10 }); if (i < r.tramos.length - 1) l.push({ kind: 'brida', dim: '', dim2: '' }, { kind: 'junta', dim: '', dim2: '' }, { kind: 'brida', dim: '', dim2: '' }); });
    setBase(tipo); setEls(l); const f = SECCIONES.find(x => x.sub === 'montajeLinea'); if (f) ir(f.num);
  };
  return (
    <div data-testid="corte-tramos">
      <table style={{ borderCollapse: 'collapse', width: '100%', maxWidth: 760 }}>
        <thead><tr><th style={th} colSpan={3}>CORTE DE TRAMOS CON BRIDAS Y JUNTAS</th></tr></thead>
        <tbody>
          <tr><td style={{ ...cell, background: C.in }}>Tipo de ducto</td><td style={cell}><select data-testid="cor-tipo" style={inp} value={tipo} onChange={e => setTipo(e.target.value as TipoCorte)}>{TIPOS_CORTE.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></td><td style={cell} /></tr>
          {T.circ
            ? <tr><td style={{ ...cell, background: C.in }}>Ø nominal</td><td style={cell}>{T.serie ? <select data-testid="cor-d" style={inp} value={ds} onChange={e => setD(e.target.value)}>{!T.serie.includes(Number(ds)) && <option value={ds}>{ds || '—'}</option>}{T.serie.map(x => <option key={x} value={x}>{x}</option>)}</select> : <input style={inp} value={ds} onChange={e => setD(e.target.value)} />}</td><td style={cell}>mm</td></tr>
            : <tr><td style={{ ...cell, background: C.in }}>A × B (interiores)</td><td style={cell}><input data-testid="cor-a" style={{ ...inp, width: 80 }} value={as} onChange={e => setA(e.target.value)} /> × <input data-testid="cor-b" style={{ ...inp, width: 80 }} value={bs} onChange={e => setB(e.target.value)} /></td><td style={cell}>mm</td></tr>}
          <tr><td style={{ ...cell, background: C.in }}>Longitud total del recorrido</td><td style={cell}><input data-testid="cor-l" style={inp} value={ls} onChange={e => setL(e.target.value)} inputMode="decimal" /></td><td style={cell}>mm</td></tr>
          <tr><td style={{ ...cell, background: C.in }}>Longitud máxima por tramo</td><td style={cell}><input data-testid="cor-ml" style={inp} value={ml} onChange={e => setML(e.target.value)} inputMode="decimal" /></td><td style={cell}>mm</td></tr>
          <tr><td style={{ ...cell, background: C.in }}>Masa máxima por tramo</td><td style={cell}><input data-testid="cor-mm" style={inp} value={mm} onChange={e => setMM(e.target.value)} inputMode="decimal" /></td><td style={cell}>kg</td></tr>
          <tr><td style={{ ...cell, background: C.in }}>F de la brida (≥ 35)</td><td style={cell}><input style={inp} value={fs} onChange={e => setF(e.target.value)} inputMode="decimal" /></td><td style={cell}>mm</td></tr>
          <tr><td style={{ ...cell, background: C.in }}>Brida también en los extremos del recorrido</td><td style={cell}><input type="checkbox" checked={ext} onChange={e => setExt(e.target.checked)} /></td><td style={cell} /></tr>
          {!r.ok && <tr><td colSpan={3} style={{ ...cell, color: '#b00020', fontWeight: 600 }} data-testid="cor-error">{r.error}</td></tr>}
          {r.ok && <>
            <tr><td style={{ ...cell, background: C.mid }}>Masa lineal del conducto</td><td style={cell}>{fmt(r.kgm, 2)}</td><td style={cell}>kg/m</td></tr>
            <tr><td style={{ ...cell, background: C.mid }}>Masa de una brida ({r.materialBrida})</td><td style={cell}>{fmt(r.masaBrida, 3)}</td><td style={cell}>kg</td></tr>
            <tr><td style={{ ...cell, background: C.mid }}>Longitud máxima admisible por masa</td><td style={cell}>{fmt((num(mm)! - 2 * r.masaBrida) / r.kgm * 1000, 0)}</td><td style={cell}>mm</td></tr>
            <tr><td style={{ ...cell, background: C.out, fontWeight: 700 }}>Nº de tramos</td><td style={{ ...cell, fontWeight: 700 }} data-testid="cor-n">{r.nTramos}</td><td style={cell}>limita la {r.limitaPor}</td></tr>
            <tr><td style={{ ...cell, background: C.out, fontWeight: 700 }}>Longitud de cada tramo</td><td style={{ ...cell, fontWeight: 700 }} data-testid="cor-largo">{fmt(r.tramos[0].largo, 1)}</td><td style={cell}>mm</td></tr>
            <tr><td style={{ ...cell, background: C.out, fontWeight: 700 }}>Masa del tramo más pesado</td><td style={{ ...cell, fontWeight: 700 }}>{fmt(r.masaMax, 1)}</td><td style={cell}>kg</td></tr>
            <tr><td style={{ ...cell, background: C.out, fontWeight: 700 }}>Uniones (cada una: 2 bridas + junta)</td><td style={{ ...cell, fontWeight: 700 }}>{r.nUniones}</td><td style={cell} /></tr>
            <tr><td style={{ ...cell, background: C.out, fontWeight: 700 }}>Bridas / juntas en total</td><td style={{ ...cell, fontWeight: 700 }} data-testid="cor-piezas">{r.nBridas} / {r.nJuntas}</td><td style={cell} /></tr>
            <tr><td style={{ ...cell, background: C.out, fontWeight: 700 }}>Masa total (conducto + bridas)</td><td style={{ ...cell, fontWeight: 700 }}>{fmt(r.masaTotal, 1)}</td><td style={cell}>kg</td></tr>
            <tr><td style={{ ...cell, background: C.mid }}>COPIC brida · junta</td><td style={cell}>{r.copicBrida} · {r.copicJunta}</td><td style={cell} /></tr>
          </>}
          <Fila3D escena={escena} id="corteTramos" />
        </tbody>
      </table>
      {r.ok && <>
        <table style={{ borderCollapse: 'collapse', marginTop: 10, maxWidth: 760, width: '100%' }} data-testid="cor-tabla">
          <thead><tr>{['Tramo', 'Largo (mm)', 'Masa conducto (kg)', 'Bridas', 'Masa bridas (kg)', 'Masa tramo (kg)'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>{r.tramos.map(t => <tr key={t.n}><td style={cell}>{t.n}</td><td style={cell}>{fmt(t.largo, 1)}</td><td style={cell}>{fmt(t.masaDucto, 2)}</td><td style={cell}>{t.nBridas}</td><td style={cell}>{fmt(t.masaBridas, 2)}</td><td style={{ ...cell, fontWeight: 600 }}>{fmt(t.masa, 2)}</td></tr>)}</tbody>
        </table>
        <div className="no-print" style={{ marginTop: 8 }}><Button size="small" data-testid="cor-enviar" onClick={enviar}>Enviar al montaje de línea</Button></div>
        {r.avisos.map((a, i) => <Text key={i} size={200} style={{ display: 'block', color: 'var(--subtle)', marginTop: 4 }}>{a}</Text>)}
      </>}
    </div>
  );
}
