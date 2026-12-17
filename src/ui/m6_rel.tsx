import { usePS } from '../calcState';
import { bridaCircularNoEstanca, bridaCircularTipo2, bridaRectangularTipo1, bridaRectangularTipo2, bridaRectangularRadio, F_MIN, PenTipo } from '../engine/components';
import { parseNum } from './DataGrid';
import { C, Row, field, fmt } from './m6common';
import { Button } from '@fluentui/react-components';
import { useNav } from '../nav';
import { useStore } from '../store';
import { SECCIONES } from './seccionesM6';
import { numVista } from './numVista';
import { TIPOS } from '../engine/compat';
import { escenaBridaUnion } from '../engine/escena3d';
import { useTipoTrab } from './AvisoCompat';
import { useDa, useDb } from './dimTrabajo';

/**
 * Brida que corresponde a un ducto según sea estanco o no (hojas 6A y 7A). Se calcula con las medidas EXTERIORES del ducto.
 * Con `pedirDucto` pide el tipo de ducto y sus medidas en la propia ficha; si no, se las pasa la ficha (cExt = Ø o ancho, dExt = alto).
 */
export function FilasBrida({ pre, tipo, cExt, dExt, est0 = 'no', pedirDucto = false, tipo0 = 'rectangular', fijo = false, radio = false }: { fijo?: boolean; /** rectangular estanca con radio de curvatura interior (tipo 3, 6.2.6): penetraciones tipo 2 */ radio?: boolean; pre: string; tipo?: PenTipo; cExt?: number | null; dExt?: number | null; est0?: 'no' | 'si'; pedirDucto?: boolean; tipo0?: PenTipo }) {
  const [est0s, setEst] = usePS<'no' | 'si'>(pre + '.est', est0), est = fijo ? 'si' : est0s, [f, setF] = usePS(pre + '.f', '35');
  const [tp, setTp] = usePS<PenTipo>(pre + '.tp', tipo0), [c, setC] = useDa(pre + '.c', ''), [d, setD] = useDb(pre + '.d', '');
  const forma = pedirDucto ? tp : tipo ?? 'rectangular';
  const cc = pedirDucto ? parseNum(c) : cExt ?? null, dd = pedirDucto ? parseNum(d) : dExt ?? null;
  const ff = parseNum(f) ?? F_MIN, si = est === 'si';
  const circ = forma === 'circular', rect = forma === 'rectangular';
  const ok = cc != null && cc > 0 && (circ || (dd != null && dd > 0));
  const hoja = rect && si && radio ? `Brida rectangular tipo 3 con radio de curvatura interior (ducto estanco-estanco) · ${numVista(SECCIONES.find(x => x.sub === 'brRect3')?.num ?? '6.2.6')}` : circ ? (si ? 'Brida circular tipo 2 (ducto estanco-estanco) · hoja 6A' : 'Brida circular tipo 1 (ducto no estanco) · hoja 6A') : rect ? (si ? 'Brida rectangular tipo 2 (ducto estanco-estanco) · hoja 7A' : 'Brida rectangular tipo 1 (unión no estanco-estanco) · hoja 7A') : null;
  const bc = ok && circ ? (si ? bridaCircularTipo2({ dDucto: cc!, f: ff }) : bridaCircularNoEstanca({ dDucto: cc!, espiro: false, f: ff })) : null;
  const br = ok && rect ? (si && radio ? (i: any) => bridaRectangularRadio({ ...i, rExt: 14 }) : si ? bridaRectangularTipo2 : bridaRectangularTipo1)({ alto: dd!, ancho: cc!, f1: ff, f2: ff }) : null;
  const d1 = bc ? ('D1' in bc ? bc.D1 : bc.Di) : null;
  // ficha completa de la brida (6.2.x) y coherencia con el tipo de ducto de trabajo
  const subBr = circ ? (si ? 'brCirc2' : 'brCirc1') : rect ? (si ? (radio ? 'brRect3' : 'brRect2') : 'brRect1') : null;
  const irA = useNav(x => x.setModule); const [tipoT] = useTipoTrab(); const tT = TIPOS.find(x => x.id === tipoT);
  const abrirFicha = () => {
    const num = SECCIONES.find(x => x.sub === subBr)?.num; if (!num) return;
    if (!ok) { irA(num); return; }
    const k = `br${si ? (radio ? 3 : 2) : 1}.`, F = String(ff);
    const v: Record<string, string> = circ ? (si ? { 'bc2.d': String(cc), 'bc2.f': F } : { 'bcne1.d': String(cc), 'bcne1.tipo': 'circular', 'bcne1.f': F }) : { [k + 'a']: String(dd), [k + 'w']: String(cc), [k + 'f1']: F, [k + 'f2']: F };
    useStore.setState(st => ({ project: { ...st.project, calc: { ...st.project.calc, ...v }, updatedAt: Date.now() } }));
    irA(num);
  };
  const estT = tT ? tT.id === 'estanco' || tT.id === 'rectEst' : null;
  const aviso = !tT || !subBr || tT.id === 'oval' ? null
    : circ !== tT.circ ? { txt: 'ⓘ El tipo de ducto de trabajo no coincide en forma (circular / rectangular) con esta unión.', cambio: false }
    : estT && !si ? { txt: 'ⓘ El ducto de trabajo es estanco: le corresponde la brida tipo 2 (estanco-estanco), no la tipo 1.', cambio: true }
    : !estT && si ? { txt: 'ⓘ El ducto de trabajo es no estanco: la brida tipo 2 es solo para estanco-estanco.', cambio: true } : null;
  const sel = (v: string, set: (x: never) => void, ops: [string, string][]) => <select value={v} onChange={x => set(x.target.value as never)} style={field}>{ops.map(([k, t]) => <option key={k} value={k} style={{ color: '#111' }}>{t}</option>)}</select>;
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={x => set(x.target.value)} inputMode="decimal" style={field} />;
  return (<>
    {pedirDucto && <Row label="Ducto de la unión: tipo" color={C.in} unit="">{sel(tp, setTp as never, [['rectangular', 'Rectangular'], ['circular', 'Circular'], ['oval', 'Oval']])}</Row>}
    {pedirDucto && <Row label={circ ? 'ØDe · diámetro exterior del ducto' : 'Ancho exterior del ducto'} color={C.in} unit="mm">{inp(c, setC)}</Row>}
    {pedirDucto && !circ && <Row label="Alto exterior del ducto" color={C.in} unit="mm">{inp(d, setD)}</Row>}
    {fijo
      ? <Row label="Ducto de la unión (define la brida)" color={C.mid} unit="">Estanco · brida estanca soldada al ducto (det. 6F-2)</Row>
      : <Row label="Ducto de la unión (define la brida)" color={C.in} unit="">{sel(est, setEst as never, [['no', 'No estanco'], ['si', 'Estanco']])}</Row>}
    <Row label={`F · ancho de la brida (mínimo ${F_MIN})`} color={C.in} unit="mm">{inp(f, setF)}</Row>
    <Row label="Brida correspondiente" color={C.out} unit="" bold>{hoja ?? 'Los ductos ovales no tienen hoja de brida'}</Row>
    {bc && <Row label="ØD1/ØDi · ØDe · ØDb · nº de taladros" color={C.out} unit="mm" bold>{`${fmt(d1 ?? 0, 0)} · ${fmt(bc.De, 0)} · ${fmt(bc.Db, 0)} · ${bc.n}`}</Row>}
    {br && <Row label="B × C · D × E (brida) · M × N (centros de taladros) · nº de taladros" color={C.out} unit="mm" bold>{`${fmt(br.B, 0)}×${fmt(br.C, 0)} · ${fmt(br.D, 0)}×${fmt(br.E, 0)} · ${fmt(br.M, 0)}×${fmt(br.N, 0)} · ${br.n}`}</Row>}
    {br && <Row label="Espesor · material de la brida" color={C.out} unit="" bold>{`${fmt(br.espesor, 0)} mm · ${br.material}`}</Row>}
    {aviso && <tr data-testid="aviso-brida"><td colSpan={3} style={{ background: '#fff3cd', color: '#6b4e00', fontWeight: 600, padding: '6px 8px' }}>{aviso.txt}{' '}{aviso.cambio && <Button size="small" data-testid="brida-cambiar" onClick={() => setEst(estT ? 'si' : 'no')}>{estT ? 'Usar brida estanca' : 'Usar brida no estanca'}</Button>}</td></tr>}
    {subBr && <Row label={`Ficha completa de la brida (con 3D, plano y peso) · ${numVista(SECCIONES.find(x => x.sub === subBr)?.num ?? '')}`} color={C.out} unit="" bold><Button size="small" appearance="primary" data-testid="brida-abrir" onClick={abrirFicha} title={ok ? 'Abre la ficha con las medidas de esta unión' : 'Abre la ficha (introduce antes las dimensiones para llevarlas)'}>Abrir la ficha de la brida</Button></Row>}
    {hoja && !ok && <Row label="" color={C.mid} unit="">Introduce las dimensiones del ducto para calcular la brida.</Row>}
  </>);
}

/** Placas de la brida que corresponde a la unión (para el 3D de las penetraciones); null si no hay hoja de brida o faltan medidas. */
export function useBridaPen(pre: string, tipo: PenTipo, cExt: number | null, dExt: number | null, rExt: number | null = null) {
  const [f] = usePS(pre + '.f', '35'); // la brida de una penetración es estanca (det. 6F-2)
  if (tipo === 'oval' || cExt == null || cExt <= 0) return null;
  return escenaBridaUnion({ forma: tipo === 'circular' ? 'circular' : 'rectangular', cExt, dExt: dExt ?? 0, estanco: true, f: parseNum(f) ?? F_MIN, rExt: tipo === 'rectangular' ? rExt : null });
}
