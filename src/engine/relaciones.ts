/** Relaciones «Se usa con» entre fichas del apartado 6 (sub ↔ subs). Se declaran por pares y se hacen simétricas. */
const PARES: [string, string[]][] = [
  ['brCirc1', ['jnFlex', 'jfCirc', 'dmpReg', 'vmValvula', 'pT1', 'acoplamiento']], ['brCirc2', ['jfEstCirc', 'dmpEst', 'estanco', 'pT2']], ['brCirc4', ['jnFlex', 'pT3', 'dmpReg']],
  ['brRect1', ['jnRect', 'jfRect', 'cRect', 'dmpReg']], ['brRect2', ['jfEstRect', 'jnRect', 'dmpEst']], ['brRect3', ['pT2', 'jnRect', 'cRect']], ['brRect4', ['mallaRect', 'pT45']], ['brRect6', ['mallaRect', 'pT45', 'pT3']],
  ['pCod', ['pT1', 'pT2', 'codos', 'ce0']], ['pT1', ['brCirc1', 'pTub']], ['pT2', ['brCirc2', 'brRect3']], ['pSpool', ['pTub', 'pCod', 'brCirc1']], ['pTub', ['mallaCirc']],
  ['sopTipos', ['sopReglas', 'corteTramos']], ['sopReglas', ['corteTramos', 'montajeLinea']],
  ['corteTramos', ['montajeLinea', 'conjMontaje']], ['montajeLinea', ['conjMontaje', 'montaje3d', 'busquedaDN']],
  ['acoplamiento', ['acopHembra', 'acopMacho', 'tapones', 'espirotubo']], ['acopHembra', ['acopMacho', 'espiroAis']], ['acopMacho', ['espiroAis', 'taponM']], ['taponH', ['acopHembra']], ['taponM', ['acopMacho']],
  ['redHH', ['espiroAis', 'acopHembra']], ['reducciones', ['transCirc', 'transRect', 'espirotubo']], ['transCircRect', ['cRect', 'jnRect']],
  ['dmpReg', ['dmpMontaje', 'jfCirc']], ['dmpEst', ['dmpMontaje', 'jfEstCirc']], ['dmpAnti', ['dmpMontaje']], ['dmpRegAis', ['dmpMontaje', 'espiroAis']], ['dmpEstAis', ['dmpMontaje']], ['dmpAntiAis', ['dmpMontaje']],
  ['tapaEstAcero', ['estanco', 'inspMontaje']], ['inspIRD', ['inspMontaje', 'espiroAis']], ['inspIRRD', ['inspMontaje']], ['tapaRapida', ['inspMontaje']],
  ['difus234', ['plenumMBB', 'montaje22d']], ['difPKA', ['plenumMBB']], ['rejGS23', ['plenumMBB', 'montaje22d']],
  ['penEstr', ['pT1', 'pT2', 'pT3', 'pT45', 'penCF']],
  ['emcFiltro', ['penCF', 'brCirc1', 'espirotubo']], ['penCF', ['pT1', 'pT2', 'pT3', 'conjMontaje', 'brRect6']], ['gpd', ['brCirc1', 'dmpReg', 'vmValvula']],
  ['jfCirc', ['jnFlex', 'espirotubo']], ['jfRect', ['jnRect', 'cRect']], ['vmValvula', ['vmCodo', 'vmMat']],
];
const M = new Map<string, Set<string>>();
for (const [a, bs] of PARES) for (const b of bs) { if (!M.has(a)) M.set(a, new Set()); if (!M.has(b)) M.set(b, new Set()); M.get(a)!.add(b); M.get(b)!.add(a); }
export const subsRelacionados = (sub: string): string[] => [...(M.get(sub) ?? [])];
export const todasLasRelaciones = (): string[] => [...M.keys()];
