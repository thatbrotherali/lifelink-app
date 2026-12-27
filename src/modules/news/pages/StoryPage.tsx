import { ExternalLink, MessagesSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, Checkbox, Choice, DemoTag, EmptyState, LeaveDialog, Listen, ListRow, PageHeader, Tabs } from '@/ui';
import { Debate, Talk } from '../parts/Discussion';
import { relatedTo } from '../related';
import { kept, PRACTICE, useNews, type Story } from '../stories';
import { addExamples, posts, prefs } from '../talk';
import '../news.css';

export default function StoryPage() {
  const t = useT();
  const { id = '' } = useParams();
  const state = useNews();
  const saved = useStore(kept);
  const [leaving, setLeaving] = useState(false);
  const back = { to: '/news', label: t('news.name') };
  if (id === PRACTICE) {
    return (
      <div className="news">
        <PageHeader title={t('news.practice.title')} intro={t('news.practice.intro')} back={back} actions={<DemoTag />} />
        <Discussion id={id} />
      </div>
    );
  }
  const story: Story | undefined = (state.status === 'ready' ? state.news.stories.find((s) => s.id === id) : undefined) ?? saved.entries.find((e) => e.key === id)?.value;
  if (!story) {
    if (state.status === 'loading' || saved.status === 'loading') return <p role="status">{t('news.loading')}</p>;
    return <><PageHeader title={t('news.gone')} back={back} /><ButtonLink to="/news">{t('news.all')}</ButtonLink></>;
  }
  const others = state.status === 'ready' ? relatedTo(story, state.news.stories) : [];
  const licence = state.status === 'ready' ? state.news.sources.find((s) => s.name === story.source)?.licence : undefined;
  const when = formatDate(story.published, { dateStyle: 'long', timeStyle: 'short' });
  return (
    <div className="news news-page">
      <PageHeader title={story.title} back={back} intro={t('news.byline', { source: story.source, date: when })} />
      <div className="ll-stack">
        <section aria-labelledby="news-known" className="ll-stack-s ll-measure">
          <h2 id="news-known">{t('news.known')}</h2>
          <ul className="news-points">
            {story.author && <li>{t('news.known.author', { author: story.author })}</li>}
            {story.regions.length > 0 && <li>{t('news.known.listed', { places: story.regions.map((r) => t(`news.region.${r}`)).join(', ') })}</li>}
            {licence && <li>{t('news.known.licence', { source: story.source, licence })}</li>}
            <li>{t('news.known.only')}</li>
          </ul>
          <div className="news-listen"><Listen /></div>
        </section>
        {others.length > 0 && (
          <section aria-labelledby="news-others" className="ll-stack-s">
            <h2 id="news-others">{t('news.others')}</h2>
            <ul className="ll-list ll-card ll-card--flush">
              {others.map(({ story: s, word }) => <ListRow key={s.id} title={s.title} detail={word ? t('news.others.word', { source: s.source, word }) : t('news.others.region', { source: s.source, place: t(`news.region.${s.regions.find((r) => story.regions.includes(r))}`) })} to={`/news/story/${s.id}`} />)}
            </ul>
          </section>
        )}
        <Discussion id={id} story={story} />
        <div className="news-out"><Button full variant="primary" icon={ExternalLink} onClick={() => setLeaving(true)}>{t('news.read', { source: story.source })}</Button></div>
      </div>
      {leaving && <LeaveDialog url={story.url} provider={story.source} onClose={() => setLeaving(false)} />}
    </div>
  );
}

function Discussion({ id, story }: { id: string; story?: Story }) {
  const t = useT();
  const adult = useStore(prefs);
  const all = useStore(posts);
  const [sure, setSure] = useState(false);
  const [open, setOpen] = useState(false);
  const practice = id === PRACTICE;
  const empty = all.status === 'ready' && !all.entries.some((e) => e.value.story === id);
  useEffect(() => { if (practice && empty) void addExamples(t).catch(() => undefined); }, [practice, empty, t]);
  if (adult.status === 'loading' || all.status === 'loading') return null;
  const mine = all.entries.filter((e) => e.value.story === id && !e.value.hidden);
  // On a real story the headline comes first. What the member wrote is always shown.
  if (!practice && !open && mine.length === 0)
    return <ul className="ll-choices news-talk"><Choice icon={MessagesSquare} tint="news-soft" title={t('news.join')} detail={t('news.join.detail')} onClick={() => setOpen(true)} /></ul>;
  if (!adult.entries.some((e) => e.key === 'adult' && e.value)) {
    return (
      <Card title={t('news.join')} className="ll-measure">
        <div className="ll-stack">
          <p>{t('news.join.body')}</p>
          <Checkbox label={t('news.join.adult')} checked={sure} onChange={setSure} />
          <div><Button variant={practice ? 'primary' : 'secondary'} icon={MessagesSquare} disabled={!sure} onClick={() => void prefs.put('adult', true)}>{t('news.join.go')}</Button></div>
        </div>
      </Card>
    );
  }
  const keep = async () => { if (story) await kept.put(story.id, story); };
  return (
    <div className="ll-stack">
      <Banner>{t(practice ? 'news.practice.note' : 'news.onlyHere')}</Banner>
      <Tabs label={t('news.ways')} tabs={[
        { id: 'talk', label: t('news.talk'), content: <Talk story={id} entries={mine.filter((e) => !e.value.side)} keep={keep} /> },
        { id: 'debate', label: t('news.debate'), content: <Debate story={id} entries={mine.filter((e) => e.value.side)} keep={keep} /> },
      ]} />
      {mine.length === 0 && <EmptyState icon={MessagesSquare} title={t('news.first')} />}
    </div>
  );
}
