import React from 'react';
import { Card, Input, Text, Title3 } from '@fluentui/react-components';
import { PenetracionEstructural } from './m6_nuevos';
import { NormaRefuerzos, NormaTaladros, NormaMamparos, NormaUniones } from './m7_norma';
import { TituloCtx } from './m6common';
import { M7_SUBS } from './m7subs';
import { useNav } from '../nav';

const CLAVES: Record<string, string> = {
  '7.1': 'paso pasos soldadura soldaduras anillo anillos refuerzo separación d dp penetración estructural clase',
  '7.2': 'refuerzo refuerzos primarios bao baos esloras zona roja azul gris pletina L H D dp de dh r b longitudinal',
  '7.3': 'taladro taladros alas marcos agujero canto soldadura',
  '7.4': 'mamparo mamparos puerta puertas hueco huecos orificio orificios empotramiento puntal acceso',
  '7.5': 'unión uniones planchas soldadura tubo chapa',
};
const chip = (act: boolean): React.CSSProperties => ({ border: `1px solid ${act ? '#0b4a7a' : '#9bb'}`, background: act ? '#0b4a7a' : '#f4f8fb', color: act ? '#fff' : '#0b4a7a', borderRadius: 12, padding: '1px 10px', font: 'inherit', fontSize: 12, cursor: 'pointer', fontWeight: act ? 700 : 400 });

/** Buscador de apartados del módulo 7 (por número, título o palabra clave). */
function Buscador({ ir }: { ir: (n: string) => void }) {
  const [q, setQ] = React.useState('');
  const t = q.trim().toLowerCase(), res = t ? M7_SUBS.filter(([n, ti]) => `${n} ${ti} ${CLAVES[n] ?? ''}`.toLowerCase().includes(t)) : [];
  return (
    <div className="no-print" style={{ position: 'relative', flexShrink: 0 }}>
      <Input value={q} onChange={(_, d) => setQ(d.value)} placeholder="Buscar apartado: número, nombre o palabra clave (p. ej. taladro, mamparo, pletina…)" data-testid="buscar7" style={{ width: '100%' }} />
      {t && <div style={{ position: 'absolute', zIndex: 20, left: 0, right: 0, top: '100%', background: '#fff', color: '#111', border: '1px solid #ccc', borderRadius: 4, boxShadow: '0 4px 12px rgba(0,0,0,.2)' }}>
        {res.length === 0 ? <div style={{ padding: '6px 10px' }}>Sin resultados</div> : res.map(([n, ti]) => <div key={n} role="button" data-testid={`bus7-${n}`} onClick={() => { ir(n); setQ(''); }} style={{ padding: '6px 10px', cursor: 'pointer', borderBottom: '1px solid #eee' }}
          onMouseEnter={e => (e.currentTarget.style.background = '#e8f1fb')} onMouseLeave={e => (e.currentTarget.style.background = '')}><b>{n}</b> · {ti}</div>)}
      </div>}
    </div>
  );
}

/** Módulo 7: penetración estructural. Apartados 7.1 a 7.5 (menú lateral, migas y fichas de arriba). */
export function Module7({ sub = '7.1' }: { sub?: string }) {
  const s = M7_SUBS.some(x => x[0] === sub) ? sub : '7.1', tit = M7_SUBS.find(x => x[0] === s)![1], ir = useNav(x => x.setModule);
  const enlace: React.CSSProperties = { background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--brand, #0067c0)', font: 'inherit', fontSize: 18, fontWeight: 600, textDecoration: 'underline' };
  return (
    <TituloCtx.Provider value={`${s} · ${tit}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
        <Buscador ir={ir} />
        <Card style={{ flexShrink: 0 }}>
          <nav aria-label="Ruta" data-testid="migas7" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '2px 8px', minWidth: 0 }}>
            <button type="button" style={enlace} title="Ir a 7.1" onClick={() => ir('7.1')}>7 · Penetración estructural</button><span aria-hidden style={{ color: 'var(--subtle)', fontSize: 18 }}>›</span>
            <Title3 aria-current="page">{s} · {tit}</Title3>
          </nav>
          <div className="no-print" data-testid="apartados7" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 4 }}>
            <Text size={200} style={{ color: 'var(--subtle)', fontWeight: 600 }}>Apartados:</Text>
            {M7_SUBS.map(([n, ti]) => <button key={n} type="button" data-testid={`ap7-${n}`} title={ti} aria-current={n === s ? 'page' : undefined} onClick={() => ir(n)} style={chip(n === s)}>{`${n} · ${ti.length > 38 ? ti.slice(0, 36) + '…' : ti}`}</button>)}
          </div>
          <Text size={200} style={{ color: 'var(--subtle)' }}>Verde: dato manual · violeta: cálculo intermedio · amarillo: resultado. Decimales con punto o coma. Doble clic sobre una tabla para ampliarla.</Text>
        </Card>
        <div style={{ maxWidth: 1000 }}>
          {s === '7.1' && <PenetracionEstructural />}{s === '7.2' && <NormaRefuerzos />}{s === '7.3' && <NormaTaladros />}{s === '7.4' && <NormaMamparos />}{s === '7.5' && <NormaUniones />}
        </div>
      </div>
    </TituloCtx.Provider>
  );
}
