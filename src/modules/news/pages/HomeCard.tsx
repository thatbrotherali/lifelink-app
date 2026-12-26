import { useT } from '@/core';
import { ButtonLink, Card, ListRow } from '@/ui';
import { useNews } from '../stories';

/** Three headlines, one from each source where possible. */
export default function HomeCard() {
  const t = useT();
  const state = useNews();
  if (state.status !== 'ready' || state.news.stories.length === 0) return null;
  const { stories } = state.news;
  const first = stories.filter((s, i) => stories.findIndex((x) => x.source === s.source) === i);
  const three = [...first, ...stories.filter((s) => !first.includes(s))].slice(0, 3);
  return (
    <Card title={t('news.name')}>
      <ul className="ll-list">{three.map((s) => <ListRow key={s.id} title={s.title} detail={s.source} to={`/news/story/${s.id}`} />)}</ul>
      <ButtonLink to="/news">{t('news.all')}</ButtonLink>
    </Card>
  );
}
