import { useState } from 'react';
import { useStore, useT } from '@/core';
import { ButtonLink, LeaveDialog, ListRow, PageHeader, SegmentedControl } from '@/ui';
import { BookOpen, HeartHandshake, Tv } from 'lucide-react';
import services from '../services.json';
import { prefs } from '../store';
import '../media.css';

const WAYS = [['card', BookOpen, 'people-soft'], ['free', HeartHandshake, 'learn-soft'], ['ads', Tv, 'enjoy-soft']] as const;

export default function ServicesPage() {
  const t = useT();
  const american = useStore(prefs).entries.some((e) => e.key === 'us' && e.value);
  const here = american ? 'US' : 'AU';
  const [going, setGoing] = useState<(typeof services)[number]>();
  return (
    <>
      <PageHeader title={t('media.services')} intro={t('media.services.intro')} back={{ to: '/media', label: t('media.name') }} />
      <div className="ll-stack ll-measure media">
        <SegmentedControl label={t('media.services.country')} value={here} onChange={(v) => void prefs.put('us', v === 'US').catch(() => undefined)} options={[{ value: 'AU', label: t('media.shelf.au') }, { value: 'US', label: t('media.shelf.us') }]} />
        {WAYS.map(([way, icon, tint]) => (
          <section key={way} className="ll-stack-s" aria-labelledby={`services-${way}`}>
            <h2 id={`services-${way}`}>{t(`media.services.${way}`)}</h2>
            <p>{t(`media.services.${way}.body`)}</p>
            <ul className="ll-list media-list">
              {services.filter((s) => s.way === way && (!s.country || s.country === here)).map((s) => <ListRow key={s.id} icon={icon} tint={tint} title={s.name} detail={t(`media.service.${s.id}`)} onClick={() => setGoing(s)} />)}
            </ul>
          </section>
        ))}
        <p className="ll-muted">{t('media.services.note')}</p>
        <section className="ll-stack-s" aria-labelledby="services-missing">
          <h2 id="services-missing">{t('media.services.missing')}</h2>
          <p>{t('media.services.missing.body')}</p>
          <div><ButtonLink to="/credits/papers/M1">{t('media.makers.paper')}</ButtonLink></div>
        </section>
      </div>
      {going && <LeaveDialog url={going.url} provider={going.name} onClose={() => setGoing(undefined)} />}
    </>
  );
}
