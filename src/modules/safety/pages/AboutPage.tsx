import { useT } from '@/core';
import { PageHeader } from '@/ui';
import '../safety.css';

const SECTIONS = ['who', 'proof', 'texts', 'messages', 'unconfirmed', 'where', 'kept', 'quiet', 'limits'];

export default function AboutPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('safety.about.title')} back={{ to: '/safety', label: t('safety.name') }} />
      <div className="safety-about">
        {SECTIONS.map((s) => <section key={s}><h2>{t(`safety.about.${s}.title`)}</h2><p>{t(`safety.about.${s}.body`)}</p></section>)}
      </div>
    </>
  );
}
