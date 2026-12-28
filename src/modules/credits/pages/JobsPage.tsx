import { useState } from 'react';
import { formatDate, useT } from '@/core';
import { Card, ListRow, Select, TextField } from '@/ui';
import { amount, Header, PaperLink } from '../parts';
import { areas, jobs, jobsAsOf } from '../town';

export default function JobsPage() {
  const t = useT();
  const [area, setArea] = useState('');
  const [text, setText] = useState('');
  const want = text.trim().toLowerCase();
  const list = jobs.filter((j) => (!area || j.domain === area) && (!want || `${j.name} ${j.plain} ${j.does.join(' ')}`.toLowerCase().includes(want)));
  return (
    <>
      <Header title={t('credits.jobs')} intro={t('credits.jobs.intro', { date: formatDate(new Date(`${jobsAsOf}T00:00`), { dateStyle: 'long' }) })} />
      <div className="ll-stack credits">
        <div className="credits-filter">
          <TextField label={t('credits.jobs.search')} value={text} onChange={(e) => setText(e.target.value)} type="search" />
          <Select label={t('credits.jobs.area')} value={area} onChange={(e) => setArea(e.target.value)} options={[{ value: '', label: t('credits.jobs.all') }, ...areas.map((a) => ({ value: a, label: a }))]} />
        </div>
        <p role="status">{t('credits.jobs.count', { count: list.length })}</p>
        {areas.filter((a) => list.some((j) => j.domain === a)).map((a) => (
          <section key={a} className="ll-stack-s" aria-label={a}>
            <h2 className="credits-area">{a}</h2>
            <Card flush><ul className="ll-list">{list.filter((j) => j.domain === a).map((j) => <ListRow key={j.id} title={j.name} detail={j.plain} end={<strong className="credits-rate">{amount(Math.round(j.rate * 100))}</strong>} to={`/credits/jobs/${j.id}`} />)}</ul></Card>
          </section>
        ))}
        <PaperLink id="R3" /><PaperLink id="R4" /><PaperLink id="R5" />
      </div>
    </>
  );
}
