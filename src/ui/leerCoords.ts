import { parseCoords, combinarLecturas, type Coords } from '../engine/ocr';

/** Lee con OCR las coordenadas X1…Z2 de una imagen. Devuelve los valores leídos y el mensaje de estado. */
export async function leerCoords(f: File, setEstado: (s: string) => void): Promise<{ coords: Coords; mensaje: string }> {
  setEstado('Leyendo la imagen… (la primera vez tarda unos segundos)');
  try {
    const { createWorker } = await import('tesseract.js');
    const base = new URL('./ocr/', window.location.href).href;
    const w = await createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true } as any);
    const bmp = await createImageBitmap(f), textos: string[] = [];
    // varias pasadas (escala/desenfoque/modo de página): en capturas de pantalla cada una acierta valores distintos
    const pasadas: [number, number, string][] = [[1.5, 1, '4'], [2.5, 1.5, '4'], [3, 2, '4'], [2, 1, '6'], [1.5, 1, '11'], [2.5, 1.5, '11'], [1, 0, '4']];
    let res = combinarLecturas([]), i = 0;
    for (const [esc, blur, psm] of pasadas) {
      i++; setEstado(`Leyendo la imagen… pasada ${i} de ${pasadas.length}`);
      const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * esc); cv.height = Math.round(bmp.height * esc);
      const g = cv.getContext('2d')!; g.filter = `grayscale(1) contrast(1.5) blur(${blur}px)`; g.drawImage(bmp, 0, 0, cv.width, cv.height);
      await w.setParameters({ tessedit_pageseg_mode: psm as any });
      try { textos.push((await w.recognize(cv)).data.text); } catch { continue; }
      res = combinarLecturas(textos); if (res.completo) break;
    }
    await w.terminate();
    let c = res.coords, avisos = res.avisos, ver = res.verificados;
    if (Object.keys(c).length < 6) { const alt = textos.map(parseCoords).sort((x, y) => Object.keys(y).length - Object.keys(x).length)[0] ?? {}; if (Object.keys(alt).length > Object.keys(c).length) { c = alt; avisos = []; ver = 0; } }
    const n = Object.keys(c).length;
    const mensaje = n === 6 ? 'Coordenadas leídas (marcadas en naranja)' + (avisos.length ? ' · ATENCIÓN: ' + avisos.join('; ') : (ver >= 2 ? ': coinciden con DX/DY/DZ.' : ': revísalas.')) : n > 0 ? `Solo se han leído ${n} de 6 valores: completa el resto a mano.` : 'No he encontrado coordenadas en la imagen.';
    return { coords: c, mensaje };
  } catch (e: any) { return { coords: {}, mensaje: 'Error al leer la imagen: ' + (e?.message ?? e) }; }
}
