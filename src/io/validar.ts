/** Comprobaciones de forma de los datos que entran desde fuera (ficheros importados, mensajes entre pestañas). No ejecutan ni interpretan nada: solo rechazan lo que no tiene la forma esperada. */
export const MAX_FILAS = 200_000;
const esObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Lista de filas de tabla: cada una un objeto con `uid` de texto corto. */
export const filasValidas = (x: unknown): boolean => Array.isArray(x) && x.length <= MAX_FILAS && x.every(r => esObj(r) && typeof r.uid === 'string' && r.uid.length > 0 && r.uid.length <= 200);
/** Lista de obstáculos del visor 3D guardada con el proyecto: objetos con id de texto. */
export const obstaculosValidos = (x: unknown): boolean => Array.isArray(x) && x.length <= 20_000 && x.every(o => esObj(o) && typeof o.id === 'string' && o.id.length <= 200);
