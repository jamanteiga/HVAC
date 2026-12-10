// Envoltorios que cargan las librerías de exportación (ExcelJS, jsPDF, docx) solo cuando se usan.
import type { Project } from '../engine/types';
import type { SeccionId } from './report';
export const exportExcel = async (p: Project, incluir?: SeccionId[]) => (await import('./export')).exportExcel(p, incluir);
export const exportPdf = async (p: Project, incluir?: SeccionId[]) => (await import('./export')).exportPdf(p, incluir);
export const exportWord = async (p: Project, incluir?: SeccionId[]) => (await import('./export')).exportWord(p, incluir);
export const exportDuctosExcel = async (p: Project) => (await import('./export')).exportDuctosExcel(p);
export const exportPaquetePdf = async (p: Project, sistemas?: string[]) => (await import('./export')).exportPaquetePdf(p, sistemas);
export const sistemasDelProyecto = (p: Project): string[] => [...new Set(p.ducts.map(r => String(r.sistema ?? 'sin sistema')))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
export const exportBomExcel = async (titulo: string, filas: Parameters<typeof import('./export').exportBomExcel>[1]) => (await import('./export')).exportBomExcel(titulo, filas);
