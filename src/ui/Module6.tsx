import { arbolFichas } from './fichas3d';
import { tr, useLang } from '../i18n';
import { enviarInsertar3d, ES_VISOR } from './sync3d';
import { cfgRejillaDeCalc } from '../engine/rejImp';
import { useStore } from '../store';
import React, { Suspense } from 'react';
import { useEffect, useState } from 'react';
import { Button, Card, Input, Text, Title3 } from '@fluentui/react-components';
import { lazyRetry } from './lazyRetry';
import { useFavM6 } from './favM6';
import { AvisoCompat, useTipoTrab } from './AvisoCompat';
import { AsistenteConjunto } from './AsistenteConjunto';
import { TIPOS, compDeSub, type TipoId } from '../engine/compat';
import { useConj } from './conjM6';
import * as ENG from '../engine/components';
import { plenumMBB, TERM_ILKNF, TERM_ILRNU, TERM_ESNU } from '../engine/components';
import { CasoJson } from './CasoJson';
import { fijarFicha } from '../calcState';
import { SECCIONES, buscarSecciones, type SubM6 } from './seccionesM6';
import { numVista } from './numVista';
import { UnaPagina, C, CODOS_DET, T, TituloCtx, cell, cellT, field, fmt, pn } from './m6common';
export { SECCIONES };
export type { SubM6 };

const BridaCircularNoEstanca = lazyRetry(() => import('./m6_bridas').then(m => ({ default: m.BridaCircularNoEstanca })));
const BridaRectangular = lazyRetry(() => import('./m6_bridas').then(m => ({ default: m.BridaRectangular })));
const BridaRectangularMallas = lazyRetry(() => import('./m6_bridas').then(m => ({ default: m.BridaRectangularMallas })));
const BridaCircularTipo2 = lazyRetry(() => import('./m6_bridas').then(m => ({ default: m.BridaCircularTipo2 })));
const BusquedaDN = lazyRetry(() => import('./m6_linea').then(m => ({ default: m.BusquedaDN })));
const Montaje3D = lazyRetry(() => import('./m6_montaje').then(m => ({ default: m.Montaje3D })));
const MontajeLinea = lazyRetry(() => import('./m6_linea').then(m => ({ default: m.MontajeLinea })));
const CorteTramos = lazyRetry(() => import('./m6_tramos').then(m => ({ default: m.CorteTramos })));
const DamperPag = lazyRetry(() => import('./m6_dampers').then(m => ({ default: m.DamperPag })));
const MontajeDampers = lazyRetry(() => import('./m6_dampers').then(m => ({ default: m.MontajeDampers })));
const DiafragmaPag = lazyRetry(() => import('./m6_dampers').then(m => ({ default: m.DiafragmaPag })));
const PlenumMBB = lazyRetry(() => import('./m6_dif').then(m => ({ default: m.PlenumMBB })));
const DifusorPKA = lazyRetry(() => import('./m6_dif').then(m => ({ default: m.DifusorPKA })));
const RejillasImpulsion = lazyRetry(() => import('./m6_rejImp').then(m => ({ default: m.RejillasImpulsion })));
const RejillaGS23 = lazyRetry(() => import('./m6_dif').then(m => ({ default: m.RejillaGS23 })));
const MontajePlenums = lazyRetry(() => import('./m6_dif').then(m => ({ default: m.MontajePlenums })));
const CodosRectangulares = lazyRetry(() => import('./m6_geom').then(m => ({ default: m.CodosRectangulares })));
const CodoGajos = lazyRetry(() => import('./m6_geom').then(m => ({ default: m.CodoGajos })));
const Derivaciones = lazyRetry(() => import('./m6_geom').then(m => ({ default: m.Derivaciones })));
const TransicionCircular = lazyRetry(() => import('./m6_geom').then(m => ({ default: m.TransicionCircular })));
const TransicionRectangular = lazyRetry(() => import('./m6_geom').then(m => ({ default: m.TransicionRectangular })));
const TransicionCircRect = lazyRetry(() => import('./m6_geom').then(m => ({ default: m.TransicionCircRect })));
const JuntaFlexCirc = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.JuntaFlexCirc })));
const JuntaFlexRect = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.JuntaFlexRect })));
const JuntaFlexEstCirc = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.JuntaFlexEstCirc })));
const JuntaFlexEstRect = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.JuntaFlexEstRect })));
const MaterialesJuntasFlex = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.MaterialesJuntasFlex })));
const TapaEstancaAcero = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.TapaEstancaAcero })));
const TapaEstancaEstructural = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.TapaEstancaEstructural })));
const TapaRapida = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.TapaRapida })));
const InspeccionRD21 = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.InspeccionRD21 })));
const InspeccionIRD = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.InspeccionIRD })));
const InspeccionIRRD = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.InspeccionIRRD })));
const InspeccionMontaje = lazyRetry(() => import('./m6_reg').then(m => ({ default: m.InspeccionMontaje })));
const SoportesTipos = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.SoportesTipos })));
const SoportesReglas = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.SoportesReglas })));
const SondaTemp = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.SondaTemp })));
const Termostato = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.Termostato })));
const SondaPT100 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.SondaPT100 })));
const WeatherA = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.WeatherA })));
const WeatherBC = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.WeatherBC })));
const AisClaseA1 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.AisClaseA1 })));
const AisClaseA2 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.AisClaseA2 })));
const AisClaseA3 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.AisClaseA3 })));
const EmcFiltro = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.EmcFiltro })));
const EmcMontaje = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.EmcMontaje })));
const EmcDetalles = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.EmcDetalles })));
const CfSeleccion = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfSeleccion })));
const CfMamparoA1 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfMamparoA1 })));
const CfMamparoA2 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfMamparoA2 })));
const CfMamparoA3 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfMamparoA3 })));
const CfCubiertaA1 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfCubiertaA1 })));
const CfCubiertaA2 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfCubiertaA2 })));
const CfCubiertaA3 = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfCubiertaA3 })));
const CfMamparoB = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfMamparoB })));
const CfCompuerta = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.CfCompuerta })));
const ValvulaGPD = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.ValvulaGPD })));
const DrenajePlenum = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.DrenajePlenum })));
const WeatherScreen = lazyRetry(() => import('./m6_weather').then(m => ({ default: m.WeatherScreen })));
const AnilloRejilla = lazyRetry(() => import('./m6_weather').then(m => ({ default: m.AnilloRejilla })));
const SeparadorAgua = lazyRetry(() => import('./m6_nuevos').then(m => ({ default: m.SeparadorAgua })));
const JuntaCircFlex = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.JuntaCircFlex })));
const JuntaCircMacho = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.JuntaCircMacho })));
const JuntaCircHembra = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.JuntaCircHembra })));
const MaterialesJuntasNoAcusticas = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.MaterialesJuntasNoAcusticas })));
const JuntaRectNoAcustica = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.JuntaRectNoAcustica })));
const JuntaBridaFab = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.JuntaBridaFab })));
const ConjuntoMontaje = lazyRetry(() => import('./m6_conjMont').then(m => ({ default: m.ConjuntoMontaje })));
const JuntaManguito = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.JuntaManguito })));
const UnionMetu = lazyRetry(() => import('./m6_juntas').then(m => ({ default: m.UnionMetu })));
const ComprobadorNotas = lazyRetry(() => import('./m6_notas').then(m => ({ default: m.ComprobadorNotas })));
const NotasGenerales = lazyRetry(() => import('./m6_notas').then(m => ({ default: m.NotasGenerales })));
const NwtHelicoidal = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.NwtHelicoidal })));
const NwtReduccion = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.NwtReduccion })));
const NwtAcoplamiento = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.NwtAcoplamiento })));
const NwtCodo = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.NwtCodo })));
const NwtDerivacion = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.NwtDerivacion })));
const Deriv90Comercial = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.Deriv90Comercial })));
const Deriv90Aislada = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.Deriv90Aislada })));
const CodoAislado = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.CodoAislado })));
const CodoSoldable = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.CodoSoldable })));
const EspiroAislado = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.EspiroAislado })));
const DuctoRect = lazyRetry(() => import('./m6_rect').then(m => ({ default: m.DuctoRect })));
const DuctoEstanco = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.DuctoEstanco })));
const TaponMacho = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.TaponMacho })));
const TaponHembra = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.TaponHembra })));
const AcoplamientoHembra = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.AcoplamientoHembra })));
const AcoplamientoMacho = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.AcoplamientoMacho })));
const ReduccionHH = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.ReduccionHH })));
const CodoDosRadios = lazyRetry(() => import('./m6_nwt').then(m => ({ default: m.CodoDosRadios })));
const PenetracionTipo2 = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.PenetracionTipo2 })));
const PenetracionTipo1 = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.PenetracionTipo1 })));
const PenetracionTipo3 = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.PenetracionTipo3 })));
const PenetracionTipo45 = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.PenetracionTipo45 })));
const SpoolCompensacion = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.SpoolCompensacion })));
const TuboAceroCompensacion = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.TuboAceroCompensacion })));
const CodoAcero = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.CodoAcero })));
const JuntaPasamuros = lazyRetry(() => import('./m6_pen').then(m => ({ default: m.JuntaPasamuros })));
const MallaCircular = lazyRetry(() => import('./m6_term').then(m => ({ default: m.MallaCircular })));
const TerminalCircular = lazyRetry(() => import('./m6_term').then(m => ({ default: m.TerminalCircular })));
const TerminalRectangular = lazyRetry(() => import('./m6_term').then(m => ({ default: m.TerminalRectangular })));
const TerminalComercial = lazyRetry(() => import('./m6_term').then(m => ({ default: m.TerminalComercial })));
const BellmouthCircular = lazyRetry(() => import('./m6_term').then(m => ({ default: m.BellmouthCircular })));
const BellmouthRectangular = lazyRetry(() => import('./m6_term').then(m => ({ default: m.BellmouthRectangular })));
const Difusor234 = lazyRetry(() => import('./m6_term').then(m => ({ default: m.Difusor234 })));
const CajaSuministro = lazyRetry(() => import('./m6_term').then(m => ({ default: m.CajaSuministro })));
const MaterialesNoComerciales = lazyRetry(() => import('./m6_term').then(m => ({ default: m.MaterialesNoComerciales })));
const Koolair21 = lazyRetry(() => import('./m6_term').then(m => ({ default: m.Koolair21 })));
const RejillaAVR = lazyRetry(() => import('./m6_term').then(m => ({ default: m.RejillaAVR })));
const MallaRectangular = lazyRetry(() => import('./m6_term').then(m => ({ default: m.MallaRectangular })));
const ValvulaMariposa = lazyRetry(() => import('./m6_valv').then(m => ({ default: m.ValvulaMariposa })));
const CodoValvula = lazyRetry(() => import('./m6_valv').then(m => ({ default: m.CodoValvula })));
const MaterialesValvulas = lazyRetry(() => import('./m6_valv').then(m => ({ default: m.MaterialesValvulas })));

/** Imagen representativa de cada apartado de primer nivel (portada de «6 · Componentes»). */
import { RENDER3D } from './render3d';
import { Giro3D } from './Giro3D';
import { BarraDim } from './dimTrabajo';
import { HerramientasFicha } from './m6_herram';
import { subsRelacionados } from '../engine/relaciones';
import { buscarPorMedida } from '../engine/buscaMedidas';
const IMG_PORTADA: Record<string, string> = {
  acoplamientos: 'nwt-acopl', bridas: 'brida-circular', codos: 'codo90a', conductos: 'nwt-helic', dampers: 'dmp20f', derivaciones: 'nwt-deriv', difusores: 'dif12a1',
  juntas: 'jn-bushed', soportes: 'sop-17v', sondas: 'sonda-18h', weatherAir: 'wal-19a', aisClaseA: 'ais-23a', emcFiltro: 'emc-28a', penCF: 'cf-29a', gpd: 'gpd-30a', drenPlenum: 'dren-31a', sepAgua: 'sep-34a', juntasFlex: 'jf-13a1', tapas: 'tapa-14b', pasamuros: 'junta-pasamuros1', mallas: 'mallacirc', penetraciones: 'pen1', reduccionesP: 'nwt-red', tapones: 'taponq',
  terminales: 'termcirc', busquedaDN: 'portada-dn', montaje3d: 'portada-m3d', transiciones: 'trans-circ', valvulas: 'vm24a1',
};

/** Imagen de cada subapartado (miniatura en la página de su apartado). */
const IMG_HIJO: Record<string, string> = {
  sopTipos: 'sop-17v', sopReglas: 'sop-17u', sonda18h: 'sonda-18h', term18j: 'term-18j', sonda18r: 'sonda-18r', walA: 'wal-19a', walBC: 'wal-19b', ais1: 'ais-23a', ais2: 'ais-23b', ais3: 'ais-23c', emc1: 'emc-28a', emc2: 'emc-28b', emc3: 'emc-28c', cfSel: 'cf-29a', cfMA1: 'cf-29a', cfMA2: 'cf-29b', cfMA3: 'cf-29c', cfCA1: 'cf-29d', cfCA2: 'cf-29e', cfCA3: 'cf-29f', cfMB: 'cf-29g', cfComp: 'cf-29a',
  jnFlex: 'jn-flex', jnMacho: 'jn-male', jnHembra: 'jn-female', jnRect: 'jn-brida', jnManguito: 'jn-bushed', jnBridaFab: 'jn-flanged', jnMetu: 'jn-metu', jfCirc: 'jf-13a1', jfRect: 'jf-13b1', jfEstCirc: 'jf-13c', jfEstRect: 'jf-13d', tapaEstAcero: 'tapa-14a', tapaEstEstr: 'tapa-14b', tapaRapida: 'tapa-14d', inspRD21: 'ins-27a', inspIRD: 'ins-27b', inspIRRD: 'ins-27c', inspMontaje: 'ins-14j1',
  transCirc: 'trans-circ',
  transCircRect: 'trans-circrect',
  transRect: 'trans-rect',
  acoplamiento: 'nwt-acopl',
  acopHembra: 'acophembra',
  acopMacho: 'acopmacho',
  cAis15: 'codo15a',
  cAis30: 'codo30a',
  cAis45: 'codo45a',
  cAis60: 'codo60a',
  cAis90: 'codo90a',
  cGajos: 'codo-gajos',
  ce0: 'nwt-codo-15',
  ce1: 'nwt-codo-30',
  ce2: 'nwt-codo-45',
  cSold45: 'csold45',
  ce3: 'nwt-codo-60',
  ce4: 'nwt-codo-90c',
  cSold90: 'csold90',
  ce5: 'nwt-codo-90l',
  cDoble: 'codo-2r',
  cRect: 'codo-rect-a',
  espirotubo: 'nwt-helic',
  espiroAis: 'espiroais',
  espiroAc: 'espiroac',
  estanco: 'estanco',
  ductoRect: 'drc',
  dmpReg: 'dmp20f',
  dmpEst: 'dmp20g',
  dmpAnti: 'dmp20h',
  dmpRegAis: 'dmp20i',
  diafragma: 'dmp20b',
  dmpEstAis: 'dmp20j',
  dmpAntiAis: 'dmp20k',
  dmpMontaje: 'dmp20l',
  deriv45: 'nwt-deriv',
  derivCon: 'deriv-cc',
  deriv90a: 'der90a',
  deriv90: 'der90',
  derivGen: 'deriv-rr',
  difus234: 'dif12a1',
  difPKA: 'dif22b',
  plenumMBB: 'dif22a1',
  rejGS23: 'dif22c',
  montaje22d: 'dif22d1',
  mallaCirc: 'mallacirc',
  mallaRect: 'mallarect',
  pCod: 'codo-acero',
  pT1: 'pen1',
  pT2: 'penetracion-tipo2',
  pT3: 'pen3',
  pT45: 'pen45',
  pTub: 'tubo-det', pSpool: 'tubo-det',
  redHH: 'redhh',
  reducciones: 'nwt-red',
  taponH: 'taponr',
  taponM: 'taponq',
  matNoCom: 'term8e1',
  koolair: 'koo12e1',
  bellCirc: 'bellcirc',
  bellRect: 'bellrect1',
  termCirc: 'termcirc',
  rejExt: 'rej12c1',
  termIlrnu: 'term21a2',
  rejSum: 'rej12b1',
  termEsnu: 'term21a3',
  termIlknf: 'term21a1',
  termRect: 'termrect1',
  vmValvula: 'vm24a1',
  vmCodo: 'vm24a2',
  vmMat: 'vm24a3',
};

const AvisoResp = () => <Text weight="bold" size={400} data-testid="aviso-resp" style={{ color: 'var(--err)', textTransform: 'uppercase' }}>Usar bajo su responsabilidad</Text>;

function ConjuntoMasas() {
  const { items, set, del, clear } = useConj();
  const tot = items.reduce((a, x) => a + x.masa * x.cant, 0), uds = items.reduce((a, x) => a + x.cant, 0);
  const inp: React.CSSProperties = { ...field, width: '100%', textAlign: 'left' };
  return (
    <Card style={{ padding: 0, overflow: 'hidden', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 16 }}>
        <thead><tr><th colSpan={5} style={{ background: C.head, color: '#111', padding: 6 }}>CONJUNTO DE COMPONENTES · SUMA DE MASAS</th></tr>
          <tr style={{ background: C.head, color: '#111' }}><th style={cell}>Descripción (editable)</th><th style={cell}>m · masa unitaria (kg)</th><th style={cell}>Cantidad</th><th style={cell}>Subtotal (kg)</th><th style={cell} /></tr></thead>
        <tbody>
          {items.length === 0 && <tr><td colSpan={5} style={{ ...cell, background: C.in }}>Vacío. En cualquier ficha con una fila «m · masa» pulsa «＋ conjunto» para añadirla aquí.</td></tr>}
          {items.map(x => (
            <tr key={x.id} data-testid="conj-fila">
              <td style={{ ...cell, background: C.in }}><input style={inp} value={x.nombre} onChange={e => set(x.id, { nombre: e.target.value })} /></td>
              <td style={{ ...cell, background: C.in, textAlign: 'right' }}><input style={{ ...field, width: 90 }} inputMode="decimal" defaultValue={fmt(x.masa, 2)} onBlur={e => { const v = pn(e.target.value); if (Number.isFinite(v) && v >= 0) set(x.id, { masa: v }); else e.target.value = fmt(x.masa, 2); }} /></td>
              <td style={{ ...cell, background: C.in, textAlign: 'right' }}><input style={{ ...field, width: 60 }} inputMode="numeric" defaultValue={String(x.cant)} onBlur={e => { const v = Math.round(pn(e.target.value)); if (Number.isFinite(v) && v >= 1) set(x.id, { cant: v }); else e.target.value = String(x.cant); }} /></td>
              <td style={{ ...cell, background: C.out, textAlign: 'right', fontWeight: 700 }}>{fmt(x.masa * x.cant, 2)}</td>
              <td style={{ ...cell, textAlign: 'center' }}><button title="Quitar" onClick={() => del(x.id)} style={{ cursor: 'pointer' }}>✕</button></td>
            </tr>
          ))}
          <tr style={{ background: C.out, fontWeight: 700 }}><td style={cell}>M total del conjunto ({uds} ud.)</td><td style={cell} /><td style={cell} /><td style={{ ...cell, textAlign: 'right' }} data-testid="conj-total">{fmt(tot, 2)}</td><td style={{ ...cell, textAlign: 'center' }}>kg</td></tr>
          <tr><td colSpan={5} style={{ ...cell, background: '#fff' }}><div className="no-print" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Button size="small" disabled={!items.length} onClick={() => { if (window.confirm('¿Vaciar el conjunto?')) clear(); }}>Vaciar conjunto</Button><Text size={200} style={{ color: '#444' }}>Se guarda en este navegador. La masa de cada componente es la de su ficha (sin juntas, tornillería ni aislamiento adicional, salvo que la ficha los incluya).</Text></div></td></tr>
        </tbody>
      </table>
    </Card>
  );
}

/** Series de ØDN de cada componente (se leen de las tablas del motor, así que siempre coinciden con las fichas). */
const SERIES_DN: { sub: SubM6; nom: string; dn: number[] }[] = [
  { sub: 'espirotubo', nom: 'Espirotubo comercial (4A-2)', dn: ENG.ESPIRO_DIAMETROS }, { sub: 'espiroAis', nom: 'Espirotubo aislado (4S-1)', dn: ENG.ESPIRO_AIS_DN }, { sub: 'espiroAc', nom: 'Espirotubo con aislamiento acústico (4T-1)', dn: ENG.ESPIRO_AC_DN },
  { sub: 'estanco', nom: 'Conducto estanco al agua (4U-2)', dn: ENG.DUCTO_ESTANCO_DN }, { sub: 'ce0', nom: 'Codos y derivaciones espirotubo (NWT 4G-2)', dn: ENG.NWT_DN }, { sub: 'cAis45', nom: 'Codos aislados', dn: ENG.CODO_AIS_DN },
  { sub: 'cSold90', nom: 'Codos de radio corto soldables', dn: ENG.CODO_SOLD_DN }, { sub: 'acopMacho', nom: 'Acoplamiento macho aislado', dn: ENG.ACOP_MACHO_DN }, { sub: 'acopHembra', nom: 'Acoplamiento hembra aislado', dn: ENG.ACOP_HEMBRA_DN },
  { sub: 'taponM', nom: 'Tapón macho aislado', dn: ENG.TAPON_MACHO_DN }, { sub: 'taponH', nom: 'Tapón hembra aislado', dn: ENG.TAPON_HEMBRA_DN }, { sub: 'jnFlex', nom: 'Juntas circulares', dn: ENG.JUNTA_DN },
  { sub: 'dmpReg', nom: 'Dampers (hojas 20)', dn: ENG.DAMPER_DN }, { sub: 'difPKA', nom: 'Difusor PKA (22B)', dn: ENG.DIF_PKA_DN }, { sub: 'plenumMBB', nom: 'Plenum MBB, ØDN1 (22A)', dn: ENG.PLENUM_DN1 },
  { sub: 'vmValvula', nom: 'Válvula de mariposa, ND (24B)', dn: ENG.VALVULA_ND }, { sub: 'pTub', nom: 'Tubo de acero para compensaciones', dn: ENG.TUBO_DN }, { sub: 'pCod', nom: 'Codos de acero para compensaciones', dn: ENG.CODOS_ACERO_DN },
];

function SeriesDN({ ir }: { ir?: (num: string) => void }) {
  const cols = [...new Set(SERIES_DN.flatMap(x => x.dn))].sort((a, b) => a - b);
  const th: React.CSSProperties = { ...cellT, background: C.head, textAlign: 'center', padding: '2px 4px', fontSize: 12 };
  return (
    <Card style={{ padding: 0, overflow: 'auto', width: '100%', minWidth: 0 }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr><th style={{ ...th, textAlign: 'left', position: 'sticky', left: 0, minWidth: 280 }}>Componente (clic: abrir ficha)</th>{cols.map(c => <th key={c} style={th}>{c}</th>)}</tr></thead>
        <tbody>{SERIES_DN.map(x => { const sec = SECCIONES.find(y => y.sub === x.sub)!; return (
          <tr key={x.sub}><td style={{ ...cellT, position: 'sticky', left: 0, cursor: 'pointer', fontWeight: 600 }} onClick={() => ir?.(sec.num)}>{`${numVista(sec.num)} · ${x.nom}`}</td>{cols.map(c => <td key={c} style={{ ...cellT, textAlign: 'center', padding: '2px 4px', background: x.dn.includes(c) ? C.out : '#fff' }}>{x.dn.includes(c) ? '●' : ''}</td>)}</tr>); })}</tbody>
      </table>
      <div style={{ padding: 8, fontSize: 13, color: '#333', background: '#fff' }}>Las series se leen de las mismas tablas que usan las fichas. Las diferencias (p. ej. 90 y 150 en el ducto estanco, 150 y 175 en los codos soldables, 355 y 400 en el acero) proceden de las hojas del plano, no de la aplicación. Un diámetro sin punto en una fila no existe en la tabla de ese componente.</div>
    </Card>
  );
}

function AccesosRapidos({ ir }: { ir?: (num: string) => void }) {
  const { fav, rec } = useFavM6();
  const lista = (t: string, ids: string[]) => { const it = ids.map(i => SECCIONES.find(x => x.sub === i)).filter(Boolean) as typeof SECCIONES; return it.length ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}><Text weight="semibold" size={300}>{t}</Text>{it.map(x => <Button key={x.sub} size="small" data-testid={`acc-${x.num}`} onClick={() => ir?.(x.num)}>{`${x.num} · ${x.titulo}`}</Button>)}</div> : null; };
  if (!fav.length && !rec.length) return null;
  return <Card style={{ flexShrink: 0, gap: 8 }}>{lista('★ Favoritos', fav)}{lista('Recientes', rec.filter(r => !fav.includes(r)))}</Card>;
}

function Tiles({ items, ir }: { items: typeof SECCIONES; ir?: (num: string) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14, alignItems: 'stretch' }}>
      {items.map(x => {
        const n = SECCIONES.filter(y => y.padre === x.num).length;
        return (
          <Card key={x.sub} role="button" tabIndex={0} data-testid={`portada-${x.num}`} onClick={() => ir?.(x.num)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') ir?.(x.num); }}
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8, padding: 10 }}>
            <div style={{ background: '#fff', borderRadius: 6, height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <Giro3D sub={x.sub}>
              {(RENDER3D[x.sub] || IMG_PORTADA[x.sub] || IMG_HIJO[x.sub]) ? <img loading="lazy" decoding="async" src={RENDER3D[x.sub] ? `./img/t3d/${RENDER3D[x.sub]}.png` : `./img/t/${IMG_PORTADA[x.sub] ?? IMG_HIJO[x.sub]}.png`} alt={x.titulo} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : <Text size={600} weight="bold" style={{ color: '#555' }}>{x.sub === 'conjunto' ? 'Σ kg' : x.sub === 'seriesDN' ? 'Ø DN' : '41A · 41B'}</Text>}
              </Giro3D>
            </div>
            <Text weight="semibold" size={400}>{`${numVista(x.num)} · ${x.titulo}`}</Text>
            <Text size={200} style={{ color: 'var(--subtle)' }}>{n ? `${n} subapartado${n > 1 ? 's' : ''}` : 'Ficha de cálculo'}</Text>
          </Card>
        );
      })}
    </div>
  );
}
const Portada6 = ({ ir }: { ir?: (num: string) => void }) => {
  const [, setTipoTrab] = useTipoTrab(); // el tipo de trabajo de las fichas se guarda; el filtro de la portada arranca siempre en «todos los apartados»
  const [tipo, setTipoL] = useState<TipoId | ''>(''), setTipo = (v: TipoId | '') => { setTipoL(v); setTipoTrab(v); };
  const todos = SECCIONES.filter(x => x.nivel === 0);
  const items = tipo ? todos.filter(x => { const c = compDeSub(x.sub); return c ? c.celdas[tipo as TipoId][0] !== 'no' : true; }) : todos; // sin entrada en la matriz (difusores, notas, series…) → siempre visibles
  return (
    <>
      <Card style={{ flexShrink: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }} data-testid="filtro-portada">
        <label style={{ fontSize: 14 }}><b>Filtrar por tipo de ducto</b> <select data-testid="filtro-tipo" value={tipo} onChange={e => setTipo(e.target.value as TipoId | '')} style={{ padding: '3px 6px', border: '1px solid #999', borderRadius: 3, background: '#fff', color: '#111', font: 'inherit' }}><option value="">Todos los apartados</option>{TIPOS.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
        {tipo && <Text size={200} data-testid="filtro-n" style={{ color: 'var(--subtle)' }}>{items.length} apartados con componentes para este ducto (también es el tipo de ducto de trabajo de las fichas).</Text>}
        <span style={{ marginLeft: 'auto' }}><AsistenteConjunto /></span>
      </Card>
      <Tiles items={items} ir={ir} />
    </>
  );
};


/** Todas las fichas (hojas sin subapartados, salvo 6.9 que agrupa cuatro tablas) se ajustan al alto de la ventana, sin scroll vertical. */
const UNA = new Set<SubM6>(SECCIONES.filter(x => !x.conHijos && x.sub !== 'montaje3d').map(x => x.sub));

/** Buscador de componentes (arriba de todas las páginas del apartado 6); admite * y ? como comodines. */
function Buscador({ ir }: { ir?: (num: string) => void }) {
  const [q, setQ] = React.useState(''); const res = React.useMemo(() => buscarSecciones(q), [q]);
  const med = React.useMemo(() => buscarPorMedida(q), [q]);
  const numDe = (sub: string) => SECCIONES.find(x => x.sub === sub)?.num;
  const ver = (num: string) => { ir?.(num); setQ(''); };
  return (
    <div className="no-print" style={{ position: 'relative', flexShrink: 0, maxWidth: 560 }}>
      <Input size="medium" style={{ width: '100%' }} placeholder="Buscar componente: nombre o parte (admite * y ?, p. ej. dam*aisl, 22?) o medida (Ø200, 300×200 estanco)…" value={q} onChange={(_, d) => setQ(d.value)} data-testid="buscador-m6"
        onKeyDown={e => { if (e.key === 'Enter') { const n = res.length ? res[0].num : med?.res.length ? numDe(med.res[0].d.comp.sub) : undefined; if (n) ver(n); } else if (e.key === 'Escape') setQ(''); }}
        contentAfter={q ? <span role="button" style={{ cursor: 'pointer' }} onClick={() => setQ('')}>✕</span> : undefined} />
      {q.trim() !== '' && (
        <div data-testid="buscador-m6-res" style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #bbb', borderRadius: 4, boxShadow: '0 4px 12px rgba(0,0,0,.2)', maxHeight: 360, overflow: 'auto' }}>
          {med && med.res.length > 0 && <div data-testid="buscador-medidas">
            <div style={{ padding: '4px 10px', background: '#eef3f8', fontWeight: 700, fontSize: 12 }}>{`Componentes para ${med.medida.dn ? `Ø${med.medida.dn}` : `${med.medida.rect![0]}×${med.medida.rect![1]}`} (${med.medida.tipos.map(t => TIPOS.find(y => y.id === t)!.nombre).join(' / ')})`}</div>
            {med.res.map(r => { const n = numDe(r.d.comp.sub); return n ? <div key={r.tipo + r.d.comp.id} role="button" data-testid={`busmed-${r.d.comp.id}`} onClick={() => ver(n)} style={{ padding: '5px 10px', cursor: 'pointer', borderBottom: '1px solid #eee' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#e8f1fb')} onMouseLeave={e => (e.currentTarget.style.background = '')}><b>{n}</b> · {r.d.comp.nombre} <span style={{ color: r.d.estado === 'si' ? '#107c10' : '#8a6d00' }}>{r.d.estado === 'si' ? '●' : '◐'}</span> <span style={{ color: '#555', fontSize: 12 }}>{r.d.texto}</span></div> : null; })}
          </div>}
          {res.length === 0 && !(med && med.res.length) ? <div style={{ padding: 8, color: '#666' }}>Sin resultados.</div> : res.map(x => (
            <div key={x.num} role="button" data-testid={`bus-${x.num}`} onClick={() => ver(x.num)} style={{ padding: '6px 10px', cursor: 'pointer', borderBottom: '1px solid #eee', paddingLeft: 10 + x.nivel * 14 }}
              onMouseEnter={e => (e.currentTarget.style.background = '#e8f1fb')} onMouseLeave={e => (e.currentTarget.style.background = '')}><b>{numVista(x.num)}</b> · {x.titulo}</div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Cabecera con migas de pan: 6 · Componentes › 6.15 · Reducciones › 6.15.1 · …; cada nivel anterior es un enlace. */
function Migas({ sub, ir }: { sub: SubM6; ir?: (num: string) => void }) {
  const me = SECCIONES.find(x => x.sub === sub)!;
  const cadena: { num: string; texto: string }[] = [{ num: '6', texto: `${numVista('6')} · Componentes` }];
  if (me.padre) { const pa = SECCIONES.find(x => x.num === me.padre)!; cadena.push({ num: pa.num, texto: `${numVista(pa.num)} · ${pa.titulo}` }); }
  const enlace: React.CSSProperties = { background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--brand, #0067c0)', font: 'inherit', fontSize: 18, fontWeight: 600, textDecoration: 'underline' };
  return (
    <nav aria-label="Ruta" data-testid="migas6" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '2px 8px', minWidth: 0 }}>
      {cadena.map(c => <React.Fragment key={c.num}><button type="button" style={enlace} title="Ir a este nivel" onClick={() => ir?.(c.num)}>{c.texto}</button><span aria-hidden style={{ color: 'var(--subtle)', fontSize: 18 }}>›</span></React.Fragment>)}
      <Title3 aria-current="page">{`${numVista(me.num)} · ${me.titulo}`}</Title3>
    </nav>
  );
}

/** Selector de fichas para imprimir varias seguidas (cada una en su página). */
function ImprimirVarias({ onImprimir }: { onImprimir: (subs: SubM6[]) => void }) {
  const [abierto, setAbierto] = React.useState(false); const favs = useFavM6();
  const [sel, setSel] = React.useState<Set<string>>(new Set()); const [f, setF] = React.useState('');
  const abrir = () => { setSel(new Set(favs.fav.filter(x => SECCIONES.some(y => y.sub === x)))); setAbierto(true); };
  const lista = SECCIONES.filter(x => !x.conHijos || x.nivel > 0 || true).filter(x => !f.trim() || `${x.num} ${x.titulo}`.toLowerCase().includes(f.trim().toLowerCase()));
  const alt = (sub: string) => setSel(p => { const n = new Set(p); if (n.has(sub)) n.delete(sub); else n.add(sub); return n; });
  return (
    <>
      <Button size="small" className="no-print" data-testid="imprimir-varias" title="Elige varias fichas y se imprimen seguidas, cada una en su página" onClick={abrir}>Imprimir varias fichas…</Button>
      {abierto && <div role="dialog" aria-label="Imprimir varias fichas" data-testid="imprimir-varias-dlg" className="no-print" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#fff', color: '#111', borderRadius: 8, padding: 14, width: 'min(560px, 92vw)', maxHeight: '82vh', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b>Imprimir varias fichas</b>
          <Input size="small" placeholder="Filtrar por número o título…" value={f} onChange={(_, d) => setF(d.value)} data-testid="imprimir-filtro" />
          <div style={{ overflow: 'auto', border: '1px solid #ccc', borderRadius: 4, flex: 1 }}>
            {lista.map(x => <label key={x.sub} style={{ display: 'block', padding: '3px 8px', paddingLeft: 8 + x.nivel * 14, fontSize: 13, cursor: 'pointer' }}><input type="checkbox" checked={sel.has(x.sub)} onChange={() => alt(x.sub)} /> <b>{numVista(x.num)}</b> · {x.titulo}</label>)}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Text size={200}>{`${sel.size} ficha(s) seleccionada(s). Por defecto, tus favoritos.`}</Text>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}><Button size="small" onClick={() => setAbierto(false)}>Cancelar</Button><Button size="small" appearance="primary" disabled={!sel.size} data-testid="imprimir-varias-ok" onClick={() => { setAbierto(false); onImprimir(SECCIONES.filter(x => sel.has(x.sub)).map(x => x.sub)); }}>Preparar impresión</Button></span></div>
        </div>
      </div>}
    </>
  );
}

if (typeof window !== 'undefined') (window as unknown as { __seccionesM6?: typeof SECCIONES }).__seccionesM6 = SECCIONES; // para scripts/miniaturas.mjs
function BotonInsertar3d({ sub }: { sub: string }) {
  const [env, setEnv] = React.useState(false);
  const n = React.useMemo(() => arbolFichas().flatMap(t => (t.hijos.length ? t.hijos : [t])).find(x => x.sub === sub), [sub]);
  if (!n || !n.col || ES_VISOR) return null;
  return <Button size="small" appearance="primary" data-testid="ins3d" title="Abre el visor 3D y te deja colocar esta pieza con un clic sobre el tramo (se imanta al inicio, al final o al punto que marques)" onClick={() => { enviarInsertar3d(sub, sub === 'rejImp' ? cfgRejillaDeCalc(useStore.getState().project.calc as Record<string, unknown> | undefined) : undefined); setEnv(true); window.setTimeout(() => setEnv(false), 1800); }}>{env ? 'Enviada al visor ✓' : 'Insertar en 3D'}</Button>;
}
export function Module6({ sub, ir }: { sub: SubM6; ir?: (num: string) => void }) {
  useLang(st => st.lang); // re-renderiza al cambiar de idioma (los títulos truncados se traducen antes de cortar)
  const favs = useFavM6(); const esFav = favs.fav.includes(sub); const [lote, setLote] = React.useState<SubM6[] | null>(null);
  useEffect(() => () => fijarFicha(''), []);
  useEffect(() => { if (sub !== 'portada') favs.visto(sub); }, [sub]); // eslint-disable-line react-hooks/exhaustive-deps
  if (lote) return (
    <div data-testid="lote-impresion" style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <div className="no-print" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Text>{`${lote.length} ficha(s) preparadas: usa Imprimir (o guarda como PDF); cada ficha empieza en página nueva.`}</Text><Button size="small" appearance="primary" data-testid="lote-imprimir" onClick={() => window.print()}>Imprimir</Button><Button size="small" data-testid="lote-cerrar" onClick={() => setLote(null)}>Cerrar</Button></div>
      {lote.map(x => <div key={x} style={{ breakAfter: 'page', pageBreakAfter: 'always' }}><Module6 sub={x} ir={ir} /></div>)}
    </div>
  );
  if (sub === 'portada') return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Buscador ir={ir} /><div><ImprimirVarias onImprimir={setLote} /></div>
      <Card style={{ flexShrink: 0 }}><Title3>{numVista('6')} · Componentes</Title3><AvisoResp /><Text size={200} style={{ color: 'var(--subtle)' }}>Elige un apartado (clic en la imagen o en el menú de la izquierda).</Text></Card>
      <AccesosRapidos ir={ir} />
      <Portada6 ir={ir} />
    </div>
  );
  const tituloPag = (() => { const i = SECCIONES.findIndex(x => x.sub === sub); return `${SECCIONES[i].num} · ${SECCIONES[i].titulo}`; })();
  fijarFicha(sub);
  const esPen = sub === 'penetraciones' || /^p(T|Cod|Tub)/.test(sub);
  return (
    <TituloCtx.Provider value={tituloPag}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Buscador ir={ir} />
      <Card style={{ flexShrink: 0 }}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Migas sub={sub} ir={ir} />
        <div className="no-print" style={{ marginLeft: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end' }}><CasoJson sub={sub} num={SECCIONES.find(x => x.sub === sub)?.num ?? ''} titulo={SECCIONES.find(x => x.sub === sub)?.titulo ?? ''} /><HerramientasFicha sub={sub} titulo={tituloPag} /><BotonInsertar3d sub={sub} /><Button size="small" data-testid="fav-btn" title="Añadir o quitar de favoritos (aparecen en la portada del apartado 7)" onClick={() => favs.toggle(sub)}>{esFav ? '★ Favorito' : '☆ Favorito'}</Button><Button size="small" data-testid="imprimir-btn" title="Imprime esta ficha (o guárdala como PDF) con foto, tablas y valores" onClick={() => window.print()}>Imprimir ficha</Button></div></div>
        {(() => { const rel = subsRelacionados(sub).map(x => SECCIONES.find(y => y.sub === x)).filter(Boolean) as typeof SECCIONES; return rel.length > 0 && <div className="no-print" data-testid="se-usa-con" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 4 }}><Text size={200} style={{ color: 'var(--subtle)', fontWeight: 600 }}>Se usa con:</Text>{rel.map(r => <button key={r.sub} type="button" data-testid={`rel-${r.sub}`} title={r.titulo} onClick={() => ir?.(r.num)} style={{ border: '1px solid #9bb', background: '#f4f8fb', color: '#0b4a7a', borderRadius: 12, padding: '1px 10px', font: 'inherit', fontSize: 12, cursor: 'pointer' }}>{`${r.num} · ${((t: string) => t.length > 38 ? t.slice(0, 36) + '…' : t)(tr(r.titulo))}`}</button>)}</div>; })()}
        <AvisoResp />
        {<Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo{esPen ? '' : ' intermedio · amarillo: medidas finales'}. Decimales con punto o coma. Doble clic sobre una tabla para ampliarla.</Text>}
      </Card>
      <AvisoCompat sub={sub} />
      <BarraDim sub={sub} serie={SERIES_DN.find(x => x.sub === sub)?.dn} />
      {(() => { const me = SECCIONES.find(x => x.sub === sub); return me?.conHijos ? <><Text size={300} style={{ color: 'var(--subtle)' }}>Elige un subapartado (clic en la imagen o en el menú de la izquierda).</Text><Tiles items={SECCIONES.filter(y => y.padre === me.num)} ir={ir} /></> : null; })()}
      <div data-ficha-m6 style={{ display: 'contents' }}>
      <Suspense fallback={<Text size={300} style={{ color: 'var(--subtle)' }}>Cargando ficha…</Text>}>
      <UnaPagina activo={UNA.has(sub)} minZoom={sub === 'rejSum' || sub === 'rejExt' || sub === 'wsAl' || sub === 'wsAc' || sub === 'wsRing' ? 0.8 : /^p(T|Cod|Tub)/.test(sub) ? 0.85 : undefined} minSf={sub === 'rejSum' || sub === 'rejExt' || sub === 'wsAl' || sub === 'wsAc' || sub === 'wsRing' ? 0.6 : /^p(T|Cod|Tub)/.test(sub) ? 0.5 : undefined} imgArriba={sub === 'wsAl' || sub === 'wsAc' || sub === 'wsRing' || sub === 'pT3' || sub === 'pT1' || sub === 'pT2' || sub === 'pT45' || sub === 'pCod' || sub === 'pTub' || sub === 'rejSum' || sub === 'rejExt'}>
      {sub === 'cRect' && <div style={{ maxWidth: 1000 }}><CodosRectangulares /></div>}
      {sub === 'cGajos' && <div style={{ maxWidth: 1000 }}><CodoGajos /></div>}
      {sub === 'cDoble' && <div style={{ maxWidth: 1000 }}><CodoDosRadios /></div>}
      {sub === 'espirotubo' && <div style={{ maxWidth: 1000 }}><NwtHelicoidal /></div>}
      {sub === 'mallaRect' && <div style={{ maxWidth: 1000 }}><MallaRectangular /></div>}
      {sub === 'termCirc' && <div style={{ maxWidth: 1000 }}><TerminalCircular /></div>}
      {sub === 'termIlknf' && <div style={{ maxWidth: 1000 }}><TerminalComercial id="tik" tab={TERM_ILKNF} nombre="TERMINAL DE SUMINISTRO «ILKNF 100» (LINDAB, DET. 21A-1, TABLA 21B-1)" foto="term21a1" tabla="21B-1" desc="Terminal de suministro «ILKNF 100» de LINDAB" /></div>}
      {sub === 'termIlrnu' && <div style={{ maxWidth: 1000 }}><TerminalComercial id="tir" tab={TERM_ILRNU} nombre="TERMINAL DE EXTRACCIÓN «ILRNU» (LINDAB, DET. 21A-2, TABLA 21B-2)" foto="term21a2" tabla="21B-2" desc="Terminal de extracción «ILRNU» de LINDAB" /></div>}
      {sub === 'termEsnu' && <div style={{ maxWidth: 1000 }}><TerminalComercial id="tie" tab={TERM_ESNU} nombre="TERMINAL DE SUMINISTRO «ESNU» (LINDAB, DET. 21A-3, TABLA 21B-3)" foto="term21a3" tabla="21B-3" desc="Terminal de suministro «ESNU» de LINDAB" /></div>}
      {sub === 'matNoCom' && <div style={{ maxWidth: 1000 }}><MaterialesNoComerciales /></div>}
      {sub === 'rejAVR' && <div style={{ maxWidth: 1000 }}><RejillaAVR /></div>}
      {sub === 'koolair' && <div style={{ maxWidth: 1000 }}><Koolair21 /></div>}
      {sub === 'rejSum' && <div style={{ maxWidth: 1000 }}><CajaSuministro /></div>}
      {sub === 'rejExt' && <div style={{ maxWidth: 1000 }}><CajaSuministro tipo="ext" /></div>}
      {sub === 'difus234' && <div style={{ maxWidth: 1000 }}><Difusor234 /></div>}
      {sub === 'bellCirc' && <div style={{ maxWidth: 1000 }}><BellmouthCircular /></div>}
      {sub === 'bellRect' && <div style={{ maxWidth: 1000 }}><BellmouthRectangular /></div>}
      {sub === 'termRect' && <div style={{ maxWidth: 1000 }}><TerminalRectangular /></div>}
      {sub === 'mallaCirc' && <div style={{ maxWidth: 1000 }}><MallaCircular /></div>}
      {sub === 'cSold45' && <div style={{ maxWidth: 1000 }}><CodoSoldable ang={45} /></div>}
      {sub === 'cSold90' && <div style={{ maxWidth: 1000 }}><CodoSoldable ang={90} /></div>}
      {sub === 'espiroAc' && <div style={{ maxWidth: 1000 }}><EspiroAislado ac /></div>}
      {sub === 'ductoRect' && <div style={{ maxWidth: 1000 }}><DuctoRect /></div>}
      {sub === 'estanco' && <div style={{ maxWidth: 1000 }}><DuctoEstanco /></div>}
      {sub === 'espiroAis' && <div style={{ maxWidth: 1000 }}><EspiroAislado /></div>}
      {sub === 'taponM' && <div style={{ maxWidth: 1000 }}><TaponMacho /></div>}
      {sub === 'taponH' && <div style={{ maxWidth: 1000 }}><TaponHembra /></div>}
      {sub === 'acopHembra' && <div style={{ maxWidth: 1000 }}><AcoplamientoHembra /></div>}
      {sub === 'acopMacho' && <div style={{ maxWidth: 1000 }}><AcoplamientoMacho /></div>}
      {sub === 'acoplamiento' && <div style={{ maxWidth: 1000 }}><NwtAcoplamiento /></div>}
      {sub === 'redHH' && <div style={{ maxWidth: 1000 }}><ReduccionHH /></div>}
      {sub === 'reducciones' && <div style={{ maxWidth: 1000 }}><NwtReduccion /></div>}
      {/^ce\d$/.test(sub) && <div style={{ maxWidth: 1000 }}><NwtCodo c={CODOS_DET[Number(sub[2])]} /></div>}
      {sub === 'deriv45' && <div style={{ maxWidth: 1000 }}><NwtDerivacion conica={false} /></div>}
      {sub === 'deriv90a' && <div style={{ maxWidth: 1000 }}><Deriv90Aislada /></div>}
      {sub === 'cAis15' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={15} /></div>}
      {sub === 'cAis30' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={30} /></div>}
      {sub === 'cAis45' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={45} /></div>}
      {sub === 'cAis60' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={60} /></div>}
      {sub === 'cAis90' && <div style={{ maxWidth: 1000 }}><CodoAislado ang={90} /></div>}
      {sub === 'deriv90' && <div style={{ maxWidth: 1000 }}><Deriv90Comercial /></div>}
      {sub === 'derivCon' && <div style={{ maxWidth: 1000 }}><NwtDerivacion conica /></div>}
      {sub === 'dmpReg' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="reg" /></div>}
      {sub === 'dmpEst' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="est" /></div>}
      {sub === 'dmpAnti' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="anti" /></div>}
      {sub === 'dmpRegAis' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="regAis" /></div>}
      {sub === 'dmpEstAis' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="estAis" /></div>}
      {sub === 'dmpAntiAis' && <div style={{ maxWidth: 1000 }}><DamperPag tipo="antiAis" /></div>}
      {sub === 'dmpMontaje' && <div style={{ maxWidth: 1000 }}><MontajeDampers /></div>}
      {sub === 'diafragma' && <div style={{ maxWidth: 1000 }}><DiafragmaPag /></div>}
      {sub === 'plenumMBB' && <div style={{ maxWidth: 1000 }}><PlenumMBB /></div>}
      {sub === 'difPKA' && <div style={{ maxWidth: 1000 }}><DifusorPKA /></div>}
      {sub === 'rejImp' && <div style={{ maxWidth: 1000 }}><RejillasImpulsion /></div>}
      {sub === 'rejGS23' && <div style={{ maxWidth: 1000 }}><RejillaGS23 /></div>}
      {sub === 'montaje22d' && <div style={{ maxWidth: 1000 }}><MontajePlenums /></div>}
      {sub === 'vmValvula' && <div style={{ maxWidth: 1000 }}><ValvulaMariposa /></div>}
      {sub === 'vmCodo' && <div style={{ maxWidth: 1000 }}><CodoValvula /></div>}
      {sub === 'vmMat' && <div style={{ maxWidth: 1000 }}><MaterialesValvulas /></div>}
      {sub === 'seriesDN' && <div style={{ maxWidth: 1850 }}><SeriesDN ir={ir} /></div>}
      {sub === 'conjunto' && <div style={{ maxWidth: 1000 }}><ConjuntoMasas /></div>}
      {sub === 'notasGen' && <div style={{ maxWidth: 1000 }}><NotasGenerales /><ComprobadorNotas /></div>}
      {sub === 'derivGen' && <div style={{ maxWidth: 1000 }}><Derivaciones /></div>}
      {sub === 'transCirc' && <div style={{ maxWidth: 1000 }}><TransicionCircular /></div>}
      {sub === 'transCircRect' && <div style={{ maxWidth: 1000 }}><TransicionCircRect /></div>}
      {sub === 'transRect' && <div style={{ maxWidth: 1000 }}><TransicionRectangular /></div>}
      {sub === 'jnFlex' && <div style={{ maxWidth: 1000 }}><JuntaCircFlex /></div>}
      {sub === 'jnMacho' && <div style={{ maxWidth: 1000 }}><JuntaCircMacho /></div>}
      {sub === 'jnHembra' && <div style={{ maxWidth: 1000 }}><JuntaCircHembra /></div>}
      {sub === 'jnRect' && <div style={{ maxWidth: 1000 }}><JuntaRectNoAcustica /></div>}
      {sub === 'jnBridaFab' && <div style={{ maxWidth: 1000 }}><JuntaBridaFab /></div>}
      {sub === 'conjMontaje' && <div style={{ maxWidth: 1000 }}><ConjuntoMontaje /></div>}
      {sub === 'jnManguito' && <div style={{ maxWidth: 1000 }}><JuntaManguito /></div>}
      {sub === 'jnMetu' && <div style={{ maxWidth: 1000 }}><UnionMetu /></div>}
      {sub === 'jnMat' && <div style={{ maxWidth: 1000 }}><MaterialesJuntasNoAcusticas /></div>}
      {sub === 'jfCirc' && <div style={{ maxWidth: 1000 }}><JuntaFlexCirc /></div>}
      {sub === 'jfRect' && <div style={{ maxWidth: 1000 }}><JuntaFlexRect /></div>}
      {sub === 'jfEstCirc' && <div style={{ maxWidth: 1000 }}><JuntaFlexEstCirc /></div>}
      {sub === 'jfEstRect' && <div style={{ maxWidth: 1000 }}><JuntaFlexEstRect /></div>}
      {sub === 'jfMat' && <div style={{ maxWidth: 1000 }}><MaterialesJuntasFlex /></div>}
      {sub === 'tapaEstAcero' && <div style={{ maxWidth: 1000 }}><TapaEstancaAcero /></div>}
      {sub === 'tapaEstEstr' && <div style={{ maxWidth: 1000 }}><TapaEstancaEstructural /></div>}
      {sub === 'tapaRapida' && <div style={{ maxWidth: 1000 }}><TapaRapida /></div>}
      {sub === 'inspRD21' && <div style={{ maxWidth: 1000 }}><InspeccionRD21 /></div>}
      {sub === 'inspIRD' && <div style={{ maxWidth: 1000 }}><InspeccionIRD /></div>}
      {sub === 'inspIRRD' && <div style={{ maxWidth: 1000 }}><InspeccionIRRD /></div>}
      {sub === 'inspMontaje' && <div style={{ maxWidth: 1000 }}><InspeccionMontaje /></div>}
      {sub === 'sopTipos' && <div style={{ maxWidth: 1000 }}><SoportesTipos /></div>}
      {sub === 'sopReglas' && <div style={{ maxWidth: 1000 }}><SoportesReglas /></div>}
      {sub === 'sonda18h' && <div style={{ maxWidth: 1000 }}><SondaTemp /></div>}
      {sub === 'term18j' && <div style={{ maxWidth: 1000 }}><Termostato /></div>}
      {sub === 'sonda18r' && <div style={{ maxWidth: 1000 }}><SondaPT100 /></div>}
      {sub === 'walA' && <div style={{ maxWidth: 1000 }}><WeatherA /></div>}
      {sub === 'walBC' && <div style={{ maxWidth: 1000 }}><WeatherBC /></div>}
      {sub === 'wsAl' && <div style={{ maxWidth: 1000 }}><WeatherScreen variante="al" /></div>}
      {sub === 'wsAc' && <div style={{ maxWidth: 1000 }}><WeatherScreen variante="ac" /></div>}
      {sub === 'wsRing' && <div style={{ maxWidth: 1000 }}><AnilloRejilla /></div>}
      {sub === 'ais1' && <div style={{ maxWidth: 1000 }}><AisClaseA1 /></div>}
      {sub === 'ais2' && <div style={{ maxWidth: 1000 }}><AisClaseA2 /></div>}
      {sub === 'ais3' && <div style={{ maxWidth: 1000 }}><AisClaseA3 /></div>}
      {sub === 'emc1' && <div style={{ maxWidth: 1000 }}><EmcFiltro /></div>}
      {sub === 'emc2' && <div style={{ maxWidth: 1000 }}><EmcMontaje /></div>}
      {sub === 'emc3' && <div style={{ maxWidth: 1000 }}><EmcDetalles /></div>}
      {sub === 'busquedaDN' && <div style={{ maxWidth: 1000 }}><BusquedaDN /></div>}
      {sub === 'corteTramos' && <div style={{ maxWidth: 1000 }}><CorteTramos /></div>}
      {sub === 'montaje3d' && <div style={{ maxWidth: 1100 }}><Montaje3D /></div>}
      {sub === 'montajeLinea' && <div style={{ maxWidth: 1100 }}><MontajeLinea /></div>}
      {sub === 'cfSel' && <div style={{ maxWidth: 1000 }}><CfSeleccion /></div>}
      {sub === 'cfMA1' && <div style={{ maxWidth: 1000 }}><CfMamparoA1 /></div>}
      {sub === 'cfMA2' && <div style={{ maxWidth: 1000 }}><CfMamparoA2 /></div>}
      {sub === 'cfMA3' && <div style={{ maxWidth: 1000 }}><CfMamparoA3 /></div>}
      {sub === 'cfCA1' && <div style={{ maxWidth: 1000 }}><CfCubiertaA1 /></div>}
      {sub === 'cfCA2' && <div style={{ maxWidth: 1000 }}><CfCubiertaA2 /></div>}
      {sub === 'cfCA3' && <div style={{ maxWidth: 1000 }}><CfCubiertaA3 /></div>}
      {sub === 'cfMB' && <div style={{ maxWidth: 1000 }}><CfMamparoB /></div>}
      {sub === 'cfComp' && <div style={{ maxWidth: 1000 }}><CfCompuerta /></div>}
      {sub === 'gpd' && <div style={{ maxWidth: 1000 }}><ValvulaGPD /></div>}
      {sub === 'drenPlenum' && <div style={{ maxWidth: 1000 }}><DrenajePlenum /></div>}
      {sub === 'sepAgua' && <div style={{ maxWidth: 1000 }}><SeparadorAgua /></div>}
      {sub === 'pasamuros' && <div style={{ maxWidth: 900 }}><JuntaPasamuros /></div>}
      {sub === 'pT1' && <div style={{ maxWidth: 1000 }}><PenetracionTipo1 /></div>}
      {sub === 'pT2' && <div style={{ maxWidth: 1000 }}><PenetracionTipo2 /></div>}
      {sub === 'pT3' && <div style={{ maxWidth: 1000 }}><PenetracionTipo3 /></div>}
      {sub === 'pT45' && <div style={{ maxWidth: 1000 }}><PenetracionTipo45 /></div>}
      {sub === 'pSpool' && <div style={{ maxWidth: 1000 }}><SpoolCompensacion /></div>}
      {sub === 'pTub' && <div><TuboAceroCompensacion /></div>}
      {sub === 'pCod' && <div style={{ maxWidth: 1000 }}><CodoAcero /></div>}
      {sub === 'brCirc1' && <div style={{ maxWidth: 1000 }}><BridaCircularNoEstanca /></div>}
      {sub === 'brCirc2' && <div style={{ maxWidth: 1000 }}><BridaCircularTipo2 /></div>}
      {sub === 'brCirc4' && <div style={{ maxWidth: 1000 }}><BridaCircularNoEstanca t4 /></div>}
      {sub === 'brRect1' && <div style={{ maxWidth: 1000 }}><BridaRectangular tipo={1} /></div>}
      {sub === 'brRect2' && <div style={{ maxWidth: 1000 }}><BridaRectangular tipo={2} /></div>}
      {sub === 'brRect3' && <div style={{ maxWidth: 1000 }}><BridaRectangular tipo={3} /></div>}
      {sub === 'brRect4' && <div style={{ maxWidth: 1000 }}><BridaRectangularMallas /></div>}
      {sub === 'brRect6' && <div style={{ maxWidth: 1000 }}><BridaRectangularMallas t6 /></div>}
      </UnaPagina>
      </Suspense>
      </div>
    </div>
    </TituloCtx.Provider>
  );
}

