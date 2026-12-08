import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { notasConducto, AREA_ACERO_M2 } from '../engine/components';
import { Ampliable, C, Row, fmt, notaJ, pn, selJ, tablaMat } from './m6common';
import { useDa, useDb, useDn } from './dimTrabajo';

// ---- Notas generales (tablas 41A-1 y 41B-1) ----
export const NOTAS_GEN: { n: number; txt: string; est: string }[] = [
  { n: 1, txt: 'Este plano se desarrolló según los diagramas D&ID de HVAC 589B-0510500002K, 589B-0512500001K, 589B-0513500002K, 589B-0510500003K, 589B-0512500002K, 589B-0510500004K y 589B-0513500001K, y según el documento n.º 589B-0510500016R (política HVAC).', est: 'Informativa' },
  { n: 2, txt: 'Se usarán elementos normalizados según el plano 589B-0510500016R-Anexo A (práctica estándar de HVAC), que prevalece en cuanto a las soluciones aportadas. Donde no puedan usarse elementos normalizados, se aplicarán los detalles de fabricación y montaje de este plano, salvo indicación en contrario en los planos de disposición.', est: 'Criterio de aplicación de todo el módulo 6' },
  { n: 3, txt: 'Materiales: serán de acero (a) los conductos estancos (al agua y al gas); (b) los sistemas que sirven a espacios de máquinas; (c) los conductos de ventilación; (d) los sistemas de suministro, extracción o recirculación de la cocina; (e) los conductos de sección interior superior a 0,075 m²; (f) los conductos soldados a la estructura del buque; (g) los sistemas que sirven o atraviesan varias cubiertas; (h) los conductos sujetos a restricciones contra incendios.', est: 'Parcial: el criterio (e) se comprueba por sección (comprobador de abajo y aviso en el módulo 2); el resto depende del uso del conducto' },
  { n: 4, txt: 'Los conductos y accesorios de acero galvanizado de fabricación comercial (enrollados en espiral) pueden usarse en conductos circulares no estancos.', est: 'Implementada: conductos, codos, derivaciones, reducciones, acoplamientos y tapones para espirotubo; comprobador de Ø en serie' },
  { n: 5, txt: 'Salvo indicación en contrario en los planos de disposición, los conductos y troncales se consideran estancos al aire.', est: 'Informativa' },
  { n: 7, txt: 'Donde pueda producirse condensación en el interior, y en todos los conductos de suministro y extracción situados sobre equipos eléctricos, el conducto será estanco al agua o al goteo, de construcción soldada. El conducto antigoteo se prolongará al menos 305 mm respecto al equipo.', est: 'Informativa (ver «Conducto estanco al agua»)' },
  { n: 8, txt: 'Las derivaciones saldrán del conducto principal formando un ángulo de 45° con la dirección del flujo de aire, salvo indicación en contrario en el plano de disposición.', est: 'Implementada: derivaciones con X = 45° por defecto' },
  { n: 9, txt: 'Para la pintura de equipos y conductos, ver el documento n.º 589B-0510500016R (política HVAC).', est: 'Informativa' },
  { n: 10, txt: 'Los ventiladores axiales de montaje horizontal se instalarán, si es posible, con la caja de conexión eléctrica sobre la línea de centro del ventilador.', est: 'Informativa' },
  { n: 11, txt: 'La malla metálica, las tuercas, los tornillos y las arandelas serán de acero inoxidable cuando se instalen en el exterior.', est: 'Implementada: materiales de exterior en las mallas metálicas' },
  { n: 12, txt: 'La soldadura será conforme al documento n.º 589B-0510500016R (política HVAC).', est: 'Informativa' },
  { n: 13, txt: 'Los ventiladores se unirán a los conductos mediante conexiones flexibles.', est: 'Informativa' },
  { n: 14, txt: 'Pueden emplearse conductos rectangulares en sustitución de los circulares. Sus dimensiones se calcularán con De = 1,3·(A·B)^0,625 / (A+B)^0,25, donde De es el diámetro equivalente y A y B son las dimensiones del conducto rectangular.', est: 'Implementada: ØDh de Huebscher en los módulos 2, 5 y 6' },
];

export function ComprobadorNotas() {
  const [forma, setF] = usePS<'circ' | 'rect'>('ng.forma', 'circ'), [ds, setD] = useDn('ng.d', '315'), [as, setA] = useDa('ng.a', '300'), [bs, setB] = useDb('ng.b', '250');
  const r = notasConducto(forma === 'circ' ? { d: pn(ds) } : { a: pn(as), b: pn(bs) });
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={{ ...selJ, textAlign: 'right' }} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0, marginTop: 12 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>COMPROBADOR DE CONDUCTO (NOTAS 3e, 4 Y 14)</th></tr></thead>
        <tbody>
          <Row label="Forma del conducto" color={C.in} unit=""><select value={forma} onChange={e => setF(e.target.value as 'circ' | 'rect')} style={selJ}><option value="circ">Circular</option><option value="rect">Rectangular</option></select></Row>
          {forma === 'circ' ? <Row label="Ø · diámetro interior" color={C.in} unit="mm">{inp(ds, setD)}</Row> : <>
            <Row label="A · lado" color={C.in} unit="mm">{inp(as, setA)}</Row><Row label="B · lado" color={C.in} unit="mm">{inp(bs, setB)}</Row></>}
          <Row label="S · sección interior" color={C.mid} unit="m²">{r ? fmt(r.area, 4) : ''}</Row>
          <Row label="De · diámetro equivalente (nota 14)" color={C.mid} unit="mm">{r ? fmt(r.dEq, 1) : ''}</Row>
          <Row label={`Nota 3e · material (límite ${fmt(AREA_ACERO_M2, 3)} m²)`} color={C.out} unit="" bold>{r ? (r.acero ? 'ACERO (S > 0,075 m²)' : 'Sin exigencia por sección') : ''}</Row>
          <Row label="Nota 4 · espirotubo galvanizado comercial" color={C.out} unit="" bold>{r ? (forma === 'rect' ? 'No (solo circulares)' : r.espiroComercial ? 'Sí: Ø en serie, si el conducto no es estanco' : 'Ø fuera de la serie 4A-2') : ''}</Row>
          {notaJ('La nota 3 contiene otros criterios de acero (estanco, espacios de máquinas, cocina, estructura, varias cubiertas, fuego) que dependen del uso del conducto y no pueden deducirse de sus dimensiones.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function NotasGenerales() {
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>NOTAS GENERALES (TABLAS 41A-1 Y 41B-1)</th></tr></thead>
        <tbody>
          {tablaMat(['Nº', 'DESCRIPCIÓN', 'ESTADO EN LA APLICACIÓN'], NOTAS_GEN.map(x => [x.n, x.txt, x.est]))}
          {notaJ('La numeración de las notas es la del plano (no existe la nota 6). Las notas marcadas como informativas son criterios de proyecto que la aplicación no comprueba automáticamente.')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

