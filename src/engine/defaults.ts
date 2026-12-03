import { DatoImportante, DesignData, DuctTypeId, Local } from './types';
import { FPM_TO_MS } from './units';
export * from './defaultsData';

export const DUCT_TYPE_TABLE: { id: DuctTypeId; label: string; fpm: number }[] = [
  { id: 1, label: 'Main trunk down the outside of modules', fpm: 3000 },
  { id: 2, label: 'Main supply inside spaces', fpm: 2500 },
  { id: 3, label: 'Branch ducting to diffusers', fpm: 2000 },
  { id: 4, label: 'Diffuser discharge opening', fpm: 1500 },
];

export const defaultDesign = (): DesignData => ({
  nombre: '', codigo: '', cliente: '', ingeniero: '', fecha: new Date().toISOString().slice(0, 10), tipoBuque: 'Fragata',
  buque: '',
  tIntVerano: 24, tExtVerano: 35, tIntInvierno: 20, tExtInvierno: 5,
  presion: 101325,
  buquePartida: '', buqueSimilar: '', notasHerencia: '',
  fricObjetivo: 1.0, regainFactor: 0.75, regainV1: 15.24, paso: 10, relacionAspecto: 2, tolVel: 1,
  velTipos: Object.fromEntries(DUCT_TYPE_TABLE.map(t => [t.id, +(t.fpm * FPM_TO_MS).toFixed(3)])) as DesignData['velTipos'],
});

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Valores orientativos de partida (editables): velocidad objetivo y rango por local; NBQ = sobrepresión respecto a la atmosférica. */
export const defaultLocales = (): Local[] => [
  { name: 'Acomodación (camarotes)', vTarget: 7, vMin: 7, vMax: 8, nbq: false, overP: 0 },
  { name: 'Pasillos / zonas comunes', vTarget: 8, vMin: 7, vMax: 9, nbq: false, overP: 0 },
  { name: 'Galley', vTarget: 9, vMin: 8, vMax: 10, nbq: false, overP: 0 },
  { name: 'Sala de máquinas', vTarget: 10, vMin: 9, vMax: 10, nbq: false, overP: 0 },
  { name: 'Ciudadela NBQ', vTarget: 7, vMin: 7, vMax: 8, nbq: true, overP: 50 },
];

/** Fila de ejemplo que se precarga la primera vez (editable / borrable). */
export const defaultDatosImportantes = (): DatoImportante[] => [{ concepto: 'Distancia de choque: 50 mm', categoria: 'Estructura', fuente: '', estado: 'Confirmado', obs: '' }];

/** Normaliza filas antiguas: la unidad (si la había) pasa a formar parte del valor. */
export const normDatosImportantes = (l?: DatoImportante[]): DatoImportante[] => (l ?? defaultDatosImportantes()).map(r => ({ concepto: [r.concepto, [r.valor, r.unidad].filter(Boolean).join(' ')].filter(Boolean).join(': '), categoria: r.categoria ?? '', fuente: r.fuente ?? '', estado: r.estado ?? '', obs: r.obs ?? '' }));
