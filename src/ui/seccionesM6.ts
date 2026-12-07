import { tr } from '../i18n';
// Árbol de apartados del módulo 6 (menú). Archivo ligero: el menú lo necesita sin cargar el módulo completo.
export type SubM6 = 'portada' | 'seriesDN' | 'conjunto' | 'notasGen' | 'plenumMBB' | 'difPKA' | 'rejGS23' | 'montaje22d' | 'valvulas' | 'vmValvula' | 'vmCodo' | 'vmMat' | 'dampers' | 'dmpReg' | 'dmpEst' | 'dmpAnti' | 'dmpRegAis' | 'dmpEstAis' | 'dmpAntiAis' | 'dmpMontaje' | 'diafragma' | 'derivGen' | 'difusores' | 'difus234' | 'matNoCom' | 'koolair' | 'rejAVR' | 'rejSum' | 'rejExt' | 'terminales' | 'bellCirc' | 'bellRect' | 'termCirc' | 'termRect' | 'termIlknf' | 'termIlrnu' | 'termEsnu' | 'acoplamientos' | 'mallas' | 'mallaCirc' | 'mallaRect' | 'cSold45' | 'cSold90' | 'espiroAis' | 'espiroAc' | 'estanco' | 'tapones' | 'taponM' | 'taponH' | 'acopMacho' | 'acopHembra' | 'acoplamiento' | 'bridas' | 'codos' | 'cRect' | 'cGajos' | 'cDoble' | 'ce0' | 'ce1' | 'ce2' | 'ce3' | 'ce4' | 'ce5' | 'conductos' | 'espirotubo' | 'derivCon' | 'derivaciones' | 'deriv45' | 'deriv90' | 'deriv90a' | 'cAis15' | 'cAis30' | 'cAis45' | 'cAis60' | 'cAis90' | 'juntas' | 'pasamuros' | 'penetraciones' | 'pCod' | 'pT1' | 'pT2' | 'pT3' | 'pT45' | 'pTub' | 'reducciones' | 'redHH' | 'reduccionesP' | 'transiciones' | 'transCirc' | 'transCircRect' | 'transRect';
/** Apartados del módulo 6 (por orden alfabético; los hijos van dentro de su apartado). */
const ARBOL: { sub: SubM6; titulo: string; hijos?: { sub: SubM6; titulo: string }[] }[] = [
  { sub: 'acoplamientos', titulo: 'Acoplamientos', hijos: [{ sub: 'acoplamiento', titulo: 'Acoplamiento para espirotubo' }, { sub: 'acopHembra', titulo: 'Acoplamiento hembra con aislamiento' }, { sub: 'acopMacho', titulo: 'Acoplamiento macho aislado' }] }, { sub: 'bridas', titulo: 'Bridas para ductos' },
  { sub: 'codos', titulo: 'Codos', hijos: [
    { sub: 'cAis15', titulo: 'Codo aislado de 15°' }, { sub: 'cAis30', titulo: 'Codo aislado de 30°' }, { sub: 'cAis45', titulo: 'Codo aislado de 45°' }, { sub: 'cAis60', titulo: 'Codo aislado de 60°' }, { sub: 'cAis90', titulo: 'Codo aislado de 90°' }, { sub: 'cGajos', titulo: 'Codo circular por segmentos (gajos)' }, { sub: 'ce0', titulo: 'Codo de 15° para espirotubo (4D-1)' }, { sub: 'ce1', titulo: 'Codo de 30° para espirotubo (4D-2)' }, { sub: 'ce2', titulo: 'Codo de 45° para espirotubo (4D-3)' }, { sub: 'cSold45', titulo: 'Codo de 45° de radio corto soldable' },
    { sub: 'ce3', titulo: 'Codo de 60° para espirotubo (4D-4)' }, { sub: 'ce4', titulo: 'Codo de 90° de radio corto para espirotubo (4D-5)' }, { sub: 'cSold90', titulo: 'Codo de 90° de radio corto soldable' }, { sub: 'ce5', titulo: 'Codo de 90° de radio largo para espirotubo (4D-6)' },
    { sub: 'cDoble', titulo: 'Codo reducción de dos radios (doble radio)' }, { sub: 'cRect', titulo: 'Codos rectangulares' }] },
  { sub: 'conductos', titulo: 'Conductos', hijos: [{ sub: 'espirotubo', titulo: 'Conducto espirotubo' }, { sub: 'espiroAis', titulo: 'Conducto espirotubo aislado' }, { sub: 'espiroAc', titulo: 'Conducto espirotubo con aislamiento acústico' }, { sub: 'estanco', titulo: 'Conducto estanco al agua' }] },
  { sub: 'conjunto', titulo: 'Conjunto de componentes (suma de masas)' },
  { sub: 'dampers', titulo: 'Dampers', hijos: [{ sub: 'dmpReg', titulo: 'Damper regulador de caudal' }, { sub: 'dmpEst', titulo: 'Damper estanco' }, { sub: 'dmpAnti', titulo: 'Damper antirretorno' }, { sub: 'dmpRegAis', titulo: 'Damper regulador de caudal aislado' }, { sub: 'diafragma', titulo: 'Diafragma regulador de caudal' }, { sub: 'dmpEstAis', titulo: 'Damper estanco aislado' }, { sub: 'dmpAntiAis', titulo: 'Damper antirretorno aislado' }, { sub: 'dmpMontaje', titulo: 'Recomendaciones de montaje de dampers (hoja 20L)' }] },
  { sub: 'derivaciones', titulo: 'Derivaciones', hijos: [{ sub: 'deriv45', titulo: 'Derivaciones a 45° para espirotubo' }, { sub: 'derivCon', titulo: 'Derivación cónica' }, { sub: 'deriv90a', titulo: 'Derivaciones comerciales de 90° para ductos circulares aislados' }, { sub: 'deriv90', titulo: 'Derivaciones comerciales de 90° para ductos circulares sin aislar' }, { sub: 'derivGen', titulo: 'Derivaciones sobre conducto (rectangular y circular)' }] },
  { sub: 'difusores', titulo: 'Difusores', hijos: [{ sub: 'difus234', titulo: 'Difusor de 2, 3 y 4 salidas (no comercial)' }, { sub: 'difPKA', titulo: 'Difusor PKA (22B)' }, { sub: 'plenumMBB', titulo: 'Plenum MBB para difusor PKA (22A)' }, { sub: 'rejGS23', titulo: 'Rejilla de retorno GS23-V (22C)' }, { sub: 'montaje22d', titulo: 'Montaje de plenums, difusores y rejillas (22D)' }] },
  { sub: 'juntas', titulo: 'Juntas' }, { sub: 'pasamuros', titulo: 'Juntas pasamuros' }, { sub: 'mallas', titulo: 'Mallas metálicas', hijos: [{ sub: 'mallaCirc', titulo: 'Malla metálica circular no comercial' }, { sub: 'mallaRect', titulo: 'Malla metálica rectangular no comercial' }] },
  { sub: 'notasGen', titulo: 'Notas generales (41A, 41B)' },
  { sub: 'penetraciones', titulo: 'Penetraciones', hijos: [
    { sub: 'pCod', titulo: 'Codos de acero para compensaciones' }, { sub: 'pT1', titulo: 'Penetraciones tipo 1' }, { sub: 'pT2', titulo: 'Penetraciones tipo 2' },
    { sub: 'pT3', titulo: 'Penetraciones tipo 3' }, { sub: 'pT45', titulo: 'Penetraciones tipo 4 y 5' }, { sub: 'pTub', titulo: 'Tubo de acero para compensaciones' }] },
  { sub: 'reduccionesP', titulo: 'Reducciones', hijos: [{ sub: 'redHH', titulo: 'Reducciones hembra-hembra aisladas' }, { sub: 'reducciones', titulo: 'Reducciones para ducto circular no estanco' }] },
  { sub: 'seriesDN', titulo: 'Series de diámetros por componente' },
  { sub: 'tapones', titulo: 'Tapones', hijos: [{ sub: 'taponH', titulo: 'Tapón hembra aislado' }, { sub: 'taponM', titulo: 'Tapón macho aislado' }] },
  { sub: 'terminales', titulo: 'Terminales', hijos: [{ sub: 'matNoCom', titulo: 'Materiales y montaje de terminales no comerciales' }, { sub: 'koolair', titulo: 'Rejilla de extracción Koolair 21SVC (conducto circular)' }, { sub: 'rejAVR', titulo: 'Rejilla de extracción AVR (GSV)' }, { sub: 'bellCirc', titulo: 'Terminal bellmouth circular' }, { sub: 'bellRect', titulo: 'Terminal bellmouth rectangular' }, { sub: 'termCirc', titulo: 'Terminal circular tipo JA' }, { sub: 'rejExt', titulo: 'Terminal de extracción con rejilla (no comercial)' }, { sub: 'termIlrnu', titulo: 'Terminal de extracción ILRNU (comercial)' }, { sub: 'rejSum', titulo: 'Terminal de suministro con rejilla (no comercial)' }, { sub: 'termEsnu', titulo: 'Terminal de suministro ESNU (comercial)' }, { sub: 'termIlknf', titulo: 'Terminal de suministro ILKNF 100 (comercial)' }, { sub: 'termRect', titulo: 'Terminal rectangular tipo JA' }] },
  { sub: 'transiciones', titulo: 'Transiciones', hijos: [{ sub: 'transCirc', titulo: 'Transición circular' }, { sub: 'transCircRect', titulo: 'Transición circular-rectangular' }, { sub: 'transRect', titulo: 'Transición rectangular' }] },
  { sub: 'valvulas', titulo: 'Válvulas de mariposa', hijos: [{ sub: 'vmValvula', titulo: 'Válvula de mariposa: montaje y valores (24A, 24B)' }, { sub: 'vmCodo', titulo: 'Válvula con codo soldado (24A-2, 24C)' }, { sub: 'vmMat', titulo: 'Materiales de válvulas de mariposa (24C, 24D)' }] },
];
const _col = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
ARBOL.forEach(x => x.hijos?.sort((a, b) => _col.compare(a.titulo, b.titulo)));
export const SECCIONES: { sub: SubM6; titulo: string; num: string; nivel: number; conHijos: boolean; padre?: string }[] = ARBOL.flatMap((x, i) => [
  { sub: x.sub, titulo: x.titulo, num: `6.${i + 1}`, nivel: 0, conHijos: !!x.hijos },
  ...(x.hijos ?? []).map((h, j) => ({ sub: h.sub, titulo: h.titulo, num: `6.${i + 1}.${j + 1}`, nivel: 1, conHijos: false, padre: `6.${i + 1}` })),
]);

/** Palabras clave extra para el buscador del menú (además del número y el título). */
const CLAVES: Partial<Record<SubM6, string>> = {
  dmpReg: 'pra 20f regulador caudal', dmpEst: 'pra 20g estanco tight', dmpAnti: 'pra 20h antirretorno', dmpRegAis: 'pra 20i', dmpEstAis: 'pra 20j', dmpAntiAis: 'pra 20k', dmpMontaje: '20l', diafragma: '20b orificio',
  plenumMBB: '22a mbb', difPKA: '22b pka', rejGS23: '22c gs23 retorno', montaje22d: '22d', vmValvula: '24a 24b butterfly', vmCodo: '24a 24c', vmMat: '24c 24d perno tuerca',
  seriesDN: 'dn diametros nominales serie tabla resumen',
  conjunto: 'masa peso total suma lista',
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
