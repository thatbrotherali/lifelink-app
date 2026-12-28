import { useParams } from 'react-router';
import { useT } from '@/core';
import { Banner, ListRow, Card, PageHeader } from '@/ui';
import { groups, papers, paperText } from '../content';
import { Header } from '../parts';
import places from '../places.json';
import { Text } from '../Text';
import { useText } from '../useText';

export default function PaperPage() {
  const t = useT();
  const { id = '' } = useParams();
  const paper = papers.find((p) => p.id === id);
  const text = useText(paperText, id);
  if (!paper) return <PageHeader title={t('credits.paper.unknown')} back={{ to: '/credits/papers', label: t('credits.papers') }} />;
  const group = groups.find((g) => g.id === paper.group);
  const next = papers[papers.indexOf(paper) + 1];
  return (
    <>
      <Header title={paper.title} intro={paper.summary} />
      <div className="ll-stack credits">
        <p className="credits-draft ll-measure">{t('credits.paper.draft', { version: paper.version, group: group?.name ?? '' })}</p>
        {text === null && <Banner tone="warn" title={t('credits.paper.failed')} />}
        {text && <Text source={text} />}
        <Card flush title={t('credits.paper.more')}><ul className="ll-list">
          <ListRow title={t('credits.paper.answers')} detail={paper.plan} to="/plan/read" />
          <ListRow title={t('credits.paper.group')} detail={group?.name} to={`/credits/groups/${paper.group}`} />
          {next && <ListRow title={t('credits.paper.next')} detail={next.title} to={`/credits/papers/${next.id}`} />}
        </ul></Card>
        <p><a href={`${places.repository}${paper.file}`} target="_blank" rel="noreferrer">{t('credits.paper.correct')}</a></p>
      </div>
    </>
  );
}
