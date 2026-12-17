import { Button, Text, Dropdown, Option, Input } from '@fluentui/react-components';
import { useStore } from '../store';
import { catalogoTerminales, concordancia, cuelloDe, fichasDeLinea } from '../engine/terminales';
import { SECCIONES } from './seccionesM6';
import { numVista } from './numVista';
import type { SubM6 } from './seccionesM6';
import { avisosElemento } from '../engine/cumplimiento';
import { useNav } from '../nav';
import { notasConducto, ESPIRO_DIAMETROS, DAMPER_DN, ACOP_MACHO_DN, ACOP_HEMBRA_DN, JUNTA_DN, VALVULA_ND, DIF_PKA_DN, PLENUM_DN1 } from '../engine/components';
import { esCirc, calcDuct } from '../engine/ducts';
import type { DuctRow } from '../engine/types';

/** Componentes del módulo 6 aplicables al conducto seleccionado (según su forma y su diámetro, si está en la serie de la tabla). */
/** ¿Encaja algún elemento comercial en el final del tramo? Si no, alternativas: Ø comercial más próximo (con su velocidad) o elemento personalizado. */
type ColD = 'ducts' | 'ducts3d';
function Ajuste({ r, cat, diseno, col = 'ducts' }: { r: DuctRow; cat: ReturnType<typeof catalogoTerminales>; diseno: any; col?: ColD }) {
  const update = useStore(s => s.update); const ir = useNav(x => x.setModule);
  const final = useStore(s => !(s.project[col] ?? []).some(x => x.padre === r.uid || x.continuaDe === r.uid));
  const circ = esCirc(r); const d = r.fDiam;
  if (!final && !r.terminal) return null; // un tramo intermedio no termina en ningún elemento
  const vel = (dd: number) => { const c = calcDuct({ ...r, fDiam: dd }, diseno); return { v: c.velForan, t: c.velTeor, alta: c.state === 'high' }; };
  const fmtV = (x: { v: number | null; t: number; alta: boolean }) => (x.v == null ? '' : `${x.v.toFixed(1).replace('.', ',')} m/s${x.alta ? ' ⚠' : ''}`);
  const comerciales = cat.filter(x => x.comercial && x.cuello.d);
  const dns = [...new Set(comerciales.map(x => x.cuello.d!))].sort((a, b) => a - b);
  const aPersonalizado = () => update(col, r.uid, { terminal: 'manual', termCuello: circ ? { d, a: null, b: null } : { a: r.fAlto, b: r.fAncho, d: null } });
  const noCom = SECCIONES.find(x => x.sub === 'terminales');
  const personalizado = <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 3 }}><Button size="small" data-testid="a-personalizado" onClick={aPersonalizado}>Insertar elemento personalizado (no comercial)</Button>{noCom && <Button size="small" appearance="subtle" onClick={() => ir(noCom.num)}>{`Ver ${noCom.num} ${noCom.titulo}`}</Button>}</div>;
  if (!circ) return <div style={{ marginTop: 4 }}><Text size={200} style={{ color: '#b45309', display: 'block' }}>Los elementos comerciales (GS23-V, PKA, MBB, dampers, válvulas) tienen cuello circular: con un conducto rectangular hace falta una transición a circular o un elemento personalizado.</Text>{r.terminal !== 'manual' && personalizado}</div>;
  if (!d) return null;
  const encajan = comerciales.filter(x => x.cuello.d === d);
  if (encajan.length) {
    const v = vel(d);
    return <div style={{ marginTop: 4 }}><Text size={200} style={{ display: 'block', color: 'var(--subtle)' }}>Encajan en Ø{d} ({fmtV(v)}):</Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>{encajan.map(x => <Button key={x.id} size="small" appearance={r.terminal === x.id ? 'primary' : 'outline'} onClick={() => update(col, r.uid, { terminal: x.id })}>{x.nombre}</Button>)}</div></div>;
  }
  const menor = [...dns].reverse().find(x => x < d), mayor = dns.find(x => x > d);
  return <div style={{ marginTop: 4 }} data-testid="sin-comercial">
    <Text size={200} style={{ color: '#b91c1c', display: 'block', fontWeight: 600 }}>Ningún elemento comercial encaja en Ø{d} (series comerciales: {dns.join(', ')}).</Text>
    <Text size={200} style={{ display: 'block', color: 'var(--subtle)' }}>Ajusta el Ø del tramo a uno comercial (revisa la velocidad) o inserta un elemento personalizado:</Text>
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 3 }}>
      {menor && <Button size="small" onClick={() => update(col, r.uid, { fDiam: menor })}>{`Ø${menor} · ${fmtV(vel(menor))}`}</Button>}
      {mayor && <Button size="small" onClick={() => update(col, r.uid, { fDiam: mayor })}>{`Ø${mayor} · ${fmtV(vel(mayor))}`}</Button>}
    </div>
    {r.terminal !== 'manual' && personalizado}
  </div>;
}

/** Terminal al final del tramo: comprueba que las medidas del conducto encajan en su cuello y, si no, propone la transición. */
function TerminalFinal({ r, col = 'ducts' }: { r: DuctRow; col?: ColD }) {
  const grilles = useStore(s => s.project.grilles); const diseno = useStore(s => s.project.design); const update = useStore(s => s.update); const ir = useNav(x => x.setModule);
  const cat = catalogoTerminales(grilles); const ct = cuelloDe(r, cat); const con = ct ? concordancia(r, ct.cuello, !!ct.op.comercial) : null;
  const man = r.termCuello ?? {}; const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
  const color = con?.estado === 'ok' ? '#15803d' : con?.estado === 'transicion' || con?.estado === 'prioridad' ? '#b45309' : '#6b7280';
  const sec = con?.sub ? SECCIONES.find(x => x.sub === con.sub) : null; const ficha = ct?.op.sub ? SECCIONES.find(x => x.sub === ct.op.sub) : null;
  return (
    <div style={{ margin: '4px 0 8px' }} data-testid="terminal-final">
      <Text size={200} style={{ color: 'var(--subtle)' }}>Terminal al final de este tramo:</Text>
      <Dropdown size="small" style={{ width: '100%', minWidth: 0, marginTop: 3 }} placeholder="Ninguno" value={ct?.op.nombre ?? ''} selectedOptions={r.terminal ? [r.terminal] : []} onOptionSelect={(_, o) => { const op = cat.find(x => x.id === o.optionValue); const patch: Partial<DuctRow> = { terminal: o.optionValue || undefined }; if (op?.comercial && esCirc(r) && op.cuello.d && r.fDiam !== op.cuello.d) patch.fDiam = op.cuello.d; update(col, r.uid, patch); }}>
        <Option value="">Ninguno</Option>{cat.map(o => <Option key={o.id} value={o.id}>{o.nombre}</Option>)}
      </Dropdown>
      {r.terminal === 'manual' && <div style={{ display: 'flex', gap: 4, marginTop: 4, alignItems: 'center' }}>
        <Input size="small" style={{ width: 70 }} placeholder="Alto" defaultValue={man.a ? String(man.a) : ''} onBlur={e => update(col, r.uid, { termCuello: { ...man, a: num(e.target.value), d: null } })} />×
        <Input size="small" style={{ width: 70 }} placeholder="Ancho" defaultValue={man.b ? String(man.b) : ''} onBlur={e => update(col, r.uid, { termCuello: { ...man, b: num(e.target.value), d: null } })} /><Text size={200}>o</Text>
        <Input size="small" style={{ width: 70 }} placeholder="Ø" defaultValue={man.d ? String(man.d) : ''} onBlur={e => update(col, r.uid, { termCuello: { ...man, d: num(e.target.value), a: null, b: null } })} /><Text size={200}>mm</Text></div>}
      <Ajuste r={r} cat={cat} diseno={diseno} col={col} />
      {con && <div style={{ marginTop: 4 }}>
        <Text size={200} style={{ color, fontWeight: 600, display: 'block' }} data-testid="terminal-estado">{con.estado === 'ok' ? '✔ ' : con.estado === 'falta' ? '' : '⚠ '}{con.texto}</Text>
        {con.areaRel != null && con.estado === 'transicion' && <Text size={200} style={{ display: 'block', color: 'var(--subtle)' }}>Sección del cuello / sección del tramo = {con.areaRel.toFixed(2)}{con.areaRel < 0.5 || con.areaRel > 2 ? ' (cambio fuerte: conviene una transición larga)' : ''}.</Text>}
        <div style={{ display: 'flex', gap: 4, marginTop: 3, flexWrap: 'wrap' }}>
          {con.aplicarD != null && <Button size="small" appearance="primary" data-testid="aplicar-d" onClick={() => update(col, r.uid, { fDiam: con.aplicarD })}>{`Aplicar Ø${con.aplicarD} al tramo`}</Button>}
          {sec && con.estado === 'transicion' && <Button size="small" onClick={() => ir(sec.num)}>{`Ver ${numVista(sec.num)} ${sec.titulo}`}</Button>}
          {con.estado === 'prioridad' && <Button size="small" onClick={() => ir(SECCIONES.find(x => x.sub === 'reducciones')!.num)}>Si prefieres mantener el Ø: reducción</Button>}
          {ficha && <Button size="small" appearance="subtle" onClick={() => ir(ficha.num)}>{`Ficha ${numVista(ficha.num)}`}</Button>}
        </div>
      </div>}
    </div>
  );
}

export function EnlacesComp({ r, col = 'ducts' }: { r: DuctRow; col?: ColD }) {
  const ir = useNav(x => x.setModule);
  const circ = r.forma ? esCirc(r) : r.fDiam != null && r.fDiam > 0;
  const d = r.fDiam != null && r.fDiam > 0 ? r.fDiam : null;
  const rect = !circ && r.fAlto != null && r.fAncho != null;
  const subs = fichasDeLinea(r) as SubM6[];
  const items = subs.map(s => SECCIONES.find(x => x.sub === s)!).filter(Boolean);
  const dim = circ ? (d != null ? `Ø${d}` : '') : rect ? `${r.fAlto}×${r.fAncho}` : '';
  const nc = notasConducto(circ ? { d } : { a: r.fAlto, b: r.fAncho });
  return (
    <div style={{ margin: '4px 0 8px' }} data-testid="enlaces-comp">
      <Text size={200} style={{ color: 'var(--subtle)' }}>Componentes para {r.codigo || 'la línea'}{dim ? ` (${dim})` : ''}:</Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
        {items.map(x => <Button key={x.sub} size="small" appearance="subtle" onClick={() => ir(x.num)} title="Abre la ficha en el módulo 7">{`${numVista(x.num)} ${x.titulo.replace(/ \(.*/, '')}`}</Button>)}
      </div>
      {avisosElemento(r.elemento ?? '', r.forma, circ ? d : null, r.forma === 'Circular-espiro').map((a, i) => (
        <div key={i} data-testid="aviso-compat-tramo" style={{ color: '#b45309', fontSize: 12, marginTop: 3 }}>⚠ {a.mensaje} <Button size="small" appearance="subtle" onClick={() => ir(a.ficha)}>{`Ficha ${a.ficha}`}</Button></div>
      ))}
      <TerminalFinal r={r} col={col} />
      {nc?.acero && <Text size={200} style={{ color: '#b00020', display: 'block', marginTop: 3 }}>Sección {nc.area.toFixed(3)} m² &gt; 0,075 m²: el conducto debe ser de acero (nota general 3e).</Text>}
    </div>
  );
}
