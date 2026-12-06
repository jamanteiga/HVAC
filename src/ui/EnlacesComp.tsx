import { Button, Text, Dropdown, Option, Input } from '@fluentui/react-components';
import { useStore } from '../store';
import { catalogoTerminales, concordancia, cuelloDe } from '../engine/terminales';
import { SECCIONES } from './seccionesM6';
import type { SubM6 } from './seccionesM6';
import { useNav } from '../nav';
import { notasConducto, ESPIRO_DIAMETROS, DAMPER_DN, ACOP_MACHO_DN, ACOP_HEMBRA_DN, JUNTA_DN, VALVULA_ND, DIF_PKA_DN, PLENUM_DN1 } from '../engine/components';
import { esCirc } from '../engine/ducts';
import type { DuctRow } from '../engine/types';

/** Componentes del módulo 6 aplicables al conducto seleccionado (según su forma y su diámetro, si está en la serie de la tabla). */
/** Terminal al final del tramo: comprueba que las medidas del conducto encajan en su cuello y, si no, propone la transición. */
function TerminalFinal({ r }: { r: DuctRow }) {
  const grilles = useStore(s => s.project.grilles); const update = useStore(s => s.update); const ir = useNav(x => x.setModule);
  const cat = catalogoTerminales(grilles); const ct = cuelloDe(r, cat); const con = ct ? concordancia(r, ct.cuello, !!ct.op.comercial) : null;
  const man = r.termCuello ?? {}; const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
  const color = con?.estado === 'ok' ? '#15803d' : con?.estado === 'transicion' || con?.estado === 'prioridad' ? '#b45309' : '#6b7280';
  const sec = con?.sub ? SECCIONES.find(x => x.sub === con.sub) : null; const ficha = ct?.op.sub ? SECCIONES.find(x => x.sub === ct.op.sub) : null;
  return (
    <div style={{ margin: '4px 0 8px' }} data-testid="terminal-final">
      <Text size={200} style={{ color: 'var(--subtle)' }}>Terminal al final de este tramo:</Text>
      <Dropdown size="small" style={{ width: '100%', minWidth: 0, marginTop: 3 }} placeholder="Ninguno" value={ct?.op.nombre ?? ''} selectedOptions={r.terminal ? [r.terminal] : []} onOptionSelect={(_, o) => { const op = cat.find(x => x.id === o.optionValue); const patch: Partial<DuctRow> = { terminal: o.optionValue || undefined }; if (op?.comercial && esCirc(r) && op.cuello.d && r.fDiam !== op.cuello.d) patch.fDiam = op.cuello.d; update('ducts', r.uid, patch); }}>
        <Option value="">Ninguno</Option>{cat.map(o => <Option key={o.id} value={o.id}>{o.nombre}</Option>)}
      </Dropdown>
      {r.terminal === 'manual' && <div style={{ display: 'flex', gap: 4, marginTop: 4, alignItems: 'center' }}>
        <Input size="small" style={{ width: 70 }} placeholder="Alto" defaultValue={man.a ? String(man.a) : ''} onBlur={e => update('ducts', r.uid, { termCuello: { ...man, a: num(e.target.value), d: null } })} />×
        <Input size="small" style={{ width: 70 }} placeholder="Ancho" defaultValue={man.b ? String(man.b) : ''} onBlur={e => update('ducts', r.uid, { termCuello: { ...man, b: num(e.target.value), d: null } })} /><Text size={200}>o</Text>
        <Input size="small" style={{ width: 70 }} placeholder="Ø" defaultValue={man.d ? String(man.d) : ''} onBlur={e => update('ducts', r.uid, { termCuello: { ...man, d: num(e.target.value), a: null, b: null } })} /><Text size={200}>mm</Text></div>}
      {con && <div style={{ marginTop: 4 }}>
        <Text size={200} style={{ color, fontWeight: 600, display: 'block' }} data-testid="terminal-estado">{con.estado === 'ok' ? '✔ ' : con.estado === 'falta' ? '' : '⚠ '}{con.texto}</Text>
        {con.areaRel != null && con.estado === 'transicion' && <Text size={200} style={{ display: 'block', color: 'var(--subtle)' }}>Sección del cuello / sección del tramo = {con.areaRel.toFixed(2)}{con.areaRel < 0.5 || con.areaRel > 2 ? ' (cambio fuerte: conviene una transición larga)' : ''}.</Text>}
        <div style={{ display: 'flex', gap: 4, marginTop: 3, flexWrap: 'wrap' }}>
          {con.aplicarD != null && <Button size="small" appearance="primary" data-testid="aplicar-d" onClick={() => update('ducts', r.uid, { fDiam: con.aplicarD })}>{`Aplicar Ø${con.aplicarD} al tramo`}</Button>}
          {sec && con.estado === 'transicion' && <Button size="small" onClick={() => ir(sec.num)}>{`Ver ${sec.num} ${sec.titulo}`}</Button>}
          {con.estado === 'prioridad' && <Button size="small" onClick={() => ir(SECCIONES.find(x => x.sub === 'reducciones')!.num)}>Si prefieres mantener el Ø: reducción</Button>}
          {ficha && <Button size="small" appearance="subtle" onClick={() => ir(ficha.num)}>{`Ficha ${ficha.num}`}</Button>}
        </div>
      </div>}
    </div>
  );
}

export function EnlacesComp({ r }: { r: DuctRow }) {
  const ir = useNav(x => x.setModule);
  const circ = r.forma ? esCirc(r) : r.fDiam != null && r.fDiam > 0;
  const d = r.fDiam != null && r.fDiam > 0 ? r.fDiam : null;
  const rect = !circ && r.fAlto != null && r.fAncho != null;
  const subs: SubM6[] = ['bridas'];
  if (circ && d != null) {
    if (ESPIRO_DIAMETROS.includes(d)) subs.push('espirotubo', 'codos');
    if (DAMPER_DN.includes(d)) subs.push('dampers');
    if (ACOP_MACHO_DN.includes(d) || ACOP_HEMBRA_DN.includes(d)) subs.push('acoplamientos');
    if (JUNTA_DN.includes(d)) subs.push('juntas');
    if (VALVULA_ND.includes(d)) subs.push('valvulas');
    if (DIF_PKA_DN.includes(d) || PLENUM_DN1.includes(d)) subs.push('difusores');
  } else if (rect) subs.push('codos', 'derivaciones', 'transiciones');
  const items = subs.map(s => SECCIONES.find(x => x.sub === s)!).filter(Boolean);
  const dim = circ ? (d != null ? `Ø${d}` : '') : rect ? `${r.fAlto}×${r.fAncho}` : '';
  const nc = notasConducto(circ ? { d } : { a: r.fAlto, b: r.fAncho });
  return (
    <div style={{ margin: '4px 0 8px' }} data-testid="enlaces-comp">
      <Text size={200} style={{ color: 'var(--subtle)' }}>Componentes para {r.codigo || 'la línea'}{dim ? ` (${dim})` : ''}:</Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
        {items.map(x => <Button key={x.sub} size="small" appearance="subtle" onClick={() => ir(x.num)} title="Abre la ficha en el módulo 6">{`${x.num} ${x.titulo.replace(/ \(.*/, '')}`}</Button>)}
      </div>
      <TerminalFinal r={r} />
      {nc?.acero && <Text size={200} style={{ color: '#b00020', display: 'block', marginTop: 3 }}>Sección {nc.area.toFixed(3)} m² &gt; 0,075 m²: el conducto debe ser de acero (nota general 3e).</Text>}
    </div>
  );
}
