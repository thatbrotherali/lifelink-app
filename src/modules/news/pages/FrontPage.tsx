import { Info, MessagesSquare, Newspaper } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, DemoTag, EmptyState, Listen, ListRow, PageHeader, SegmentedControl } from '@/ui';
import { isOld, PRACTICE, REGIONS, useNews } from '../stories';
import { posts } from '../talk';
import '../news.css';

export default function FrontPage() {
  const t = useT();
  const state = useNews();
  // Also in the address, so that Back from a story leads to the same list.
  const [search, setSearch] = useSearchParams();
  const [region, setRegion] = useState<'all' | (typeof REGIONS)[number]>(() => REGIONS.find((r) => r === search.get('region')) ?? 'all');
  const written = useStore(posts).entries;
  const count = (id: string) => written.filter((e) => e.value.story === id && !e.value.hidden).length;
  const shown = state.status === 'ready' ? state.news.stories.filter((s) => region === 'all' || s.regions.includes(region)) : [];
  return (
    <div className="news">
      <PageHeader title={t('news.name')}>
        <SegmentedControl
          label={t('news.region')} value={region} options={(['all', ...REGIONS] as const).map((value) => ({ value, label: t(`news.short.${value}`) }))}
          onChange={(r) => { setRegion(r); setSearch(r === 'all' ? {} : { region: r }, { replace: true }); }}
        />
      </PageHeader>
      {state.status === 'loading' && <p role="status">{t('news.loading')}</p>}
      {state.status === 'failed' && <EmptyState icon={Newspaper} title={t('news.failed')} action={<Button onClick={state.retry}>{t('news.retry')}</Button>}><p>{t('news.failed.body')}</p></EmptyState>}
      {state.status === 'ready' && (
        <div className="ll-stack">
          <div className="news-top">
            <p className="ll-muted ll-small">{t('news.collected', { when: formatDate(state.news.collectedAt, { dateStyle: 'medium', timeStyle: 'short' }) })}</p>
            <Listen parts={() => shown.map((s) => `${s.title}.`)} />
          </div>
          {isOld(state.news) && <Banner tone="warn">{t('news.old')}</Banner>}
          <ul className="ll-list news-list">
            {shown.map((s) => (
              <ListRow
                key={s.id} title={s.title} detail={`${s.source}, ${formatDate(s.published, { day: 'numeric', month: 'long' })}`} to={`/news/story/${s.id}`}
                end={count(s.id) > 0 && <span className="news-count"><MessagesSquare size={16} aria-hidden />{t('news.count', { count: count(s.id) })}</span>}
              />
            ))}
          </ul>
          <p className="news-end">{t('news.end')}</p>
          <Link to={`/news/story/${PRACTICE}`} className="news-try">
            <MessagesSquare size={32} aria-hidden />
            <span><strong>{t('news.example.question')}</strong><span>{t('news.practice.try')}</span></span>
            <DemoTag />
          </Link>
          <div><ButtonLink to="/news/about" variant="quiet" icon={Info}>{t('news.about')}</ButtonLink></div>
        </div>
      )}
    </div>
  );
}
