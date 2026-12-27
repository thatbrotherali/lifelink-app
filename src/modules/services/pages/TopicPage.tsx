import { useParams } from 'react-router';
import { formatDate, useT } from '@/core';
import { Banner, ButtonLink, PageHeader } from '@/ui';
import { PlaceBar } from '../parts/PlaceBar';
import { ServiceCard } from '../parts/ServiceCard';
import { usePlace, useWhere } from '../parts/usePlace';
import { forTopic, regionsOf, TOPICS } from '../places';
import '../services.css';

export default function TopicPage() {
  const t = useT();
  const { topic: asked } = useParams();
  const topic = TOPICS.find((x) => x === asked);
  const { where, guessed } = useWhere();
  const p = usePlace(where);
  const back = { to: '/services', label: t('services.name') };
  if (!topic) return <PageHeader title={t('services.topic.unknown')} back={back} />;
  const found = p && p !== 'failed' ? forTopic(p, topic) : undefined;
  return (
    <>
      <PageHeader title={t(`services.topic.${topic}`)} back={back} />
      <div className="ll-stack">
        {(topic === 'safety' || topic === 'health') && <Banner tone="warn"><p>{t('services.danger')}</p><ButtonLink to="/safety">{t('services.sos')}</ButtonLink></Banner>}
        <PlaceBar where={where} guessed={guessed} />
        <Banner tone="info"><p>{t('services.checking')}</p></Banner>
        {where && !where.region && regionsOf(where.country).length > 0 && <p>{t('services.region.more')}</p>}
        {p === 'failed' && <Banner tone="danger">{t('services.loadFailed')}</Banner>}
        {found && found.here.length === 0 && <p>{t('services.noneHere')}</p>}
        {found && where && found.here.length > 0 && <ul className="services-list">{found.here.map((s) => <ServiceCard key={s.id} service={s} country={where.country} />)}</ul>}
        {found && where && found.worldwide.length > 0 && (
          <section className="ll-stack-s" aria-labelledby="services-world">
            <h2 id="services-world">{t('services.worldwide')}</h2>
            <ul className="services-list">{found.worldwide.map((s) => <ServiceCard key={s.id} service={s} country={where.country} />)}</ul>
          </section>
        )}
        {p && p !== 'failed' && p.checked && <p className="ll-muted ll-small">{t('services.checked', { date: formatDate(p.checked) })}</p>}
      </div>
    </>
  );
}
