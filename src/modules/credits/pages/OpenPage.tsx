import { useState } from 'react';
import { useT } from '@/core';
import { SegmentedControl } from '@/ui';
import { decisions, groups, type DecisionStatus } from '../content';
import { DecisionItem } from '../Decision';
import { Header } from '../parts';

const KINDS: Exclude<DecisionStatus, 'settled'>[] = ['owner', 'law', 'expert'];

export default function OpenPage() {
  const t = useT();
  const [kind, setKind] = useState(KINDS[0]!);
  const list = decisions.filter((d) => d.status === kind);
  const council = decisions.filter((d) => d.group === 'council');
  const author = decisions.filter((d) => d.group === 'author');
  return (
    <>
      <Header title={t('credits.open')} intro={t('credits.open.intro')} />
      <div className="ll-stack credits ll-measure">
        <SegmentedControl label={t('credits.open.who')} value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: t(`credits.open.${k}`) }))} />
        <p role="status">{t(`credits.open.${kind}.body`, { count: list.length })}</p>
        {[{ id: 'council', name: t('credits.council') }, ...groups].filter((g) => list.some((d) => d.group === g.id)).map((g) => <section key={g.id} className="ll-stack-s" aria-label={g.name}><h2 className="credits-area">{g.name}</h2>{list.filter((d) => d.group === g.id).map((d) => <DecisionItem key={d.id} decision={d} />)}</section>)}
        <section className="ll-stack-s" aria-labelledby="open-author"><h2 id="open-author">{t('credits.author')}</h2><p>{t('credits.author.body')}</p>{author.map((d) => <DecisionItem key={d.id} decision={d} />)}</section>
        <section className="ll-stack-s" aria-labelledby="open-council"><h2 id="open-council">{t('credits.council')}</h2><p>{t('credits.council.body')}</p>{council.filter((d) => d.status !== kind).map((d) => <DecisionItem key={d.id} decision={d} />)}</section>
      </div>
    </>
  );
}
