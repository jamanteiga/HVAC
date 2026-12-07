import { useMemo, useState } from 'react';
import { Button, Card, Checkbox, Title3, Subtitle2, Spinner } from '@fluentui/react-components';
import { ArrowDownload24Regular, DocumentPdf24Regular, DocumentText24Regular, Table24Regular } from '@fluentui/react-icons';
import { useStore } from '../store';
import { buildReport, SECCIONES, SeccionId } from '../io/report';
import { exportExcel, exportPdf, exportWord, exportPaquetePdf, sistemasDelProyecto } from '../io/exportLazy';

export function Module3() {
  const p = useStore(s => s.project);
  const [sel, setSel] = useState<SeccionId[]>(() => { try { const v = JSON.parse(localStorage.getItem('hvac.informeSecc') ?? 'null'); if (Array.isArray(v)) return v.filter((x: any) => SECCIONES.some(s => s.id === x)); } catch { /* */ } return SECCIONES.map(s => s.id); });
  const cambiar = (id: SeccionId, on: boolean) => setSel(a => { const n = on ? [...new Set([...a, id])] : a.filter(x => x !== id); try { localStorage.setItem('hvac.informeSecc', JSON.stringify(n)); } catch { /* */ } return n; });
  const rep = useMemo(() => buildReport(p), [p]);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => unknown) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Title3 style={{ marginRight: 'auto' }}>Reportes</Title3>
        {busy && <Spinner size="tiny" />}
        <Button icon={<DocumentPdf24Regular />} onClick={() => run(() => exportPdf(p, sel))}>Exportar PDF</Button>
        <Button icon={<DocumentPdf24Regular />} disabled={!p.ducts.length} title="Un PDF por sistema: conductos, cumplimiento, avisos y fichas del módulo 6 aplicables (con COPIC). El navegador puede pedir permiso para varias descargas." onClick={() => run(async () => { await exportPaquetePdf(p); })}>{`Paquete PDF por sistema (${sistemasDelProyecto(p).length})`}</Button>
        <Button icon={<Table24Regular />} onClick={() => run(() => exportExcel(p, sel))}>Exportar Excel</Button>
        <Button icon={<DocumentText24Regular />} onClick={() => run(() => exportWord(p, sel))}>Exportar Word</Button>
        <ArrowDownload24Regular />
      </Card>
      <Card><Subtitle2>Secciones que se incluyen al exportar (PDF, Word y Excel)</Subtitle2>
        <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 16 }}>{SECCIONES.map(s => <Checkbox key={s.id} checked={sel.includes(s.id)} onChange={(_, d) => cambiar(s.id, !!d.checked)} label={s.label} />)}</div>
        <div style={{ fontSize: 12, color: 'var(--subtle)' }}>El PDF y el Word llevan la cabecera del proyecto (nombre, código, cliente, buque…), fecha y numeración de páginas.</div></Card>
      {rep.sections.filter(s => ['datos', 'resumen', 'cumplres', 'incumpl', 'coherencia', 'bloques'].includes(s.id)).map(s => (
        <Card key={s.title}><Subtitle2>{s.title}</Subtitle2>
          <table style={{ borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr>{s.head.map(h => <th key={h} style={{ textAlign: 'left', padding: '4px 12px', background: 'var(--hdr)', borderBottom: '1px solid var(--border)' }}>{h}</th>)}</tr></thead>
            <tbody>{s.body.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={{ padding: '4px 12px', borderBottom: '1px solid var(--border2)' }}>{c}</td>)}</tr>)}</tbody>
          </table></Card>))}
      <Card><Subtitle2>El informe exportado incluye además</Subtitle2>
        <div style={{ fontSize: 13 }}>Listado completo de conductos ({p.ducts.length}), rejillas exteriores ({p.grilles.length}) y pérdidas de carga ({p.losses.length}).</div></Card>
    </div>
  );
}
