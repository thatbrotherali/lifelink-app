import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useT } from '@/core';
import { Card, LeaveDialog, ListRow, PageHeader } from '@/ui';
import newsrooms from '../newsrooms.json';
import { REGIONS, useNews } from '../stories';
import '../news.css';

export default function AboutPage() {
  const t = useT();
  const state = useNews();
  const [going, setGoing] = useState<{ url: string; name: string }>();
  return (
    <div className="news">
      <PageHeader title={t('news.about')} intro={t('news.about.intro')} back={{ to: '/news', label: t('news.name') }} />
      <div className="ll-stack ll-measure">
        <Card title={t('news.about.how')}>
          <ul className="news-points">{(['private', 'pictures', 'alerts', 'order', 'talk'] as const).map((k) => <li key={k}>{t(`news.about.${k}`)}</li>)}</ul>
        </Card>
        {state.status === 'ready' && (
          <Card title={t('news.sources')}>
            <p>{t('news.sources.body')}</p>
            <ul className="ll-list">
              {state.news.sources.map((s) => <ListRow key={s.name} title={s.name} detail={t('news.licence', { licence: s.licence })} end={<ExternalLink size={18} aria-hidden />} onClick={() => setGoing({ url: s.terms, name: s.name })} />)}
            </ul>
          </Card>
        )}
        <Card title={t('news.rooms')}>
          <p>{t('news.rooms.body')}</p>
          {(['world', ...REGIONS] as const).map((region) => (
            <section key={region} className="news-rooms">
              <h3>{t(`news.region.${region}`)}</h3>
              <ul className="ll-list">
                {newsrooms.filter((n) => n.region === region).map((n) => <ListRow key={n.name} title={n.name} end={<ExternalLink size={18} aria-hidden />} onClick={() => setGoing(n)} />)}
              </ul>
            </section>
          ))}
        </Card>
      </div>
      {going && <LeaveDialog url={going.url} provider={going.name} onClose={() => setGoing(undefined)} />}
    </div>
  );
}
