import { Printer } from 'lucide-react';
import { useState } from 'react';
import { formatDate, useProfile, useT } from '@/core';
import { Button, Card, Checkbox, PageHeader } from '@/ui';
import { RecordGate } from '../../parts/RecordGate';
import { PARTS } from '../dues';
import { countryName, useStand } from '../useStand';
import '../../record.css';

export default function PaperPage() {
  const t = useT();
  return <><PageHeader title={t('record.paper')} intro={t('record.paper.intro')} back={{ to: '/record/stand', label: t('record.stand') }} /><RecordGate><Paper /></RecordGate></>;
}

/** One page to show or print, so that a story is told once. The member chooses each line; health starts left out. */
function Paper() {
  const t = useT();
  const name = useProfile()?.name ?? '';
  const { ready, me, where, marks, dues } = useStand();
  const [off, setOff] = useState<ReadonlySet<string>>(new Set(['health']));
  if (!ready) return <p>{t('common.loading')}</p>;
  const parts = PARTS.filter((p) => me.parts[p]);
  const day = (d: string) => formatDate(`${d}T12:00:00`);
  const box = (key: string, label: string) => <Checkbox key={key} label={label} checked={!off.has(key)} onChange={(yes) => setOff((s) => { const n = new Set(s); if (yes) n.delete(key); else n.add(key); return n; })} />;
  const shown = parts.filter((p) => !off.has(p));
  const asked = [...dues.asked, ...dues.no, ...dues.came];
  const who = me.who && me.who !== 'other' && where;
  return (
    <div className="record-cv">
      <div className="ll-row record-noprint record-cv__do"><Button variant="primary" icon={Printer} onClick={() => window.print()}>{t('record.cv.print')}</Button></div>
      <article className="record-sheet" aria-label={t('record.paper')}>
        <h2>{name}</h2>
        {who && !off.has('who') && <p>{t(`record.who.${me.who}.in`, { country: countryName(where.country) })}</p>}
        <p>{formatDate(new Date().toISOString())}</p>
        {shown.length > 0 && <section><h3>{t('record.paper.now')}</h3><ul>{shown.map((p) => <li key={p}><strong>{t(`record.part.${p}`)}:</strong> {t(`record.part.${p}.${me.parts[p]!}`)}</li>)}</ul></section>}
        {!off.has('asked') && asked.length > 0 && <section><h3>{t('record.paper.askedFor')}</h3><ul>{asked.map((d) => <li key={d.id}>{t(`record.paper.${marks[d.id]!.state}`, { title: d.title, owner: d.owner, date: day(marks[d.id]!.day) })}{marks[d.id]!.ref && ` (${t('record.track.refIs', { ref: marks[d.id]!.ref! })})`}</li>)}</ul></section>}
        {!off.has('open') && dues.open.length > 0 && <section><h3>{t('record.paper.open')}</h3><ul>{dues.open.map((d) => <li key={d.id}>{d.title}, {d.owner}</li>)}</ul></section>}
        <p className="record-sheet__note">{t('record.paper.own')}</p>
      </article>
      <div className="ll-stack record-noprint record-cv__edit">
        <Card title={t('record.paper.choose')}>
          {who && box('who', t('record.paper.who'))}{parts.map((p) => box(p, t(`record.part.${p}`)))}{asked.length > 0 && box('asked', t('record.paper.askedFor'))}{dues.open.length > 0 && box('open', t('record.paper.open'))}
        </Card>
        <p className="ll-muted">{t('record.paper.note')}</p>
      </div>
    </div>
  );
}
