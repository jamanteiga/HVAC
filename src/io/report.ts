import { Project } from '../engine/types';
import { calcDuct, nivelesDuctos } from '../engine/ducts';
import { calcGrille } from '../engine/grilles';
import { calcLosses } from '../engine/losses';
import { normDatosImportantes } from '../engine/defaults';
import { incumplimientos } from '../engine/incumplimientos';
import { ESTADOS_LINEA } from '../engine/types';
import { cumplimiento, coherencia, REQUISITOS } from '../engine/cumplimiento';

export type SeccionId = 'datos' | 'resumen' | 'cumplres' | 'cumpl' | 'incumpl' | 'coherencia' | 'bloques' | 'conductos' | 'rejillas' | 'perdidas';
export interface Section { id: SeccionId; title: string; head: string[]; body: string[][] }
export const SECCIONES: { id: SeccionId; label: string }[] = [
  { id: 'datos', label: 'Datos importantes' }, { id: 'resumen', label: 'Resumen' }, { id: 'cumplres', label: 'Cumplimiento del pliego por requisito' }, { id: 'cumpl', label: 'Cumplimiento por línea' }, { id: 'incumpl', label: 'Informe de incumplimientos' }, { id: 'coherencia', label: 'Comprobaciones de coherencia' },
  { id: 'bloques', label: 'Conductos por bloque' }, { id: 'conductos', label: 'Listado de conductos' }, { id: 'rejillas', label: 'Rejillas exteriores' }, { id: 'perdidas', label: 'Pérdidas de carga' },
];
const f = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? '' : v.toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d }));
const yn = (b: boolean) => (b ? 'Sí' : '');

export function buildReport(p: Project, incluir?: SeccionId[]): { title: string; meta: [string, string][]; sections: Section[] } {
  const d = p.design;
  const dc = p.ducts.map(r => calcDuct(r, d));
  const gc = p.grilles.map(calcGrille);
  const ls = calcLosses(p.losses, d, p.accessories, p.materials);

  const pct = (n: number, t: number) => (t ? `${Math.round((n / t) * 100)} %` : '—');
  const n = p.ducts.length;
  const inc = incumplimientos(p);
  const mal = new Set(inc.filter(i => i.modulo === 'ductos' && i.gravedad === 'error').map(i => i.uid));
  const resumen: Section = { id: 'resumen', title: 'Resumen', head: ['Concepto', 'Valor'], body: [
    ['Líneas de conducto', String(n)],
    ['Líneas que cumplen (velocidad y ØDh)', `${n - mal.size} (${pct(n - mal.size, n)})`],
    ['Líneas que no cumplen', `${mal.size} (${pct(mal.size, n)})`],
    ['Velocidad calculada por encima de la teórica', String(dc.filter(c => c.state === 'high').length)],
    ['ØDh calculado inferior al del diagrama', String(dc.filter(c => c.dhOk === false).length)],
    ['Relación de aspecto superior a 3,5:1', String(inc.filter(i => i.tipo === 'aspecto').length)],
    ['Rejillas exteriores', String(p.grilles.length)],
    ['Rejillas con velocidad real > calculada', String(gc.filter(g => g.state === 'high').length)],
    ['Pérdida de carga máxima (Pa)', f(ls.max, 1)],
  ] };
  const incumpl: Section = { id: 'incumpl', title: 'Informe de incumplimientos', head: ['Gravedad', 'Módulo', 'Ref.', 'Nº línea / ID', 'Detalle'],
    body: inc.length ? [...inc].sort((a, b) => (a.gravedad === b.gravedad ? 0 : a.gravedad === 'error' ? -1 : 1)).map(i => [i.gravedad === 'error' ? 'Incumple' : 'Aviso', i.modulo === 'ductos' ? 'Conductos' : i.modulo === 'perdidas' ? 'Pérdidas' : 'Rejillas', i.ref, i.linea, i.mensaje]) : [['—', '', '', '', 'Sin incumplimientos ni avisos']] };
  const bloques = [...new Set(p.ducts.map(r => r.bloque || '(sin bloque)'))].sort();
  const porBloque: Section = { id: 'bloques', title: 'Conductos por bloque', head: ['Bloque', 'Líneas', 'Cumplen', 'No cumplen'],
    body: bloques.map(b => { const rs = p.ducts.filter(r => (r.bloque || '(sin bloque)') === b); const m = rs.filter(r => mal.has(r.uid)).length; return [b, String(rs.length), String(rs.length - m), String(m)]; }) };
  const niv = nivelesDuctos(p.ducts);
  const conductos: Section = { id: 'conductos', title: 'Listado de conductos', head: ['ID', 'Bloque', 'Sist.', 'Nivel', 'Ref.', 'Sale de', 'Nº línea', 'Tipo', 'ØDh diagrama (mm)', 'Q diagrama (m³/h)', 'V teór. (m/s)', 'Alto (mm)', 'Ancho (mm)', 'Ø (mm)', 'V calculada en ducto (m/s)', 'ØDh calculado (mm)'],
    body: p.ducts.map((r, i) => [String(r.id), r.bloque, f(r.sistema, 0), String(niv.get(r.uid) ?? 1), r.codigo ?? '', (r.continuaDe ? p.ducts.find(x => x.uid === r.continuaDe)?.codigo : r.padre ? p.ducts.find(x => x.uid === r.padre)?.codigo : '') ?? '', r.linea ?? '', r.forma ?? '', f(r.dhDiagrama, 1), f(r.eCaudal, 1), f(dc[i].velTeor), f(r.fAlto, 0), f(r.fAncho, 0), f(r.fDiam, 0), f(dc[i].velForan), f(dc[i].dEq, 1)]) };
  const rejillas: Section = { id: 'rejillas', title: 'Rejillas exteriores', head: ['NR', 'SWS', 'ID', 'Descripción', 'Q (m³/h)', 'MFR', 'V calc. (m/s)', 'Alto (mm)', 'Ancho (mm)', 'Ø (mm)', 'V real (m/s)', 'Tag Foran'],
    body: p.grilles.map((r, i) => [String(r.nr), String(r.sws), r.idRejilla, r.descripcion, f(r.caudal, 1), r.mfr, f(gc[i].velCalc), f(r.alto, 0), f(r.ancho, 0), f(gc[i].velReal), gc[i].tag]) };
  const perdidas: Section = { id: 'perdidas', title: 'Pérdidas de carga', head: ['Tramo', 'Padre', 'Accesorio', 'K', 'Q (m³/h)', 'V (m/s)', 'Dh (m)', 'f', 'ΔP (Pa)', 'ΔP total (Pa)', 'Ruido (dB)'],
    body: p.losses.map((r, i) => { const c = ls.rows[i]; return [c.idTramo, c.idPadre, r.accesorio, f(c.k, 2), f(r.caudal, 1), f(c.v), f(c.dh, 3), f(c.f, 4), f(c.dp, 1), f(c.dpTotal, 1), f(c.noise, 1)]; }) };

  const cu = cumplimiento(p), sim = { ok: 'Sí', no: 'NO', aviso: 'Aviso', na: '–' } as const;
  const cumplres: Section = { id: 'cumplres', title: 'Cumplimiento del pliego por requisito', head: ['Requisito', 'Norma / origen', 'Cumplen', 'No cumplen', 'Avisos', 'No aplica'],
    body: REQUISITOS.map(q => { const c = (e: string) => cu.filter(x => x.celdas[q.id].e === e).length; return [q.nombre, q.norma, String(c('ok')), String(c('no')), String(c('aviso')), String(c('na'))]; }) };
  const cumpl: Section = { id: 'cumpl', title: 'Cumplimiento por línea (Sí = cumple · NO = incumple · Aviso = revisar · – = no aplica)', head: ['Ref.', 'Nº línea', 'Bloque', 'Velocidad', 'ØDh', 'Aspecto', 'Espirotubo', 'Terminal', '5.4.0.1', 'Bifurc.', 'Datos', 'Resultado', 'Estado', 'Comentario'],
    body: cu.map(x => [x.ref, x.linea, x.bloque, ...['vel', 'dh', 'asp', 'esp', 'term', 'v5401', 'bif', 'datos'].map(k => sim[x.celdas[k].e]), x.global === 'no' ? 'INCUMPLE' : x.global === 'aviso' ? 'Revisar' : 'Cumple', ...(() => { const d = p.ducts.find(r => r.uid === x.uid); return [ESTADOS_LINEA.find(e => e[0] === (d?.estado ?? 'pendiente'))![1], d?.comentario ?? '']; })()]) };
  const coh = coherencia(p);
  const cohSec: Section = { id: 'coherencia', title: 'Comprobaciones de coherencia', head: ['Módulo', 'Ref.', 'Nº línea / ID', 'Detalle'],
    body: coh.length ? coh.map(i => [i.modulo === 'ductos' ? 'Conductos' : 'Rejillas', i.ref, i.linea, i.mensaje]) : [['', '', '', 'Sin avisos de coherencia']] };

  const datosImp: Section = { id: 'datos', title: 'Datos importantes', head: ['Descripción', 'Categoría', 'Fuente', 'Estado', 'Observaciones'],
    body: normDatosImportantes(d.datosImportantes).map(r => [r.concepto, r.categoria ?? '', r.fuente ?? '', r.estado ?? '', r.obs]) };

  return {
    title: `HVAC — ${d.nombre || 'Proyecto sin nombre'}`,
    meta: [['Código', d.codigo], ['Cliente', d.cliente], ['Buque', d.buque], ['Tipo de buque', d.tipoBuque], ['Ingeniero', d.ingeniero], ['Fecha', d.fecha]],
    sections: [datosImp, resumen, cumplres, cumpl, incumpl, cohSec, porBloque, conductos, rejillas, perdidas].filter(x => !incluir || incluir.includes(x.id)),
  };
}
