import React from 'react';
import { tr, useLang } from '../i18n';
import { CasoJson } from './CasoJson';
import { numVista } from './numVista';
import { fijarFicha } from '../calcState';
import { FigEstr } from './m7_figestr';
import { Card, Input, Text, Title3 } from '@fluentui/react-components';
import { PenetracionEstructural } from './m6_nuevos';
import { BotonMemoria82, ProbarB, NormaRefuerzos, NormaTaladros, NormaMamparos, NormaUniones } from './m7_norma';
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
const PORTADA: Record<string, [string, string]> = {
  '7.1': ['pen-estr-1', 'Distancia entre pasos, soldaduras y anillos de refuerzo (d ≥ dp, de ≥ 1/5 s).'],
  '7.2': ['pn-ref1', 'Penetraciones (1 a 3) en baos y esloras: zonas roja/azul/gris, dp, b, de, dh, r, pletina.'],
  '7.3': ['pn-tal-alas', 'Distancias de taladros en alas y marcos estructurales.'],
  '7.4': ['pn-mamp', 'Mamparos, puertas, empotramientos y orificios grandes.'],
  '7.5': ['pn-union', 'Penetraciones próximas a uniones de planchas (zonas 1, 2 y 3).'],
};

/** Portada del módulo 7: enlaces a los apartados, como la portada del 6. */
function Portada7({ ir }: { ir: (n: string) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Buscador ir={ir} />
      <Card style={{ flexShrink: 0 }}><Title3>8 · Penetración estructural</Title3><Text size={200} style={{ color: 'var(--subtle)' }}>Elige un apartado (clic en la imagen, en las fichas o en el menú de la izquierda).</Text></Card>
      <div data-testid="portada7" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 12 }}>
        {M7_SUBS.map(([n, ti]) => (
          <Card key={n} role="button" tabIndex={0} data-testid={`portada-${n}`} onClick={() => ir(n)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') ir(n); }} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8, padding: 10 }}>
            <div style={{ background: '#fff', borderRadius: 6, height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {n === '7.1'
                ? <div style={{ width: '100%', pointerEvents: 'none' }}><FigEstr cfg="pasos" e="10" pasos={[{ a: 120, b: 120, r: 0, circ: true, na: 'D', nb: 'D' }, { a: 200, b: 200, r: 0, circ: true, na: 'D', nb: 'D' }]} d={90} dTxt="d ≥ dp" proy={false} mal={false} prop={null} latente={false} hayRestaurar={false} onAdaptar={() => {}} onRestaurar={() => {}} /></div>
                : <img loading="lazy" decoding="async" src={`./img/${PORTADA[n][0]}.png`} alt={ti} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />}
            </div>
            <Text weight="semibold" size={400}>{`${numVista(n)} · ${ti}`}</Text>
            <Text size={200} style={{ color: 'var(--subtle)' }}>{PORTADA[n][1]}</Text>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function Module7({ sub = '7.1' }: { sub?: string }) {
  useLang(st => st.lang); // re-renderiza al cambiar de idioma (los títulos truncados se traducen antes de cortar)
  const ir = useNav(x => x.setModule);
  React.useEffect(() => () => fijarFicha(''), []);
  if (sub === '7') return <TituloCtx.Provider value="7 · Penetración estructural"><Portada7 ir={ir} /></TituloCtx.Provider>;
  const s = M7_SUBS.some(x => x[0] === sub) ? sub : '7.1', tit = M7_SUBS.find(x => x[0] === s)![1];
  fijarFicha(s);
  const enlace: React.CSSProperties = { background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--brand, #0067c0)', font: 'inherit', fontSize: 18, fontWeight: 600, textDecoration: 'underline' };
  return (
    <TituloCtx.Provider value={`${numVista(s)} · ${tit}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
        <Buscador ir={ir} />
        <Card style={{ flexShrink: 0 }}>
          <nav aria-label="Ruta" data-testid="migas7" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '2px 8px', minWidth: 0 }}>
            <button type="button" style={enlace} title="Ir a la portada del 7" onClick={() => ir('7')}>8 · Penetración estructural</button><span aria-hidden style={{ color: 'var(--subtle)', fontSize: 18 }}>›</span>
            <Title3 aria-current="page">{numVista(s)} · {tit}</Title3>
            <span className="no-print" style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}><CasoJson sub={s} num={s} titulo={tit} />{s === '7.2' && <><BotonMemoria82 /><ProbarB /></>}</span>
          </nav>
          <div className="no-print" data-testid="apartados7" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 4 }}>
            <Text size={200} style={{ color: 'var(--subtle)', fontWeight: 600 }}>Apartados:</Text>
            {M7_SUBS.map(([n, ti]) => <button key={n} type="button" data-testid={`ap7-${n}`} title={ti} aria-current={n === s ? 'page' : undefined} onClick={() => ir(n)} style={chip(n === s)}>{`${numVista(n)} · ${((t: string) => t.length > 38 ? t.slice(0, 36) + '…' : t)(tr(ti))}`}</button>)}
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
