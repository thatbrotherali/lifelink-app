import { ExternalLink, MessagesSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, Checkbox, DemoTag, EmptyState, LeaveDialog, PageHeader, Tabs } from '@/ui';
import { Debate, Talk } from '../parts/Discussion';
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
  return (
    <div className="news">
      <PageHeader
        title={story.title}
        back={back}
        intro={t(story.author ? 'news.byline' : 'news.byline.none', { author: story.author, source: story.source, date: formatDate(story.published, { dateStyle: 'long' }) })}
        actions={<Button variant="primary" icon={ExternalLink} onClick={() => setLeaving(true)}>{t('news.read', { source: story.source })}</Button>}
      />
      <Discussion id={id} story={story} />
      {leaving && <LeaveDialog url={story.url} provider={story.source} onClose={() => setLeaving(false)} />}
    </div>
  );
}

function Discussion({ id, story }: { id: string; story?: Story }) {
  const t = useT();
  const adult = useStore(prefs);
  const all = useStore(posts);
  const [sure, setSure] = useState(false);
  const practice = id === PRACTICE;
  const empty = all.status === 'ready' && !all.entries.some((e) => e.value.story === id);
  useEffect(() => { if (practice && empty) void addExamples(t).catch(() => undefined); }, [practice, empty, t]);
  if (adult.status === 'loading' || all.status === 'loading') return null;
  if (!adult.entries.some((e) => e.key === 'adult' && e.value)) {
    return (
      <Card title={t('news.join')} className="ll-measure">
        <div className="ll-stack">
          <p>{t('news.join.body')}</p>
          <Checkbox label={t('news.join.adult')} checked={sure} onChange={setSure} />
          <div><Button variant="primary" icon={MessagesSquare} disabled={!sure} onClick={() => void prefs.put('adult', true)}>{t('news.join.go')}</Button></div>
        </div>
      </Card>
    );
  }
  const mine = all.entries.filter((e) => e.value.story === id && !e.value.hidden);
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
