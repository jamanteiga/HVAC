import { usePS } from '../calcState';
import { bridaCircularNoEstanca, bridaCircularTipo2, bridaRectangularTipo1, bridaRectangularTipo2, F_MIN, PenTipo } from '../engine/components';
import { parseNum } from './DataGrid';
import { C, Row, field, fmt } from './m6common';
import { useDa, useDb } from './dimTrabajo';

/**
 * Brida que corresponde a un ducto según sea estanco o no (hojas 6A y 7A). Se calcula con las medidas EXTERIORES del ducto.
 * Con `pedirDucto` pide el tipo de ducto y sus medidas en la propia ficha; si no, se las pasa la ficha (cExt = Ø o ancho, dExt = alto).
 */
export function FilasBrida({ pre, tipo, cExt, dExt, est0 = 'no', pedirDucto = false, tipo0 = 'rectangular' }: { pre: string; tipo?: PenTipo; cExt?: number | null; dExt?: number | null; est0?: 'no' | 'si'; pedirDucto?: boolean; tipo0?: PenTipo }) {
  const [est, setEst] = usePS<'no' | 'si'>(pre + '.est', est0), [f, setF] = usePS(pre + '.f', '35');
  const [tp, setTp] = usePS<PenTipo>(pre + '.tp', tipo0), [c, setC] = useDa(pre + '.c', ''), [d, setD] = useDb(pre + '.d', '');
  const forma = pedirDucto ? tp : tipo ?? 'rectangular';
  const cc = pedirDucto ? parseNum(c) : cExt ?? null, dd = pedirDucto ? parseNum(d) : dExt ?? null;
  const ff = parseNum(f) ?? F_MIN, si = est === 'si';
  const circ = forma === 'circular', rect = forma === 'rectangular';
  const ok = cc != null && cc > 0 && (circ || (dd != null && dd > 0));
  const hoja = circ ? (si ? 'Brida circular tipo 2 (ducto estanco-estanco) · hoja 6A' : 'Brida circular tipo 1 (ducto no estanco) · hoja 6A') : rect ? (si ? 'Brida rectangular tipo 2 (ducto estanco-estanco) · hoja 7A' : 'Brida rectangular tipo 1 (unión no estanco-estanco) · hoja 7A') : null;
  const bc = ok && circ ? (si ? bridaCircularTipo2({ dDucto: cc!, f: ff }) : bridaCircularNoEstanca({ dDucto: cc!, espiro: false, f: ff })) : null;
  const br = ok && rect ? (si ? bridaRectangularTipo2 : bridaRectangularTipo1)({ alto: dd!, ancho: cc!, f1: ff, f2: ff }) : null;
  const d1 = bc ? ('D1' in bc ? bc.D1 : bc.Di) : null;
  const sel = (v: string, set: (x: never) => void, ops: [string, string][]) => <select value={v} onChange={x => set(x.target.value as never)} style={field}>{ops.map(([k, t]) => <option key={k} value={k} style={{ color: '#111' }}>{t}</option>)}</select>;
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={x => set(x.target.value)} inputMode="decimal" style={field} />;
  return (<>
    {pedirDucto && <Row label="Ducto de la unión: tipo" color={C.in} unit="">{sel(tp, setTp as never, [['rectangular', 'Rectangular'], ['circular', 'Circular'], ['oval', 'Oval']])}</Row>}
    {pedirDucto && <Row label={circ ? 'ØDe · diámetro exterior del ducto' : 'Ancho exterior del ducto'} color={C.in} unit="mm">{inp(c, setC)}</Row>}
    {pedirDucto && !circ && <Row label="Alto exterior del ducto" color={C.in} unit="mm">{inp(d, setD)}</Row>}
    <Row label="Ducto de la unión (define la brida)" color={C.in} unit="">{sel(est, setEst as never, [['no', 'No estanco'], ['si', 'Estanco']])}</Row>
    <Row label={`F · ancho de la brida (mínimo ${F_MIN})`} color={C.in} unit="mm">{inp(f, setF)}</Row>
    <Row label="Brida correspondiente" color={C.out} unit="" bold>{hoja ?? 'Los ductos ovales no tienen hoja de brida'}</Row>
    {bc && <Row label="ØD1/ØDi · ØDe · ØDb · nº de taladros" color={C.out} unit="mm" bold>{`${fmt(d1 ?? 0, 0)} · ${fmt(bc.De, 0)} · ${fmt(bc.Db, 0)} · ${bc.n}`}</Row>}
    {br && <Row label="B × C · D × E (brida) · M × N (centros de taladros) · nº de taladros" color={C.out} unit="mm" bold>{`${fmt(br.B, 0)}×${fmt(br.C, 0)} · ${fmt(br.D, 0)}×${fmt(br.E, 0)} · ${fmt(br.M, 0)}×${fmt(br.N, 0)} · ${br.n}`}</Row>}
    {br && <Row label="Espesor · material · COPIC de la brida" color={C.out} unit="" bold>{`${fmt(br.espesor, 0)} mm · ${br.material} · ${br.copic}`}</Row>}
    {hoja && !ok && <Row label="" color={C.mid} unit="">Introduce las dimensiones del ducto para calcular la brida.</Row>}
  </>);
}
