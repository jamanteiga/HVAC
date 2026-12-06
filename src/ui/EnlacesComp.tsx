import { Button, Text } from '@fluentui/react-components';
import { SECCIONES } from './seccionesM6';
import type { SubM6 } from './seccionesM6';
import { useNav } from '../nav';
import { notasConducto, ESPIRO_DIAMETROS, DAMPER_DN, ACOP_MACHO_DN, ACOP_HEMBRA_DN, JUNTA_DN, VALVULA_ND, DIF_PKA_DN, PLENUM_DN1 } from '../engine/components';
import { esCirc } from '../engine/ducts';
import type { DuctRow } from '../engine/types';

/** Componentes del módulo 6 aplicables al conducto seleccionado (según su forma y su diámetro, si está en la serie de la tabla). */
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
      {nc?.acero && <Text size={200} style={{ color: '#b00020', display: 'block', marginTop: 3 }}>Sección {nc.area.toFixed(3)} m² &gt; 0,075 m²: el conducto debe ser de acero (nota general 3e).</Text>}
    </div>
  );
}
