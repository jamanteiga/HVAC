import { useState } from 'react';
import { saveAs } from 'file-saver';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Input, Text } from '@fluentui/react-components';
import { useStore } from '../store';
import { clavesDeFicha } from '../calcState';
import { getAutor } from '../io/edicion';
import { numVista } from './numVista';

const pad = (n: number) => String(n).padStart(2, '0');
const limpia = (s: string, vacio: string) => (s.trim().replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '') || vacio);
const LS = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const setLS = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

async function hash(t: string): Promise<string> {
  try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
  catch { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return 'f' + (h >>> 0).toString(16); }
}
const estable = (o: unknown): string => JSON.stringify(o, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v));

/** Nombre: HVAC-Bloque-Linea-Componente-Plancha-Elemento-dd-mm-aaaa-hh-mm.json */
export const nombreCaso = (bloque: string, linea: string, comp: string, plancha: string, elemento: string, f = new Date()) =>
  `HVAC-${limpia(bloque, 'SinBloque')}-${limpia(linea, 'SinLinea')}-${limpia(comp, 'SinComp')}-${limpia(plancha, 'SinPlancha')}-${limpia(elemento, 'Elemento')}-${pad(f.getDate())}-${pad(f.getMonth() + 1)}-${f.getFullYear()}-${pad(f.getHours())}-${pad(f.getMinutes())}.json`;

/** Guarda / abre el caso de la ficha en pantalla (sus datos de entrada) en un .json de justificación. */
export function CasoJson({ sub, num, titulo }: { sub: string; num: string; titulo: string }) {
  const [ab, setAb] = useState(false); const [bloque, setBloque] = useState(''); const [linea, setLinea] = useState(''); const [comp, setComp] = useState(''); const [plancha, setPlancha] = useState(''); const [msg, setMsg] = useState('');
  const elemento = `${numVista(num)}-${titulo}`;
  const abrir = () => { setBloque(LS('hvac.caso.bloque')); setLinea(LS('hvac.caso.linea')); setComp(LS('hvac.caso.comp')); setPlancha(LS('hvac.caso.plancha')); setMsg(''); setAb(true); };
  const guardar = async () => {
    const p = useStore.getState().project, entradas: Record<string, unknown> = {};
    for (const [k, ini] of clavesDeFicha(sub)) { const v = p.calc?.[k] ?? ini; if (v !== undefined && v !== null && v !== '') entradas[k] = v; }
    const cuerpo = { tipo: 'HVAC-caso', version: 1, ficha: { sub, num, apartado: numVista(num), titulo }, bloque: bloque.trim(), linea: linea.trim(), componente: comp.trim(), plancha: plancha.trim(), proyecto: { id: p.id, codigo: p.design.codigo ?? '', nombre: p.design.nombre ?? '' }, autor: getAutor(), fecha: new Date().toISOString(), entradas };
    const huella = await hash(estable(cuerpo));
    const nombre = nombreCaso(bloque, linea, comp, plancha, elemento);
    const texto = JSON.stringify({ ...cuerpo, huella }, null, 2);
    const w = window as any;
    if (typeof w.showSaveFilePicker === 'function') {
      try { const h = await w.showSaveFilePicker({ suggestedName: nombre, id: 'hvac-casos', types: [{ description: 'Caso HVAC (.json)', accept: { 'application/json': ['.json'] } }] }); const ws = await h.createWritable(); await ws.write(texto); await ws.close(); }
      catch (e: any) { if (e?.name === 'AbortError') return; throw e; }
    } else saveAs(new Blob([texto], { type: 'application/json' }), nombre);
    setLS('hvac.caso.bloque', bloque.trim()); setLS('hvac.caso.linea', linea.trim()); setLS('hvac.caso.comp', comp.trim()); setLS('hvac.caso.plancha', plancha.trim()); setAb(false);
  };
  const cargar = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      const f = i.files?.[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text()); if (j?.tipo !== 'HVAC-caso' || typeof j.entradas !== 'object') throw new Error('No es un caso HVAC.');
        const { huella, ...cuerpo } = j; const ok = huella === await hash(estable(cuerpo));
        const otra = j.ficha?.sub !== sub;
        if (!window.confirm(`${otra ? `Este caso es de la ficha ${numVista(j.ficha?.num ?? '')} · ${j.ficha?.titulo}, no de la actual.\n` : ''}${ok ? '' : 'ATENCIÓN: el archivo ha sido modificado después de guardarse.\n'}Bloque: ${j.bloque || '—'} · Línea: ${j.linea || '—'} · Comp.: ${j.componente || '—'} · Plancha: ${j.plancha || '—'} · ${String(j.fecha).slice(0, 16).replace('T', ' ')}\n\n¿Cargar estos datos sustituyendo los de la ficha?`)) return;
        useStore.setState(s => ({ project: { ...s.project, calc: { ...s.project.calc, ...j.entradas }, updatedAt: Date.now() } }));
      } catch (e: any) { window.alert(e?.message || 'No se pudo leer el caso.'); }
    };
    i.click();
  };
  return <>
    <Button size="small" data-testid="caso-guardar" title="Guarda los datos de esta ficha en un .json para justificación (HVAC-Bloque-Línea-Componente-Plancha-Elemento-fecha-hora.json)" onClick={abrir}>Guardar caso (.json)</Button>
    <Button size="small" data-testid="caso-abrir" title="Carga un caso guardado (.json) en esta ficha" onClick={cargar}>Abrir caso</Button>
    <Dialog open={ab} onOpenChange={(_, d) => setAb(d.open)}>
      <DialogSurface><DialogBody><DialogTitle>Guardar caso</DialogTitle>
        <DialogContent style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label>Bloque <Input data-testid="caso-bloque" value={bloque} onChange={(_, d) => setBloque(d.value)} /></label>
          <label>Línea <Input data-testid="caso-linea" value={linea} onChange={(_, d) => setLinea(d.value)} /></label>
          <label>Nº de componente de la línea <Input data-testid="caso-comp" value={comp} onChange={(_, d) => setComp(d.value)} /></label>
          <label>Nº de plancha o elemento estructural que atraviesa <Input data-testid="caso-plancha" value={plancha} onChange={(_, d) => setPlancha(d.value)} /></label>
          <Text size={200} data-testid="caso-nombre">{nombreCaso(bloque, linea, comp, plancha, elemento)}</Text>{msg && <Text>{msg}</Text>}
        </DialogContent>
        <DialogActions><Button onClick={() => setAb(false)}>Cancelar</Button><Button appearance="primary" data-testid="caso-ok" onClick={guardar}>Guardar</Button></DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
  </>;
}
