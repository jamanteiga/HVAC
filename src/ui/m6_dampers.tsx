import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { parseNum } from './DataGrid';
import { FotoCotas, COTAS } from './FotoCotas';
import { DAMPER, DAMPER_DN, damper, distanciasPRA, DIAFRAGMA_MAT, diafragmaRect, type DamperTipo } from '../engine/components';
import { escenaDamper, escenaDiafragma } from '../engine/escena3d';
import { FilasBrida } from './m6_rel';
import { Ampliable, C, Fila3D, Row, field, fmt, fotoJ, notaJ, selDN } from './m6common';
import { useDa, useDb, useDn } from './dimTrabajo';

// ---- Dampers (hojas 20F, 20G, 20H, 20I) ----
export const DMP_CFG: Record<DamperTipo, { id: string; foto: string; desc: string }> = {
  reg: { id: 'dmr', foto: 'dmp20f', desc: 'Damper regulador de caudal para conducto helicoidal.' },
  est: { id: 'dme', foto: 'dmp20g', desc: 'Damper estanco para conducto helicoidal.' },
  anti: { id: 'dma', foto: 'dmp20h', desc: 'Damper antirretorno: la lámina solo permite el paso del aire en un sentido.' },
  estAis: { id: 'dmj', foto: 'dmp20j', desc: 'Damper estanco para conducto aislado; ØD es el diámetro exterior del aislamiento. Junta de goma de seguridad en la dimensión interior.' },
  antiAis: { id: 'dmk', foto: 'dmp20k', desc: 'Damper antirretorno para conducto aislado; ØD es el diámetro exterior del aislamiento. Detalles de instalación y datos no mostrados: ver catálogo del fabricante.' },
  regAis: { id: 'dmi', foto: 'dmp20i', desc: 'Damper regulador de caudal para conducto aislado; ØD es el diámetro exterior del aislamiento.' },
};

export function DamperPag({ tipo }: { tipo: DamperTipo }) {
  const cfg = DMP_CFG[tipo], dat = DAMPER[tipo];
  const [ds, setD] = useDn(`${cfg.id}.d`, '125');
  const d = Number(ds), r = damper(tipo, d);
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{`${dat.nombre.toUpperCase()} (DET. ${dat.hoja}-1)`}</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS[cfg.foto]} alt={`${dat.nombre} (det. ${dat.hoja}-1)`} style={{ flex: '0 1 52%' }} v={{ d: String(d), L: r ? String(r.L) : null, D: r?.D ? String(r.D) : null }} />)}
          <Row label="Ød · diámetro nominal" color={C.in} unit="mm">{selDN(ds, setD, DAMPER_DN)}</Row>
          {r?.D != null && <Row label="ØD · diámetro exterior (con aislamiento)" color={C.out} unit="mm" bold>{r?.D ? String(r.D) : ''}</Row>}
          <Row label="L · longitud" color={C.out} unit="mm" bold>{r ? String(r.L) : ''}</Row>
          <Row label="m · masa" color={C.out} unit="kg" bold>{r ? fmt(r.m, 2) : ''}</Row>
          <Row label="① COPIC" color={C.out} unit="" bold>{r ? r.copic : ''}</Row>
          {notaJ(`${cfg.desc} Valores de la tabla de la hoja ${dat.hoja}${tipo === 'anti' || tipo === 'antiAis' ? '' : ' (rotulada «4N-1» en el plano)'}${dat.aviso ? ' ' + dat.aviso : ''}.${(tipo === 'reg' || tipo === 'regAis') ? ' Para regular el caudal puede instalarse, como alternativa, el diafragma de la hoja 20B.' : ''}`)}
          <Fila3D id={cfg.id} escena={r ? escenaDamper({ d, L: r.L, D: r.D, tipo }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function MontajeDampers() {
  const [ds, setD] = useDn('dmm.d', '125');
  const d = Number(ds), r = distanciasPRA(d);
  const fila = (fig: string, txt: string, v: number, k: string) => <Row key={fig} label={`${fig} · ${txt}`} color={C.out} unit="mm" bold>{`${k} = ${fmt(v, 0)}`}</Row>;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>RECOMENDACIONES DE MONTAJE DEL EQUIPO PRA (DET. 20L-1 A 20L-8, TABLA 20L-1)</th></tr></thead>
        <tbody>
          <Fila3D id="dmm" escena={Number.isFinite(d) && d > 0 ? escenaDamper({ d, L: 300, D: null, tipo: 'reg' }) : null} />
          {fotoJ(<img loading="lazy" decoding="async" src="./img/dmp20l.png" alt="Hoja 20L: recomendaciones de montaje" style={{ flex: '0 1 100%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          <Row label="D · diámetro del conducto (Ød)" color={C.in} unit="mm">{selDN(ds, setD, DAMPER_DN)}</Row>
          {fila('20L-1', 'tramo recto aguas arriba del PRA (sin perturbaciones)', r.arriba4D, '4·D')}
          {fila('20L-2', 'distancia entre la derivación y el PRA', r.d1, '1·D')}
          {fila('20L-3', 'distancia entre la derivación y el PRA', r.d1, '1·D')}
          {fila('20L-5', 'distancia aguas abajo del PRA', r.d1, '1·D')}
          {fila('20L-6', 'distancia entre el PRA y el codo', r.d1, '1·D')}
          {fila('20L-7', 'distancia entre el PRA y la boca terminal', r.d3, '3·D')}
          {fila('20L-8', 'distancia entre el PRA y la derivación', r.d3, '3·D')}
          {notaJ('Se recomiendan distancias de seguridad para obtener lecturas de medición precisas: 4·D aguas arriba y 1·D aguas abajo del equipo PRA (flujo sin perturbaciones). Si no pueden respetarse, se aplicarán los factores de corrección de la tabla 20L-1 para determinar el caudal; observar la posición de las tomas de medida marcadas en las figuras. Factor K legible en el plano para la derivación (suministro y extracción a más de 2 m/s): 0,95 a 1·D y 1,00 a 4·D. La tabla 20L-1 está incompleta en la imagen (textos superpuestos): el resto de factores queda sin cargar. En la figura 20L-4 la cota aparece rotulada «OD» (¿0·D?).')}
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function DiafragmaPag() {
  const [a, setA] = useDa('dfg.a', ''), [b, setB] = useDb('dfg.b', ''), [dd, setDd] = useDn('dfg.d', '');
  const inp = (v: string, set: (s: string) => void) => <input value={v} onChange={e => set(e.target.value)} inputMode="decimal" style={field} />;
  const n = (s: string) => { const v = parseNum(s); return v != null && v > 0 ? v : null; };
  const r = diafragmaRect(n(a), n(b), n(dd));
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>DIAFRAGMA REGULADOR DE CAUDAL (DET. 20B-1, 20B-2 Y 20B-4, TABLAS 20B-1 Y 20B-2)</th></tr></thead>
        <tbody>
          {fotoJ(<img loading="lazy" decoding="async" src="./img/dmp20b.png" alt="Hoja 20B: diafragma para conducto circular y rectangular" style={{ flex: '0 1 100%', minWidth: 0, maxWidth: '100%', height: 'auto' }} />)}
          {r.errores.map((m, i) => <tr key={i}><td colSpan={3} style={{ background: '#b00020', color: '#fff', fontWeight: 700, padding: '6px 8px' }}>⚠ AVISO: {m}</td></tr>)}
          <Row label="A · ancho de la brida del conducto rectangular" color={C.in} unit="mm">{inp(a, setA)}</Row>
          <Row label="B · alto de la brida del conducto rectangular" color={C.in} unit="mm">{inp(b, setB)}</Row>
          <Row label="D · alto de la abertura (se fija en las pruebas del sistema)" color={C.in} unit="mm">{inp(dd, setDd)}</Row>
          <Row label="C = A · D / B · ancho de la abertura (A/B = C/D)" color={C.out} unit="mm" bold>{r.C != null ? fmt(r.C, 1) : ''}</Row>
          <Row label="F = (A − C) / 2 · margen lateral" color={C.out} unit="mm" bold>{r.F != null ? fmt(r.F, 1) : ''}</Row>
          {DIAFRAGMA_MAT.map(x => <Row key={x.id} label={`${x.id} · ${x.desc}`} color={C.mid} unit="COPIC">{x.copic}</Row>)}
          {notaJ('Las dimensiones D1, C y D se determinarán durante las pruebas del sistema; las del plano son orientativas. Para tipos de brida, materiales y detalles ver hoja 6A. Diafragma circular: diámetro interior Di del conducto (det. 20B-1). El diafragma es una placa con una abertura que se monta entre dos bridas y estrangula el paso para equilibrar caudales (alternativa al damper regulador).')}
          <Fila3D id="dfg" escena={r.C != null && n(a) && n(b) && n(dd) ? escenaDiafragma({ A: n(a)!, B: n(b)!, C: r.C, D: n(dd)! }) : null} />
          <FilasBrida pre="dfgb" pedirDucto est0="no" tipo0="rectangular" />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

