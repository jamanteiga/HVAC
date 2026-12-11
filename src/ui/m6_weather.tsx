import React from 'react';
import { usePS } from '../calcState';
import { Hoja, num } from './m6_reg';
import { C, Fila3D, Row, field, fmt, fotoImg, fotoJ, notaJ, selJ, tablaMat } from './m6common';
import { escenaWeatherScreen, escenaAnilloWS } from '../engine/escena3d_b';
import { GUIAS_AL, GUIAS_AC, guiaPorId, guiasDe, dimsWS, listaPiezasWS, posTornillos, tornPorLado, WS, anilloWS, type Variante } from '../engine/weatherScreens';

const f0 = (v: number) => fmt(v, 0);
const lista = (v: number[]) => v.map(f0).join(' · ');
const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={field} />;
const amarillo = (t: string) => <tr><td colSpan={3} style={{ background: '#fff3cd', color: '#5c4700', fontWeight: 600, padding: '6px 8px' }}>{t}</td></tr>;

const NOTAS_WS = 'Notas: 1.– Materiales: tabla 1 (lista de piezas). 2.– Para la fabricación del marco, ver su hoja (11B / 11F). 3.– Para la fabricación de la celosía, ver su hoja (11C / 11G). 4.– Lista de piezas y dimensiones principales: tabla 1 y tabla 2 (11D / 11H). 5.– Si el mamparo está inclinado se usa una capa de nivelación multicapa (det. 11D-1). Medidas A (alto, vertical) y B (ancho, horizontal) en mm.';

/** Celosías «weather» con marco de aluminio (hojas 11A–11D) o de acero S 235 JR (hojas 11E–11H). */
export function WeatherScreen({ variante }: { variante: Variante }) {
  const al = variante === 'al', guias = guiasDe(variante);
  const [gid, setGid] = usePS(`ws.${variante}.g`, '001');
  const g = guiaPorId(variante, gid) ?? guias[0]; const d = dimsWS(g.A, g.B); const tl = tornPorLado(g);
  const peso = al ? g.peso : undefined;
  return (
    <Hoja titulo={al ? 'CELOSÍAS «WEATHER» CON MARCO DE ALUMINIO (DET. 11A-1 A 11A-4, 11B, 11C, TABLAS 11D)' : 'CELOSÍAS «WEATHER» CON MARCO DE ACERO S 235 JR (DET. 11E-1 A 11E-4, 11F, 11G, TABLAS 11H)'}>
      {fotoJ(<>{fotoImg(al ? 'wsc-11a' : 'wsc-11e', al ? 'Det. 11A' : 'Det. 11E', '96%')}</>)}
      {fotoJ(<>{fotoImg(al ? 'wsc-11b' : 'wsc-11f', al ? 'Marco, det. 11B' : 'Marco, det. 11F', '96%')}</>)}
      {fotoJ(<>{fotoImg(al ? 'wsc-11c' : 'wsc-11g', al ? 'Celosía, det. 11C' : 'Celosía, det. 11G', '96%')}</>)}
      <Row label="Guía (tabla 2: dimensiones principales)" color={C.in} unit="">
        <select data-testid={`ws-guia-${variante}`} value={g.id} onChange={e => setGid(e.target.value)} style={selJ}>{guias.map(x => <option key={x.id} value={x.id}>{`${x.id} · ${x.A} × ${x.B}`}</option>)}</select>
      </Row>
      <Row label="A · alto de la celosía" color={C.mid} unit="mm">{f0(g.A)}</Row>
      <Row label="B · ancho de la celosía" color={C.mid} unit="mm">{f0(g.B)}</Row>
      <Row label="Hueco en el mamparo (A+30) × (B+30), radio R40" color={C.mid} unit="mm">{`${f0(d.hueco[0])} × ${f0(d.hueco[1])}`}</Row>
      <Row label="Marco exterior (A+26) × (B+26), radio R38 · pared 8 mm · fondo 100 mm" color={C.mid} unit="mm">{`${f0(d.marco[0])} × ${f0(d.marco[1])}`}</Row>
      <Row label="Celosía A × B, radio R35 · borde 50×5" color={C.mid} unit="mm">{`${f0(g.A)} × ${f0(g.B)}`}</Row>
      <Row label="Nº de lamas (pletina 70×3, paso 50 mm, la primera a 55 mm del borde)" color={C.mid} unit="">{String(g.lamas)}</Row>
      <Row label="Ø20 · piezas (varillas verticales que dividen el ancho en partes iguales)" color={C.mid} unit="">{String(g.piezas)}</Row>
      <Row label="Tornillos M12×70 · vertical + horizontal (total de los dos lados)" color={C.mid} unit="">{`${g.tV + g.tH} = ${g.tV} + ${g.tH}`}</Row>
      <Row label="Posición de los tornillos de un lado vertical (desde el borde del marco; el primero y el último a 263 mm)" color={C.mid} unit="mm">{lista(posTornillos(d.marco[0], tl.v))}</Row>
      <Row label="Posición de los tornillos de un lado horizontal (desde el borde del marco)" color={C.mid} unit="mm">{lista(posTornillos(d.marco[1], tl.h))}</Row>
      <Row label={`Orejetas del marco 50 × 50 × ${WS.ORELLANA_ESP[variante]} mm · taladro Ø${WS.ORELLANA_D[variante]}`} color={C.mid} unit="">{`${g.tV + g.tH}`}</Row>
      <Row label="Área libre" color={C.out} unit="m²" bold>{fmt(g.area, 3)}</Row>
      {al && <Row label="Peso" color={C.out} unit="kg" bold>{peso != null ? fmt(peso, peso % 1 ? 2 : 0) : ''}</Row>}
      {al && g.id === '011' && amarillo('Aviso: la tabla 11D indica 79,60 kg para la guía 011 (1770 × 1770), menos que la guía 010 (1600 × 1600, 150 kg): parece un error del plano. Confirmar el peso.')}
      {!al && amarillo('La hoja 11H no incluye columna de peso. La guía 003 es de 750 × 1150 y la 011 de 1750 × 1750 (en la 11D son 1200 × 800 y 1770 × 1770).')}
      {tablaMat(['POS.', 'CANT.', 'ARTÍCULO', 'HOJA', 'MATERIAL'], listaPiezasWS(variante).map(x => x.map(String)))}
      {tablaMat(['GUÍA', 'A × B (mm)', 'LAMAS', 'Ø20 (PIEZAS)', 'TORNILLOS (V+H)', 'ÁREA LIBRE (m²)', ...(al ? ['PESO (kg)'] : [])],
        guias.map(x => [x.id + (x.id === g.id ? ' ◀' : ''), `${x.A} × ${x.B}`, x.lamas, x.piezas, `${x.tV + x.tH} = ${x.tV} + ${x.tH}`, fmt(x.area, 3), ...(al ? [x.peso != null ? fmt(x.peso, x.peso % 1 ? 2 : 0) : ''] : [])]))}
      {al && fotoJ(fotoImg('wsc-11d', 'Det. 11D-1: mamparo inclinado', '60%'))}
      {notaJ(NOTAS_WS)}
      <Fila3D id={`ws${variante}`} escena={escenaWeatherScreen(g, variante)} />
    </Hoja>
  );
}

/** Anillo de refuerzo para celosías comerciales (hoja 11I). */
export function AnilloRejilla() {
  const [sa, setSa] = usePS('wsr.a', ''), [sb, setSb] = usePS('wsr.b', ''), [sw, setSw] = usePS('wsr.w', '40'), [sp, setSp] = usePS('wsr.p', '150');
  const A = num(sa), B = num(sb), a = A != null && B != null ? anilloWS(A, B) : null;
  return (
    <Hoja titulo="ANILLO DE REFUERZO PARA CELOSÍAS COMERCIALES (DET. 11I)">
      {fotoJ(fotoImg('wsc-11i', 'Det. 11I: anillo de refuerzo', '96%'))}
      <Row label="A · alto de la celosía comercial (ver ficha del fabricante)" color={C.in} unit="mm">{inp(sa, setSa)}</Row>
      <Row label="B · ancho de la celosía comercial" color={C.in} unit="mm">{inp(sb, setSb)}</Row>
      <Row label="Hueco en el casco (A+38) × (B+38), radio R50" color={C.mid} unit="mm">{a ? `${f0(a.hueco[0])} × ${f0(a.hueco[1])}` : ''}</Row>
      <Row label="Anillo: chapa de espesor · radio interior R35 · radio exterior R5 · cordón de 3 mm por ambos lados" color={C.mid} unit="mm">{`${WS.ANILLO_ESP} · ${WS.R_ANILLO_INT} · ${WS.R_ANILLO_EXT} · 3,0`}</Row>
      <Row label="Taladros roscados para tornillos M12 (detalle B-B)" color={C.mid} unit="">{'M12'}</Row>
      <Row label="Ancho del anillo (supuesto: no figura en el plano) · solo para el 3D" color={C.in} unit="mm">{inp(sw, setSw)}</Row>
      <Row label="Paso de los taladros (supuesto: no figura en el plano) · solo para el 3D" color={C.in} unit="mm">{inp(sp, setSp)}</Row>
      {amarillo('El plano 11I no da el ancho del anillo, el número ni el paso de los taladros, ni acota la celosía (ver información del fabricante). Los valores del 3D son supuestos.')}
      {notaJ('Notas: 1.– Para los materiales y dimensiones de las celosías, ver la información del fabricante (VFI). Detalle B-B: chapa de 10 mm roscada para tornillos M12 sobre el casco; cotas 37,5 / 18,5 / 5. Medidas en mm.')}
      <Fila3D id="wsr" escena={escenaAnilloWS({ A: A ?? 600, B: B ?? 400, ancho: num(sw) ?? 40, paso: num(sp) ?? 150 })} />
    </Hoja>
  );
}
export { GUIAS_AL, GUIAS_AC };
