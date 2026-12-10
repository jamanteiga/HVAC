import React, { useEffect, useState } from 'react';
import { create } from 'zustand';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Text } from '@fluentui/react-components';

/** Herramientas comunes de las fichas del módulo 6: copiar resultados, comparar dos variantes y semáforo de avisos. Leen la propia ficha (filas con data-rol). */
export interface FilaFicha { rol: 'in' | 'mid' | 'out'; label: string; valor: string; unit: string }

const ROJO = 'rgb(176, 0, 32)', AMBAR = 'rgb(255, 243, 205)';
export const raizFicha = (): Element | null => document.querySelector('[data-ficha-m6]');

const textoCelda = (td: Element | undefined): string => {
  if (!td) return '';
  const campo = td.querySelector('input,select') as HTMLInputElement | HTMLSelectElement | null;
  if (campo) return campo instanceof HTMLSelectElement ? (campo.selectedOptions[0]?.text ?? campo.value).trim() : campo.value.trim();
  const c = td.cloneNode(true) as Element; c.querySelectorAll('button').forEach(b => b.remove());
  return (c.textContent ?? '').replace(/\s+/g, ' ').trim();
};
/** Filas verdes (datos), violetas (cálculo) y amarillas (resultado) de la ficha, en orden. */
export function leerFicha(root: Element | null = raizFicha()): FilaFicha[] {
  if (!root) return [];
  const out: FilaFicha[] = []; const vistos = new Set<string>();
  root.querySelectorAll('tr[data-rol]').forEach(tr => {
    const td = tr.querySelectorAll(':scope > td'); const rol = tr.getAttribute('data-rol') as FilaFicha['rol'];
    const label = (td[0]?.textContent ?? '').replace(/\s+/g, ' ').trim(); if (!label) return;
    const k = rol + '|' + label; if (vistos.has(k)) return; vistos.add(k);
    out.push({ rol, label, valor: textoCelda(td[1]), unit: (td[2]?.textContent ?? '').trim() });
  });
  return out;
}
/** Texto para pegar en Excel (TSV): parámetro, valor, unidad. */
export function textoResultados(titulo: string, filas: FilaFicha[], roles: FilaFicha['rol'][] = ['out']): string {
  const f = filas.filter(x => roles.includes(x.rol) && x.valor !== '');
  return [titulo, ...f.map(x => `${x.label}\t${x.valor}\t${x.unit}`)].join('\n');
}
/** Avisos graves (rojo) y de información (ámbar) que hay pintados en la ficha. */
export function contarAvisos(root: Element | null = raizFicha()): { graves: number; info: number; primero: Element | null } {
  if (!root) return { graves: 0, info: 0, primero: null };
  let graves = 0, info = 0, primero: Element | null = null;
  root.querySelectorAll<HTMLElement>('[style]').forEach(el => {
    const rojo = el.style.backgroundColor === ROJO || el.style.color === ROJO, ambar = el.style.backgroundColor === AMBAR;
    if (!rojo && !ambar) return;
    if (el.tagName === 'TR' && el.querySelector(':scope > td[style*="rgb(176, 0, 32)"]')) return; // la fila se cuenta por su celda
    if (!(el.textContent ?? '').trim() && !el.querySelector('input,select')) return;
    if (rojo) graves++; else info++;
    if (!primero) primero = el;
  });
  return { graves, info, primero };
}
const numero = (s: string): number | null => { const m = s.replace(/\s/g, '').replace(',', '.').match(/^-?\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
export interface DifFila { label: string; rol: FilaFicha['rol']; a: string; b: string; unit: string; delta: string; igual: boolean }
/** Compara dos lecturas de ficha (variante guardada A frente a la actual B), fila a fila por su etiqueta. */
export function compararFichas(a: FilaFicha[], b: FilaFicha[]): DifFila[] {
  const mapA = new Map(a.map(x => [x.rol + '|' + x.label, x] as const)); const usadas = new Set<string>(); const out: DifFila[] = [];
  b.forEach(y => { const k = y.rol + '|' + y.label, x = mapA.get(k); usadas.add(k);
    const va = x?.valor ?? '', vb = y.valor, na = numero(va), nb = numero(vb);
    out.push({ label: y.label, rol: y.rol, a: va, b: vb, unit: y.unit, igual: va === vb, delta: na != null && nb != null && na !== nb ? `${nb - na > 0 ? '+' : ''}${(Math.round((nb - na) * 1000) / 1000).toLocaleString('es-ES')}` : '' }); });
  a.forEach(x => { const k = x.rol + '|' + x.label; if (!usadas.has(k)) out.push({ label: x.label, rol: x.rol, a: x.valor, b: '', unit: x.unit, igual: false, delta: '' }); });
  return out;
}

interface Var { titulo: string; filas: FilaFicha[]; hora: string }
interface EstadoVar { v: Record<string, Var>; set: (sub: string, x: Var | null) => void }
const useVariantes = create<EstadoVar>()(set => ({
  v: {}, set: (sub, x) => set(s => { const v = { ...s.v }; if (x) v[sub] = x; else delete v[sub]; return { v }; }),
}));

const ROL: Record<FilaFicha['rol'], string> = { in: '#b9e6a5', mid: '#d9c4f0', out: '#fff3a6' };
export function HerramientasFicha({ sub, titulo }: { sub: string; titulo: string }) {
  const [av, setAv] = useState({ graves: 0, info: 0 }); const [msg, setMsg] = useState(''); const [cmp, setCmp] = useState(false);
  const variante = useVariantes(s => s.v[sub]), setVar = useVariantes(s => s.set);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined; const calc = () => { const c = contarAvisos(); setAv(p => (p.graves === c.graves && p.info === c.info ? p : { graves: c.graves, info: c.info })); };
    const raiz = raizFicha(); calc(); if (!raiz) return;
    const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(calc, 250); });
    mo.observe(raiz, { subtree: true, childList: true, attributes: true, characterData: true }); return () => { mo.disconnect(); clearTimeout(t); };
  }, [sub]);
  const copiar = async () => {
    const f = leerFicha(); const txt = textoResultados(titulo, f, ['out']);
    if (f.filter(x => x.rol === 'out' && x.valor).length === 0) { setMsg('Esta ficha aún no tiene resultados que copiar.'); setTimeout(() => setMsg(''), 3000); return; }
    try { await navigator.clipboard.writeText(txt); setMsg('Resultados copiados (pega en Excel).'); } catch { setMsg('No se pudo copiar al portapapeles.'); }
    setTimeout(() => setMsg(''), 3000);
  };
  const guardar = () => { setVar(sub, { titulo, filas: leerFicha(), hora: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) }); setMsg('Variante A guardada: cambia los datos y pulsa «Comparar con A».'); setTimeout(() => setMsg(''), 4000); };
  const ir = () => { const c = contarAvisos(); (c.primero as HTMLElement | null)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const color = av.graves ? '#b00020' : av.info ? '#8a6d00' : '#107c10';
  const texto = av.graves ? `● ${av.graves} aviso${av.graves > 1 ? 's' : ''} grave${av.graves > 1 ? 's' : ''}${av.info ? ` · ${av.info} informativo${av.info > 1 ? 's' : ''}` : ''}` : av.info ? `● ${av.info} aviso${av.info > 1 ? 's' : ''} informativo${av.info > 1 ? 's' : ''}` : '● Sin avisos';
  const dif = cmp && variante ? compararFichas(variante.filas, leerFicha()) : [];
  return (
    <>
      <button type="button" className="no-print" data-testid="semaforo" title={av.graves || av.info ? 'Hay avisos en esta ficha: clic para ir al primero' : 'No hay avisos en esta ficha'} onClick={ir}
        style={{ border: `1px solid ${color}`, color, background: '#fff', borderRadius: 12, padding: '2px 10px', font: 'inherit', fontSize: 13, fontWeight: 700, cursor: av.graves || av.info ? 'pointer' : 'default' }}>{texto}</button>
      <Button size="small" className="no-print" data-testid="copiar-res" title="Copia los valores finales (filas amarillas) con su unidad, listos para pegar en Excel" onClick={copiar}>Copiar resultados</Button>
      <Button size="small" className="no-print" data-testid="var-guardar" title="Guarda los datos y resultados actuales como variante A para compararlos después" onClick={guardar}>Guardar variante A</Button>
      <Button size="small" className="no-print" data-testid="var-comparar" disabled={!variante} title={variante ? `Compara con la variante A (${variante.hora})` : 'Guarda antes una variante A'} onClick={() => setCmp(true)}>Comparar con A</Button>
      {msg && <Text size={200} className="no-print" data-testid="herr-msg" style={{ color: '#107c10', fontWeight: 600 }}>{msg}</Text>}
      <Dialog open={cmp} onOpenChange={(_, d) => setCmp(d.open)}>
        <DialogSurface style={{ maxWidth: 820, width: '92vw' }}><DialogBody>
          <DialogTitle>{`Comparar variantes · ${titulo}`}</DialogTitle>
          <DialogContent>
            <div style={{ maxHeight: '62vh', overflow: 'auto' }}>
              <table data-testid="tabla-comparar" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
                <thead><tr style={{ background: '#e8eef5' }}><th style={th}>Parámetro</th><th style={th}>{`Variante A${variante ? ` (${variante.hora})` : ''}`}</th><th style={th}>Actual</th><th style={th}>Δ</th><th style={th}>Ud.</th></tr></thead>
                <tbody>{dif.map((d, i) => <tr key={i} style={{ background: d.igual ? undefined : '#fff7d6' }}>
                  <td style={{ ...td, borderLeft: `6px solid ${ROL[d.rol]}` }}>{d.label}</td><td style={{ ...td, textAlign: 'right' }}>{d.a}</td><td style={{ ...td, textAlign: 'right', fontWeight: d.igual ? 400 : 700 }}>{d.b}</td><td style={{ ...td, textAlign: 'right' }}>{d.delta}</td><td style={{ ...td, textAlign: 'center' }}>{d.unit}</td></tr>)}</tbody>
              </table>
            </div>
            <Text size={200} style={{ color: 'var(--subtle)' }}>{`${dif.filter(d => !d.igual).length} diferencias de ${dif.length} filas. Borde verde = dato, violeta = cálculo, amarillo = resultado.`}</Text>
          </DialogContent>
          <DialogActions><Button onClick={() => { setVar(sub, null); setCmp(false); }}>Descartar A</Button><Button appearance="primary" onClick={() => setCmp(false)}>Cerrar</Button></DialogActions>
        </DialogBody></DialogSurface>
      </Dialog>
    </>
  );
}
const th: React.CSSProperties = { padding: '4px 8px', textAlign: 'left', borderBottom: '1px solid #999', color: '#111' };
const td: React.CSSProperties = { padding: '3px 8px', borderBottom: '1px solid rgba(0,0,0,.12)', color: '#111' };
