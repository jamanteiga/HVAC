import { create } from 'zustand';
type Datos = { DIC: [string, string, string][]; PT: Record<string, string>; KO: Record<string, string> };
let DATOS: Datos | null = null;
/** Registra los diccionarios (los carga `cargarIdiomas`; las pruebas los registran en su preparación). */
export function registrarDatos(d: Datos) { DATOS = d; IDX = null; }
/** Descarga los diccionarios si hacen falta (en español no se necesitan). */
export async function cargarIdiomas(): Promise<void> { if (!DATOS) registrarDatos((await import('./i18nDatos')).DATOS); }

/** Idiomas de la interfaz. El texto original de la aplicación está en español y es la clave del diccionario. */
export type Lang = 'es' | 'gl' | 'en' | 'pt' | 'ko';
export const LANGS: { id: Lang; name: string }[] = [{ id: 'es', name: 'Español' }, { id: 'gl', name: 'Galego' }, { id: 'en', name: 'English' }, { id: 'pt', name: 'Português (Brasil)' }, { id: 'ko', name: '한국어' }];
const KEY = 'hvac.lang';
const initial = (): Lang => { try { const v = localStorage.getItem(KEY); if (LANGS.some(k => k.id === v)) return v as Lang; } catch { /* */ } return 'es'; };
export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>(set => ({
  lang: initial(),
  // otro idioma que no sea el español: primero se descargan los diccionarios y luego se cambia (sin parpadeo en español)
  setLang: l => { const ir = () => { try { localStorage.setItem(KEY, l); } catch { /* */ } set({ lang: l }); }; if (l !== 'es' && !DATOS) void cargarIdiomas().then(ir); else ir(); },
}));

type Idx = { exact: Map<string, string>; tpl: { re: RegExp; out: string }[]; cache: Map<string, string> };
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TOK = /\{\*\}|\{\}/g; // {} = número, {*} = texto libre
function build(col: 1 | 2 | 'pt' | 'ko'): Idx {
  const { DIC, PT, KO } = DATOS!;
  const exact = new Map<string, string>(), tpl: Idx['tpl'] = [];
  for (const r of DIC) {
    const es = r[0], out = col === 'pt' ? (PT[es] || r[1]) : col === 'ko' ? (KO[es] || r[2]) : r[col]; if (!out) continue; // pt cae al gallego y ko al inglés si falta la traducción
    const toks = es.match(TOK);
    if (toks && es.replace(TOK, '') !== '') {
      const parts = es.split(TOK); let re = '^';
      parts.forEach((p, i) => { re += esc(p); if (i < toks.length) re += toks[i] === '{}' ? '(-?\\d+(?:[.,]\\d+)?)' : '([\\s\\S]*?)'; });
      tpl.push({ re: new RegExp(re + '$'), out });
    } else exact.set(es, out);
  }
  tpl.sort((a, b) => b.re.source.length - a.re.source.length);
  return { exact, tpl, cache: new Map() };
}
let IDX: Record<'gl' | 'en' | 'pt' | 'ko', Idx> | null = null;
const VACIO: Idx = { exact: new Map(), tpl: [], cache: new Map() };
const idx = (l: 'gl' | 'en' | 'pt' | 'ko'): Idx => DATOS ? (IDX ??= { gl: build(1), en: build(2), pt: build('pt'), ko: build('ko') })[l] : VACIO;

/** Textos visibles sin traducción (solo se rellena con window.__i18nDebug = true). */
export const FALTAN = new Set<string>();
const hayLetras = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,}/;

/** Traduce un texto en español al idioma activo. Admite plantillas «… {} …» y textos del tipo «6.1 · Título». Lo que no está en el diccionario se deja en español. */
export function tr(s: string, lang: Lang = useLang.getState().lang): string {
  if (lang === 'es' || !s) return s;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); if (!m || !m[2]) return s;
  const core = m[2], ix = idx(lang); let r = ix.cache.get(core);
  if (r === undefined) {
    r = ix.exact.get(core);
    if (r === undefined) for (const t of ix.tpl) { const mm = core.match(t.re); if (mm) { let i = 0; r = t.out.replace(TOK, k => { const v = mm[++i] ?? ''; return k === '{*}' ? tr(v, lang) : v; }); break; } }
    if (r === undefined && core.includes(' · ')) { const p = core.split(' · '), q = p.map(x => tr(x, lang)); if (q.some((x, i) => x !== p[i])) r = q.join(' · '); }
    if (r === undefined) { const nm = core.match(/^(\d+(?:\.\d+)*)\s+(\S[\s\S]*)$/); if (nm) { const q = tr(nm[2], lang); if (q !== nm[2]) r = nm[1] + ' ' + q; } }
    if (r !== undefined) ix.cache.set(core, r);
  }
  if (r === undefined) { if (typeof window !== 'undefined' && (window as any).__i18nDebug && hayLetras.test(core)) FALTAN.add(core); return s; }
  return m[1] + r + m[3];
}

// ---- Traductor del DOM: cambia los textos visibles (y title/placeholder/aria-label/alt) sin tocar los valores de los campos ----
const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
const textos = new WeakMap<Node, { o: string; s: string }>();
const atributos = new WeakMap<Element, Record<string, { o: string; s: string }>>();
const saltar = (n: Node) => { const p = n.parentElement; if (!p) return true; const t = p.tagName; return t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || t === 'NOSCRIPT' || p.closest('[data-no-i18n]') !== null; };

function nodoTexto(n: Text) {
  if (saltar(n)) return; const cur = n.nodeValue ?? ''; let e = textos.get(n);
  if (!e || e.s !== cur) { e = { o: cur, s: cur }; textos.set(n, e); }
  const t = tr(e.o); e.s = t; if (t !== cur) n.nodeValue = t;
}
function nodoAttrs(el: Element) {
  if (el.closest('[data-no-i18n]')) return;
  for (const a of ATTRS) {
    const cur = el.getAttribute(a); if (cur === null) continue;
    let all = atributos.get(el); if (!all) { all = {}; atributos.set(el, all); }
    let e = all[a]; if (!e || e.s !== cur) { e = { o: cur, s: cur }; all[a] = e; }
    const t = tr(e.o); e.s = t; if (t !== cur) el.setAttribute(a, t);
  }
}
function recorrer(root: Node) {
  if (root.nodeType === 3) { nodoTexto(root as Text); return; }
  if (root.nodeType !== 1) return;
  nodoAttrs(root as Element);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let n: Node | null;
  while ((n = w.nextNode())) { if (n.nodeType === 3) nodoTexto(n as Text); else nodoAttrs(n as Element); }
}
const tituloOriginal = 'HVAC';
function aplicarIdioma() { const l = useLang.getState().lang; document.documentElement.lang = l; document.title = tituloOriginal; recorrer(document.body); }

/** Se llama una vez al arrancar: traduce lo que ya hay, lo que React vaya cambiando y todo al cambiar de idioma. */
export function instalarTraductor() {
  (window as any).__faltan = FALTAN;
  new MutationObserver(ms => {
    if (useLang.getState().lang === 'es') return;
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(recorrer);
      else if (m.type === 'characterData') nodoTexto(m.target as Text);
      else if (m.type === 'attributes') nodoAttrs(m.target as Element);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  useLang.subscribe(aplicarIdioma); aplicarIdioma();
}
if (typeof window !== 'undefined') (window as unknown as { __lang?: typeof useLang }).__lang = useLang; // sólo para el script de capturas de la ayuda
