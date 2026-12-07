import type ExcelJS from 'exceljs';
import { DuctRow, GrilleRow, LossRow, Shape } from '../engine/types';
import { CFM_TO_M3H, FPM_TO_MS, FT2_TO_M2, IN_TO_MM, num } from '../engine/units';
import { uid } from '../engine/defaults';
import { newDuct, newGrille, newLoss } from '../store';

const val = (c: ExcelJS.Cell): unknown => {
  const v: any = c.value;
  if (v && typeof v === 'object') {
    if ('result' in v) return v.result;
    if ('richText' in v) return v.richText.map((t: any) => t.text).join('');
    if ('text' in v) return v.text;
  }
  return v;
};
const txt = (v: unknown) => (v == null ? '' : String(v).trim());
const yes = (v: unknown) => /^(s[ií]|true|1|x)$/i.test(txt(v));
const r1 = (x: number | null) => (x == null ? null : Math.round(x * 10) / 10);

function findSheet(wb: ExcelJS.Workbook, name: string) {
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  return wb.worksheets.find(w => norm(w.name) === norm(name)) ?? wb.worksheets.find(w => norm(w.name).includes(norm(name)));
}
function firstDataRow(ws: ExcelJS.Worksheet, col = 1): number {
  for (let r = 1; r <= Math.min(ws.rowCount, 15); r++) if (num(val(ws.getRow(r).getCell(col))) != null) return r;
  return 2;
}
const shape = (v: unknown): Shape => { const s = txt(v).toLowerCase(); return s.startsWith('rec') ? 'Rectangular' : s.startsWith('ov') ? 'Oval' : 'Circular'; };

export interface Omitida { fila: number; motivo: string }
export interface ImportResult<T> { rows: T[]; sheet: string; omitidas?: Omitida[]; avisos?: string[] }

/** ¿La fila tiene algo escrito? (para avisar de las filas que no se entienden en vez de ignorarlas en silencio) */
const resumenFila = (row: ExcelJS.Row): string => { const t: string[] = []; row.eachCell(c => { const x = txt(val(c)); if (x) t.push(x); }); return t.slice(0, 4).join(' | '); };
const normCab = (v: unknown) => txt(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
/** Recuerda las cabeceras de la última importación de cada tipo y avisa si el Excel del astillero cambia de columnas. */
export function compruebaCabeceras(kind: string, ws: ExcelJS.Worksheet, primeraFila: number, avisos: string[], ncol = 24) {
  const fila = Math.max(1, primeraFila - 1), act: string[] = [];
  for (let c = 1; c <= ncol; c++) act.push(normCab(val(ws.getRow(fila).getCell(c))));
  try {
    const k = 'hvac.cab.' + kind, ant: string[] | null = JSON.parse(localStorage.getItem(k) ?? 'null');
    if (ant) { const dif = act.map((h, i) => (h !== (ant[i] ?? '') ? i + 1 : 0)).filter(Boolean); if (dif.length) avisos.push(`Las cabeceras no coinciden con la última importación (columnas ${dif.slice(0, 8).join(', ')}${dif.length > 8 ? '…' : ''}). Las columnas se leen por posición: revise que los datos sigan donde se esperan.`); }
    if (act.some(Boolean)) localStorage.setItem(k, JSON.stringify(act));
  } catch { /* sin almacenamiento */ }
}

export async function readWorkbook(file: File) { const { default: ExcelJS } = await import('exceljs'); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); return wb; }

export function importDucts(wb: ExcelJS.Workbook): ImportResult<DuctRow> {
  const ws = findSheet(wb, 'HVAC RESUMEN'); if (!ws) throw new Error('No se encuentra la hoja "HVAC RESUMEN"');
  const rows: DuctRow[] = [], omitidas: Omitida[] = [], avisos: string[] = [];
  compruebaCabeceras('ducts', ws, firstDataRow(ws), avisos);
  for (let r = firstDataRow(ws); r <= ws.rowCount; r++) {
    const row = ws.getRow(r); const g = (c: number) => val(row.getCell(c));
    if (num(g(1)) == null && !txt(g(3))) { const x = resumenFila(row); if (x) omitidas.push({ fila: r, motivo: `sin nº de elemento ni tipo: «${x}»` }); continue; }
    const t = parseInt(txt(g(3)).match(/^\d/)?.[0] ?? '3', 10);
    if (!(t >= 1 && t <= 4)) avisos.push(`Fila ${r}: tipo «${txt(g(3))}» no entendido; se ha usado el tipo 3.`);
    const d = newDuct();
    rows.push({ ...d, uid: uid(), id: rows.length + 1,
      sistema: num(g(2)), tipo: (t >= 1 && t <= 4 ? t : 3) as DuctRow['tipo'], plenum: yes(g(6)),
      eAlto: r1(num(g(7)) != null ? num(g(7))! * IN_TO_MM : null), eAncho: r1(num(g(8)) != null ? num(g(8))! * IN_TO_MM : null), eDiam: r1(num(g(9)) != null ? num(g(9))! * IN_TO_MM : null),
      eCaudal: r1(num(g(11)) != null ? num(g(11))! * CFM_TO_M3H : null),
      fAlto: num(g(13)), fAncho: num(g(14)), fDiam: num(g(15)), longitud: num(g(18)),
      elemento: txt(g(19)) || 'Conducto', equipo: txt(g(20)), bloque: txt(g(21)),
      funcional: yes(g(22)), detalle: yes(g(23)), soportado: yes(g(24)) });
  }
  return { rows, sheet: ws.name, omitidas, avisos };
}

export function importGrilles(wb: ExcelJS.Workbook): ImportResult<GrilleRow> {
  const ws = findSheet(wb, 'REJILLAS EXTERIORES'); if (!ws) throw new Error('No se encuentra la hoja "REJILLAS EXTERIORES"');
  const rows: GrilleRow[] = [], omitidas: Omitida[] = [], avisos: string[] = [];
  compruebaCabeceras('grilles', ws, firstDataRow(ws), avisos, 14);
  for (let r = firstDataRow(ws); r <= ws.rowCount; r++) {
    const row = ws.getRow(r); const g = (c: number) => val(row.getCell(c));
    if (!txt(g(3))) { const x = resumenFila(row); if (x) omitidas.push({ fila: r, motivo: `sin ID de rejilla: «${x}»` }); continue; }
    const m = /mun/i.test(txt(g(6))) ? 'Munters' : 'Fabricated';
    const q = num(g(5)), a = num(g(9)), v = num(g(10));
    rows.push({ ...newGrille(), uid: uid(), nr: rows.length + 1, sws: num(g(2)) ?? 510, idRejilla: txt(g(3)), descripcion: txt(g(4)),
      caudal: r1(q != null ? q * CFM_TO_M3H : null), mfr: m, partNo: txt(g(7)),
      area: a != null ? +(a * FT2_TO_M2).toFixed(4) : null, velReq: v != null ? +(v * FPM_TO_MS).toFixed(3) : null,
      alto: num(g(13)), ancho: num(g(14)) });
  }
  return { rows, sheet: ws.name, omitidas, avisos };
}

export function importLosses(wb: ExcelJS.Workbook): ImportResult<LossRow> {
  const ws = findSheet(wb, 'PERDIDAS DE CARGA'); if (!ws) throw new Error('No se encuentra la hoja "PERDIDAS DE CARGA"');
  const rows: LossRow[] = [], omitidas: Omitida[] = [], avisos: string[] = [];
  compruebaCabeceras('losses', ws, firstDataRow(ws), avisos, 22);
  for (let r = firstDataRow(ws); r <= ws.rowCount; r++) {
    const row = ws.getRow(r); const g = (c: number) => val(row.getCell(c));
    const n1 = num(g(1)); if (n1 == null) { const x = resumenFila(row); if (x) omitidas.push({ fila: r, motivo: `sin nº de tramo: «${x}»` }); continue; }
    const q = num(g(11));
    rows.push({ ...newLoss(), uid: uid(), n1, n2: num(g(2)), n3: num(g(3)), sistema: txt(g(6)), nLinea: txt(g(7)), tipo: shape(g(8)),
      accesorio: txt(g(9)) || 'Conducto', caudal: q != null ? +(q * 3600).toFixed(1) : null,
      alto: num(g(13)), ancho: num(g(14)), ovAlto: num(g(15)), ovAncho: num(g(16)), diam: num(g(17)), longitud: num(g(18)),
      material: txt(g(22)) || 'Acero galvanizado' });
  }
  return { rows, sheet: ws.name, omitidas, avisos };
}

/** Importa el .xlsx generado por «Exportar a Excel» de Conductos (mismo formato). Reconstruye el árbol por Nivel y Ref. */
export function importDuctosExportados(wb: ExcelJS.Workbook): ImportResult<DuctRow> | null {
  const norm = (s: unknown) => txt(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  for (const ws of wb.worksheets) {
    const cab = new Map<string, number>(); let hr = 0;
    for (let r = 1; r <= Math.min(ws.rowCount, 10) && !hr; r++) {
      const m = new Map<string, number>(); ws.getRow(r).eachCell((c, i) => m.set(norm(val(c)), i));
      if (m.has('ref.') && m.has('nº linea'.normalize('NFD').replace(/[̀-ͯ]/g, '')) ) { hr = r; m.forEach((v, k) => cab.set(k, v)); }
    }
    if (!hr) continue;
    const col = (...names: string[]) => { for (const [k, v] of cab) if (names.some(n => k.startsWith(n))) return v; return 0; };
    const c = { bloque: col('bloque'), sis: col('sistema'), niv: col('nivel'), ref: col('ref'), sale: col('sale de'), cont: col('continuacion de'), lin: col('nº'), forma: col('tipo'), dhd: col('odh diagrama', 'øDh diagrama'.toLowerCase()), vt: col('v teorica'), q: col('q diagrama'), alto: col('alto'), ancho: col('ancho'), diam: col('diametro') };
    const rows: DuctRow[] = []; const niveles: number[] = []; const salidas: [string, string][] = []; const omitidas: Omitida[] = [], avisos: string[] = [];
    for (let r = hr + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r); const g = (i: number) => (i ? val(row.getCell(i)) : null);
      const ref = txt(g(c.ref)); const nivel = num(g(c.niv));
      if (nivel == null && !ref && !txt(g(c.lin))) { const x = resumenFila(row); if (x) omitidas.push({ fila: r, motivo: `sin Nivel, Ref. ni Nº línea: «${x}»` }); continue; }
      const f = txt(g(c.forma));
      if (f && !['circular', 'circular-espiro', 'rectangular', 'oval'].includes(f.toLowerCase())) avisos.push(`Fila ${r}: tipo de conducto «${f}» no entendido; se ha usado Rectangular.`); const forma = (['Circular', 'Circular-espiro', 'Rectangular', 'Oval'].find(x => x.toLowerCase() === f.toLowerCase()) ?? 'Rectangular') as DuctRow['forma'];
      rows.push({ ...newDuct(), uid: uid(), id: rows.length + 1, bloque: txt(g(c.bloque)), sistema: num(g(c.sis)) ?? 5141, forma, linea: txt(g(c.lin)), codigo: ref,
        dhDiagrama: num(g(c.dhd)), velTeorica: num(g(c.vt)), eCaudal: num(g(c.q)), fAlto: num(g(c.alto)), fAncho: num(g(c.ancho)), fDiam: num(g(c.diam)), padre: null, continuaDe: null });
      niveles.push(nivel ?? 1); salidas.push([txt(g(c.sale)).toUpperCase(), txt(g(c.cont)).toUpperCase()]);
    }
    // Árbol: continuación = Ref. cuyo prefijo es la Ref. de otra línea (4A → 4AB); ramal = última línea previa de nivel n−1
    const porRef = new Map(rows.map(rw => [(rw.codigo ?? '').toUpperCase(), rw]));
    if (c.sale && c.cont) { rows.forEach((rw, i) => { const [sa, co] = salidas[i]; rw.padre = sa ? porRef.get(sa)?.uid ?? null : null; rw.continuaDe = co ? porRef.get(co)?.uid ?? null : null; }); return { rows, sheet: ws.name, omitidas, avisos }; }
    rows.forEach((rw, i) => {
      const ref = (rw.codigo ?? '').toUpperCase(); const base = ref.length > 1 && /[A-Z]{2}$/.test(ref) ? porRef.get(ref.slice(0, -1)) : undefined;
      if (base && niveles[rows.indexOf(base)] === niveles[i]) { rw.continuaDe = base.uid; rw.padre = base.padre ?? null; return; }
      if (niveles[i] > 1) for (let j = i - 1; j >= 0; j--) if (niveles[j] === niveles[i] - 1) { rw.padre = rows[j].uid; break; }
    });
    return { rows, sheet: ws.name, omitidas, avisos };
  }
  return null;
}
