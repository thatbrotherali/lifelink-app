import { useState } from 'react';
import { useT } from '@/core';
import { Card, ListRow, TextField } from '@/ui';
import { groups, papers } from '../content';
import { Header } from '../parts';

export default function PapersPage() {
  const t = useT();
  const [text, setText] = useState('');
  const want = text.trim().toLowerCase();
  const list = papers.filter((p) => !want || `${p.title} ${p.summary} ${p.audience}`.toLowerCase().includes(want));
  return (
    <>
      <Header title={t('credits.papers')} intro={t('credits.papers.intro')} />
      <div className="ll-stack credits">
        <div className="ll-measure"><TextField type="search" label={t('credits.papers.search')} value={text} onChange={(e) => setText(e.target.value)} /></div>
        <p role="status">{t('credits.papers.count', { count: list.length })}</p>
        {groups.filter((g) => list.some((p) => p.group === g.id)).map((g) => (
          <section key={g.id} className="ll-stack-s" aria-label={g.name}><h2 className="credits-area">{g.name}</h2>
            <Card flush><ul className="ll-list">{list.filter((p) => p.group === g.id).map((p) => <ListRow key={p.id} title={p.title} detail={p.summary} to={`/credits/papers/${p.id}`} />)}</ul></Card></section>
        ))}
      </div>
    </>
  );
}
