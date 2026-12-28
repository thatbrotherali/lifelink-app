import { useT } from '@/core';
import { PageHeader } from '@/ui';
import source from './source.json';
import './me.css';

const SECTIONS = ['where', 'network', 'messages', 'calls', 'locked', 'open', 'never', 'control', 'source', 'licence'];

export default function PrivacyPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('me.privacy')} intro={t('me.privacy.intro')} back={{ to: '/me', label: t('me.name') }} />
      <div className="privacy">
        {SECTIONS.map((s) => (
          <section key={s}>
            <h2>{t(`me.privacy.${s}.title`)}</h2>
            <p>{t(`me.privacy.${s}.body`)}</p>
            {s === 'source' && <p><a href={source.code} target="_blank" rel="noreferrer">{t('me.privacy.source.go')}</a></p>}
          </section>
        ))}
      </div>
    </>
  );
}
