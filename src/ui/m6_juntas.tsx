import React from 'react';
import { usePS } from '../calcState';
import { Card } from '@fluentui/react-components';
import { JUNTA_DN, remache, juntaCircularNoAcustica, juntaRectNoAcustica, remachesPorFila, perfilMetu, metuIntermedias, JUNTA_COPIC, REMACHE_SEP_MAX, MANGUITO, ACOPLAMIENTO, BRIDADA, METU_ALTURA, METU_COPIC, METU_SEP_MAX, METU_PRESION, type MatRemache, type SerieMetu, aEmbocadura } from '../engine/components';
import { parseNum } from './DataGrid';
import { FotoCotas, COTAS, cotaNum as cn } from './FotoCotas';
import { escenaJuntaCircNoAc, escenaJuntaRectNoAc, escenaJuntaBridaFab } from '../engine/escena3d';
import { SECCIONES } from './seccionesM6';
import { Ampliable, C, Fila3D, Row, field, fmt, fotoJ, notaJ, selJ } from './m6common';
import { useDa, useDb, useDn } from './dimTrabajo';
import { tablaMat } from './m6common';
import { REMACHES, ABRAZADERA, JUNTA_ESPIRO } from '../engine/components';

// ---- 6.4 Juntas (conductos no estancos, no acústicas) ----
export const MAT_REM: Record<MatRemache, string> = { 'al-al': 'Aluminio – aluminio', 'ac-ac': 'Acero – acero', 'ac-al': 'Acero – aluminio' };

/** Filas de remache pop (tabla 2D-2): materiales + espesor de la unión → COPIC; perímetro → nº mínimo por fila. */
export function useRemache(k: string) {
  const [mat, setMat] = usePS<MatRemache>(k + '.mat', 'ac-ac'), [esp, setEsp] = usePS(k + '.esp', '');
  const ev = parseNum(esp), cop = remache(mat, ev);
  const filas = (perim: number | null) => (<>
    <Row label="Materiales a unir (remache)" color={C.in} unit=""><select value={mat} onChange={e => setMat(e.target.value as MatRemache)} style={selJ}>{(Object.keys(MAT_REM) as MatRemache[]).map(m => <option key={m} value={m}>{MAT_REM[m]}</option>)}</select></Row>
    <Row label="Espesor de la unión" color={C.in} unit="mm"><input value={esp} onChange={e => setEsp(e.target.value)} inputMode="decimal" style={field} /></Row>
    <Row label="① Material · remache pop cerrado Ø4,8 (tabla 2D-2)" color={C.mid} unit="">{ev != null && cop == null ? 'Fuera de tabla 2D-2' : null}</Row>
    <Row label={`Nº mínimo de remaches por fila (separación ≤ ${REMACHE_SEP_MAX} mm)`} color={C.mid} unit="ud">{perim != null ? String(remachesPorFila(perim)) : ''}</Row>
  </>);
  return { filas, cop };
}

export const filasMat = (...ids: (3 | 4 | 5)[]) => (<>
  {ids.includes(3) && <Row label="③ Material · chapa galvanizada 3 mm" color={C.mid} unit="">{null}</Row>}
  {ids.includes(4) && <Row label="④ Material · sellador EC-750 «3M»" color={C.mid} unit="">{null}</Row>}
  {ids.includes(5) && <Row label="⑤ Material · cinta adhesiva Tesaband-655 38 mm" color={C.mid} unit="">{null}</Row>}
</>);


type TipoCirc = 'flex' | 'macho' | 'hembra';
const TIT_CIRC: Record<TipoCirc, string> = {
  flex: 'JUNTA CIRCULAR NO ACÚSTICA: ESPIROTUBO FLEXIBLE CON ABRAZADERA (DET. 2A-2)',
  macho: 'JUNTA CIRCULAR NO ACÚSTICA: MALE SOCKET ASSY (DET. 2A-1)',
  hembra: 'JUNTA CIRCULAR NO ACÚSTICA: FEMALE SOCKET SOBRE PIEZA, «FITTING» (DET. 2A-4)',
};
function JuntaCircBase({ tipo }: { tipo: TipoCirc }) {
  const [dn, setDn] = useDn('jnc.dn', String(JUNTA_DN[0]));
  const dnv = Number(dn), r = juntaCircularNoAcustica(dnv), rem = useRemache('jnc.' + tipo);
  const img = tipo === 'flex' ? <FotoCotas cfg={COTAS['jn-flex']} alt="Junta entre espirotubo y conducto no estanco (det. 2A-2)" style={{ flex: '0 1 85%' }} v={{ DN: cn(dnv) }} />
    : tipo === 'macho' ? <FotoCotas cfg={COTAS['jn-male']} alt="Male socket (det. 2A-1)" style={{ flex: '0 1 55%' }} v={{ DN: cn(dnv), De: cn(r.De) }} />
    : <FotoCotas cfg={COTAS['jn-female']} alt="Female socket (det. 2A-4)" style={{ flex: '0 1 58%' }} v={{ DN: cn(dnv), Di: cn(r.Di) }} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>{TIT_CIRC[tipo]}</th></tr></thead>
        <tbody>
          {fotoJ(img)}
          <Row label="ØDN · diámetro nominal" color={C.in} unit="mm"><select value={dn} onChange={e => setDn(e.target.value)} style={selJ}>{JUNTA_DN.map(d => <option key={d} value={d}>{d}</option>)}</select></Row>
          {tipo !== 'hembra' && <Row label={tipo === 'macho' ? 'ØDe = ØDN − 2 (extremo macho)' : 'ØDe = ØDN − 2 (extremo del conducto)'} color={C.out} unit="mm" bold>{fmt(r.De, 0)}</Row>}
          {tipo !== 'flex' && tipo !== 'macho' && <Row label="ØDi = ØDN + 2 (manguito hembra)" color={C.out} unit="mm" bold>{fmt(r.Di, 0)}</Row>}
          <Row label={tipo === 'hembra' ? '(1) a · longitud mínima de inserción (tabla 4G-2)' : 'Longitud de solape / inserción'} color={C.mid} unit="mm">{tipo === 'hembra' ? String(aEmbocadura(dnv)) : '50'}</Row>
          {tipo === 'flex'
            ? <>
              <Row label="⑥ Material · espirotubo flexible de fibra de vidrio con PVC y refuerzo helicoidal de acero (tabla 2D-5)" color={C.mid} unit="">{null}</Row>
              <Row label="② Abrazadera · espesor de unión (tabla 2D-3)" color={C.mid} unit="mm">{r.abrazadera?.espesor ?? ''}</Row>
              <Row label="② Material · abrazadera (acero, zincada)" color={C.mid} unit="">{null}</Row>
            </>
            : <>
              {rem.filas(Math.PI * (tipo === 'macho' ? r.De : r.Di))}
              {filasMat(4, 5, ...(tipo === 'hembra' ? [3 as const] : []))}
            </>}
          {notaJ(tipo === 'flex' ? 'Para soldaduras ver hoja 1B. Para materiales tabla 2D-1; valores tabla 2D-4.'
            : tipo === 'macho' ? 'Para soldaduras ver hoja 1B. Usar cuando no se requiere desmontaje. Medidas ØDe = ØDN − 2 según tabla 2D-4; materiales tabla 2D-1. Remaches ≤ 40 mm entre centros.'
            : 'Para soldaduras ver hoja 1B. (1) Valor mínimo «a» según tabla 4G-2 (30 mm hasta ØDN 125, 40 mm para ØDN 160 o más). Usar cuando no se requiere desmontaje. El manguito hembra (chapa galvanizada de 3 mm, ③) se monta sobre la pieza («fitting», p. ej. un codo comercial); medidas ØDi = ØDN + 2 según tabla 2D-4. Remaches ≤ 40 mm entre centros.')}
          <Fila3D id={'jnc-' + tipo} escena={escenaJuntaCircNoAc({ dn: dnv, tipo, a: tipo === 'hembra' ? aEmbocadura(dnv) : undefined })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
export const JuntaCircFlex = () => <JuntaCircBase tipo="flex" />;
export const JuntaCircMacho = () => <JuntaCircBase tipo="macho" />;
export const JuntaCircHembra = () => <JuntaCircBase tipo="hembra" />;


export function JuntaRectNoAcustica() {
  const [tipo, setTipo] = usePS<'bridada' | 'acoplamiento' | 'soldada'>('jnr.tipo', 'bridada'), [a, setA] = usePS('jnr.a', ''), [b, setB] = usePS('jnr.b', '');
  const av = parseNum(a), bv = parseNum(b), ok = av != null && bv != null && av > 0 && bv > 0, r = ok ? juntaRectNoAcustica(av, bv) : null, rem = useRemache('jnr');
  const v = { AxB: ok ? `${cn(av)} × ${cn(bv)}` : null, GxH: r ? `${cn(r.G)} × ${cn(r.H)}` : null, JxK: r ? `${cn(r.J)} × ${cn(r.K)}` : null };
  const img = tipo === 'bridada' ? <FotoCotas cfg={COTAS['jn-brida']} alt="Unión bridada (det. 2F-1)" style={{ flex: '0 1 90%' }} v={v} />
    : tipo === 'acoplamiento' ? <FotoCotas cfg={COTAS['jn-acopl']} alt="Acoplamiento entre conductos no estancos (det. 2F-2)" style={{ flex: '0 1 70%' }} v={v} />
    : <FotoCotas cfg={COTAS['jn-sold']} alt="Unión soldada (det. 2F-3)" style={{ flex: '0 1 75%' }} v={v} />;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>JUNTAS RECTANGULARES NO ACÚSTICAS</th></tr></thead>
        <tbody>
          {fotoJ(img)}
          <Row label="Tipo de junta" color={C.in} unit=""><select value={tipo} onChange={e => setTipo(e.target.value as any)} style={selJ}><option value="bridada">Bridada (2F-1)</option><option value="acoplamiento">Acoplamiento (2F-2)</option><option value="soldada">Soldada (2F-3)</option></select></Row>
          <Row label="A · alto nominal del conducto" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="B · ancho nominal del conducto" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="E × F = (A+2) × (B+2) · dimensión interior" color={C.mid} unit="mm">{r ? `${fmt(r.E, 0)} × ${fmt(r.F, 0)}` : ''}</Row>
          {tipo === 'acoplamiento' && <>
            <Row label="G × H · dimensión exterior = A × B" color={C.out} unit="mm" bold>{r ? `${fmt(r.G, 0)} × ${fmt(r.H, 0)}` : ''}</Row>
            <Row label="J × K = (G+2) × (H+2) · dimensión interior del manguito" color={C.out} unit="mm" bold>{r ? `${fmt(r.J, 0)} × ${fmt(r.K, 0)}` : ''}</Row>
            <Row label="Ancho del acoplamiento / solape mínimo" color={C.mid} unit="mm">{`${ACOPLAMIENTO.ancho} / ${ACOPLAMIENTO.solape}`}</Row>
            {rem.filas(r ? 2 * (r.G + r.H) : null)}
            {filasMat(3, 4, 5)}
          </>}
          {tipo === 'bridada' && <>
            <Row label="Distancias mínimas desde la brida (conducto ensamblado / fabricado)" color={C.mid} unit="mm">{`${BRIDADA.minBrida} / ${BRIDADA.minManguito}`}</Row>
            {filasMat(4, 5)}
          </>}
          {tipo === 'soldada' && <Row label="Unión soldada a tope de conductos fabricados A × B" color={C.mid} unit="">sin elementos adicionales</Row>}
          {notaJ(tipo === 'acoplamiento' ? 'Coupling joint, hasta ND 250 equivalente. J × K = (G+2) × (H+2) según tabla 2D-4. Remaches ≤ 40 mm entre centros.' : tipo === 'bridada' ? 'Unión bridada entre conducto/equipamiento estanco o no estanco y conducto fabricado o ensamblado. Para las bridas ver hojas 6A y 7A (apartado ' + SECCIONES.find(x => x.sub === 'bridas')!.num + ').' : 'Para detalles de soldadura ver hoja 1B.')}
          <Fila3D id="jnr" escena={ok ? escenaJuntaRectNoAc({ tipo, A: av!, B: bv! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function JuntaBridaFab() {
  const [dn, setDn] = useDn('jnb.dn', ''), dnv = parseNum(dn), ok = dnv != null && dnv > 0;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>UNIÓN BRIDADA CON CONDUCTO FABRICADO NWT (FLANGED JOINT ASSY, DET. 2A-3)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS['jn-flanged']} alt="Unión bridada con conducto fabricado (det. 2A-3)" style={{ flex: '0 1 90%' }} v={{ DN: ok ? cn(dnv) : null }} />)}
          <Row label="ØDN · diámetro nominal del conducto / equipo" color={C.in} unit="mm"><input value={dn} onChange={e => setDn(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Distancia mínima desde la brida hasta el inicio de la transformación (35 MIN)" color={C.mid} unit="mm">{BRIDADA.minManguito}</Row>
          <Row label="Distancia mínima desde la brida (10 MIN)" color={C.mid} unit="mm">{BRIDADA.minBrida}</Row>
          {filasMat(4, 5)}
          {notaJ('Unión bridada entre conducto/equipamiento estanco o no estanco (WT o NWT) y conducto fabricado NWT. Para las bridas ver hojas 6A y 7A (apartado 6.2). El sellador ④ y la cinta ⑤ no son evaluables (no se cuantifican). Materiales tabla 2D-1.')}
          <Fila3D id="jnb" escena={ok ? escenaJuntaBridaFab({ dn: dnv! }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}

export function JuntaManguito() {
  const [circ, setCirc] = usePS<'circular' | 'rectangular'>('jnm.tipo', 'circular'), [dn, setDn] = useDn('jnm.dn', ''), [a, setA] = useDa('jnm.a', ''), [b, setB] = useDb('jnm.b', '');
  const dnv = parseNum(dn), av = parseNum(a), bv = parseNum(b), rem = useRemache('jnm');
  const c = circ === 'circular', ok = c ? dnv != null && dnv > 0 : av != null && bv != null && av > 0 && bv > 0;
  const Di = c && ok ? dnv! + 2 : null, E = !c && ok ? av! + 2 : null, F = !c && ok ? bv! + 2 : null;
  const dim = c ? (ok ? `ØDN = ${cn(dnv)}\nØDi = ${cn(Di)}` : null) : ok ? `A × B = ${cn(av)} × ${cn(bv)}\nE × F = ${cn(E)} × ${cn(F)}` : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>JUNTA CON MANGUITO (BUSHED JOINT, DET. 2E-2)</th></tr></thead>
        <tbody>
          {fotoJ(<FotoCotas cfg={COTAS['jn-bushed']} alt="Junta con manguito (det. 2E-2)" style={{ flex: '0 1 90%' }} v={{ dim }} />)}
          <Row label="Tipo de conducto" color={C.in} unit=""><select value={circ} onChange={e => setCirc(e.target.value as any)} style={selJ}><option value="circular">Circular</option><option value="rectangular">Rectangular</option></select></Row>
          {c
            ? <Row label="ØDN · diámetro nominal" color={C.in} unit="mm"><input value={dn} onChange={e => setDn(e.target.value)} inputMode="decimal" style={field} /></Row>
            : <>
              <Row label="A · alto nominal" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
              <Row label="B · ancho nominal" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
            </>}
          {c
            ? <Row label="ØDi = ØDN + 2 · diámetro interior del manguito" color={C.out} unit="mm" bold>{Di != null ? fmt(Di, 0) : ''}</Row>
            : <Row label="E × F = (A+2) × (B+2) · dimensión interior del manguito" color={C.out} unit="mm" bold>{E != null ? `${fmt(E, 0)} × ${fmt(F!, 0)}` : ''}</Row>}
          <Row label="Ancho del manguito / distancia mínima al borde del conducto" color={C.mid} unit="mm">{`${MANGUITO.ancho} / ${MANGUITO.minimoBorde}`}</Row>
          {rem.filas(ok ? (c ? Math.PI * (dnv! + 2) : 2 * (av! + bv!)) : null)}
          {filasMat(4, 5)}
          {notaJ('Usar solo en conductos no estancos y cuando la unión bridada no sea factible. Material y espesor del manguito como los conductos (tablas 2D-1 y 2E-1).')}
          <Fila3D id="jnm" escena={ok ? escenaJuntaRectNoAc({ tipo: 'manguito', A: c ? 0 : av!, B: c ? 0 : bv!, circ: c, dn: c ? dnv! : undefined }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}


export function UnionMetu() {
  const [serie, setSerie] = usePS<SerieMetu>('jnx.serie', 'M3'), [a, setA] = usePS('jnx.a', ''), [b, setB] = usePS('jnx.b', '');
  const av = parseNum(a), bv = parseNum(b), ok = av != null && bv != null && av > 0 && bv > 0, lado = ok ? Math.max(av!, bv!) : null;
  const perf = perfilMetu(serie, lado), ia = ok ? metuIntermedias(av!) : null, ib = ok ? metuIntermedias(bv!) : null;
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>UNIÓN BRIDA METU M2 / M3 (DET. 2F-4)</th></tr></thead>
        <tbody>
          {fotoJ(<><FotoCotas cfg={COTAS['jn-metu']} alt="Unión con brida METU (det. 2F-4)" style={{ flex: '0 1 52%' }} v={{ AxB: ok ? `${cn(av)} × ${cn(bv)}` : null }} /><img loading="lazy" decoding="async" src="./img/jn-metu-tabla.png" alt="Tabla 2G-1a: perfiles METU" style={{ flex: '0 1 45%', minWidth: 0, maxWidth: '100%', height: 'auto' }} /></>)}
          <Row label="Serie de perfil" color={C.in} unit=""><select value={serie} onChange={e => setSerie(e.target.value as SerieMetu)} style={selJ}><option value="M2">METU M2 (perfil 20 mm)</option><option value="M3">METU M3 (perfil 30 mm)</option></select></Row>
          <Row label="A · alto nominal del conducto" color={C.in} unit="mm"><input value={a} onChange={e => setA(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="B · ancho nominal del conducto" color={C.in} unit="mm"><input value={b} onChange={e => setB(e.target.value)} inputMode="decimal" style={field} /></Row>
          <Row label="Mayor dimensión del conducto" color={C.mid} unit="mm">{lado != null ? fmt(lado, 0) : ''}</Row>
          <Row label="⑦ Material · juego de brida rectangular METU" color={C.mid} unit="">{`altura ${METU_ALTURA[serie]} mm`}</Row>
          <Row label="Altura del perfil" color={C.out} unit="mm" bold>{String(METU_ALTURA[serie])}</Row>
          <Row label="Perfil (espesor de chapa) recomendado" color={C.out} unit="" bold>{!ok ? '' : perf ? perf.join(' / ') : 'sin requisito en tabla (< ' + (serie === 'M2' ? '1000' : '1200') + ' mm)'}</Row>
          <Row label={`Juntas intermedias en el lado A (separación ≤ ${METU_SEP_MAX} mm)`} color={C.out} unit="ud" bold>{ia ? `${ia.n}  (paso ${fmt(ia.paso, 0)} mm)` : ''}</Row>
          <Row label={`Juntas intermedias en el lado B (separación ≤ ${METU_SEP_MAX} mm)`} color={C.out} unit="ud" bold>{ib ? `${ib.n}  (paso ${fmt(ib.paso, 0)} mm)` : ''}</Row>
          <Row label="Presión de trabajo máxima" color={C.mid} unit="Pa">{String(METU_PRESION)}</Row>
          {notaJ('Tabla 2G-1a: el perfil se elige según la mayor dimensión del conducto («desde X mm»). Se disponen tantas juntas intermedias como sean necesarias con separación máxima de 330 mm. Detalle de montaje 2G-1a; para materiales tabla 2G-1.')}
          <Fila3D id="jnx" escena={ok ? escenaJuntaRectNoAc({ tipo: 'metu', A: av!, B: bv!, h: METU_ALTURA[serie] }) : null} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}



// ---- Materiales y valores de las juntas no acústicas (tablas 2D-1 a 2D-5) ----
export function MaterialesJuntasNoAcusticas() {
  const unionTxt = (m: MatRemache) => MAT_REM[m];
  return (
    <Ampliable>
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={3} style={{ background: C.head, color: '#111', padding: 6 }}>JUNTAS NO ACÚSTICAS: MATERIALES Y VALORES (TABLAS 2D-1 A 2D-5)</th></tr></thead>
        <tbody>
          {tablaMat(['VALOR (TABLA 2D-4)', 'DEFINICIÓN'], [
            ['ØDN', 'Diámetro nominal'], ['ØDe', 'ØDN − 2'], ['ØDi', 'ØDN + 2'],
            ['A × B', 'Dimensión nominal'], ['E × F', 'Dimensión interior = (A + 2) × (B + 2)'],
            ['G × H', 'Dimensión exterior'], ['J × K', 'Dimensión interior = (G + 2) × (H + 2)'],
          ])}
          {tablaMat(['ID', 'DESCRIPCIÓN (TABLA 2D-1)', 'REFERENCIA'], [
            [1, 'Remache pop cerrado Ø4,8 (1)', 'Tabla 2D-2'],
            [2, 'Abrazadera de tornillo sin fin, acero zincado', 'Tabla 2D-3'],
            [3, 'Chapa de acero galvanizado de 3 mm', ''],
            [4, 'Sellador EC-750 «3M»', ''],
            [5, 'Cinta adhesiva Tesaband-655 de 38 mm', ''],
            [6, 'Tubo flexible de fibra de vidrio con PVC y refuerzo helicoidal de acero', 'Tabla 2D-5'],
          ])}
          {tablaMat(['ID', 'ØDN (TABLA 2D-5)', 'DESCRIPCIÓN'], Object.keys(JUNTA_ESPIRO).map((d, i) => [i === 0 ? 6 : '', d, i === 0 ? 'Tubo flexible disponible' : '']))}
          {tablaMat(['ID', 'UNIÓN (TABLA 2D-2)', 'ESPESOR DE LA UNIÓN (mm)'], REMACHES.map((r, i) => [i === 0 ? 1 : '', unionTxt(r.mat), `${r.min > 0 ? r.min + ' – ' : '≤ '}${r.max}`]))}
          {tablaMat(['ID', 'ØDN (TABLA 2D-3)', 'ESPESOR DE LA UNIÓN (mm)'], Object.entries(ABRAZADERA).map(([d, x], i) => [i === 0 ? 2 : '', d, x.espesor]))}
          <Row label="(1) Separación máxima entre centros de remaches" color={C.mid} unit="mm">{String(REMACHE_SEP_MAX)}</Row>
          {notaJ('(1) Los remaches se separarán como máximo 40 mm entre centros. Materiales: tabla 2D-1; remaches: tabla 2D-2; abrazaderas: tabla 2D-3; valores: tabla 2D-4; tubo flexible: tabla 2D-5.')}
          <Fila3D id="jnmat" escena={escenaJuntaCircNoAc({ dn: 160, tipo: 'flex' })} />
        </tbody>
      </table>
    </Card>
    </Ampliable>
  );
}
