import { useT } from '@/core';
import { PageHeader, Tag } from '@/ui';
import './safety.css';

export default function SafetyPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('safety.name')} actions={<Tag>{t('building.tag')}</Tag>} />
      <div className="safety">
        <section className="safety__now" aria-labelledby="safety-now">
          <h2 id="safety-now">{t('safety.now.title')}</h2>
          <p className="safety__call">{t('safety.now.body')}</p>
          <p>{t('safety.now.nothing')}</p>
        </section>
        <section aria-labelledby="safety-planned">
          <h2 id="safety-planned">{t('safety.planned.title')}</h2>
          <dl className="safety__planned">
            <div><dt>{t('safety.planned.1.title')}</dt><dd>{t('safety.planned.1.detail')}</dd></div>
            <div><dt>{t('safety.planned.2.title')}</dt><dd>{t('safety.planned.2.detail')}</dd></div>
            <div><dt>{t('safety.planned.3.title')}</dt><dd>{t('safety.planned.3.detail')}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
