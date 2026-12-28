import { useParams } from 'react-router';
import { useT } from '@/core';
import { Card, ListRow, PageHeader } from '@/ui';
import { decisions, groups, minutesText, papers } from '../content';
import { DecisionItem } from '../Decision';
import { Header } from '../parts';
import { Text } from '../Text';
import { useText } from '../useText';

export default function GroupPage() {
  const t = useT();
  const { id = '' } = useParams();
  const group = groups.find((g) => g.id === id);
  const minutes = useText(minutesText, id);
  if (!group) return <PageHeader title={t('credits.group.unknown')} back={{ to: '/credits/groups', label: t('credits.groups') }} />;
  return (
    <>
      <Header title={group.name} intro={group.remit} />
      <div className="ll-stack credits">
        <section className="ll-stack-s" aria-labelledby="g-members">
          <h2 id="g-members">{t('credits.group.members')}</h2><p>{t('credits.group.members.body')}</p>
          <ul className="credits-members">{group.members.map((m) => <li key={m.id}><h3>{m.name}</h3><p className="credits-role">{m.role}</p><p>{m.viewpoint}</p><p className="credits-small"><strong>{t('credits.group.watches')}</strong> {m.watches_for}</p></li>)}</ul>
        </section>
        <section className="ll-stack-s" aria-labelledby="g-papers"><h2 id="g-papers">{t('credits.papers')}</h2><Card flush><ul className="ll-list">{papers.filter((p) => p.group === id).map((p) => <ListRow key={p.id} title={p.title} detail={p.summary} to={`/credits/papers/${p.id}`} />)}</ul></Card></section>
        <section className="ll-stack-s ll-measure" aria-labelledby="g-decided"><h2 id="g-decided">{t('credits.group.decided')}</h2>{decisions.filter((d) => d.group === id).map((d) => <DecisionItem key={d.id} decision={d} />)}</section>
        <details className="credits-decision"><summary><strong>{t('credits.group.minutes')}</strong></summary>{minutes && <Text source={minutes.replace(/^\s*# .*\n/, '')} top={3} />}</details>
        <section className="ll-stack-s ll-measure" aria-labelledby="g-bodies"><h2 id="g-bodies">{t('credits.group.bodies')}</h2><p>{t('credits.group.bodies.body')}</p><ul className="credits-points">{group.bodies.map((b) => <li key={b.name + b.source}>{b.name} <span className="credits-small">({b.source})</span></li>)}</ul></section>
      </div>
    </>
  );
}
