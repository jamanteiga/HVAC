// Envoltorios que cargan las librerías de exportación (ExcelJS, jsPDF, docx) solo cuando se usan.
import type { Project } from '../engine/types';
import type { SeccionId } from './report';
export const exportExcel = async (p: Project, incluir?: SeccionId[]) => (await import('./export')).exportExcel(p, incluir);
export const exportPdf = async (p: Project, incluir?: SeccionId[]) => (await import('./export')).exportPdf(p, incluir);
export const exportWord = async (p: Project, incluir?: SeccionId[]) => (await import('./export')).exportWord(p, incluir);
export const exportDuctosExcel = async (p: Project) => (await import('./export')).exportDuctosExcel(p);
