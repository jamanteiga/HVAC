import { describe, it, expect } from 'vitest';
import ExcelJS from 'exceljs';
describe('exceljs (unzipper/uuid actualizados): escritura y lectura de .xlsx', () => {
  it('ida y vuelta con varias hojas, formato y fórmulas', async () => {
    const w = new ExcelJS.Workbook(), a = w.addWorksheet('Datos'), b = w.addWorksheet('Otra');
    a.addRow(['Línea', 'Caudal (m³/h)', 'Ø']); a.addRow(['1', 1200, 300]); a.getCell('D2').value = { formula: 'B2*2', result: 2400 }; a.getRow(1).font = { bold: true }; b.addRow(['á', 'ñ', '€']);
    const buf = await w.xlsx.writeBuffer(), r = new ExcelJS.Workbook(); await r.xlsx.load(buf as ArrayBuffer);
    expect(r.worksheets.map(s => s.name)).toEqual(['Datos', 'Otra']); expect(r.getWorksheet('Datos')!.getCell('B2').value).toBe(1200);
    expect(r.getWorksheet('Datos')!.getCell('D2').value).toMatchObject({ formula: 'B2*2' }); expect(r.getWorksheet('Otra')!.getCell('C1').value).toBe('€');
  });
});
