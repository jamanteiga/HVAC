import { describe, it, expect } from 'vitest';
import { arbolFichas, estadoFicha } from '../ui/fichas3d';
import { catalogoComp } from '../engine/ductos3dComp';
const hojas = (n: any): any[] => n.hijos?.length ? n.hijos.flatMap(hojas) : [n];
const activas = (forma: string, tipo: any, extra: any) => { const cat = catalogoComp({ uid: 'a', forma, ...extra, longitud: 1000 } as any); return arbolFichas().flatMap(hojas).filter((n: any) => n.col && estadoFicha(n, tipo, null, cat).ok).map((n: any) => n.num as string); };
describe('coherencia de forma en la paleta', () => {
  it('rectangular: sin fichas circulares ni ovales', () => { const a = activas('Rectangular', 'rect', { fAncho: 400, fAlto: 300 }); for (const x of ['6.1.3', '6.3.7', '6.4.1', '6.9.1', '6.10.1', '6.12.1', '6.32.3']) expect(a).not.toContain(x); expect(a).toContain('6.3.16'); });
  it('circular: sin fichas rectangulares', () => { const a = activas('Circular-espiro', 'espiro', { fDiam: 200 }); for (const x of ['6.3.16', '6.4.5', '6.9.5', '6.10.3', '6.12.2']) expect(a).not.toContain(x); expect(a).toContain('6.4.1'); });
});
