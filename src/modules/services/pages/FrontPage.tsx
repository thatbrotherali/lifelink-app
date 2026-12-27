import { Accessibility, Baby, BriefcaseBusiness, CloudLightning, FileText, Gavel, GraduationCap, HandCoins, Heart, House, IdCard, Landmark, MapPinned, MessageSquareWarning, Plane, Scale, ShieldAlert, Store, UserRound, Utensils, Vote } from 'lucide-react';
import { Link } from 'react-router';
import { emergencyNumber, useEmergencyGuessed, useEmergencyNumber, useStore, useT } from '@/core';
import { Banner, Button, Card, EmptyState, ListRow, PageHeader, useToast } from '@/ui';
import { PlaceBar } from '../parts/PlaceBar';
import { ServiceCard } from '../parts/ServiceCard';
import { usePlace, useWhere } from '../parts/usePlace';
import { basicsOf, isDetailed, kept, topicsOf, type Topic } from '../places';
import '../services.css';

const ICONS: Record<Topic, typeof House> = {
  start: Landmark, money: HandCoins, food: Utensils, housing: House, health: Heart, safety: ShieldAlert, legal: Scale, work: BriefcaseBusiness, family: Baby, documents: IdCard,
  disability: Accessibility, older: UserRound, migration: Plane, disaster: CloudLightning, complaint: MessageSquareWarning, tax: FileText, vote: Vote, learning: GraduationCap, business: Store,
};

export default function FrontPage() {
  const t = useT();
  const { status, where, guessed } = useWhere();
  const p = usePlace(where);
  const mine = useStore(kept).entries;
  return (
    <>
      <PageHeader title={t('services.name')} intro={t('services.intro')} />
      {status === 'ready' && (
        <div className="ll-stack">
          <PlaceBar where={where} guessed={guessed} />
          <Banner tone="info"><p>{t('services.checking')}</p></Banner>
          {!where && <EmptyState icon={MapPinned} title={t('services.place.none')}><p>{t('services.place.why')}</p></EmptyState>}
          {where && <Emergency country={where.country} />}
          {mine.length > 0 && (
            <section className="ll-stack-s" aria-labelledby="services-kept">
              <h2 id="services-kept">{t('services.kept')}</h2>
              <ul className="services-list">{mine.map((e) => <ServiceCard key={e.key} service={e.value} country={e.value.country} />)}</ul>
            </section>
          )}
          {p === 'failed' && <Banner tone="danger">{t('services.loadFailed')}</Banner>}
          {p && p !== 'failed' && (
            <>
              <section className="ll-stack-s" aria-labelledby="services-topics">
                <h2 id="services-topics">{t('services.topics')}</h2>
                {!isDetailed(p.country) && <p className="ll-muted">{t('services.notYet')}</p>}
                <ul className="services-topics">
                  {topicsOf(p).map((x) => { const Icon = ICONS[x]; return <li key={x}><Link to={`/services/topic/${x}`}><Icon size={26} aria-hidden /><span>{t(`services.topic.${x}`)}</span></Link></li>; })}
                </ul>
              </section>
              <Card flush>
                <ul className="ll-list">
                  <ListRow icon={Gavel} tint="people-soft" title={t('services.laws')} detail={t('services.laws.row')} to="/services/laws" />
                  <ListRow icon={MapPinned} tint="people-soft" title={t('services.near')} detail={t('services.near.row')} to="/services/near" />
                </ul>
              </Card>
            </>
          )}
          <p className="ll-muted ll-small">{t('services.honest')}</p>
        </div>
      )}
    </>
  );
}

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
          <a className="ll-button ll-button--danger" href={`tel:${one}`}>{t('services.emergency.call', { number: one! })}</a>
          {(own !== one || guessed) && <Button onClick={set}>{t('services.emergency.set', { number: one! })}</Button>}
          <p>{t('services.emergency.one')}</p>
        </>
      ) : <p>{t('services.emergency.many', { numbers: numbers.join(', ') })}</p>}
    </section>
  );
}
