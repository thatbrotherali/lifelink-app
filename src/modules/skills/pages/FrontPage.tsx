import { BadgeCheck, BriefcaseBusiness, FileBadge, HeartPulse } from 'lucide-react';
import { useState } from 'react';
import { useStore, useT } from '@/core';
import { Card, ListRow, PageHeader, TextField } from '@/ui';
import { held, list, place } from '../data';
import { useHeld, useStateText } from '../parts';
import '../skills.css';

export default function FrontPage() {
  const t = useT();
  const [text, setText] = useState('');
  const { status } = useStore(held);
  const mine = useHeld();
  const say = useStateText();
  const yours = list.filter((q) => mine(q.id));
  const want = text.trim().toLowerCase();
  const official = list.filter((q) => q.kind === 'official' && !mine(q.id) && (!want || `${q.name} ${q.plain}`.toLowerCase().includes(want)));
  return (
    <>
      <PageHeader title={t('skills.name')} intro={t('skills.intro')} />
      <div className="ll-stack skills">
        <section className="ll-stack-s" aria-labelledby="skills-mine">
          <h2 id="skills-mine">{t('skills.mine')}</h2>
          {status === 'ready' && !yours.length && <p>{t('skills.mine.none')}</p>}
          <Card flush><ul className="ll-list">
            {yours.map((q) => <ListRow key={q.id} icon={BadgeCheck} tint="learn-soft" title={q.name} detail={say(q.id)} to={`/skills/${q.id}`} />)}
            <ListRow icon={HeartPulse} tint="health-soft" title={t('skills.fit')} detail={t('skills.fit.detail')} to="/skills/fit" />
            <ListRow icon={BriefcaseBusiness} tint="works-soft" title={t('skills.jobs')} to="/credits/jobs" />
          </ul></Card>
        </section>
        <section className="ll-stack-s" aria-labelledby="skills-tests">
          <h2 id="skills-tests">{t('skills.tests')}</h2>
          <p>{t('skills.tests.body')}</p>
          <Card flush><ul className="ll-list">{list.filter((q) => q.kind === 'test' && !mine(q.id)).map((q) => <ListRow key={q.id} icon={FileBadge} tint="learn-soft" title={q.name} detail={q.plain} to={`/skills/${q.id}`} />)}</ul></Card>
        </section>
        <section className="ll-stack-s" aria-labelledby="skills-official">
          <h2 id="skills-official">{t('skills.official')}</h2>
          <p>{t('skills.official.body', { place })}</p>
          <TextField type="search" label={t('skills.search')} value={text} onChange={(e) => setText(e.target.value)} />
          <Card flush><ul className="ll-list">{official.map((q) => <ListRow key={q.id} title={q.name} detail={q.plain} to={`/skills/${q.id}`} />)}</ul></Card>
          <p>{t('skills.usi')} <a href={list.find((q) => q.id === 'degree')!.links[0]!.url} target="_blank" rel="noreferrer">{t('skills.usi.link')}</a></p>
        </section>
      </div>
    </>
  );
}
