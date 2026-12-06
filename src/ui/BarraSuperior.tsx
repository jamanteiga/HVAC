import { useMemo, useState } from 'react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger, Text, Tooltip } from '@fluentui/react-components';
import { ArrowUndo24Regular, ArrowRedo24Regular } from '@fluentui/react-icons';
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
  const [open, setOpen] = useState(false);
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
      <Dialog open={open} onOpenChange={(_, d) => setOpen(d.open)}>
        <DialogSurface style={{ maxWidth: 900, width: '92vw' }}><DialogBody>
          <DialogTitle>Informe de incumplimientos</DialogTitle>
          <DialogContent style={{ maxHeight: '65vh', overflow: 'auto' }}>
            {lista.length === 0 ? <Text>No hay incumplimientos ni avisos en conductos ni rejillas.</Text> : (
              <>
                <Text size={200} style={{ color: 'var(--subtle)' }}>Haz clic en una línea para ir a ella. Rojo = incumple; naranja = aviso.</Text>
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13, marginTop: 8 }}>
                  <thead><tr>{['', 'Módulo', 'Ref.', 'Nº línea / ID', 'Detalle'].map(h => <th key={h} style={{ textAlign: 'left', padding: '4px 8px', background: 'var(--hdr)', borderBottom: '1px solid var(--border)' }}>{h}</th>)}</tr></thead>
                  <tbody>{[...lista].sort((a, b) => (a.gravedad === b.gravedad ? 0 : a.gravedad === 'error' ? -1 : 1)).map((i, k) => (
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
