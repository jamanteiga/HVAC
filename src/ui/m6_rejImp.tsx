import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { C, Row, Ampliable, Fila3D, fotoJ, notaJ, selJ } from './m6common';
import { FigRejillaImp } from './FigRejillaImp';
import { escenaRejillaImpulsion, escenaKoolair } from '../engine/escena3d';

/** Rejillas de impulsión KOOLAIR serie 20.1 (catálogo 0196-4): rectangulares 20-xx (aluminio) / 21-xx (acero) y para conducto circular 21-xVC. */
export const REJ_L = [200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];
export const REJ_H = [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];
/** Rejillas para conducto circular: [L, H, Ø conducto mín., Ø conducto máx., grosor de la unidad A] (tabla de dimensiones generales). */
export const REJ_CIRC: [number, number, number, number, number][] = [
  [425, 75, 100, 400, 25], [525, 75, 100, 400, 25], [625, 75, 100, 400, 25],
  [425, 125, 315, 900, 34], [525, 125, 315, 900, 34], [625, 125, 315, 900, 34],
  [425, 225, 630, 1400, 43], [525, 225, 630, 1400, 43], [625, 225, 630, 1400, 43], [825, 225, 630, 1400, 43], [1025, 225, 630, 1400, 43],
];
export const LAMA_MAX = 490;
/** Designación: material 20/21 · S|D · H|V · O (compuerta 29-O) · marco (Con MM / Para MM) · L x H. */
export function designacionRej(p: { mat: '20' | '21'; defl: 'S' | 'D'; aletas: 'H' | 'V'; comp: boolean; marco: '' | 'Con MM' | 'Para MM'; L: number; H: number }) {
  return `${p.mat}-${p.defl}${p.aletas}${p.comp ? 'O' : ''}${p.marco ? ` ${p.marco}` : ''} ${p.L}x${p.H}`;
}
/** Hueco libre en el paramento: L×H con marco metálico; (L−5)×(H−5) si se atornilla directamente. */
export const huecoRej = (L: number, H: number, conMarco: boolean) => conMarco ? { L, H } : { L: L - 5, H: H - 5 };
/** Refuerzos intermedios de aleta: la aleta (L si es horizontal, H si es vertical) no puede pasar de 490 mm. */
export const refuerzosAleta = (aletas: 'H' | 'V', L: number, H: number) => Math.max(0, Math.ceil((aletas === 'H' ? L : H) / LAMA_MAX) - 1);

const sel = (v: string, set: (s: string) => void, o: [string, string][], id: string) => <select data-testid={id} value={v} onChange={e => set(e.target.value)} style={selJ}>{o.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;

export function RejillasImpulsion() {
  const [fam, setFam] = usePS<string>('rimp.fam', 'rect');
  const [mat, setMat] = usePS<string>('rimp.mat', '21'), [defl, setDefl] = usePS<string>('rimp.defl', 'D'), [al, setAl] = usePS<string>('rimp.al', 'H');
  const [comp, setComp] = usePS<string>('rimp.comp', 'no'), [marco, setMarco] = usePS<string>('rimp.marco', 'Con MM');
  const [ls, setL] = usePS<string>('rimp.L', '500'), [hs, setH] = usePS<string>('rimp.H', '150');
  const [ci, setCi] = usePS<string>('rimp.ci', '0'), [ds, setDs] = usePS<string>('rimp.dd', '500'), [dflC, setDflC] = usePS<string>('rimp.deflC', 'D'), [alC, setAlC] = usePS<string>('rimp.alC', 'V'), [compC, setCompC] = usePS<string>('rimp.compC', 'no');
  const circ = fam === 'circ';
  const L = Number(ls), H = Number(hs), dd = Number(ds);
  const m = marco === 'Con MM' || marco === 'Para MM' ? marco : '';
  const rc = REJ_CIRC[Math.min(Math.max(Number(ci) || 0, 0), REJ_CIRC.length - 1)];
  const dentro = dd >= rc[2] && dd <= rc[3];
  const des = circ ? `21-${dflC === 'S' ? 'S' : 'D'}${alC === 'H' ? 'H' : 'V'}C${compC === 'no' ? '' : ' ' + compC} ${rc[0]}x${rc[1]}` : designacionRej({ mat: mat === '20' ? '20' : '21', defl: defl === 'S' ? 'S' : 'D', aletas: al === 'V' ? 'V' : 'H', comp: comp === 'si', marco: m, L, H });
  const hu = circ ? huecoRej(rc[0], rc[1], false) : huecoRej(L, H, m === 'Con MM');
  const nRef = circ ? 0 : refuerzosAleta(al === 'V' ? 'V' : 'H', L, H);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>REJILLAS DE IMPULSIÓN · KOOLAIR SERIE 20.1 (CATÁLOGO 0196-4)</th></tr></thead>
        <tbody>
          {!circ && L > 0 && H > 0 && fotoJ(<FigRejillaImp L={L} H={H} aletas={al === 'V' ? 'V' : 'H'} doble={defl !== 'S'} comp={comp === 'si'} marco={m === 'Con MM' || m === 'Para MM'} />)}
          <Row label="Tipo de rejilla" color={C.in} unit="">{sel(fam, setFam, [['rect', 'Rectangular (serie 20 aluminio · 21 acero)'], ['circ', 'Para conducto circular (21-xVC)']], 'rimp-fam')}</Row>
          {!circ && <>
            <Row label="Material" color={C.in} unit="">{sel(mat, setMat, [['20', '20 · aluminio anodizado'], ['21', '21 · chapa de acero pintada RAL 9010']], 'rimp-mat')}</Row>
            <Row label="Deflexión" color={C.in} unit="">{sel(defl, setDefl, [['S', 'Simple deflexión'], ['D', 'Doble deflexión']], 'rimp-defl')}</Row>
            <Row label="Aletas (1ª deflexión)" color={C.in} unit="">{sel(al, setAl, [['H', 'Horizontales'], ['V', 'Verticales']], 'rimp-al')}</Row>
            <Row label="Compuerta de regulación 29-O" color={C.in} unit="">{sel(comp, setComp, [['no', 'Sin compuerta'], ['si', 'Con compuerta 29-O']], 'rimp-comp')}</Row>
            <Row label="Marco metálico de montaje (MM)" color={C.in} unit="">{sel(marco, setMarco, [['Con MM', 'Se suministra con marco MM'], ['Para MM', 'Sin marco, preparada para MM'], ['', 'Sin marco, con taladros para atornillar']], 'rimp-marco')}</Row>
            <Row label="L · longitud (sentido horizontal)" color={C.in} unit="mm">{sel(ls, setL, REJ_L.map(v => [String(v), String(v)] as [string, string]), 'rimp-L')}</Row>
            <Row label="H · altura (sentido vertical)" color={C.in} unit="mm">{sel(hs, setH, REJ_H.map(v => [String(v), String(v)] as [string, string]), 'rimp-H')}</Row>
          </>}
          {circ && <>
            <Row label="Deflexión" color={C.in} unit="">{sel(dflC, setDflC, [['S', 'Simple deflexión (SVC / SHC)'], ['D', 'Doble deflexión (DVC / DHC)']], 'rimp-deflC')}</Row>
            <Row label="Lamas" color={C.in} unit="">{sel(alC, setAlC, [['V', 'Verticales'], ['H', 'Horizontales']], 'rimp-alC')}</Row>
            <Row label="Compuerta de regulación" color={C.in} unit="">{sel(compC, setCompC, [['no', 'Sin compuerta'], ['RFS-05', 'RFS-05 (con inclinación)'], ['RFS-06', 'RFS-06 (sin inclinación)'], ['29-O', '29-O (lamas en oposición)']], 'rimp-compC')}</Row>
            <Row label="L × H de la rejilla" color={C.in} unit="mm">{sel(ci, setCi, REJ_CIRC.map((r, i) => [String(i), `${r[0]} × ${r[1]}`] as [string, string]), 'rimp-LH')}</Row>
            <Row label="Ø del conducto donde se monta" color={C.in} unit="mm"><input data-testid="rimp-dd" style={{ width: 90, textAlign: 'right', font: 'inherit' }} value={ds} onChange={e => setDs(e.target.value)} /></Row>
            <Row label="Rango de Ø de conducto para este tamaño" color={C.out} unit="mm" bold>{`${rc[2]} – ${rc[3]}`}</Row>
            <Row label="Grosor de la unidad (A)" color={C.out} unit="mm" bold>{String(rc[4])}</Row>
          </>}
          <Row label="Designación" color={C.out} unit="" bold><span data-testid="rimp-des">{des}</span></Row>
          <Row label={circ ? 'Hueco libre (L−5) × (H−5)' : m === 'Con MM' ? 'Hueco libre con marco MM: L × H' : 'Hueco libre sin marco (atornillada): (L−5) × (H−5)'} color={C.out} unit="mm" bold><span data-testid="rimp-hueco">{`${hu.L} × ${hu.H}`}</span></Row>
          {!circ && <Row label={`Refuerzos de aleta (aleta máx. ${LAMA_MAX} mm)`} color={C.out} unit="" bold><span data-testid="rimp-ref">{nRef ? `${nRef} refuerzo${nRef > 1 ? 's' : ''} por aleta` : 'No necesita'}</span></Row>}
          {circ && !dentro && <Row label="Comprobación" color={C.out} unit="" bold><span data-testid="rimp-aviso" style={{ color: '#d32f2f' }}>{`Ø ${ds} fuera del rango ${rc[2]}–${rc[3]} mm de este tamaño`}</span></Row>}
          <Fila3D id="rimp" escena={circ ? (dd > 0 ? escenaKoolair({ D: dd, L: rc[0], H: rc[1], A: rc[4] }) : null) : (L > 0 && H > 0 ? escenaRejillaImpulsion({ L, H, aletas: al === 'V' ? 'V' : 'H', doble: defl !== 'S', acero: mat !== '20', comp: comp === 'si', marco: m === 'Con MM' || m === 'Para MM' }) : null)} />
          {fotoJ(<div style={{ fontSize: 13, textAlign: 'left', maxWidth: 760 }}>Identificación (L × H): la primera dimensión es la longitud (horizontal) y la segunda la altura (vertical). Dimensiones normalizadas: L = {REJ_L.join(', ')} · H = {REJ_H.join(', ')} mm; otras bajo demanda.</div>)}
          {notaJ('Rejillas de impulsión de aletas orientables, serie 20.1 de KOOLAIR. Las rejillas de chapa de acero (21) se suministran pintadas en blanco RAL 9010 y las de aluminio (20) anodizadas; acabados especiales bajo demanda. El marco metálico MM se fija por patillas y la rejilla se encaja con clips; la compuerta 29-O (acero galvanizado, aletas opuestas) se regula desde el frente con destornillador. Velocidades de descarga recomendadas en confort: 2–3,5 m/s (rectangulares) y 2–4 m/s (conducto circular).')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
