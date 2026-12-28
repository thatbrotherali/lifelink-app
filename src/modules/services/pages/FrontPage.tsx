import { LifeBuoy, UserRoundCheck, MapPinned } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { emergencyNumber, useEmergencyGuessed, useEmergencyNumber, useProfile, useStore, useT } from '@/core';
import { Banner, Button, Card, Choice, ListRow, PageHeader, useToast } from '@/ui';
import { Note } from '../parts/Note';
import { PlaceBar } from '../parts/PlaceBar';
import { ServiceCard } from '../parts/ServiceCard';
import { LAWS_ICON, TOPIC_ICONS } from '../parts/topics';
import { usePlace, useWhere } from '../parts/usePlace';
import { basicsOf, isDetailed, kept, topicsOf, FIRST } from '../places';
import '../services.css';

export default function FrontPage() {
  const t = useT();
  // Also open before there is a name; what is private needs one.
  const profile = useProfile();
  const { status, where, guessed } = useWhere();
  const p = usePlace(where);
  const mine = useStore(kept).entries;
  // Kept before violence services could no longer be kept.
  const [all, setAll] = useState(false);
  const shown = mine.filter((e) => all || !e.value.topics.includes('safety'));
  const others = p && p !== 'failed' ? topicsOf(p).filter((x) => !FIRST.includes(x)) : [];
  return (
    <>
      <PageHeader title={t('services.title')} />
      {status === 'ready' && (
        <div className="ll-stack services-front">
          <div className="ll-stack-s">
            <PlaceBar where={where} guessed={guessed} />
            {where && <Emergency country={where.country} />}
          </div>
          <section aria-label={t('services.urgent')}>
            <ul className="ll-choices services-six" data-large>
              {FIRST.map((x) => <Choice key={x} icon={TOPIC_ICONS[x]} tint="help-soft" title={t(`services.urgent.${x}`)} to={x === 'safety' ? '/services/events/support' : `/services/topic/${x}`} />)}
            </ul>
          </section>
          <Card flush><ul className="ll-list"><ListRow icon={LifeBuoy} tint="help" title={t('services.events')} detail={t('services.events.row')} to="/services/events" />{profile && <ListRow icon={UserRoundCheck} tint="help" title={t('services.due')} detail={t('services.due.row')} to="/record/due" />}</ul></Card>
          {mine.length > 0 && (
            <section className="ll-stack-s" aria-labelledby="services-kept">
              <h2 id="services-kept">{t('services.kept')}</h2>
              {shown.length > 0 && <ul className="services-list">{shown.map((e) => <ServiceCard key={e.key} service={e.value} country={e.value.country} />)}</ul>}
              {shown.length < mine.length && <div><p>{t('services.kept.apart')}</p><Button variant="quiet" onClick={() => setAll(true)}>{t('services.kept.show')}</Button></div>}
            </section>
          )}
          {p === 'failed' && <Banner tone="danger">{t('services.loadFailed')}</Banner>}
          {others.length > 0 && (
            <section className="ll-stack-s" aria-labelledby="services-topics">
              <h2 id="services-topics">{t('services.topics')}</h2>
              <ul className="services-topics">
                {others.map((x) => { const Icon = TOPIC_ICONS[x]; return <li key={x}><Link to={`/services/topic/${x}`}><Icon size={22} aria-hidden /><span>{t(`services.topic.${x}`)}</span></Link></li>; })}
              </ul>
            </section>
          )}
          <Card flush>
            <ul className="ll-list">
              <ListRow icon={LAWS_ICON} tint="help-soft" title={t('services.laws')} detail={t('services.laws.row')} to="/services/laws" />
              <ListRow icon={MapPinned} tint="help-soft" title={t('services.near')} detail={t('services.near.row')} to="/services/near" />
            </ul>
          </Card>
          {where && p && !isDetailed(where.country) && <p className="ll-muted">{t('services.notYet')}</p>}
          <Note checked={p && p !== 'failed' ? p.checked : undefined} />
        </div>
      )}
    </>
  );
}

/** One line. Where a country has several numbers, all are named: which is which is not known for certain. */
function Emergency({ country }: { country: string }) {
  const t = useT();
  const toast = useToast();
  const own = useEmergencyNumber();
  const guessed = useEmergencyGuessed();
  const numbers = basicsOf(country).emergency ?? [];
  if (!numbers.length) return null;
  const [one] = numbers;
  const set = () => void emergencyNumber.set(one!).then(() => toast(t('services.emergency.saved')), () => toast(t('services.failed')));
  return (
    <section className="services-emergency" aria-label={t('services.emergency')}>
      {numbers.length === 1 ? (
        <>
          <a className="services-emergency__call" href={`tel:${one}`}>{t('services.emergency.call', { number: one! })}</a>
          {(own !== one || guessed) && <Button variant="quiet" onClick={set}>{t('services.emergency.set', { number: one! })}</Button>}
        </>
      ) : <p className="ll-small">{t('services.emergency.many', { numbers: numbers.join(', ') })}</p>}
    </section>
  );
}
