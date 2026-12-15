import React from 'react';
import { C } from './m6common';
import { TRAZO } from './figM74_trazo';

/** Figuras del apartado 7.4 en vectorial: trazado fiel del plano original (blanco y negro; zonas rojas = trama cruzada,
 *  azules = trama diagonal) con los valores sobre las cotas. */
export type Val = Record<string, { t?: string; ent?: boolean } | undefined>;
type Tag = { id: string; x: number; y: number };

function Trazo({ n, id, label, tags, v }: { n: keyof typeof TRAZO; id: string; label: string; tags: Tag[]; v: Val }) {
  const T = TRAZO[n];
  return <svg data-testid={`fig-${id}`} viewBox={`0 ${T.y0} ${T.w} ${T.h + 34}`} role="img" aria-label={label} style={{ width: '100%', display: 'block', background: '#fff', fontFamily: 'Arial, sans-serif' }}>
    <defs>
      <pattern id={`${id}cx`} width={7} height={7} patternUnits="userSpaceOnUse"><path d="M0,0 L7,7 M7,0 L0,7" stroke="#000" strokeWidth={0.7} /></pattern>
      <pattern id={`${id}dg`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1={0} y1={0} x2={0} y2={6} stroke="#000" strokeWidth={0.8} /></pattern>
    </defs>
    <path d={T.dg} fill={`url(#${id}dg)`} stroke="#000" strokeWidth={1} fillRule="evenodd" />
    <path d={T.cx} fill={`url(#${id}cx)`} stroke="#000" strokeWidth={1} fillRule="evenodd" />
    <path d={T.k} fill="#000" fillRule="evenodd" />
    <text x={T.w / 2} y={T.y0 + T.h + 22} fontSize={15} fontStyle="italic" textAnchor="middle" fill="#000">{label}</text>
    {tags.map(g => { const e = v[g.id]; if (!e?.t) return null; const w = e.t.length * 8.6 + 14;
      return <g key={g.id}><rect x={g.x - w / 2} y={g.y - 12} width={w} height={24} rx={4} fill={e.ent ? C.in : C.out} stroke="#222" strokeWidth={1} /><text x={g.x} y={g.y + 5.5} fontSize={15} fontWeight={700} textAnchor="middle" fill="#000">{e.t}</text></g>; })}
  </svg>;
}

export const FigMamparo = ({ v }: { v: Val }) => <Trazo n="mamp" id="mp" label="Penetraciones de mamparos, cubiertas, y forro. norma general." v={v}
  tags={[{ id: 'D1', x: 400, y: 513 }, { id: 'D2', x: 392, y: 583 }, { id: 'borde', x: 131, y: 279 }, { id: 'refuerzo', x: 615, y: 378 }, { id: 'dp', x: 331, y: 640 }]} />;
export const FigPuntal = ({ v }: { v: Val }) => <Trazo n="puntal" id="pu" label="Apoyo de puntales en cubierta." v={v} tags={[{ id: 'dist', x: 340, y: 387 }]} />;
export const FigPuertas = ({ v }: { v: Val }) => <Trazo n="puerta" id="pt" label="Puertas y accesos" v={v}
  tags={[{ id: 'B', x: 361, y: 287 }, { id: 'H', x: 383, y: 330 }, { id: 'L', x: 498, y: 180 }, { id: 'P', x: 329, y: 112 }]} />;
export const FigEmpot = ({ v }: { v: Val }) => <Trazo n="empot" id="em" label="Empotramientos de refuerzos primarios en mamparos" v={v}
  tags={[{ id: 'l20a', x: 115, y: 85 }, { id: 'l20b', x: 169, y: 85 }, { id: 'l10', x: 215, y: 85 }, { id: 'l210', x: 288, y: 85 }, { id: 'l210b', x: 633, y: 62 }]} />;
export const FigHueco = ({ v }: { v: Val }) => <Trazo n="hueco" id="hu" label="Orificios de grandes dimensiones" v={v}
  tags={[{ id: 'B', x: 217, y: 231 }, { id: 'H', x: 472, y: 124 }, { id: 'b2', x: 296, y: 147 }, { id: 'b4', x: 562, y: 147 }, { id: 'b8', x: 228, y: 322 }]} />;
