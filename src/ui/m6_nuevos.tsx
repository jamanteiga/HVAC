import React from 'react';
import { usePS } from '../calcState';
import * as X from '../engine/m6extra';
import { Hoja, aviso, num, matRows } from './m6_reg';
import { FilasBrida } from './m6_rel';
import { useRemache } from './m6_juntas';
import { C, Fila3D, Row, field, fmt, fotoImg, fotoJ, fotoVal, notaJ, selJ, tablaMat, cellT } from './m6common';
import { escenaSoporte, escenaSondaTemp, escenaTermostato, escenaSondaPT100, escenaWeatherAir, escenaAislamiento, escenaFiltroEMC, escenaGPD, escenaDrenaje, escenaPenCF, escenaPenEstructural, escenaPenProximidad, escenaSeparador, calcSeparador, SEP } from '../engine/escena3d_b';
import { escenaDamper } from '../engine/escena3d';
import { useDn } from './dimTrabajo';
import { FigEstr, vuelaTag, type PasoE as X_PasoE } from './m7_figestr';

const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={field} />;
const lista = (items: [string, string][]) => (
  <tr><td colSpan={3} style={{ ...cellT, fontSize: 13 }}>{items.map(([k, t]) => <div key={k} style={{ marginBottom: 6 }}><b>{k}</b> {t}</div>)}</td></tr>
);
const mat = (m: [string | number, string, string][]) => tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN'], m.map(x => [x[0], x[1], x[2]]));

// ======================= SOPORTES DE CONDUCTOS (17U–17Z) =======================
export function SoportesTipos() {
  const [clase, setClase] = usePS<'normal' | 'acustico' | 'bridas'>('sop.clase', 'normal'), [est, setEst] = usePS('sop.est', 'no'), [dim, setDim] = usePS('sop.dim', '');
  const r = X.sopTipo({ clase, estanco: est === 'si', dim: num(dim) ?? 0 });
  const [forma, setForma] = usePS<'circ' | 'rect'>('sop.forma', 'circ'), [alto, setAlto] = usePS('sop.alto', ''), [angS, setAngS] = usePS('sop.ang', '15'), [distS, setDistS] = usePS('sop.dist', '400');
  const tipoN = r ? (Number(r.tipo.match(/Tipo (\d)/)?.[1]) as 1 | 2 | 3 | 4 | 5) : null;
  return (
    <Hoja titulo="SOPORTES DE CONDUCTOS: TIPOS, FIJACIÓN Y MATERIALES (HOJAS 17U–17X)">
      <tr><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>Soportes para choque (Shock Class A)</td></tr>
      <Row label="Conducto" color={C.in} unit=""><select value={clase} onChange={e => setClase(e.target.value as 'normal')} style={selJ}><option value="normal">Conducto normal (circular o rectangular)</option><option value="acustico">Conducto acústico NWT o plenum MBB apoyado</option><option value="bridas">Conducto con bridas (estanco o no)</option></select></Row>
      {clase === 'normal' && <>
        <Row label="Estanqueidad" color={C.in} unit=""><select value={est} onChange={e => setEst(e.target.value)} style={selJ}><option value="no">No estanco</option><option value="si">Estanco (WT)</option></select></Row>
        <Row label="DN / dimensión mayor del conducto" color={C.in} unit="mm">{inp(dim, setDim)}</Row>
      </>}
      <Row label="Sección del conducto (para el 3D)" color={C.in} unit=""><select value={forma} onChange={e => setForma(e.target.value as 'circ' | 'rect')} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular</option></select></Row>
      {forma === 'rect' && <Row label="Alto del conducto rectangular (el ancho es la dimensión mayor de arriba)" color={C.in} unit="mm">{inp(alto, setAlto)}</Row>}
      <Row label="Ángulo A de las pletinas respecto a la vertical (apdo. 11: 5, 10, 15, 20, 25 o 30°)" color={C.in} unit="°"><select value={angS} onChange={e => setAngS(e.target.value)} style={selJ}>{X.SOP_ANGULOS.map(a => <option key={a} value={String(a)}>{a}</option>)}</select></Row>
      <Row label="Distancia de la parte superior del conducto a la estructura (para el 3D)" color={C.in} unit="mm">{inp(distS, setDistS)}</Row>
      <Row label="Tipo de soporte" color={C.out} unit="" bold>{r?.tipo ?? ''}</Row>
      <Row label="Fijación del conducto al soporte" color={C.out} unit="" bold>{r?.fijacion ?? ''}</Row>
      {fotoJ(fotoImg('sop-17x2', 'Tabla 17X-2', '40%'))}
      {fotoJ(fotoImg('sop-17u', 'Hoja 17U', '96%'))}
      {fotoJ(fotoImg('sop-17v', 'Hoja 17V', '96%'))}
      {fotoJ(fotoImg('sop-17w', 'Hoja 17W', '96%'))}
      {mat([[1, '—', 'Pletina de acero laminado 35×4, AE275B'], [2, '—', 'Pletina de acero laminado 25×3, AE275B'], [3, '—', 'Remache de acero 4,8×14 mm'], [4, '—', 'Tuerca M12 DIN 934-5, acero galvanizado / tuerca hexagonal de acero inoxidable M12 DIN 934 AISI 316'], [5, '—', 'Arandela plana M12 DIN 125 forma A, acero galvanizado'], [6, '—', 'Tornillo M10×30 DIN 933 5.6, acero galvanizado / tornillo de cabeza hexagonal de acero inoxidable M10×30 DIN 933 AISI 316'], [7, '—', 'Tuerca M10 DIN 934-5, acero galvanizado / tuerca hexagonal de acero inoxidable M10 DIN 934 AISI 316'], [8, '—', 'Arandela plana M10 DIN 125 forma A, acero galvanizado'], [9, '—', 'Espárrago soldado M12×25, acero galvanizado'], [10, '—', 'Chapa de acero EN 10029, 6 mm, S275JR'], [11, '—', 'Angular de lados iguales de acero laminado 140×4, S275JR']])}
      {tablaMat(['DETALLE', 'ID USADOS (tabla 17X-1)'], [['Tipo 1 (17V-1 a 17V-3)', '1 pletina 35×4; 3 remaches'], ['Tipo 4 no estanco (17V-4 a 17V-6)', '2 pletina 25×3; 3 remaches'], ['Tipo 4 estanco (17V-7 a 17V-9)', '2 pletina 25×3 (soldada)'], ['Tipo 3 (17V-10 a 17V-12)', '1 pletina 35×4 (soldada)'], ['Tipo 2 (17V-13, 17W-2)', '1 pletina; 6 tornillo M10; 7 tuerca M10; 8 arandela M10'], ['Tipo 5 (17V-14, 17V-15)', '1 pletina 35×4; 6, 7 y 8 (tornillo, tuerca y arandela M10)'], ['Soporte desmontable (17W-4)', '6, 7 y 8'], ['Fijación a estructura (17U-9, 17U-10)', '1/2 pletina; 4 tuerca M12; 5 arandela M12; 9 espárrago soldado M12×25'], ['ID 10 y 11', 'No aparecen en estas hojas (chapa de 6 mm y angular 140×4)']])}
      {lista([['(1)', 'Cuando el conducto es estanco (WT) y no es portátil, los soportes serán de una pieza, sin tornillos.'], ['(2)', 'La superficie de contacto entre aluminio y acero se trata con silicato de zinc.'], ['(3)', 'Las soldaduras se ejecutan según la normativa aplicable.'], ['(4)', 'La fijación de los conductos a los soportes tipo 1 a 5 se hace según la tabla 17X-2.'], ['(5)', 'Los agujeros de remache no se taladran sobredimensionados.'], ['(6)', 'El radio de doblado de la pletina del soporte es igual al espesor del soporte.'], ['(7)', 'Solo se usa en zonas de cubierta expuesta (weather decks) y exteriores.']])}
          <Fila3D id="sop1" escena={tipoN ? escenaSoporte({ tipo: tipoN, estanco: est === 'si' && clase === 'normal', forma, A: (forma === 'rect' ? num(dim) : num(dim)) ?? 300, B: forma === 'rect' ? num(alto) ?? num(dim) ?? 300 : null, ang: num(angS) ?? 15, dist: num(distS) ?? 400, n: 1 }) : null} />
    </Hoja>
  );
}
export function SoportesReglas() {
  const [t, setT] = usePS('sopr.t', ''), [L, setL] = usePS('sopr.L', ''), [disp, setDisp] = usePS('sopr.disp', ''), [dc, setDc] = usePS('sopr.dc', ''), [dcub, setDcub] = usePS('sopr.dcub', '');
  const sep = X.sopSeparacionMax(num(t) ?? 0), n = sep ? X.sopNumero(num(L) ?? 0, sep) : null, ang = X.sopAngulo(num(disp) ?? 0);
  return (
    <Hoja titulo="SOPORTES DE CONDUCTOS: REGLAS DE INSTALACIÓN Y ÁNGULOS (HOJAS 17Y Y 17Z)">
      <Row label="Espesor del conducto (tabla 17Y-1)" color={C.in} unit="mm">{inp(t, setT)}</Row>
      {num(t) != null && sep == null && aviso('Fuera de la tabla 17Y-1 (máx. 5 mm): consultar.')}
      <Row label="Separación máxima entre soportes" color={C.out} unit="mm" bold>{sep ?? ''}</Row>
      <Row label="Longitud del tramo de conducto" color={C.in} unit="mm">{inp(L, setL)}</Row>
      <Row label="Nº mínimo de vanos / de soportes (ambos extremos apoyados)" color={C.out} unit="" bold>{n ? `${n.vanos} / ${n.soportes}` : ''}</Row>
      <Row label="Distancia del eje del conducto al forjado superior (apdo. 10A: < 1000 mm)" color={C.in} unit="mm">{inp(dcub, setDcub)}</Row>
      {num(dcub) != null && !X.sopAplica(num(dcub)!) && aviso('Fuera del ámbito del estándar (≥ 1000 mm): analizar con soportes especiales.')}
      <Row label="Ángulo máximo disponible en obra" color={C.in} unit="°">{inp(disp, setDisp)}</Row>
      <Row label="Ángulo admisible a usar (5, 10, 15, 20, 25 o 30°; el máximo posible)" color={C.out} unit="°" bold>{num(disp) != null ? (ang ?? 'menor de 5°: ver 11B/11C') : ''}</Row>
      <Row label="Distancia del eje del conducto al forjado superior o mamparo (para 0°/5°)" color={C.in} unit="mm">{inp(dc, setDc)}</Row>
      <Row label="¿Se admite 0° o 5°? (< 400 mm)" color={C.out} unit="" bold>{num(dc) != null ? (X.sopAdmite0o5(num(dc)!) ? 'Sí' : 'Solo para resolver problemas de integración, sin soportes consecutivos a 0°/5°') : ''}</Row>
      {lista([
        ['8.A', 'Ubicación y separación a criterio del proyectista, respetando las distancias máximas de la tabla 17Y-1.'],
        ['8.B', 'Los conductos clasificados como shock que atraviesan huecos de holgura en mamparos no estancos y de unión deben apoyarse en un soporte a no más de 150 mm del mamparo.'],
        ['8.C', 'Compuertas, terminales y otros componentes no apoyados en una bancada llevarán al menos un soporte situado a menos de 400 mm del componente.'],
        ['8.D', 'Los soportes se fijan lo más cerca posible de las uniones.'],
        ['8.E', 'Si el conducto está a menos de 50 mm de la estructura y puede impactar con «contacto puntual», se instala un soporte adicional que impida el impacto.'],
        ['8.F', 'Los soportes se fijan a cuadernas y refuerzos, mejor que al forro, siempre que sea posible. Los conductos diseñados para grado de shock se fijan a la estructura y no a los límites de intemperie sometidos a cargas como el fuego de cañón o misiles y el aterrizaje de aeronaves.'],
        ['8.G', 'En conductos verticales, el soporte se sitúa lo más cerca posible del punto medio entre cubiertas.'],
        ['8.H', 'Pasamuros, penetraciones o conductos soldados a la estructura se consideran soportes.'],
        ['8.I', 'Los conductos se soportan independientemente del equipo al que se unen.'],
        ['8.J', 'Los plenums comerciales tipo MBB para difusores o rejillas se soportan como elementos independientes, con soportes tipo 2.'],
        ['8.K', 'Se evitarán voladizos de conducto de más de 500 mm; el soporte se coloca lo más cerca posible del extremo libre.'],
        ['8.L', 'El último soporte antes del voladizo tendrá un ángulo de 30°; en otro caso se analiza individualmente.'],
        ['8.M', 'La captividad y funcionalidad del conducto se logra con soportes cautivos según la guía de diseño de soportes del sistema. Para limitar la carga de shock en cierres críticos del sistema HVAC, el soporte se sitúa lo más cerca posible del cierre y a no más de 400 mm.'],
        ['9', 'El marcado de los soportes se hace según el documento de marcado de soportes del proyecto.'],
        ['10.A', 'Este estándar solo se aplica cuando el eje del conducto está a menos de 1000 mm del forjado superior, o en conductos verticales apoyados en mamparo.'],
        ['10.B', 'No se aplica a conductos paralelos a cubierta o mamparo ni apoyados en la cubierta inferior: se analizan individualmente con soportes especiales.'],
        ['11.A', 'Ángulos admisibles de soporte (A): 5, 10, 15, 20, 25 y 30°; se usa siempre el máximo posible.'],
        ['11.B/C', 'Un ángulo de 0° o 5° puede usarse si la distancia del eje del conducto al forjado superior o mamparo es menor de 400 mm. Para distancias mayores puede usarse 0° o 5° para resolver problemas de integración con otros elementos, evitando soportes consecutivos de 0° o 5°.'],
        ['11.D', 'En cualquier caso, si una de las riostras está a 0°, se intentará que la otra esté al menos a 10°. Cuando la tracción sea insuficiente, se aplica una torsión de 90° en la zona intermedia de la pletina.'],
        ['12.A', 'Este tipo de soporte también vale para conductos circulares estancos, siempre que las dimensiones lo permitan. Para su uso correcto, ver el estándar de soportes de tuberías del proyecto (abrazaderas).'],
      ])}
          <Fila3D id="sop2" escena={escenaSoporte({ tipo: 1, forma: 'circ', A: 300, ang: ang ?? 15, dist: Math.max(80, (num(dcub) ?? 550) - 150), sep: sep ?? 2100, n: 2 })} />
    </Hoja>
  );
}

// ======================= SONDAS Y TERMOSTATOS (18H, 18J, 18R) =======================
export function SondaTemp() {
  const [ais, setAis] = usePS('s18h.ais', 'si'), m = X.manguitoSonda(ais === 'si');
  return (
    <Hoja titulo="SONDA DE TEMPERATURA EN CONDUCTO «ETF-1199, TIPO NTC» (DET. 18H-1 Y 18H-2)">
      {fotoJ(fotoImg('sonda-18h', 'Det. 18H-1 y 18H-2', '96%'))}
      <Row label="Conducto" color={C.in} unit=""><select value={ais} onChange={e => setAis(e.target.value)} style={selJ}><option value="si">Con aislamiento (L = 50)</option><option value="no">De aluminio (L = 24)</option></select></Row>
      <Row label="L · longitud del manguito para termopozo" color={C.out} unit="mm" bold>{m.L}</Row>
      <Row label="① Material · manguito para termopozo, Ø25 × L, acero" color={C.out} unit="" bold>{null}</Row>
      {tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN', 'L (mm)'], [[1, '24236052', 'Manguito para termopozo, Ø25 × 50 de longitud, acero (aplicable a conductos con aislamiento)', 50], [1, '24236006', 'Manguito para termopozo, Ø25 × 24 de longitud, acero (aplicable a conductos de aluminio)', 24]])}
      {notaJ('La sonda de temperatura se instala en la línea del conducto a una distancia mínima de 1 metro aguas abajo de su calentador; se acepta una distancia menor si entre ambos hay un ventilador. Rosca 3/8″ gas; taladro Ø14. Ver soldaduras en los detalles. Interpretación: el plano marca «(1) aplicable a conductos con aislamiento» y «(2) aplicable a conductos de aluminio»; asigno L = 50 al primero y L = 24 al segundo.')}
          <Fila3D id="s18h" escena={escenaSondaTemp(m.L)} />
    </Hoja>
  );
}
export function Termostato() {
  return (
    <Hoja titulo="TERMOSTATO DE LA BATERÍA DE REFRIGERACIÓN VLS (DET. 18J-1 A 18J-3, TABLA 18J-1)">
      {fotoJ(fotoImg('term-18j', 'Det. 18J-1 a 18J-3', '96%'))}
      {mat([[1, '25614208', 'Termostato «Detroit Switch, Inc.» mod. 444-10'], [2, '11614912', 'Chapa de acero de 5 mm'], [2, '14613322', 'Chapa de aluminio de 5 mm'], [3, '17161203', 'Plancha de caucho con tela insertada de 1/8″ de espesor'], [4, '11614801', 'Chapa de acero galvanizado de 3 mm'], [5, '25243747', 'Prensaestopas antiexplosión «Roxtec» RS 50 EEX, con manguito para soldar SLRS 50 AISI 316'], [6, '21414165', 'Tornillo de cabeza redonda con ranura, acero, M6×12'], [7, '11614803', 'Chapa de acero galvanizado de 1,5 mm'], [8, '11312416', 'Redondo de acero laminado de 20 mm, ST-42, DIN 17100 / DIN 1013']])}
      {notaJ('(1) La longitud del capilar se ajusta según el tubo capilar del sensor. Para los detalles no mostrados del equipo, ver la información del proveedor.')}
          <Fila3D id="t18j" escena={escenaTermostato()} />
    </Hoja>
  );
}
export function SondaPT100() {
  return (
    <Hoja titulo="SISTEMA DE SOPORTE DE SONDA DE TEMPERATURA EN CONDUCTO (DET. 18R-1 Y 18R-2, TABLA 18R-3)">
      {fotoJ(fotoImg('sonda-18r', 'Det. 18R-1 y 18R-2', '96%'))}
      {mat([[1, '21152902', 'Remache pop cerrado de cabeza redonda, acero inoxidable 4,8'], [2, 'K2286024', 'Soporte para sensor de temperatura de conducto PT-100'], [3, '18452205', 'Sellante EC-750 «3M»']])}
      {notaJ('Comprobar con el equipo. Para los termopares no mostrados, ver la información del fabricante. Sonda de conducto tipo «RT-BUI-PT100»; brida de soporte 60 mm de diámetro exterior, 50 mm entre taladros y rosca 1/2″ BSP (det. 18R-2).')}
          <Fila3D id="s18r" escena={escenaSondaPT100()} />
    </Hoja>
  );
}

// ======================= WEATHER AIR LIFT (19A–19C) =======================
function WalCalc({ pre, id }: { pre: string; id: string }) {
  const [h, setH] = usePS(pre + '.h', ''), [c, setC] = usePS(pre + '.c', ''), [q, setQ] = usePS(pre + '.q', '');
  const r = X.weatherAirLift({ H: num(h) ?? 0, C: num(c) ?? 0, Q: num(q) ?? 0 });
  return <>
    <Fila3D id={id} escena={escenaWeatherAir({ C: num(c) ?? 600, H: num(h) ?? 300 })} />
    <Row label="C · ancho de la rejilla" color={C.in} unit="mm">{inp(c, setC)}</Row>
    <Row label="H · alto de la rejilla" color={C.in} unit="mm">{inp(h, setH)}</Row>
    <Row label="Caudal de aire de la toma" color={C.in} unit="m³/h">{inp(q, setQ)}</Row>
    <Row label="B ≥ H + 25" color={C.out} unit="mm" bold>{r.Bmin != null ? fmt(r.Bmin, 0) : ''}</Row>
    <Row label="L ≥ C + 100" color={C.out} unit="mm" bold>{r.Lmin != null ? fmt(r.Lmin, 0) : ''}</Row>
    <Row label={`Área E mínima si es rejilla a medida (velocidad máx. ${X.WAL_VMAX} m/s)`} color={C.out} unit="m²" bold>{r.areaEmin != null ? fmt(r.areaEmin, 3) : ''}</Row>
  </>;
}
const MAT_19 = mat([[1, '11614804', 'Chapa de acero galvanizado de 4 mm (puede ser más gruesa si es necesario)'], [3, '24233629', 'Espárrago de soldar DN-25'], [4, '17551503', 'Recubrimiento autonivelante ABS600 (subproducto)']]);
const NOTAS_19 = 'Notas: (1) Se monta al menos una tapa de acceso. (2) El plenum se sella donde sea necesario. (3) Según la profundidad de la rejilla. (4) En lo posible, la estructura del plenum aprovechará el refuerzo del forro. (5) El área de la rejilla se basa en las recomendaciones del fabricante para rejillas comerciales; para rejillas a medida se considera una velocidad máxima de 5 m/s. Valores: área A = área del conducto; área E según la rejilla; D y L = dimensiones del plenum en su parte más estrecha; C y H = dimensiones de la rejilla. Las salidas de aire se sitúan lo más altas posible; se usan drenajes donde sea necesario para evitar acumulación de agua; donde haga falta nivelar se usa el ID 4.';
export function WeatherA() {
  return (
    <Hoja titulo="WEATHER AIR LIFT TIPO «A» (DET. 19A-1 Y 19A-2, TABLAS 19A-1 Y 19C-1)">
      {fotoJ(fotoImg('wal-19a', 'Det. 19A-1 y 19A-2', '96%'))}
      <WalCalc pre="wala" id="wala" />
      {MAT_19}
      {notaJ(NOTAS_19)}
    </Hoja>
  );
}
export function WeatherBC() {
  return (
    <Hoja titulo="WEATHER AIR LIFT TIPOS «B» Y «C» (DET. 19B-1 Y 19B-2, TABLAS 19B-1 Y 19C-1)">
      {fotoJ(fotoImg('wal-19b', 'Det. 19B-1 y 19B-2', '96%'))}
      <WalCalc pre="walb" id="walb" />
      {MAT_19}
      {notaJ(NOTAS_19 + ' (6) Materiales: tabla 19C-1.')}
    </Hoja>
  );
}

// ======================= AISLAMIENTO CONTRA INCENDIOS CLASE A (23A–23C) =======================
const MAT_23 = tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN', 'NOTA'], [
  [1, '16824924', 'AF60 · USP 66/50 acero/alu1 (50 mm de espesor)', 'A-60'], [1, '16822183', 'AF30 · USP 46/40 acero/alu1 (40 mm de espesor)', 'A-30'], [1, '16822184', 'AF15 · USP 46/30 en rollo alu1 (30 mm de espesor)', 'A-15'],
  [2, '12576502', 'Alambre de acero inoxidable AISI 316 estirado en frío, recocido, 1,5 mm', ''], [3, '16832300', 'Cinta de fibra de vidrio 19T9 o similar Ø18×50 mm', ''],
  [4, '22138875', 'Perno de soldar de acero sin ranura tipo IS (para fijar aislamiento) 3×80', 'A-60'], [4, '22138871', 'Perno de soldar de acero sin ranura tipo IS 3×60', 'A-30'], [4, '22138888', 'Perno de soldar de acero sin ranura tipo IS 3×40', 'A-15'],
  [5, '21282153', 'Arandela redonda de acero para fijar aislamiento (clip tipo R), Ø ext. 1 1/2″', ''], [5, '21282154', 'Arandela redonda con tapón de plástico para fijar aislamiento', 'Zonas sin falso techo o forrado']]);
const ESP_AIS: Record<string, number> = { A15: 30, A30: 40, A60: 50 };
function useAis() {
  const [cl, setCl] = usePS('ais.cl', 'A60'), [da, setDa] = usePS('ais.da', '400'), [db, setDb] = usePS('ais.db', '300');
  const filas = <>
    <Row label="Clase de aislamiento" color={C.in} unit=""><select value={cl} onChange={e => setCl(e.target.value)} style={selJ}><option>A15</option><option>A30</option><option>A60</option></select></Row>
    <Row label="Conducto: A (ancho)" color={C.in} unit="mm">{inp(da, setDa)}</Row>
    <Row label="Conducto: B (alto)" color={C.in} unit="mm">{inp(db, setDb)}</Row>
  </>;
  return { filas, A: num(da) ?? 0, B: num(db) ?? 0, esp: ESP_AIS[cl] ?? 50 };
}
export function AisClaseA1() {
  const ai = useAis();
  return (
    <Hoja titulo="AISLAMIENTO CLASE «A» PARA CONDUCTOS (DET. 23A-1 A 23A-3, TABLA 23A-1)">
      {fotoJ(fotoImg('ais-23a', 'Det. 23A-1 a 23A-3', '40%'))}
      {ai.filas}
      <Fila3D id="ais1" escena={escenaAislamiento({ A: ai.A, B: ai.B, esp: ai.esp })} />
      {MAT_23}
      {notaJ('Para el aislamiento de conductos estructurales y plenums, ver la hoja 23B. Los det. 23A-2 pueden usarse como alternativa para conductos rectangulares u ovalados fabricados; para la separación de pernos del det. 23A-2, ver la información del fabricante. El det. 23A-3 puede usarse como alternativa al 23A-2 cuando la separación de pernos es mayor. Las notas de la tabla: A-60, A-30 y A-15 indican la clase de aislamiento; la arandela con tapón de plástico es para zonas sin falso techo ni forrado.')}
    </Hoja>
  );
}
export function AisClaseA2() {
  const ai = useAis();
  return (
    <Hoja titulo="AISLAMIENTO CLASE «A» PARA CONDUCTOS ESTRUCTURALES Y PLENUMS (DET. 23B-1 Y 23B-2)">
      {fotoJ(fotoImg('ais-23b', 'Det. 23B-1 y 23B-2', '96%'))}
      {ai.filas}
      <Fila3D id="ais2" escena={escenaAislamiento({ A: ai.A, B: ai.B, esp: ai.esp, mamparo: true })} />
      {notaJ('Materiales: tabla 23A-1 (hoja 23A). Det. 23B-1: mamparo clase «A» aislado. Det. 23B-2: mamparo o cubierta clase «A» aislado.')}
    </Hoja>
  );
}
export function AisClaseA3() {
  const ai = useAis();
  const [a, setA] = usePS('ais.a', ''), [b, setB] = usePS('ais.b', ''), r = X.aisTapa(num(a) ?? 0, num(b) ?? 0);
  return (
    <Hoja titulo="AISLAMIENTO CONTRA INCENDIOS EN TAPAS, JUNTAS DE ESPESOR DISTINTO Y BRIDAS (DET. 23C-1 A 23C-3)">
      {fotoJ(fotoImg('ais-23c', 'Det. 23C-1 a 23C-3', '96%'))}
      {ai.filas}
      <Fila3D id="ais3" escena={escenaAislamiento({ A: ai.A, B: ai.B, esp: ai.esp })} />
      <Row label="A · dimensión de la tapa (hojas 14A y 14B)" color={C.in} unit="mm">{inp(a, setA)}</Row>
      <Row label="B · dimensión de la tapa" color={C.in} unit="mm">{inp(b, setB)}</Row>
      <Row label="Aislamiento sobre tapa: (A + 20) × (B + 20)" color={C.out} unit="mm" bold>{r ? `${r.A} × ${r.B}` : ''}</Row>
      <Row label="En tapa circular: ØD + 20" color={C.mid} unit="mm">(ØD del plano + 20)</Row>
      {notaJ('Se aplica a las tapas mostradas en las hojas 14A y 14B. Para los valores de A×B y D, ver los det. 14A-1, 14B-1 y 14B-2. Materiales: tabla 23A-1. Det. 23C-2: unión de aislamientos de espesores distintos. Det. 23C-3: aislamiento sobre uniones embridadas.')}
    </Hoja>
  );
}

// ======================= FILTRO EMC (28A–28C) =======================
export function EmcFiltro() {
  const [kind, setKind] = usePS<'circ' | 'rect'>('emc.k', 'rect'), [d1, setD1] = usePS('emc.d1', ''), [c, setC] = usePS('emc.c', ''), [e, setE] = usePS('emc.e', ''), [r1, setR1] = usePS('emc.r1', '');
  const r = X.filtroEMC({ kind, D1: num(d1) ?? undefined, C: num(c) ?? undefined, E: num(e) ?? undefined, R1: num(r1) ?? undefined }) as { D2?: number; A?: number; B?: number; R2?: number | null } | null;
  return (
    <Hoja titulo="FILTRO EMC (DET. 28A-1 A 28A-5, TABLAS 28A-1 Y 28A-2)">
      {fotoJ(fotoImg('emc-28a', 'Det. 28A-1 a 28A-5', '96%'))}
      <Row label="Forma del manguito" color={C.in} unit=""><select value={kind} onChange={e2 => setKind(e2.target.value as 'circ')} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular</option></select></Row>
      {kind === 'circ' ? <>
        <Row label="ØD1 · diámetro interior del manguito" color={C.in} unit="mm">{inp(d1, setD1)}</Row>
        <Row label="ØD2 = ØD1 − 2" color={C.out} unit="mm" bold>{r?.D2 ?? ''}</Row>
      </> : <>
        <Row label="C · dimensión interior del manguito" color={C.in} unit="mm">{inp(c, setC)}</Row>
        <Row label="E · dimensión interior del manguito" color={C.in} unit="mm">{inp(e, setE)}</Row>
        <Row label="R1 · radio interior de la esquina del manguito" color={C.in} unit="mm">{inp(r1, setR1)}</Row>
        <Row label="A × B = (C − 2) × (E − 2)" color={C.out} unit="mm" bold>{r?.A != null ? `${r.A} × ${r.B}` : ''}</Row>
        <Row label="R2 = R1 − 1" color={C.out} unit="mm" bold>{r?.R2 ?? ''}</Row>
      </>}
      <Row label="Factor de área libre" color={C.mid} unit="">{X.EMC_FACTOR_AREA_LIBRE}</Row>
      {mat([[1, '12666523', 'Chapa de acero inoxidable de 2 mm, AISI 316L, acabado 2B'], [2, '12666537', 'Chapa de acero inoxidable de 1 mm, AISI 316L, acabado 2B']])}
      {notaJ('Notas: 1.– Para los detalles del anillo de refuerzo, ver la hoja 3H. 2.– Para los detalles del manguito, ver la hoja 3H (tipos 2, 4 y 5). 3.– Todas las chapas se sueldan con soldadura en cadena. 4.– Para los detalles de montaje, ver la hoja 28B. 5.– Factor de área libre = 0,84. Longitud del filtro: 150 mm (EMC y TEMPEST).')}
          <Fila3D id="emc1" escena={escenaFiltroEMC(kind === 'circ' ? { kind: 'circ', D1: num(d1) ?? 0 } : { kind: 'rect', C: num(c) ?? 0, E: num(e) ?? 0 })} />
    </Hoja>
  );
}
export function EmcMontaje() {
  const [kind] = usePS<'circ' | 'rect'>('emc.k', 'rect'), [d1] = usePS('emc.d1', ''), [c] = usePS('emc.c', ''), [e] = usePS('emc.e', '');
  return (
    <Hoja titulo="FILTRO EMC: DETALLES DE MONTAJE (DET. 28B-1 Y 28B-2)">
      {fotoJ(fotoImg('emc-28b', 'Det. 28B-1 y 28B-2', '96%'))}
      {notaJ('Notas: 1.– Para el valor «X», ver la tabla 24B-1. 2.– El filtro EMC se centra en el manguito o en el anillo de refuerzo, salvo indicación en contrario en el modelo 3D.')}
          <Fila3D id="emc2" escena={escenaFiltroEMC(kind === 'circ' ? { kind: 'circ', D1: num(d1) ?? 200 } : { kind: 'rect', C: num(c) ?? 300, E: num(e) ?? 200 })} />
    </Hoja>
  );
}
export function EmcDetalles() {
  const [kind] = usePS<'circ' | 'rect'>('emc.k', 'rect'), [d1] = usePS('emc.d1', ''), [c] = usePS('emc.c', ''), [e] = usePS('emc.e', '');
  return (
    <Hoja titulo="FILTRO EMC: DETALLES Y NOTAS (DET. 28C-1 A 28C-5)">
      {fotoJ(fotoImg('emc-28c', 'Det. 28C-1 a 28C-5', '96%'))}
      {notaJ('Notas: 1.– El filtro EMC se coloca en los límites de zona EMC; también si el conducto sirve al espacio o lo cruza sin servirlo. 2.– El factor de área libre efectivo de la hoja 28A se tiene en cuenta para definir la velocidad del aire en el sistema. 3.– Materiales: tabla 28A-1. (1) Según las dimensiones «C» o ØD1 (hoja 28A). (2) Según las dimensiones «E» o ØD1 (hoja 28A). Ancho de ranura 1 mm, paso 20 mm; fondo 150 mm (EMC y TEMPEST).')}
          <Fila3D id="emc3" escena={escenaFiltroEMC(kind === 'circ' ? { kind: 'circ', D1: num(d1) ?? 200 } : { kind: 'rect', C: num(c) ?? 300, E: num(e) ?? 200 })} />
    </Hoja>
  );
}

// ======================= VÁLVULAS GPD (30A) y DRENAJE (31A) =======================
export function ValvulaGPD() {
  const [dn, setDn] = useDn('gpd.dn', '100'), r = X.GPD.find(x => String(x[0]) === dn), rm = useRemache('gpd.rem');
  return (
    <Hoja titulo="VÁLVULAS DE EXTRACCIÓN COMERCIALES «GPD» (DET. 30A-1 Y 30A-2, TABLAS 30A-1 Y 30A-2)">
      {fotoJ(fotoImg('gpd-30a', 'Det. 30A-1 y 30A-2', '70%'))}
      <Row label="ØDN · diámetro del conducto" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{X.GPD.map(x => <option key={x[0]} value={x[0]}>{x[0]}</option>)}</select></Row>
      <Row label="D1" color={C.out} unit="mm" bold>{r ? r[1] : ''}</Row>
      <Row label="D2 (2)" color={C.out} unit="mm" bold>{r ? r[2] : ''}</Row>
      <Row label="① Material · válvula de extracción «GPD»" color={C.out} unit="" bold>{null}</Row>
      {rm.filas(null)}
      {tablaMat(['ID', 'COPIC', 'DESCRIPCIÓN'], [[1, r ? r[3] : 'Ver tabla 30A-2', 'Válvula de extracción de aire, acero blanco, «GPD» de Koolair'], [2, rm.cop ?? 'Indica materiales y espesor (tabla 2D-2)', 'Remache pop cerrado Ø4,8 (1)'], [3, '18452205', 'Sellante EC-750 «3M»'], [4, '18173132', 'Cinta adhesiva Tesaband-655, 38 mm']])}
      {notaJ('1.– Para la instalación y los detalles no mostrados de las válvulas de extracción «GPD», ver la información del proveedor. (1) Los remaches se separan 40 mm como máximo entre centros. (2) Abertura necesaria en el falso techo o mamparo para montar la válvula de extracción. El detalle acota 35 mm de espesor del falso techo o mamparo.')}
          <Fila3D id="gpd" escena={r ? escenaGPD({ dn: Number(dn), D1: r[1], D2: r[2] }) : null} />
    </Hoja>
  );
}
export function DrenajePlenum() {
  return (
    <Hoja titulo="DRENAJE DE CONDUCTOS PARA PLENUM ESTRUCTURAL (DET. 31A-1 Y 31A-2, TABLA 31A-1)">
      {fotoJ(fotoImg('dren-31a', 'Det. 31A-1 y 31A-2', '40%'))}
      {mat([[1, '—', 'Tubo de acero inoxidable sin soldadura 1 1/2″, AISI 304L, ASTM A-312, ANSI B36.19, Ø ext. 48,26 × 3,68 mm de espesor'], [2, '—', 'Manguito acoplamiento de cobre-níquel hembra-hembra, extremo para ASA a DN, unión de tubería 1 1/2″ – 40 mm, DIN 17671']])}
      {notaJ('Drenaje del plenum estructural junto a la batería de refrigeración. Agujero de paso Ø52 en el plenum o conducto estructural (det. 31A-2).')}
          <Fila3D id="dren" escena={escenaDrenaje()} />
    </Hoja>
  );
}

// ======================= PENETRACIONES CORTAFUEGOS (29A–29K) =======================
const NOTAS_29 = 'Notas: ver la hoja 29J.';
function useCf() {
  const [forma, setForma] = usePS('cf.f', 'circ'), [a, setA] = usePS('cf.a', ''), [b, setB] = usePS('cf.b', '');
  const A = num(a), B = num(b);
  const area = forma === 'circ' ? (A != null ? X.cfAreaCirc(A) : null) : (A != null && B != null ? X.cfAreaRect(A, B) : null);
  const filas = <>
    <Row label="Forma del conducto" color={C.in} unit=""><select value={forma} onChange={e => setForma(e.target.value)} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular</option></select></Row>
    <Row label={forma === 'circ' ? 'Ø · diámetro' : 'A · lado mayor'} color={C.in} unit="mm">{inp(a, setA)}</Row>
    {forma === 'rect' && <Row label="B · lado menor" color={C.in} unit="mm">{inp(b, setB)}</Row>}
  </>;
  return { forma: forma as 'circ' | 'rect', A, B, area, filas };
}
const cf = (id: string, titulo: string, img: string, pie: string, longitud?: number, div?: X.CfDiv) => function CF() {
  const c = useCf();
  const det = div && c.area != null ? X.cfDetalle(div, c.area) : null;
  return (<Hoja titulo={titulo}>{fotoJ(fotoImg(img, id, '96%'))}{c.filas}{div && c.area != null && (!det || !det.hoja.startsWith(id.slice(5, 8))) && <tr><td colSpan={3} style={{ background: '#fff3cd', color: '#5c4700', fontWeight: 600, padding: '6px 8px' }}>{`La sección libre (${fmt(c.area, 4)} m²) queda fuera del rango de esta hoja (${id.slice(5, 8)}): ${det ? `corresponde la hoja ${det.hoja}` : 'la hoja 29G solo cubre secciones > 0,02 m²'}.`}</td></tr>}<FilasBrida pre="cfb" tipo={c.forma === 'circ' ? 'circular' : 'rectangular'} cExt={c.A} dExt={c.forma === 'circ' ? c.A : c.B} est0="si" /><Fila3D id={'cf-' + img} escena={escenaPenCF({ forma: c.forma, A: c.A ?? 0, B: c.B ?? undefined, area: c.area ?? 0.1, longitud })} />{notaJ(pie + ' ' + NOTAS_29)}</Hoja>);
};
export const CfMamparoA1 = cf('Det. 29A-1', 'PENETRACIÓN A TRAVÉS DE MAMPARO «A», SECCIÓN LIBRE ≤ 0,02 m² (HOJA 29A)', 'cf-29a', 'Manguito de acero tipo 2 (espesor: tabla 29J-1) de 200 mm mínimo; aislamiento contra incendios A15 a A60 (hoja 23A); bridas tipo 2 y 3, 7 y 8 soldadas o remachadas (hojas 6A y 7A).', 200, 'mamparoA');
export const CfMamparoA2 = cf('Det. 29B-1', 'PENETRACIÓN A TRAVÉS DE MAMPARO «A», SECCIÓN LIBRE > 0,02 m² Y ≤ 0,075 m² (HOJA 29B)', 'cf-29b', 'Manguito de acero tipo 2 de 900 mm mínimo, remachado. (1) Siempre que sea posible, la descentralización será igual a ambos lados.', 900, 'mamparoA');
export const CfMamparoA3 = cf('Det. 29C-1', 'PENETRACIÓN A TRAVÉS DE MAMPARO «A», SECCIÓN LIBRE > 0,075 m² (HOJA 29C)', 'cf-29c', 'Manguito de 900 mm mínimo y conducto cortafuegos de acero (tabla 29J-1). Para el aislamiento de la compuerta, ver la hoja 29K. (1) Siempre que sea posible, la descentralización será igual a ambos lados. (2) La compuerta cortafuegos se coloca en cualquier lado del mamparo. (3) El aislamiento contra incendios se extiende hasta la compuerta cortafuegos si es necesario.', 900, 'mamparoA');
export const CfCubiertaA1 = cf('Det. 29D-1', 'PENETRACIÓN A TRAVÉS DE CUBIERTA «A», SECCIÓN LIBRE ≤ 0,02 m² (HOJA 29D)', 'cf-29d', 'Manguito de acero tipo 2 de 200 mm mínimo, colocado enteramente por la cara inferior de la cubierta perforada.', 200, 'cubiertaA');
export const CfCubiertaA2 = cf('Det. 29E-1', 'PENETRACIÓN A TRAVÉS DE CUBIERTA «A», SECCIÓN LIBRE > 0,02 m² Y ≤ 0,075 m² (HOJA 29E)', 'cf-29e', 'L1 + L2 = 900 mm mínimo.', 900, 'cubiertaA');
export const CfCubiertaA3 = cf('Det. 29F-1', 'PENETRACIÓN A TRAVÉS DE CUBIERTA «A», SECCIÓN LIBRE > 0,075 m² (HOJA 29F)', 'cf-29f', 'L1 + L2 = 900 mm mínimo. Para el aislamiento de la compuerta, ver la hoja 29K. (1) La compuerta se coloca del lado del mamparo. (2) El aislamiento contra incendios se extiende hasta la compuerta si es necesario. Conducto cortafuegos de acero: tabla 29J-1.', 900, 'cubiertaA');
export const CfMamparoB = cf('Det. 29G-1', 'PENETRACIÓN A TRAVÉS DE DIVISIÓN «B», SECCIÓN LIBRE > 0,02 m² (HOJA 29G)', 'cf-29g', 'Manguito de acero de 3 mm mínimo, 900 mm mínimo; plancha cortina sin holgura remachada al mamparo, de acero de 3 mm de espesor.', 900, 'mamparoB');
const AIS_CLASE: Record<string, { ais: string; nombre: string; perno: string; perno3: string; esp: number }> = {
  A15: { ais: '16822184', nombre: 'AF15 · USP 46/30', perno: '22138888', perno3: '3×40', esp: 30 },
  A30: { ais: '16822183', nombre: 'AF30 · USP 46/40', perno: '22138871', perno3: '3×60', esp: 40 },
  A60: { ais: '16824924', nombre: 'AF60 · USP 66/50', perno: '22138875', perno3: '3×80', esp: 50 },
};
export function CfSeleccion() {
  const [cl, setCl] = usePS<'A15' | 'A30' | 'A60'>('cf.cl', 'A60');
  const [div, setDiv] = usePS<X.CfDiv>('cf.div', 'mamparoA'), [forma, setForma] = usePS('cf.f', 'circ'), [a, setA] = usePS('cf.a', ''), [b, setB] = usePS('cf.b', '');
  const A = num(a), B = num(b);
  const area = forma === 'circ' ? (A != null ? X.cfAreaCirc(A) : null) : (A != null && B != null ? X.cfAreaRect(A, B) : null);
  const dmax = forma === 'circ' ? A : (A != null && B != null ? Math.max(A, B) : null);
  const det = area != null ? X.cfDetalle(div, area) : null, esp = dmax != null ? X.cfEspesor(dmax) : null;
  return (
    <Hoja titulo="PENETRACIONES CORTAFUEGOS: SELECCIÓN DE DETALLE Y ESPESOR (TABLA 29J-1 Y NOTAS DE LA HOJA 29J)">
      <Row label="División atravesada" color={C.in} unit=""><select value={div} onChange={e => setDiv(e.target.value as X.CfDiv)} style={selJ}><option value="mamparoA">Mamparo «A»</option><option value="cubiertaA">Cubierta «A»</option><option value="mamparoB">División «B»</option></select></Row>
      <Row label="Forma del conducto" color={C.in} unit=""><select value={forma} onChange={e => setForma(e.target.value)} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular</option></select></Row>
      <Row label={forma === 'circ' ? 'Ø · diámetro' : 'A · lado mayor'} color={C.in} unit="mm">{inp(a, setA)}</Row>
      {forma === 'rect' && <Row label="B · lado menor" color={C.in} unit="mm">{inp(b, setB)}</Row>}
      <Row label="Sección libre" color={C.mid} unit="m²">{area != null ? fmt(area, 4) : ''}</Row>
      <Row label="Hoja y detalle aplicable" color={C.out} unit="" bold>{det?.hoja ?? (area != null && div === 'mamparoB' ? 'La hoja 29G solo cubre > 0,02 m²' : '')}</Row>
      <Row label="Longitud mínima del manguito" color={C.out} unit="" bold>{det?.longMin ?? ''}</Row>
      <Row label="Compuerta cortafuegos (ver hoja 29K)" color={C.out} unit="" bold>{det ? (det.compuerta ? 'Sí' : 'No requerida por la hoja') : ''}</Row>
      <Row label="Espesor mínimo del acero (tabla 29J-1)" color={C.out} unit="mm" bold>{esp ?? ''}</Row>
      <Row label="Clase del aislamiento contra incendios (hoja 23A)" color={C.in} unit=""><select value={cl} onChange={e => setCl(e.target.value as 'A15' | 'A30' | 'A60')} style={selJ}><option>A15</option><option>A30</option><option>A60</option></select></Row>
      <Row label="Aislamiento: material · espesor (tabla 23A-1)" color={C.out} unit="" bold>{`${AIS_CLASE[cl].nombre} · ${AIS_CLASE[cl].esp} mm`}</Row>
      <Row label="Perno de soldar para fijar el aislamiento" color={C.out} unit="" bold>{`Perno de soldar de acero sin ranura tipo IS ${AIS_CLASE[cl].perno3}`}</Row>
      <Row label="Compuerta cortafuegos: aislamiento de su envolvente" color={C.out} unit="" bold>{det?.compuerta ? 'Sí: ver hoja 29K (apartado «Aislamiento con compuerta cortafuegos»)' : det ? 'No hay compuerta: aislar el conducto según la hoja 23A' : ''}</Row>
      <Row label="Tapas de acceso en el conducto cortafuegos (nota 12)" color={C.out} unit="" bold>{det ? 'Evitarlas si es factible; si hacen falta, hoja 14A (tapa estanca de acero)' : ''}</Row>
      <FilasBrida pre="cfsb" tipo={forma === 'circ' ? 'circular' : 'rectangular'} cExt={A} dExt={forma === 'circ' ? A : B} est0="si" />
      {tablaMat(['DIÁMETRO / MAYOR DIMENSIÓN DE LA SECCIÓN', 'ESPESOR DE ACERO'], [['≤ 300 mm', '3 mm'], ['300 mm < D < 531 mm', '4 mm'], ['≥ 531 mm', '5 mm']])}
      {lista([
        ['1.–', 'Los manguitos de acero (longitud de protección de 200–900 mm) de los det. 29A-1, 29B-1, 29C-1 y 29G-1 se centrarán preferentemente respecto a la división. Si se unen a otros conductos con bridas, se respetará la distancia mínima de brida del det. 3D-1.'],
        ['2.–', 'La longitud de los manguitos (det. 29A-1, 29B-1, 29C-1, 29D-1, 29E-1, 29F-1 y 29G-1) puede ampliarse si se requiere.'],
        ['3.–', 'Si los manguitos cortafuegos van remachados a los conductos, se aplican los det. 2A-1, 2A-4, 2B-1 y 2B-3.'],
        ['4.–', 'El espesor de la tabla 29J-1 se aumentará donde se requiera, según la hoja 3A.'],
        ['5.–', 'Los manguitos de acero (longitud de protección) del det. 29D-1 se colocan enteramente por la cara inferior de la cubierta perforada.'],
        ['6.–', 'Para el aislamiento, si se conecta a una válvula o brida, ver la hoja 2L del documento de normas de construcción.'],
        ['7.–', 'La compuerta cortafuegos, donde se requiera, se coloca del lado de la división.'],
        ['8.–', 'El det. 2A-2 no se sitúa a menos de 600 mm, medidos a lo largo del conducto, de una abertura en una división «A» o «B».'],
        ['9.–', 'Si el manguito o conducto de acero del det. 29G-1 no está soldado a la estructura, puede fijarse con planchas cortina según la hoja 3N.'],
        ['10.–', 'La penetración tipo 1 (hoja 3J) no es aplicable en divisiones cortafuegos «A» o «B».'],
        ['11.–', 'El espesor de los conductos cortafuegos indicado en el diagrama HVAC será conforme a la tabla 29J-1, y los detalles de fabricación serán similares a los de conductos estancos.'],
        ['12.–', 'Se evitarán, si es factible, las tapas de acceso (hoja 14A) en conductos cortafuegos.'],
        ['13.–', 'Los conductos cortafuegos se aíslan contra incendios (A15 a A60) según la hoja 23A.'],
        ['14.–', 'Se evitará el aislamiento acústico (hoja 15C) dentro de conductos cortafuegos.'],
      ])}
          <Fila3D id="cfsel" escena={escenaPenCF({ forma: forma as 'circ' | 'rect', A: A ?? 0, B: B ?? undefined, area: area ?? 0.1, longitud: det?.longMin.startsWith('200') ? 200 : 900 })} />
    </Hoja>
  );
}
export function CfCompuerta() {
  const [cl, setCl] = usePS<'A0' | 'A15' | 'A30' | 'A60'>('cfk.c', 'A60'), [d, setD] = useDn('cfk.d', ''), r = X.cfAisCompuerta(cl, num(d) ?? 0);
  return (
    <Hoja titulo="AISLAMIENTO DONDE SE COLOCA UNA COMPUERTA CORTAFUEGOS (HOJA 29K)">
      <Row label="Clase de la división" color={C.in} unit=""><select value={cl} onChange={e => setCl(e.target.value as 'A0')} style={selJ}><option>A0</option><option>A15</option><option>A30</option><option>A60</option></select></Row>
      <Row label="Distancia del marco de la compuerta al núcleo estructural" color={C.in} unit="mm">{inp(d, setD)}</Row>
      <Row label="Aislamiento requerido" color={C.out} unit="" bold>{num(d) != null ? (r ?? 'Distancia inferior a la mínima de la hoja (A0/A15/A30: 150 mm; A60: 240 mm): consultar') : ''}</Row>
      {lista([
        ['1.– A0', 'Cuando el marco de la compuerta está al menos a 150 mm del núcleo estructural: el brocal y la carcasa de la compuerta no necesitan aislarse.'],
        ['2.– A15, A30', 'Cuando el marco de la compuerta está al menos a 150 mm del núcleo estructural: el brocal y la carcasa de la compuerta se aíslan totalmente en 900 mm.'],
        ['3.– A60', 'Cuando el marco de la compuerta está al menos a 450 mm del núcleo estructural: brocal de espesor mínimo 3 a 5 mm (según tamaño), totalmente aislado.'],
        ['4.– A60', 'Cuando el marco de la compuerta está al menos a 240 mm del núcleo estructural: brocal de espesor mínimo 3 a 5 mm (según tamaño); brocal y carcasa de la compuerta totalmente aislados en 1100 mm para mamparos o cubiertas.'],
      ])}
          <Fila3D id="cfk" escena={escenaDamper({ d: 300, L: 300, D: 500, tipo: 'estAis' })} />
    </Hoja>
  );
}

// ======================= MARCO PARA SEPARADORES DE AGUA (34A) =======================
const amarilloSep = (t: string) => <tr><td colSpan={3} style={{ background: '#fff3cd', color: '#5c4700', fontWeight: 600, padding: '6px 8px' }}>{t}</td></tr>;
export function SeparadorAgua() {
  const [sa, setSa] = usePS('sep.a', ''), [sb, setSb] = usePS('sep.b', ''), [sr, setSr] = usePS('sep.r', '');
  const [sc, setSc] = usePS('sep.c', ''), [sd, setSd] = usePS('sep.d', ''), [sm, setSm] = usePS('sep.m', ''), [sn, setSn] = usePS('sep.n', '');
  const dat = { A: num(sa) ?? 0, B: num(sb) ?? 0, R: num(sr) ?? 0, C: num(sc) ?? undefined, D: num(sd) ?? undefined, m: num(sm) ?? undefined, n: num(sn) ?? undefined };
  const c = calcSeparador(dat), f1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
  return (
    <Hoja titulo="MARCO FABRICADO PARA SEPARADORES DE AGUA (DET. 34A-1 A 34A-4, TABLA 34A-1)">
      {fotoJ(fotoImg('sep-34a', 'Det. 34A-1 a 34A-4', '60%'))}
      <Row label="A · dimensión exterior (horizontal)" color={C.in} unit="mm">{inp(sa, setSa)}</Row>
      <Row label="B · dimensión exterior (vertical)" color={C.in} unit="mm">{inp(sb, setSb)}</Row>
      <Row label="R · radio exterior de esquina" color={C.in} unit="mm">{inp(sr, setSr)}</Row>
      <Row label="C · pletina horizontal (opcional; vacío = automático)" color={C.in} unit="mm">{inp(sc, setSc)}</Row>
      <Row label="D · pletina vertical (opcional; vacío = automático)" color={C.in} unit="mm">{inp(sd, setSd)}</Row>
      <Row label="m · taladros M10 por pletina horizontal (opcional)" color={C.in} unit="uds">{inp(sm, setSm)}</Row>
      <Row label="n · taladros M10 por pletina vertical (opcional)" color={C.in} unit="uds">{inp(sn, setSn)}</Row>
      {c && <>
        <Row label={'C · longitud pletina horizontal' + (c.auto.C ? ' (automático: tramo recto − 2×' + SEP.HOLG + ')' : '')} color={C.out} unit="mm">{f1(c.C)}</Row>
        <Row label={'D · longitud pletina vertical' + (c.auto.D ? ' (automático: tramo recto − 2×' + SEP.HOLG + ')' : '')} color={C.out} unit="mm">{f1(c.D)}</Row>
        <Row label={'m · taladros M10, pletinas superior e inferior' + (c.auto.m ? ' (automático, paso ≈ ' + SEP.PASO + ')' : '')} color={C.out} unit="uds">{String(c.m)}</Row>
        <Row label={'n · taladros M10, pletinas laterales' + (c.auto.n ? ' (automático, paso ≈ ' + SEP.PASO + ')' : '')} color={C.out} unit="uds">{String(c.n)}</Row>
        <Row label="X · distancia entre taladros extremos (horizontal)" color={C.mid} unit="mm">{f1(c.X)}</Row>
        <Row label="Y · distancia entre taladros extremos (vertical)" color={C.mid} unit="mm">{f1(c.Y)}</Row>
        <Row label="Paso entre taladros (horizontal / vertical)" color={C.mid} unit="mm">{f1(c.pasoX) + ' / ' + f1(c.pasoY)}</Row>
        <Row label="Total de taladros M10 / tornillos M10 con arandela y casquillo" color={C.out} unit="uds">{String(2 * c.m + 2 * c.n)}</Row>
      </>}
      {amarilloSep('Los valores de C, D, X, Y, m y n no figuran en el dibujo 34A (la tabla 34A-1 solo lista materiales): se calculan con supuestos (ancho de pletina ' + SEP.ANCHO + ' mm, primer taladro a ' + SEP.BORDE + ' mm del extremo, paso ≈ ' + SEP.PASO + ' mm). Introduce C, D, m o n si los conoces.')}
      {mat([[1, '—', 'Separador de agua'], [2, '—', 'Chapa de acero AH-36, 10 mm de espesor'], [3, '—', 'Chapa de acero inoxidable AISI 316-L, 8 mm de espesor'], [4, '—', 'Casquillo aislante Korrex en nailon tipo II, n.º 879'], [5, '—', 'Arandela de plástico tipo Dubo, M10'], [6, '—', 'Tornillo de cabeza hexagonal de acero inoxidable M10×20']])}
      {notaJ('Notas: 1.– La dimensión B se dispone en dirección vertical. 2.– Materiales: tabla 34A-1. 3.– Para los detalles no mostrados del separador, ver la información del proveedor. 4.– A, B y R son dimensiones exteriores. 5.– Las pletinas son cuatro tramos independientes (C arriba y abajo, D a los lados), no un anillo continuo.')}
          <Fila3D id="sep" escena={escenaSeparador({ A: dat.A || 1000, B: dat.B || 800, R: dat.R || 100, C: dat.C, D: dat.D, m: dat.m, n: dat.n })} />
    </Hoja>
  );
}

// ======================= PENETRACIÓN ESTRUCTURAL: separación «d» entre pasos =======================
const useSh = (k: string) => { const [a, sa] = usePS('pe.a' + k, ''), [b, sb] = usePS('pe.b' + k, ''), [r, sr] = usePS('pe.r' + k, ''); return { a, sa, b, sb, r, sr }; };
export function PenetracionEstructural() {
  const [forma, setForma] = usePS<'circ' | 'rect'>('pe.forma', 'circ'), s1 = useSh('1'), s2 = useSh('2'), sN = useSh('N'), sS = useSh('S'), rect = forma === 'rect';
  const pasosA = () => { const v = par === '1PNR1PR' ? (rect ? num(sN.a) : num(dni)) : [rect ? num(s1.a) : num(d1), rect ? num(s2.a) : num(d2)].filter((x): x is number => x != null && x > 0).reduce<number | null>((m, x) => (m == null ? x : Math.max(m, x)), null); return v != null && v > 0 ? v : undefined; };
  const eqv = (c: string, sh: ReturnType<typeof useSh>) => (rect ? (num(sh.a) && num(sh.b) ? Math.max(num(sh.a)!, num(sh.b)!) : undefined) : num(c) ?? undefined);
  const shp = (sh: ReturnType<typeof useSh>) => (rect && num(sh.a) && num(sh.b) ? { a: num(sh.a)!, b: num(sh.b)!, r: num(sh.r) ?? 0 } : undefined);
  const [cfg, setCfg] = usePS<X.PeConfig>('pe.cfg', 'pasos');
  const [cl, setCl] = usePS<'1' | '2' | '3'>('pe.cl', '1'), [es, setEs] = usePS('pe.e', '10'), [par, setPar] = usePS<X.PePar>('pe.par', '2PNR');
  const [d1, setD1] = usePS('pe.d1', ''), [d2, setD2] = usePS('pe.d2', ''), [dni, setDni] = usePS('pe.dni', ''), [dp, setDp] = usePS('pe.dp', ''), [dd, setDd] = usePS('pe.dd', '');
  const clase = Number(cl) as X.PeClase, e = Number(es), D1 = eqv(d1, s1), D2 = eqv(d2, s2), DNI = eqv(dni, sN), D = eqv(dd, sS), dProy = num(dp);
  const Aps = pasosA();
  const r = X.penetracionEstructural({ clase, e, par, D1, D2, DNI, config: cfg, D, A: Aps }), f = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
  const pasos = cfg === 'pasos', mixto = par === '1PNR1PR';
  const dEsc = r ? (dProy != null && dProy > 0 ? dProy : r.dMin) : 0, Dn1 = mixto ? DNI : D1, Dn2 = mixto ? DNI : D2;
  const escena = pasos ? escenaPenEstructural({ e, D1: Dn1 || 200, D2: Dn2 || 200, d: r ? dEsc : 200, f1: mixto ? shp(sN) : shp(s1), f2: mixto ? shp(sN) : shp(s2) }) : escenaPenProximidad({ cfg, e, D: D || 200, d: r ? dEsc : 150, f: shp(sS) });
  const pasoFig = (c: string, sh: ReturnType<typeof useSh>, v?: number): X_PasoE => (rect ? { a: num(sh.a) ?? 0, b: num(sh.b) ?? 0, r: num(sh.r) ?? 0, circ: false, na: 'a', nb: 'b' } : { a: v ?? 0, b: v ?? 0, r: 0, circ: true, na: 'D', nb: 'D' });
  const pasosFig: X_PasoE[] = pasos ? (mixto ? [pasoFig('', sN, DNI), pasoFig('', sN, DNI)] : [pasoFig(d1, s1, D1), pasoFig(d2, s2, D2)]) : [pasoFig(dd, sS, D)];
  const dFig = r ? (dProy != null && dProy > 0 ? dProy : r.dMin) : dProy != null && dProy > 0 ? dProy : null;
  const dTxt = r ? (dProy != null && dProy > 0 ? `d = ${f(dProy)}` : `d ${r.estricta ? '>' : '≥'} ${f(r.dMin)}`) : 'd';
  const malD = !!r && dProy != null && dProy > 0 && !X.peCumple(r, dProy);
  const propD = (() => { if (!r) return null; let v = Math.ceil(r.dMin - 1e-9); for (let i = 0; i < 3 && !X.peCumple(r, v); i++) v++; return v; })();
  const [snapD, setSnapD] = React.useState<string | null>(null), [latD, setLatD] = React.useState(false);
  const adaptarD = () => {
    if (propD == null) return; setSnapD(dp);
    vuelaTag(document.querySelector('[data-azul="d"]')?.querySelector('rect') ?? null, document.querySelector('[data-testid="pe-dp"] input'), String(propD), () => {
      setDp(String(propD)); setLatD(true); const el = document.querySelector('[data-testid="pe-dp"] input'); el?.setAttribute('data-fe-lat', '1');
      window.setTimeout(() => { setLatD(false); el?.removeAttribute('data-fe-lat'); }, 20000);
    });
  };
  const restaurarD = () => { if (snapD == null) return; setDp(snapD); setSnapD(null); setLatD(false); document.querySelectorAll('[data-fe-lat]').forEach(el => el.removeAttribute('data-fe-lat')); };
  const dimRows = (nom: string, txt: string, c: string, setC: (v: string) => void, sh: ReturnType<typeof useSh>) => !rect
    ? <Row key={nom} label={`${nom} · diámetro ${txt}`} color={C.in} unit="mm">{inp(c, setC)}</Row>
    : <React.Fragment key={nom}>
      <Row label={`${nom} · a · lado ${txt} en el sentido de d`} color={C.in} unit="mm">{inp(sh.a, sh.sa)}</Row>
      <Row label={`${nom} · b · lado perpendicular a d`} color={C.in} unit="mm">{inp(sh.b, sh.sb)}</Row>
      <Row label={`${nom} · r · radio de las esquinas`} color={C.in} unit="mm">{inp(sh.r, sh.sr)}</Row>
      {eqv('', sh) != null && <Row label={`${nom} equivalente = máx(a, b)`} color={C.mid} unit="mm">{f(eqv('', sh)!)}</Row>}
      {num(sh.r) != null && num(sh.a) && num(sh.b) && num(sh.r)! > Math.min(num(sh.a)!, num(sh.b)!) / 2 + 1e-9 && amarilloSep(`${nom}: el radio r no puede superar la mitad del lado menor (${f(Math.min(num(sh.a)!, num(sh.b)!) / 2)} mm).`)}
    </React.Fragment>;
  return (
    <Hoja titulo="PENETRACIÓN ESTRUCTURAL: SEPARACIÓN MÍNIMA «d»">
      <FigEstr cfg={cfg} e={String(e)} pasos={pasosFig} d={dFig} dTxt={dTxt} proy={dProy != null && dProy > 0} mal={malD} prop={malD && propD != null ? `d = ${propD}` : null} latente={latD} hayRestaurar={snapD != null} onAdaptar={adaptarD} onRestaurar={restaurarD} />
      <Row label="Caso" color={C.in} unit=""><select data-testid="pe-cfg" value={cfg} onChange={x => setCfg(x.target.value as X.PeConfig)} style={selJ}><option value="pasos">Entre dos pasos</option><option value="soldadura">Paso junto a una soldadura de la plancha</option><option value="refuerzo">Paso junto a un refuerzo soldado</option><option value="union">Paso junto a una unión soldada a tope (atado de cuadernas)</option></select></Row>
      <Row label="Clase de la estructura" color={C.in} unit=""><select data-testid="pe-clase" value={cl} onChange={x => setCl(x.target.value as '1')} style={selJ}><option value="1">Clase 1</option><option value="2">Clase 2</option><option value="3">Clase 3</option></select></Row>
      <Row label="e · espesor de la plancha soporte sin reforzar" color={C.in} unit="mm"><select data-testid="pe-e" value={es} onChange={x => setEs(x.target.value)} style={selJ}>{X.PE_ESPESORES.map(v => <option key={v} value={v}>{String(v).replace('.', ',')}</option>)}</select></Row>
      {pasos && <Row label="Pasos entre los que se mide d" color={C.in} unit=""><select data-testid="pe-par" value={par} onChange={x => setPar(x.target.value as X.PePar)} style={selJ}><option value="2PNR">2 PNR (dos pasos no reforzados)</option><option value="2PR">2 PR (dos pasos reforzados)</option><option value="1PNR1PR">1 PNR y 1 PR</option></select></Row>}
      <Row label="Forma del paso (anillo de refuerzo)" color={C.in} unit=""><select data-testid="pe-forma" value={forma} onChange={x => setForma(x.target.value as 'circ')} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular con esquinas redondeadas</option></select></Row>
      {!pasos ? dimRows('D', 'del paso', dd, setDd, sS) : mixto ? dimRows('D_NI', 'de la fórmula de la lámina', dni, setDni, sN) : <>
        {dimRows('D1', 'del primer paso', d1, setD1, s1)}
        {dimRows('D2', 'del segundo paso', d2, setD2, s2)}
      </>}
      {r && <>
        <Row label={clase === 3 ? 'd por clase (clase 3)' : `d por clase y espesor (clase ${clase}, e = ${String(e).replace('.', ',')} mm)`} color={C.mid} unit="mm">{`≥ ${f(r.dClase)}`}</Row>
        <Row label="d mínima para todas las clases" color={C.mid} unit="mm">{`≥ ${f(r.dFija)}`}</Row>
        <Row label={!pasos ? 'd por diámetro = D / 2' : mixto ? 'd por diámetros = D_NI / 2' : 'd por diámetros = (D1 + D2) / 2'} color={C.mid} unit="mm">{`> ${f(r.dDiam)}`}</Row>
        {r.dA != null && <Row label="d = dp ≥ A (A = dimensión del paso en el sentido de d; la mayor de los dos)" color={C.mid} unit="mm">{`≥ ${f(r.dA)}`}</Row>}
        <Row label={`d mínima a adoptar (rige: ${r.rige === 'diámetros' ? 'la condición por diámetro' : r.rige === 'dp' ? 'dp ≥ A' : 'la condición por clase / 50 mm'})`} color={C.out} unit="mm" bold>{`${r.estricta ? '>' : '≥'} ${f(r.dMin)}`}</Row>
      </>}
      <Row label="d del proyecto (opcional, para comprobar)" color={C.in} unit="mm"><span data-testid="pe-dp" style={{ display: 'contents' }}>{inp(dp, setDp)}</span></Row>
      {r && dProy != null && dProy > 0 && <Row label="Comprobación de d" color={C.out} unit="" bold>{X.peCumple(r, dProy) ? 'Cumple' : `NO CUMPLE: d debe ser ${r.estricta ? 'mayor que' : 'al menos'} ${f(r.dMin)} mm`}</Row>}
      {lista([
        ['Clase 1.–', 'e ≤ 25 mm → d ≥ 50 mm · 25 < e ≤ 100 mm → d ≥ 2e · e > 100 mm → d ≥ 200 mm.'],
        ['Clase 2.–', 'e ≤ 25 mm → d ≥ 50 mm · 25 < e ≤ 50 mm → d ≥ 2e · e > 50 mm → d ≥ 100 mm.'],
        ['Clase 3.–', 'd ≥ 50 mm, y siempre, para todas las clases: d > D / 2.'],
        ['Entre dos pasos.–', 'Entre 2 PNR o 2 PR: d > (D1 + D2) / 2. Entre 1 PNR y 1 PR: d > D_NI / 2. Además, d se considera la dp de la norma de refuerzos primarios: d = dp ≥ A, con A la dimensión del paso en el sentido de d (criterio conservador: la mayor de los dos pasos).'],
        ['Configuraciones especiales.–', 'Las que no cumplan esta regla se justificarán mediante cálculo por el Método de los Elementos Finitos (MEF). «e» es el espesor de la plancha soporte sin reforzar.'],
        ['Siglas.–', 'PNR: paso no reforzado. PR: paso reforzado. d: distancia libre entre el borde exterior del paso y la soldadura, el refuerzo o el otro paso (ver figura).'],
      ])}
      {rect && amarilloSep('Paso rectangular con esquinas redondeadas: a es el lado en el sentido de d (el «D» de la figura) y b el perpendicular. Criterio conservador: en las fórmulas se usa D = máx(a, b); d se mide entre los bordes exteriores de los pasos.')}
      {amarilloSep('El desplegable de e llega a 25 mm, así que con él la condición por clase da siempre 50 mm (los tramos 2e y 100/200 mm solo se aplicarían con e > 25 mm). D_NI no se define en la lámina: se interpreta como el diámetro de la fórmula d > D_NI / 2 para un paso PNR junto a un PR. En los casos de soldadura, refuerzo y unión a tope se aplica d > D / 2 con D el diámetro del paso.')}
          <Fila3D id="penEstr" escena={escena} />
    </Hoja>
  );
}
