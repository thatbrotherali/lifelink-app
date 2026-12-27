import { useT } from '@/core';
import { Listen, PageHeader } from '@/ui';
import { DeleteStart } from '../parts/DeleteStart';
import { useStart } from '../parts/hooks';
import '../../learn.css';
import '../start.css';

export default function HowPage() {
  const t = useT();
  const { state } = useStart();
  return (
    <>
      <PageHeader title={t('learn.place.how')} intro={t('learn.place.how.intro')} back={{ to: '/learn/start', label: t('learn.place.name') }} />
      <div className="learn-start-how">
        <div className="learn-listen"><Listen /></div>
        <section>
          <h2>{t('learn.place.how.method')}</h2>
          {([1, 2, 3, 4] as const).map((n) => <p key={n}>{t(`learn.place.how.method.${n}`)}</p>)}
        </section>
        <section>
          <h2>{t('learn.place.how.trust')}</h2>
          {([1, 2, 3, 4] as const).map((n) => <p key={n}>{t(`learn.place.how.trust.${n}`)}</p>)}
        </section>
        <section>
          <h2>{t('learn.place.how.kept')}</h2>
          <p>{t('learn.place.how.kept.1')}</p>
          {state && <div className="learn-actions learn-actions--quiet"><DeleteStart /></div>}
        </section>
        <section>
          <h2>{t('learn.place.how.camera')}</h2>
          <p>{t('learn.place.how.camera.1')}</p>
        </section>
      </div>
    </>
  );
}
