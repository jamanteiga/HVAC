import { useEffect, useMemo, useState } from 'react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger, Text, Tooltip } from '@fluentui/react-components';
import { ArrowUndo24Regular, ArrowRedo24Regular, ArrowSync24Regular } from '@fluentui/react-icons';
import { useStore, useSave } from '../store';
import { useHist, undo, redo } from '../history';
import { useNav } from '../nav';
import { incumplimientos } from '../engine/incumplimientos';

const hora = (t: number | null) => (t ? new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '');

/** Deshacer/rehacer, estado de guardado e informe de incumplimientos (cabecera de la aplicación). */
export function BarraSuperior() {
  const project = useStore(s => s.project); const setSelected = useStore(s => s.setSelected);
  const { canUndo, canRedo } = useHist(); const { autoAt, fileAt, fileRef } = useSave(); const goto = useNav(s => s.goto);
  const lista = useMemo(() => incumplimientos(project), [project]);
  const [nueva, setNueva] = useState(!!(window as unknown as { __hvacNueva?: boolean }).__hvacNueva), [act, setAct] = useState(false);
  useEffect(() => { const f = () => setNueva(true); window.addEventListener('hvac-nueva-version', f); return () => window.removeEventListener('hvac-nueva-version', f); }, []);
  /** Busca la versión publicada, vacía la caché de la app y recarga. El proyecto (autoguardado en el navegador) no se toca. */
  const actualizar = async () => {
    setAct(true);
    try {
      await new Promise(r => setTimeout(r, 400)); // deja terminar el autoguardado
      const regs = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistrations() : [];
      await Promise.all(regs.map(r => r.update().catch(() => undefined)));
      if ('caches' in window) await Promise.all((await caches.keys()).filter(k => k.startsWith('hvac-')).map(k => caches.delete(k)));
      await Promise.all(regs.map(r => r.unregister()));
    } catch { /* sin conexión: se recarga igualmente con lo que haya */ }
    location.reload();
  };
  const [open, setOpen] = useState(false); const [fg, setFg] = useState<'' | 'error' | 'aviso'>(''); const [fm, setFm] = useState(''); const [ft, setFt] = useState(''); const [fq, setFq] = useState('');
  const tipos = useMemo(() => [...new Set(lista.map(i => i.tipo))].sort(), [lista]);
  const vista = useMemo(() => { const q = fq.trim().toLowerCase(); return lista.filter(i => (!fg || i.gravedad === fg) && (!fm || i.modulo === fm) && (!ft || i.tipo === ft) && (!q || `${i.ref} ${i.linea} ${i.mensaje}`.toLowerCase().includes(q))); }, [lista, fg, fm, ft, fq]);
  const errores = lista.filter(i => i.gravedad === 'error').length, avisos = lista.length - errores;
  const sinArchivo = project !== fileRef && (fileRef != null || project.ducts.length + project.grilles.length + project.losses.length > 0 || !!project.design.nombre);
  const ir = (i: (typeof lista)[number]) => { setOpen(false); goto('2', i.modulo === 'ductos' ? 'ducts' : 'grilles'); setSelected(i.modulo === 'ductos' ? 'ducts' : 'grilles', i.uid); };
  const color = errores ? 'var(--err)' : avisos ? 'var(--warn)' : 'var(--ok)';
  return (
    <>
      <Tooltip content="Deshacer (Ctrl+Z)" relationship="label"><Button size="small" appearance="subtle" icon={<ArrowUndo24Regular />} disabled={!canUndo} onClick={undo} /></Tooltip>
      <Tooltip content="Rehacer (Ctrl+Y)" relationship="label"><Button size="small" appearance="subtle" icon={<ArrowRedo24Regular />} disabled={!canRedo} onClick={redo} /></Tooltip>
      <Text size={200} style={{ color: 'var(--subtle)' }} title="Los cambios se guardan solos en este navegador. Para llevarlos a otro equipo o conservarlos en un archivo usa «Backup (.json)».">
        ✓ Autoguardado{autoAt ? ` ${hora(autoAt)}` : ''}
      </Text>
      {sinArchivo
        ? <Text size={200} style={{ color: 'var(--warn)', fontWeight: 600 }} title="Hay cambios que no están en ningún archivo. Pulsa «Backup (.json)» para guardarlos.">● Sin copia en archivo</Text>
        : fileAt ? <Text size={200} style={{ color: 'var(--subtle)' }}>Copia en archivo {hora(fileAt)}</Text> : null}
      <Button size="small" appearance="outline" style={{ color, borderColor: color }} onClick={() => setOpen(true)} title="Informe de incumplimientos del proyecto">
        {lista.length === 0 ? '✓ Sin incumplimientos' : `⚠ ${errores ? `${errores} incumpl.` : ''}${errores && avisos ? ' · ' : ''}${avisos ? `${avisos} aviso${avisos > 1 ? 's' : ''}` : ''}`}
      </Button>
      <Tooltip content={nueva ? 'Hay una versión nueva de HVAC: pulsa para actualizar (tu proyecto no se pierde)' : 'Busca la última versión de HVAC y recarga la app (tu proyecto no se pierde)'} relationship="label">
        <Button size="small" data-testid="btn-actualizar" appearance={nueva ? 'primary' : 'subtle'} icon={<ArrowSync24Regular />} disabled={act} onClick={actualizar}>{act ? 'Actualizando…' : nueva ? 'Actualizar ●' : 'Actualizar'}</Button>
      </Tooltip>
      <Dialog open={open} onOpenChange={(_, d) => setOpen(d.open)}>
        <DialogSurface style={{ maxWidth: 900, width: '92vw' }}><DialogBody>
          <DialogTitle>Informe de incumplimientos</DialogTitle>
          <DialogContent style={{ maxHeight: '65vh', overflow: 'auto' }}>
            {lista.length === 0 ? <Text>No hay incumplimientos ni avisos en conductos ni rejillas.</Text> : (
              <>
                <Text size={200} style={{ color: 'var(--subtle)' }}>Haz clic en una línea para ir a ella. Rojo = incumple; naranja = aviso.</Text>
                <div data-testid="filtros-informe" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', margin: '8px 0', fontSize: 13 }}>
                  {([['', `Todos (${lista.length})`], ['error', `Incumplimientos (${errores})`], ['aviso', `Avisos (${avisos})`]] as const).map(([k, t]) =>
                    <Button key={k} size="small" appearance={fg === k ? 'primary' : 'outline'} onClick={() => setFg(k)}>{t}</Button>)}
                  <select value={fm} onChange={e => setFm(e.target.value)} title="Módulo" style={{ height: 26 }}><option value="">Módulo: todos</option><option value="ductos">Conductos</option><option value="rejillas">Rejillas</option></select>
                  <select value={ft} onChange={e => setFt(e.target.value)} title="Tipo de aviso" style={{ height: 26 }}><option value="">Tipo: todos</option>{tipos.map(t => <option key={t} value={t}>{t}</option>)}</select>
                  <input value={fq} onChange={e => setFq(e.target.value)} placeholder="Buscar…" style={{ height: 26, padding: '0 6px', width: 140 }} />
                  <span style={{ color: 'var(--subtle)' }}>{vista.length} de {lista.length}</span>
                </div>
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13, marginTop: 8 }}>
                  <thead><tr>{['', 'Módulo', 'Ref.', 'Nº línea / ID', 'Detalle'].map(h => <th key={h} style={{ textAlign: 'left', padding: '4px 8px', background: 'var(--hdr)', borderBottom: '1px solid var(--border)' }}>{h}</th>)}</tr></thead>
                  <tbody>{[...vista].sort((a, b) => (a.gravedad === b.gravedad ? 0 : a.gravedad === 'error' ? -1 : 1)).map((i, k) => (
                    <tr key={k} onClick={() => ir(i)} style={{ cursor: 'pointer' }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(128,128,128,.15)')} onMouseLeave={e => (e.currentTarget.style.background = '')}>
                      <td style={{ padding: '4px 8px', color: i.gravedad === 'error' ? 'var(--err)' : 'var(--warn)', fontWeight: 700 }}>{i.gravedad === 'error' ? '✖' : '⚠'}</td>
                      <td style={{ padding: '4px 8px' }}>{i.modulo === 'ductos' ? 'Conductos' : 'Rejillas'}</td>
                      <td style={{ padding: '4px 8px' }}>{i.ref}</td><td style={{ padding: '4px 8px' }}>{i.linea}</td>
                      <td style={{ padding: '4px 8px' }}>{i.mensaje}</td></tr>))}</tbody>
                </table>
              </>)}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => { setOpen(false); goto('3'); }}>Ir a Reportes</Button>
            <DialogTrigger disableButtonEnhancement><Button appearance="primary">Cerrar</Button></DialogTrigger>
          </DialogActions>
        </DialogBody></DialogSurface>
      </Dialog>
    </>
  );
}
