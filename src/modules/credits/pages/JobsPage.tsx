import { BadgeCheck, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { formatDate, useT } from '@/core';
import { ButtonLink, Card, ListRow, SegmentedControl, Select, TextField } from '@/ui';
import { amount, Header, PaperLink } from '../parts';
import { missingFor, nameOf, useReady } from '../ready';
import { areas, certificate, jobs, jobsAsOf } from '../town';

export default function JobsPage() {
  const t = useT();
  const needs = useSearchParams()[0].get('needs') ?? '';
  const now = useReady();
  const [show, setShow] = useState<'mine' | 'all'>(needs ? 'all' : 'mine');
  const [area, setArea] = useState('');
  const [text, setText] = useState('');
  const want = text.trim().toLowerCase();
  const list = !now ? [] : jobs.filter((j) => (show === 'all' || !missingFor(j, now).length) && (!needs || show === 'mine' || j.requires.some((g) => g.includes(needs))) && (!area || j.domain === area) && (!want || `${j.name} ${j.plain} ${j.does.join(' ')}`.toLowerCase().includes(want)));
  return (
    <>
      <Header title={t('credits.jobs')} intro={t('credits.jobs.intro', { date: formatDate(new Date(`${jobsAsOf}T00:00`), { dateStyle: 'long' }) })} />
      <div className="ll-stack credits">
        <SegmentedControl label={t('credits.jobs.show')} value={show} onChange={setShow} options={(['mine', 'all'] as const).map((value) => ({ value, label: t(`credits.jobs.${value}`) }))} />
        <p>{t(`credits.jobs.${show}.body`)}</p>
        {needs && show === 'all' && <p><strong>{t('credits.jobs.needs', { name: nameOf([needs].filter((id) => certificate(id)), '') })}</strong></p>}
        <div><ButtonLink icon={BadgeCheck} to="/skills">{t('credits.jobs.skills')}</ButtonLink></div>
        <div className="credits-filter">
          <TextField label={t('credits.jobs.search')} value={text} onChange={(e) => setText(e.target.value)} type="search" />
          <Select label={t('credits.jobs.area')} value={area} onChange={(e) => setArea(e.target.value)} options={[{ value: '', label: t('credits.jobs.area.all') }, ...areas.map((a) => ({ value: a, label: a }))]} />
        </div>
        <p role="status">{now && t('credits.jobs.count', { count: list.length })}</p>
        {areas.filter((a) => list.some((j) => j.domain === a)).map((a) => (
          <section key={a} className="ll-stack-s" aria-label={a}>
            <h2 className="credits-area">{a}</h2>
            <Card flush><ul className="ll-list">{list.filter((j) => j.domain === a).map((j) => <ListRow key={j.id} icon={now && missingFor(j, now).length ? LockKeyhole : BadgeCheck} title={j.name} detail={now && missingFor(j, now).length ? t('credits.jobs.missing', { list: missingFor(j, now).map((g) => nameOf(g, t('credits.or'))).join(', ') }) : j.plain} end={<strong className="credits-rate">{amount(Math.round(j.rate * 100))}</strong>} to={`/credits/jobs/${j.id}`} />)}</ul></Card>
          </section>
        ))}
        <PaperLink id="V6" /><PaperLink id="R3" /><PaperLink id="R4" /><PaperLink id="R5" />
      </div>
    </>
  );
}
