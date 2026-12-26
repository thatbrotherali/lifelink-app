import { Info, MessagesSquare, Newspaper } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, DemoTag, EmptyState, PageHeader } from '@/ui';
import { isOld, PRACTICE, REGIONS, useNews } from '../stories';
import { posts } from '../talk';
import '../news.css';

export default function FrontPage() {
  const t = useT();
  const state = useNews();
  const [region, setRegion] = useState('all');
  const written = useStore(posts).entries;
  const count = (id: string) => written.filter((e) => e.value.story === id && !e.value.hidden).length;
  return (
    <div className="news">
      <PageHeader title={t('news.name')} intro={t('news.intro')}>
        <fieldset className="news-regions">
          <legend className="ll-visually-hidden">{t('news.region')}</legend>
          {['all', ...REGIONS].map((r) => (
            <label key={r}><input type="radio" name="news-region" checked={region === r} onChange={() => setRegion(r)} /><span>{t(`news.region.${r}`)}</span></label>
          ))}
        </fieldset>
      </PageHeader>
      {state.status === 'loading' && <p role="status">{t('news.loading')}</p>}
      {state.status === 'failed' && <EmptyState icon={Newspaper} title={t('news.failed')} action={<Button onClick={state.retry}>{t('news.retry')}</Button>}><p>{t('news.failed.body')}</p></EmptyState>}
      {state.status === 'ready' && (
        <div className="ll-stack">
          <p className="ll-muted ll-small">{t('news.collected', { when: formatDate(state.news.collectedAt, { dateStyle: 'medium', timeStyle: 'short' }) })}</p>
          {isOld(state.news) && <Banner tone="warn">{t('news.old')}</Banner>}
          <ul className="news-list">
            {state.news.stories.filter((s) => region === 'all' || s.regions.includes(region)).map((s) => (
              <li key={s.id}>
                <Link to={`/news/story/${s.id}`} className="news-story">
                  <span className="news-story__title">{s.title}</span>
                  <span className="ll-muted">{s.source}, {formatDate(s.published, { day: 'numeric', month: 'long' })}</span>
                  {count(s.id) > 0 && <span className="news-story__talk"><MessagesSquare size={16} aria-hidden />{t('news.count', { count: count(s.id) })}</span>}
                </Link>
              </li>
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
