import React from 'react';
import { Dropdown, Option } from '@fluentui/react-components';
import { LANGS, type Lang, useLang } from '../i18n';

const W = 22, H = 15;
/** Banderas dibujadas en SVG (los emojis de bandera no se ven en Windows). */
const BANDERA: Record<Lang, React.ReactNode> = {
  es: <><rect width="22" height="15" fill="#c60b1e" /><rect y="3.75" width="22" height="7.5" fill="#ffc400" /></>,
  gl: <><rect width="22" height="15" fill="#fff" /><path d="M0 15 L22 0 L22 3 L3.6 15 Z" fill="#009fe3" /></>,
  en: <><rect width="22" height="15" fill="#012169" /><path d="M0 0 L22 15 M22 0 L0 15" stroke="#fff" strokeWidth="3" /><path d="M0 0 L22 15 M22 0 L0 15" stroke="#c8102e" strokeWidth="1.2" /><path d="M11 0 V15 M0 7.5 H22" stroke="#fff" strokeWidth="5" /><path d="M11 0 V15 M0 7.5 H22" stroke="#c8102e" strokeWidth="3" /></>,
  pt: <><rect width="22" height="15" fill="#009c3b" /><path d="M11 1.6 L20.2 7.5 L11 13.4 L1.8 7.5 Z" fill="#ffdf00" /><circle cx="11" cy="7.5" r="3.3" fill="#002776" /><path d="M7.9 6.9 Q11 6 14.1 8.3" stroke="#fff" strokeWidth=".6" fill="none" /></>,
  ko: <><rect width="22" height="15" fill="#fff" /><circle cx="11" cy="7.5" r="3.2" fill="#cd2e3a" /><path d="M7.8 7.5 A3.2 3.2 0 0 0 14.2 7.5 A1.6 1.6 0 0 0 11 7.5 A1.6 1.6 0 0 1 7.8 7.5 Z" fill="#0047a0" />
    {[[3, 2.4, 40], [19, 12.6, 40], [19, 2.4, -40], [3, 12.6, -40]].map(([x, y, a], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a})`} fill="#000"><rect x="-2.2" y="-1.2" width="4.4" height=".6" /><rect x="-2.2" y="0" width="4.4" height=".6" /><rect x="-2.2" y="1.2" width="4.4" height=".6" /></g>)}</>,
};
const CODIGO: Record<Lang, string> = { es: 'es', gl: 'es-ga', en: 'gb', pt: 'br', ko: 'kr' };
/** Bandera descargada de flagcdn.com; si no hay conexión se usa el dibujo SVG de reserva. */
export function Bandera({ id }: { id: Lang }) {
  const [fallo, setFallo] = React.useState(false);
  const c = CODIGO[id];
  if (!fallo) return <img src={`https://flagcdn.com/w40/${c}.png`} srcSet={`https://flagcdn.com/w80/${c}.png 2x`} width={W} height={H} alt="" aria-hidden onError={() => setFallo(true)} style={{ flex: 'none', objectFit: 'cover', borderRadius: 2, boxShadow: '0 0 0 .6px rgba(0,0,0,.35)' }} />;
  return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden style={{ flex: 'none', borderRadius: 2, boxShadow: '0 0 0 .6px rgba(0,0,0,.35)' }}>{BANDERA[id]}</svg>;
}

const ORDEN = [...LANGS].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));

/** Selector de idioma de la esquina superior derecha: bandera + nombre, por orden alfabético. */
export function Idioma() {
  const { lang, setLang } = useLang();
  const act = LANGS.find(x => x.id === lang)!;
  return (
    <span data-no-i18n>
      <Dropdown size="small" style={{ minWidth: 0, width: 170 }} listbox={{ style: { minWidth: 210 } }} aria-label="Idioma" value={act.name} selectedOptions={[lang]} onOptionSelect={(_, o) => setLang(o.optionValue as Lang)} data-testid="sel-idioma"
        button={{ children: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Bandera id={lang} />{act.name}</span> }}>
        {ORDEN.map(k => <Option key={k.id} value={k.id} text={k.name}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Bandera id={k.id} />{k.name}</span></Option>)}
      </Dropdown>
    </span>
  );
}
