import { tr } from '../i18n';
// Árbol de apartados del módulo 6 (menú). Archivo ligero: el menú lo necesita sin cargar el módulo completo.
export type SubM6 = 'portada' | 'rejImp' | 'montaje3d' | 'soportes' | 'sopTipos' | 'sopReglas' | 'sondas' | 'sonda18h' | 'term18j' | 'sonda18r' | 'ductoRect' | 'weatherAir' | 'walA' | 'walBC' | 'weatherScreens' | 'wsAl' | 'wsAc' | 'wsRing' | 'aisClaseA' | 'ais1' | 'ais2' | 'ais3' | 'emcFiltro' | 'emc1' | 'emc2' | 'emc3' | 'penCF' | 'cfSel' | 'cfMA1' | 'cfMA2' | 'cfMA3' | 'cfCA1' | 'cfCA2' | 'cfCA3' | 'cfMB' | 'cfComp' | 'gpd' | 'drenPlenum' | 'sepAgua' | 'juntasFlex' | 'tapas' | 'jfCirc' | 'jfRect' | 'jfEstCirc' | 'jfEstRect' | 'jfMat' | 'jnFlex' | 'jnMacho' | 'jnHembra' | 'jnRect' | 'conjMontaje' | 'jnManguito' | 'jnBridaFab' | 'jnMetu' | 'jnMat' | 'tapaEstAcero' | 'tapaEstEstr' | 'tapaRapida' | 'inspRD21' | 'inspIRD' | 'inspIRRD' | 'inspMontaje' | 'seriesDN' | 'conjunto' | 'notasGen' | 'plenumMBB' | 'difPKA' | 'rejGS23' | 'montaje22d' | 'valvulas' | 'vmValvula' | 'vmCodo' | 'vmMat' | 'dampers' | 'dmpReg' | 'dmpEst' | 'dmpAnti' | 'dmpRegAis' | 'dmpEstAis' | 'dmpAntiAis' | 'dmpMontaje' | 'diafragma' | 'derivGen' | 'difusores' | 'difus234' | 'matNoCom' | 'koolair' | 'rejAVR' | 'rejSum' | 'rejExt' | 'terminales' | 'bellCirc' | 'bellRect' | 'termCirc' | 'termRect' | 'termIlknf' | 'termIlrnu' | 'termEsnu' | 'acoplamientos' | 'mallas' | 'mallaCirc' | 'mallaRect' | 'cSold45' | 'cSold90' | 'espiroAis' | 'espiroAc' | 'estanco' | 'tapones' | 'taponM' | 'taponH' | 'acopMacho' | 'acopHembra' | 'acoplamiento' | 'bridas' | 'codos' | 'cRect' | 'cGajos' | 'cDoble' | 'ce0' | 'ce1' | 'ce2' | 'ce3' | 'ce4' | 'ce5' | 'conductos' | 'espirotubo' | 'derivCon' | 'derivaciones' | 'deriv45' | 'deriv90' | 'deriv90a' | 'cAis15' | 'cAis30' | 'cAis45' | 'cAis60' | 'cAis90' | 'juntas' | 'pasamuros' | 'penetraciones' | 'pCod' | 'pT1' | 'pT2' | 'pT3' | 'pT45' | 'pTub' | 'pSpool' | 'reducciones' | 'redHH' | 'reduccionesP' | 'transiciones' | 'transCirc' | 'transCircRect' | 'transRect' | 'brCirc1' | 'brCirc2' | 'brCirc4' | 'brRect1' | 'brRect2' | 'brRect3' | 'brRect4' | 'brRect6' | 'busquedaDN' | 'montajeLinea' | 'corteTramos';
/** Apartados del módulo 6 (por orden alfabético; los hijos van dentro de su apartado). */
const ARBOL: { sub: SubM6; titulo: string; hijos?: { sub: SubM6; titulo: string }[] }[] = [
  { sub: 'acoplamientos', titulo: 'Acoplamientos', hijos: [{ sub: 'acoplamiento', titulo: 'Acoplamiento para espirotubo' }, { sub: 'acopHembra', titulo: 'Acoplamiento hembra con aislamiento' }, { sub: 'acopMacho', titulo: 'Acoplamiento macho aislado' }] }, { sub: 'bridas', titulo: 'Bridas para ductos', hijos: [
    { sub: 'brCirc1', titulo: 'Brida circular tipo 1 para ducto no estanco' }, { sub: 'brCirc2', titulo: 'Brida circular tipo 2 para ducto estanco-estanco' }, { sub: 'brCirc4', titulo: 'Brida circular tipo 4 para mallas y espirotubo' },
    { sub: 'brRect1', titulo: 'Brida rectangular tipo 1 para unión ducto no estanco-ducto estanco' }, { sub: 'brRect2', titulo: 'Brida rectangular tipo 2 para ducto estanco-estanco' }, { sub: 'brRect3', titulo: 'Brida rectangular tipo 3 con radio de curvatura interior para ducto estanco-estanco' },
    { sub: 'brRect4', titulo: 'Brida rectangular tipo 4 para mallas' }, { sub: 'brRect6', titulo: 'Brida rectangular tipo 6 para montaje en mallas y penetraciones' }] },
  { sub: 'codos', titulo: 'Codos', hijos: [
    { sub: 'cAis15', titulo: 'Codo aislado de 15°' }, { sub: 'cAis30', titulo: 'Codo aislado de 30°' }, { sub: 'cAis45', titulo: 'Codo aislado de 45°' }, { sub: 'cAis60', titulo: 'Codo aislado de 60°' }, { sub: 'cAis90', titulo: 'Codo aislado de 90°' }, { sub: 'cGajos', titulo: 'Codo circular por segmentos (gajos)' }, { sub: 'ce0', titulo: 'Codo de 15° para espirotubo (4D-1)' }, { sub: 'ce1', titulo: 'Codo de 30° para espirotubo (4D-2)' }, { sub: 'ce2', titulo: 'Codo de 45° para espirotubo (4D-3)' }, { sub: 'cSold45', titulo: 'Codo de 45° de radio corto soldable' },
    { sub: 'ce3', titulo: 'Codo de 60° para espirotubo (4D-4)' }, { sub: 'ce4', titulo: 'Codo de 90° de radio corto para espirotubo (4D-5)' }, { sub: 'cSold90', titulo: 'Codo de 90° de radio corto soldable' }, { sub: 'ce5', titulo: 'Codo de 90° de radio largo para espirotubo (4D-6)' },
    { sub: 'cDoble', titulo: 'Codo reducción de dos radios (doble radio)' }, { sub: 'cRect', titulo: 'Codos rectangulares' }] },
  { sub: 'conductos', titulo: 'Conductos', hijos: [{ sub: 'espirotubo', titulo: 'Conducto espirotubo' }, { sub: 'espiroAis', titulo: 'Conducto espirotubo aislado' }, { sub: 'espiroAc', titulo: 'Conducto espirotubo con aislamiento acústico' }, { sub: 'estanco', titulo: 'Conducto estanco al agua' }, { sub: 'ductoRect', titulo: 'Conducto rectangular (1A-1)' }] },
  { sub: 'conjunto', titulo: 'Conjunto de componentes (suma de masas)' },
  { sub: 'dampers', titulo: 'Dampers', hijos: [{ sub: 'dmpReg', titulo: 'Damper regulador de caudal' }, { sub: 'dmpEst', titulo: 'Damper estanco' }, { sub: 'dmpAnti', titulo: 'Damper antirretorno' }, { sub: 'dmpRegAis', titulo: 'Damper regulador de caudal aislado' }, { sub: 'diafragma', titulo: 'Diafragma regulador de caudal' }, { sub: 'dmpEstAis', titulo: 'Damper estanco aislado' }, { sub: 'dmpAntiAis', titulo: 'Damper antirretorno aislado' }, { sub: 'dmpMontaje', titulo: 'Recomendaciones de montaje de dampers (hoja 20L)' }] },
  { sub: 'derivaciones', titulo: 'Derivaciones', hijos: [{ sub: 'deriv45', titulo: 'Derivaciones a 45° para espirotubo' }, { sub: 'derivCon', titulo: 'Derivación cónica' }, { sub: 'deriv90a', titulo: 'Derivaciones comerciales de 90° para ductos circulares aislados' }, { sub: 'deriv90', titulo: 'Derivaciones comerciales de 90° para ductos circulares sin aislar' }, { sub: 'derivGen', titulo: 'Derivaciones sobre conducto (rectangular y circular)' }] },
  { sub: 'difusores', titulo: 'Difusores y rejillas', hijos: [{ sub: 'difus234', titulo: 'Difusor de 2, 3 y 4 salidas (no comercial)' }, { sub: 'difPKA', titulo: 'Difusor PKA (22B)' }, { sub: 'plenumMBB', titulo: 'Plenum MBB para difusor PKA (22A)' }, { sub: 'rejGS23', titulo: 'Rejilla de retorno GS23-V (22C)' }, { sub: 'rejImp', titulo: 'Rejillas de impulsión' }, { sub: 'montaje22d', titulo: 'Montaje de plenums, difusores y rejillas (22D)' }] },
  { sub: 'juntas', titulo: 'Juntas', hijos: [
    { sub: 'jnFlex', titulo: 'Junta circular con espirotubo flexible y abrazadera (2A-2)' }, { sub: 'jnMacho', titulo: 'Junta circular macho / male socket (2A-1)' }, { sub: 'jnHembra', titulo: 'Junta circular hembra / female socket sobre pieza (2A-4)' },
    { sub: 'jnRect', titulo: 'Junta rectangular no acústica (2F-1 a 2F-3)' }, { sub: 'jnManguito', titulo: 'Junta con manguito (2E-2)' }, { sub: 'jnBridaFab', titulo: 'Unión bridada con conducto fabricado (2A-3)' }, { sub: 'jnMetu', titulo: 'Unión con brida METU M2 / M3 (2F-4)' }, { sub: 'jnMat', titulo: 'Materiales y valores (2D-1 a 2D-5)' }] }, { sub: 'juntasFlex', titulo: 'Juntas flexibles', hijos: [{ sub: 'jfCirc', titulo: 'Junta flexible circular no estanca (13A)' }, { sub: 'jfRect', titulo: 'Junta flexible rectangular no estanca (13B)' }, { sub: 'jfEstCirc', titulo: 'Junta flexible circular estanca (13C)' }, { sub: 'jfEstRect', titulo: 'Junta flexible rectangular estanca (13D)' }, { sub: 'jfMat', titulo: 'Materiales y valores (13E)' }] }, { sub: 'pasamuros', titulo: 'Juntas pasamuros' }, { sub: 'mallas', titulo: 'Mallas metálicas', hijos: [{ sub: 'mallaCirc', titulo: 'Malla metálica circular no comercial' }, { sub: 'mallaRect', titulo: 'Malla metálica rectangular no comercial' }] },
  { sub: 'notasGen', titulo: 'Notas generales (41A, 41B)' },
  { sub: 'penetraciones', titulo: 'Penetraciones', hijos: [
    { sub: 'pCod', titulo: 'Codos de acero para compensaciones' }, { sub: 'pT1', titulo: 'Penetraciones tipo 1' }, { sub: 'pT2', titulo: 'Penetraciones tipo 2' },
    { sub: 'pT3', titulo: 'Penetraciones tipo 3' }, { sub: 'pT45', titulo: 'Penetraciones tipo 4 y 5' }, { sub: 'pTub', titulo: 'Tubo de acero para compensaciones' }, { sub: 'pSpool', titulo: 'Spool de compensación completo (tipo 2 + tubo + codo + brida)' }] },
  { sub: 'reduccionesP', titulo: 'Reducciones', hijos: [{ sub: 'redHH', titulo: 'Reducciones hembra-hembra aisladas' }, { sub: 'reducciones', titulo: 'Reducciones para ducto circular no estanco' }] },
  { sub: 'seriesDN', titulo: 'Series de diámetros por componente' },
  { sub: 'tapas', titulo: 'Tapas de acceso e inspección', hijos: [{ sub: 'tapaEstAcero', titulo: 'Tapas estancas para conductos de acero (14A)' }, { sub: 'tapaEstEstr', titulo: 'Tapas estancas para conductos estructurales y plenums (14B)' }, { sub: 'tapaRapida', titulo: 'Tapas de acceso rápido no estancas (14D, 14E)' }, { sub: 'inspRD21', titulo: 'Tapa de inspección RD 21 con SKK (27A)' }, { sub: 'inspIRD', titulo: 'Tapa de inspección aislada IRD 21-2 (27B)' }, { sub: 'inspIRRD', titulo: 'Tapa de inspección aislada IRRD-3PL circular (27C)' }, { sub: 'inspMontaje', titulo: 'Montaje de tapas de inspección (14J, 14K)' }] },
  { sub: 'soportes', titulo: 'Soportes de conductos', hijos: [{ sub: 'sopTipos', titulo: 'Tipos, fijación y materiales (17U–17X)' }, { sub: 'sopReglas', titulo: 'Reglas de instalación y ángulos (17Y, 17Z)' }] },
  { sub: 'sondas', titulo: 'Sondas y termostatos', hijos: [{ sub: 'sonda18h', titulo: 'Sonda de temperatura ETF-1199 (18H)' }, { sub: 'term18j', titulo: 'Termostato de la batería VLS (18J)' }, { sub: 'sonda18r', titulo: 'Soporte de sonda PT-100 (18R)' }] },
  { sub: 'weatherAir', titulo: 'Weather air lift (tomas de aire a la intemperie)', hijos: [{ sub: 'walA', titulo: 'Tipo A (19A, 19C)' }, { sub: 'walBC', titulo: 'Tipos B y C (19B, 19C)' }] },
  { sub: 'weatherScreens', titulo: 'Weather screens (celosías con marco, hojas 11A–11I)', hijos: [{ sub: 'wsAl', titulo: 'Con marco de aluminio (11A–11D)' }, { sub: 'wsAc', titulo: 'Con marco de acero S 235 JR (11E–11H)' }, { sub: 'wsRing', titulo: 'Anillo de refuerzo para celosías comerciales (11I)' }] },
  { sub: 'aisClaseA', titulo: 'Aislamiento contra incendios clase A', hijos: [{ sub: 'ais1', titulo: 'Conductos: materiales y fijación (23A)' }, { sub: 'ais2', titulo: 'Conductos estructurales y plenums (23B)' }, { sub: 'ais3', titulo: 'Tapas, uniones y bridas (23C)' }] },
  { sub: 'emcFiltro', titulo: 'Filtro EMC', hijos: [{ sub: 'emc1', titulo: 'Filtro y valores (28A)' }, { sub: 'emc2', titulo: 'Detalles de montaje (28B)' }, { sub: 'emc3', titulo: 'Detalles y notas (28C)' }] },
  { sub: 'penCF', titulo: 'Penetraciones cortafuegos', hijos: [{ sub: 'cfSel', titulo: 'Selección de detalle y espesores (29J)' }, { sub: 'cfMA1', titulo: 'Mamparo A ≤ 0,02 m² (29A)' }, { sub: 'cfMA2', titulo: 'Mamparo A 0,02–0,075 m² (29B)' }, { sub: 'cfMA3', titulo: 'Mamparo A > 0,075 m² (29C)' }, { sub: 'cfCA1', titulo: 'Cubierta A ≤ 0,02 m² (29D)' }, { sub: 'cfCA2', titulo: 'Cubierta A 0,02–0,075 m² (29E)' }, { sub: 'cfCA3', titulo: 'Cubierta A > 0,075 m² (29F)' }, { sub: 'cfMB', titulo: 'División B > 0,02 m² (29G)' }, { sub: 'cfComp', titulo: 'Aislamiento con compuerta cortafuegos (29K)' }] },
  { sub: 'gpd', titulo: 'Válvulas de extracción GPD' },
  { sub: 'busquedaDN', titulo: 'Componentes por ØDN y tipo de ducto' },
  { sub: 'montajeLinea', titulo: 'Montaje de una línea completa' },
  { sub: 'corteTramos', titulo: 'Corte de tramos con bridas y juntas' },
  { sub: 'drenPlenum', titulo: 'Drenaje de plenums estructurales' },
  { sub: 'sepAgua', titulo: 'Marco para separadores de agua' },
  { sub: 'tapones', titulo: 'Tapones', hijos: [{ sub: 'taponH', titulo: 'Tapón hembra aislado' }, { sub: 'taponM', titulo: 'Tapón macho aislado' }] },
  { sub: 'terminales', titulo: 'Terminales', hijos: [{ sub: 'matNoCom', titulo: 'Materiales y montaje de terminales no comerciales' }, { sub: 'koolair', titulo: 'Rejilla de extracción Koolair 21SVC (conducto circular)' }, { sub: 'rejAVR', titulo: 'Rejilla de extracción AVR (GSV)' }, { sub: 'bellCirc', titulo: 'Terminal bellmouth circular' }, { sub: 'bellRect', titulo: 'Terminal bellmouth rectangular' }, { sub: 'termCirc', titulo: 'Terminal circular tipo JA' }, { sub: 'rejExt', titulo: 'Terminal de extracción con rejilla (no comercial)' }, { sub: 'termIlrnu', titulo: 'Terminal de extracción ILRNU (comercial)' }, { sub: 'rejSum', titulo: 'Terminal con caja rectangular y rejilla de suministro (no comercial)' }, { sub: 'termEsnu', titulo: 'Terminal de suministro ESNU (comercial)' }, { sub: 'termIlknf', titulo: 'Terminal de suministro ILKNF 100 (comercial)' }, { sub: 'termRect', titulo: 'Terminal rectangular tipo JA' }] },
  { sub: 'transiciones', titulo: 'Transiciones', hijos: [{ sub: 'transCirc', titulo: 'Transición circular' }, { sub: 'transCircRect', titulo: 'Transición circular-rectangular' }, { sub: 'transRect', titulo: 'Transición rectangular' }] },
  { sub: 'valvulas', titulo: 'Válvulas de mariposa', hijos: [{ sub: 'vmValvula', titulo: 'Válvula de mariposa: montaje y valores (24A, 24B)' }, { sub: 'vmCodo', titulo: 'Válvula con codo soldado (24A-2, 24C)' }, { sub: 'vmMat', titulo: 'Materiales de válvulas de mariposa (24C, 24D)' }] },
  { sub: 'conjMontaje', titulo: 'Conjunto de montaje: penetración estanca + brida + junta + contrabrida' },
  { sub: 'montaje3d', titulo: 'Montaje 3D de fichas' },
];
const _col = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
ARBOL.forEach(x => x.hijos?.sort((a, b) => _col.compare(a.titulo, b.titulo)));
export const SECCIONES: { sub: SubM6; titulo: string; num: string; nivel: number; conHijos: boolean; padre?: string }[] = ARBOL.flatMap((x, i) => [
  { sub: x.sub, titulo: x.titulo, num: `6.${i + 1}`, nivel: 0, conHijos: !!x.hijos },
  ...(x.hijos ?? []).map((h, j) => ({ sub: h.sub, titulo: h.titulo, num: `6.${i + 1}.${j + 1}`, nivel: 1, conHijos: false, padre: `6.${i + 1}` })),
]);

/** Palabras clave extra para el buscador del menú (además del número y el título). */
const CLAVES: Partial<Record<SubM6, string>> = {
  jnFlex: 'junta circular no acustica espirotubo flexible abrazadera clamp 2A-2 tabla 2D-3 2D-5',
  jnMacho: 'junta circular male socket macho 2A-1 solape 50 remache rivet sellador cinta',
  jnHembra: 'junta circular female socket hembra pieza fitting codo 2A-4 insercion tabla 4G-2 remache',
  jnRect: 'junta rectangular no acustica bridada acoplamiento soldada 2F-1 2F-2 2F-3 coupling',
  jnBridaFab: 'unión bridada brida conducto fabricado transformación circular 2A-3 sellador cinta',
  conjMontaje: 'conjunto montaje penetración estanca brida junta contrabrida ducto rectangular 6F-2 2F-1 3D-1 inv3d',
  jnManguito: 'junta manguito bushed joint 2E-2 circular rectangular remache',
  jnMetu: 'union brida metu m2 m3 2F-4 2G-1 perfil juntas intermedias',
  jnMat: 'materiales valores tabla 2D-1 2D-2 2D-3 2D-4 2D-5 remaches rivets abrazaderas clamps flexible 40 mm',
  dmpReg: 'pra 20f regulador caudal', dmpEst: 'pra 20g estanco tight', dmpAnti: 'pra 20h antirretorno', dmpRegAis: 'pra 20i', dmpEstAis: 'pra 20j', dmpAntiAis: 'pra 20k', dmpMontaje: '20l', diafragma: '20b orificio',
  plenumMBB: '22a mbb', difPKA: '22b pka', rejGS23: '22c gs23 retorno', rejImp: 'koolair serie 20.1 impulsion rejilla simple doble deflexion 20-dh 21-dv svc dvc compuerta 29-o rfs-05 marco mm', montaje22d: '22d', vmValvula: '24a 24b butterfly', vmCodo: '24a 24c', vmMat: '24c 24d perno tuerca',
  seriesDN: 'dn diametros nominales serie tabla resumen',
  conjunto: 'masa peso total suma lista',
  busquedaDN: 'busqueda inversa componentes por diametro dn tipo ducto cobertura matriz compatibilidad',
  corteTramos: 'corte tramos despiece longitud maxima 1500 masa 80 kg bridas juntas union',
  montaje3d: 'montaje 3d fichas alinear ejes unir piezas cara a cara ensamblaje visor',
  montajeLinea: 'montaje linea completa secuencia validar uniones masa ensamblaje',
  pSpool: 'spool compensacion conjunto tubo codo brida penetracion',
  notasGen: '41a 41b generales', bridas: '6a 7a flange', pasamuros: 'pasamuro', espirotubo: 'spiro nwt', koolair: '21svc', rejAVR: 'avr gsv extraccion grid',
};
const quita = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Convierte una palabra con comodines de Windows (* = cualquier texto, ? = un carácter) en una expresión regular que busca «contiene». */
const aRegex = (p: string) => new RegExp(p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.'));
/** Apartados cuyo número, título o claves contienen todas las palabras escritas (admite * y ? como en Windows). */
export function buscarSecciones(q: string) {
  const w = quita(q).split(/\s+/).filter(p => p.replace(/\*/g, '') !== '').map(aRegex); if (!w.length) return [];
  return SECCIONES.filter(x => { const t = quita(`${x.num} ${x.titulo} ${tr(x.titulo)} ${CLAVES[x.sub] ?? ''}`); return w.every(r => r.test(t)); });
}
