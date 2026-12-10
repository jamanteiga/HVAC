import { describe, it, expect } from 'vitest';
import { duplicarRama, coloresArbol, celdasAParches, convertirCelda, subarbol, propuestaRedimension, aplicarRedimension, filtrarDuctos, FILTRO_VACIO } from './ductosOps';
import { normalizarDuctos } from './ducts';
import { newDuct } from '../store';
import { defaultDesign } from './defaults';
import type { DuctRow } from './types';

const d = (uid: string, p: Partial<DuctRow>): DuctRow => ({ ...newDuct(), uid, ...p });
const arbol = () => normalizarDuctos([
  d('p', { codigo: '1', linea: '400ACON1', eCaudal: 0 }),
  d('r1', { codigo: '2A', padre: 'p', linea: '250AB', eCaudal: 600 }),
  d('r2', { codigo: '2B', padre: 'p', linea: '200CD', eCaudal: 300 }),
  d('r2a', { codigo: '3A', padre: 'r2', linea: '150EF', eCaudal: 300 }),
]);

describe('duplicar rama', () => {
  it('copia el subárbol completo con referencias y nombres nuevos, como hermano del original', () => {
    let n = 0; const r = duplicarRama(arbol(), 'r2', () => 'n' + ++n);
    expect(r.copiadas).toBe(2); expect(r.nuevaRaiz).toBe('n1');
    const nuevas = r.rows.filter(x => x.uid.startsWith('n'));
    expect(nuevas.map(x => [x.codigo, x.linea, x.padre])).toEqual([['2C', '200CD-2', 'p'], ['3B', '150EF-2', 'n1']]);
    expect(subarbol(r.rows, 'p').length).toBe(6);
    // las cifras iniciales siguen dando el ØDh
    expect(nuevas.map(x => x.dhDiagrama)).toEqual([200, 150]);
    // el padre suma el caudal de todos sus ramales (incluida la copia)
    expect(r.rows.find(x => x.uid === 'p')!.eCaudal).toBe(600 + 300 + 300);
    // la copia se coloca justo detrás del subárbol original
    expect(r.rows.map(x => x.uid)).toEqual(['p', 'r1', 'r2', 'r2a', 'n1', 'n2']);
  });
  it('sucesivas copias no repiten nombre', () => {
    let n = 0; const u = () => 'z' + ++n; const a = duplicarRama(arbol(), 'r1', u), b = duplicarRama(a.rows, 'r1', u);
    expect(b.rows.filter(x => x.linea?.startsWith('250AB')).map(x => x.linea)).toEqual(['250AB', '250AB-3', '250AB-2']);
  });
  it('un uid inexistente no cambia nada', () => { const a = arbol(); expect(duplicarRama(a, 'x').rows).toBe(a); });
});

describe('redimensionado en cascada', () => {
  const dis = defaultDesign();
  it('propone Ø para que v ≤ teórica y omite lo que ya cumple', () => {
    const rows = [d('a', { forma: 'Circular', eCaudal: 3600, fDiam: 200, tipo: 3 }), d('b', { forma: 'Circular', eCaudal: 3600, fDiam: 800, tipo: 3 })];
    const pr = propuestaRedimension(rows, dis);
    expect(pr.map(x => x.uid)).toEqual(['a']);
    expect(pr[0].despues.fDiam).toBeGreaterThan(200); expect(pr[0].vDespues!).toBeLessThanOrEqual(pr[0].vTeor + 1e-9); expect(pr[0].vAntes!).toBeGreaterThan(pr[0].vTeor);
    expect(propuestaRedimension(rows, dis, { ajustarTodas: true }).length).toBe(2);
  });
  it('rectangular: relación de aspecto de diseño o alto fijo; espiro a medida de tabla', () => {
    const rows = [d('r', { forma: 'Rectangular', eCaudal: 7200, fAlto: 100, fAncho: 100, tipo: 3 }), d('e', { forma: 'Circular-espiro', eCaudal: 3600, fDiam: 100, tipo: 3 })];
    const [r, e] = propuestaRedimension(rows, dis);
    expect(r.despues.fAlto! * r.despues.fAncho!).toBeGreaterThanOrEqual(7200 / 3600 / r.vTeor * 1e6 - 1); expect(r.vDespues!).toBeLessThanOrEqual(r.vTeor + 1e-9);
    const [f] = propuestaRedimension(rows.slice(0, 1), dis, { mantenerAlto: true }); expect(f.despues.fAlto).toBe(100); expect(f.vDespues!).toBeLessThanOrEqual(f.vTeor + 1e-9);
    expect(e.despues.fDiam! >= 100).toBe(true); expect(e.vDespues!).toBeLessThanOrEqual(e.vTeor + 1e-9);
  });
  it('omite ovales, sin caudal o sin forma; aplicar solo toca las medidas', () => {
    const rows = [d('o', { forma: 'Oval', eCaudal: 1000 }), d('s', { forma: 'Circular', eCaudal: null, fDiam: 100 }), d('n', { forma: undefined, eCaudal: 1000 }), d('a', { forma: 'Circular', eCaudal: 3600, fDiam: 200, linea: 'X' })];
    const pr = propuestaRedimension(rows, dis); expect(pr.map(x => x.uid)).toEqual(['a']);
    const out = aplicarRedimension(rows, pr); expect(out.find(x => x.uid === 'a')!.fDiam).toBe(pr[0].despues.fDiam); expect(out.find(x => x.uid === 'a')!.linea).toBe('X'); expect(out.find(x => x.uid === 'o')).toBe(rows[0]);
  });
});

describe('filtros', () => {
  it('filtra y conserva los antepasados de lo que pasa', () => {
    const rows = [d('p', { sistema: 1 }), d('r', { padre: 'p', sistema: 2, estado: 'aprobado' }), d('s', { padre: 'r', sistema: 2 }), d('t', { sistema: 3 })];
    expect([...filtrarDuctos(rows, { ...FILTRO_VACIO, sistema: '2' }, new Set())].sort()).toEqual(['p', 'r', 's']);
    expect([...filtrarDuctos(rows, { ...FILTRO_VACIO, estado: 'aprobado' }, new Set())].sort()).toEqual(['p', 'r']);
    expect([...filtrarDuctos(rows, { ...FILTRO_VACIO, soloAvisos: true }, new Set(['t']))]).toEqual(['t']);
    expect(filtrarDuctos(rows, FILTRO_VACIO, new Set()).size).toBe(4);
  });
});

describe('coloresArbol', () => {
  it('rojo > azul > verde y sube por la rama', () => {
    const base = { uid: '', id: 1, bloque: '', sistema: '', forma: 'Circular-espiro', eCaudal: 3000, padre: null, continuaDe: null } as any;
    const rows = [
      { ...base, uid: 'a', fDiam: 600, dhDiagrama: 600 },            // verde
      { ...base, uid: 'b', padre: 'a', fDiam: 200, dhDiagrama: 200 }, // v alta, ØDh cumplido → azul
      { ...base, uid: 'c', padre: 'a', fDiam: 150, dhDiagrama: 300 }, // ØDh menor → rojo
    ];
    const m = coloresArbol(rows, defaultDesign());
    expect(m.get('b')).toBe('azul'); expect(m.get('c')).toBe('rojo'); expect(m.get('a')).toBe('rojo');
  });
});

describe('pegar desde Excel', () => {
  const a = { ...newDuct(), uid: 'a', forma: 'Rectangular', fAlto: 300, fAncho: 200 } as DuctRow;
  it('convierte coma decimal, mayúsculas, estado y forma', () => {
    expect(convertirCelda('eCaudal', '1 234,5')?.patch).toEqual({ eCaudal: 1234.5 });
    expect(convertirCelda('linea', ' 400acon1 ')?.patch).toEqual({ linea: '400ACON1' });
    expect(convertirCelda('estado', 'Aprobado')?.patch).toEqual({ estado: 'aprobado' });
    expect(convertirCelda('forma', 'circular espiro')?.patch).toEqual({ forma: 'Circular-espiro' });
    expect(convertirCelda('eCaudal', 'abc')).toBeNull(); expect(convertirCelda('forma', 'cuadrado')).toBeNull(); expect(convertirCelda('codigo', '1')).toBeNull();
  });
  it('cambiar a circular borra alto/ancho y descarta medidas incompatibles; las filas sin uid son nuevas', () => {
    const r = celdasAParches([a], [{ uid: 'a', fila: 0, campo: 'forma', valor: 'Circular' }, { uid: 'a', fila: 0, campo: 'fDiam', valor: '250' }, { uid: null, fila: 1, campo: 'linea', valor: 'x1' }, { uid: null, fila: 1, campo: 'eCaudal', valor: '500' }, { uid: null, fila: 2, campo: 'eCaudal', valor: 'mal' }]);
    expect(r.parches.a).toMatchObject({ forma: 'Circular', fAlto: null, fAncho: null, fDiam: 250 });
    expect(r.nuevas).toEqual([{ linea: 'X1', eCaudal: 500 }]); expect(r.omitidas).toBe(1);
  });
});

import { opcionesComponentes, tramoAnterior } from './componentesLinea';
describe('componentes desde una línea de Ductos', () => {
  const base = { uid: 'x', id: 1, sistema: 1, tipo: 'a' as any, plenum: false, eAlto: null, eAncho: null, eDiam: null, eCaudal: null, fAlto: null, fAncho: null, fDiam: null, longitud: null, elemento: '', equipo: '', bloque: '', funcional: true, detalle: false, soportado: false };
  it('rectangular: codo (A menor, B mayor) y junta (ancho × alto)', () => {
    const o = opcionesComponentes({ ...base, forma: 'Rectangular', fAlto: 500, fAncho: 300 } as any, null);
    expect(o.map(x => x.sub)).toEqual(['cRect', 'jnRect']);
    expect(o[0].valores).toEqual({ 'cod.a': '300', 'cod.b': '500' });
    expect(o[1].valores).toEqual({ 'jnr.a': '300', 'jnr.b': '500' });
  });
  it('circular con tramo anterior mayor: reducción con d1 = anterior y d2 = actual', () => {
    const ant = { ...base, uid: 'p', forma: 'Circular-espiro', fDiam: 200 } as any, r = { ...base, forma: 'Circular-espiro', fDiam: 125, padre: 'p' } as any;
    expect(tramoAnterior([ant, r], r)?.uid).toBe('p');
    const o = opcionesComponentes(r, ant);
    expect(o.some(x => x.sub === 'reducciones' && x.valores['nwr.d1'] === '200' && x.valores['nwr.d2'] === '125')).toBe(true);
  });
  it('sin medidas o sin reducción: no ofrece nada', () => {
    expect(opcionesComponentes({ ...base, forma: 'Circular', fDiam: 100 } as any, null)).toEqual([]);
  });
});

import { lineaDesdeDuctos, avisosComponentes, dimDeFila } from './componentesLinea';
describe('Ductos ↔ montaje de línea', () => {
  const mk = (o: Record<string, unknown>) => ({ uid: 'x', id: 1, sistema: 1, tipo: 1, plenum: false, eAlto: null, eAncho: null, eDiam: null, eCaudal: null, fAlto: null, fAncho: null, fDiam: null, longitud: null, elemento: '', equipo: '', bloque: '', funcional: true, detalle: false, soportado: false, ...o }) as never;
  it('cadena con reducción y terminal', () => {
    const a = mk({ uid: 'a', forma: 'Circular-espiro', fDiam: 300, longitud: 2000 }), b = mk({ uid: 'b', forma: 'Circular-espiro', fDiam: 200, longitud: 1000, padre: 'a', terminal: 'PKA:200' });
    const r = lineaDesdeDuctos([a, b], 'b')!; expect(r.base).toBe('espiro');
    expect(r.els.map((e: { kind: string }) => e.kind)).toEqual(['ducto', 'reduccion', 'ducto', 'terminal']); expect(r.els[0].dim).toBe('300'); expect(r.els[1].dim2).toBe('200');
  });
  it('rectangular: dim A×B', () => { expect(dimDeFila(mk({ forma: 'Rectangular', fAncho: 400, fAlto: 300 }))).toBe('400×300'); });
  it('sin sección no genera avisos', () => { expect(avisosComponentes(mk({ forma: 'Circular-espiro' }))).toEqual([]); });
});
