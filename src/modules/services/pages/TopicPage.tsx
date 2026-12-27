import { useLocation, useParams } from 'react-router';
import { useT } from '@/core';
import { Banner, ButtonLink, LeaveNow, Listen, PageHeader, useDocumentTitle } from '@/ui';
import { Danger } from '../parts/Danger';
import { Note } from '../parts/Note';
import { PlaceBar } from '../parts/PlaceBar';
import { ServiceCard } from '../parts/ServiceCard';
import { usePlace, useWhere } from '../parts/usePlace';
import { callFirst, forTopic, regionsOf, TOPICS, type Topic } from '../places';
import '../services.css';

export default function TopicPage() {
  const t = useT();
  const { topic: asked } = useParams();
  const topic = TOPICS.find((x) => x === asked);
  return topic ? <Help topic={topic} /> : <PageHeader title={t('services.topic.unknown')} back={{ to: '/services', label: t('services.title') }} />;
}

function Help({ topic }: { topic: Topic }) {
  const t = useT();
  const { status, where, guessed } = useWhere();
  const p = usePlace(where);
  const found = status === 'ready' && p && p !== 'failed' ? forTopic(p, topic) : undefined;
  const here = found ? callFirst(found.here, topic) : [];
  const country = where?.country ?? '';
  // Also a page that someone reaches from "I feel unsafe", whatever it is about.
  const secret = topic === 'safety' || (useLocation().state as { leave?: boolean } | null)?.leave === true;
  return (
    <>
      <PageHeader title={t(`services.topic.${topic}`)} back={{ to: '/services', label: t('services.title') }} />
      {secret && <><PlainTitle /><LeaveNow /></>}
      <div className="ll-stack">
        {(topic === 'safety' || topic === 'health') && <Danger question={t('services.danger.now')} />}
        {status === 'ready' && !where && <ButtonLink to="/services/place" variant="primary">{t('services.place')}</ButtonLink>}
        {p === 'failed' && <Banner tone="danger">{t('services.loadFailed')}</Banner>}
        {here.length > 0 && <ul className="services-list">{here.map((s, i) => <ServiceCard key={s.id} service={s} country={country} lead={i === 0 && !!s.phone && !secret} noKeep={secret} />)}</ul>}
        {found && where && here.length === 0 && <p>{t('services.noneHere')}</p>}
        {status === 'ready' && where && <PlaceBar where={where} guessed={guessed} />}
        {where && !where.region && regionsOf(where.country).length > 0 && <p className="ll-small">{t('services.region.more')}</p>}
        {found && found.worldwide.length > 0 && (
          <section className="ll-stack-s" aria-labelledby="services-world">
            <h2 id="services-world">{t('services.worldwide')}</h2>
            <ul className="services-list">{found.worldwide.map((s) => <ServiceCard key={s.id} service={s} country={country} noKeep={secret} />)}</ul>
          </section>
        )}
        {/* Not where someone else may hear it. */}
        {found && !secret && <div><Listen /></div>}
        {found && <Note checked={p && p !== 'failed' ? p.checked : undefined} />}
      </div>
    </>
  );
}
/** The title of a page stays in the browser's history and in its tab. After the header's own, so it is the one that counts. */
function PlainTitle() {
  useDocumentTitle(useT()('common.appName'));
  return null;
}
