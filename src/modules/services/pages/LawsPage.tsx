import { Landmark, Scale, Vote } from 'lucide-react';
import { useState } from 'react';
import { useT } from '@/core';
import { Banner, Card, LeaveDialog, ListRow, PageHeader } from '@/ui';
import { Note } from '../parts/Note';
import { PlaceBar } from '../parts/PlaceBar';
import { usePlace, useWhere } from '../parts/usePlace';
import { basicsOf, regionsOf } from '../places';
import '../services.css';

export default function LawsPage() {
  const t = useT();
  const { where, guessed } = useWhere();
  const p = usePlace(where);
  const [going, setGoing] = useState<{ url: string; name: string }>();
  const b = where ? basicsOf(where.country) : {};
  return (
    <>
      <PageHeader title={t('services.laws')} intro={t('services.laws.intro')} back={{ to: '/services', label: t('services.title') }} />
      <div className="ll-stack ll-measure">
        <PlaceBar where={where} guessed={guessed} />
        {where && !where.region && regionsOf(where.country).length > 0 && <p>{t('services.region.more')}</p>}
        {p === 'failed' && <Banner tone="danger">{t('services.loadFailed')}</Banner>}
        {where && p && p !== 'failed' && (
          <Card flush>
            <h2 className="ll-visually-hidden">{t('services.laws.where')}</h2>
            <ul className="ll-list">{p.laws.map((l) => <ListRow key={l.url} icon={Scale} tint="people-soft" title={l.name} detail={l.about} onClick={() => setGoing(l)} />)}</ul>
          </Card>
        )}
        {(b.site ?? b.parliament) && (
          <Card flush>
            <h2 className="ll-visually-hidden">{t('services.government')}</h2>
            <ul className="ll-list">
              {b.site && <ListRow icon={Landmark} tint="people-soft" title={t('services.government')} detail={new URL(b.site).host} onClick={() => setGoing({ url: b.site!, name: t('services.government') })} />}
              {b.parliament && <ListRow icon={Vote} tint="people-soft" title={t('services.parliament')} detail={t('services.parliament.detail')} onClick={() => setGoing({ url: b.parliament!, name: t('services.parliament') })} />}
            </ul>
          </Card>
        )}
        <p className="ll-muted">{t('services.laws.advice')}</p>
        <Note checked={p && p !== 'failed' ? p.checked : undefined} />
      </div>
      {going && <LeaveDialog url={going.url} provider={going.name} onClose={() => setGoing(undefined)} />}
    </>
  );
}
