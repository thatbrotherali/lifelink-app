import { Code, Mail } from 'lucide-react';
import { useT } from '@/core';
import { Card, PageHeader } from '@/ui';
import { documents } from '../Documents';
import { NEEDED } from '../progress';
import '../plan.css';

export default function NeededPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('plan.needed')} intro={t('plan.needed.intro')} back={{ to: '/plan', label: t('plan.name') }} />
      <div className="ll-stack plan">
        <ul className="plan-needs">{NEEDED.map((n) => <li key={n}><h2>{t(`plan.need.${n}`)}</h2><p>{t(`plan.need.${n}.body`)}</p></li>)}</ul>
        <Card title={t('plan.needed.contact')} className="ll-measure">
          <p>{t('plan.needed.contact.body')}</p>
          <p className="plan-mail">{documents.links.mail}</p>
          <div className="ll-row">
            <a className="ll-button ll-button--primary" href={`mailto:${documents.links.mail}?subject=LifeLink`}><Mail size={20} aria-hidden />{t('plan.needed.write')}</a>
            <a className="ll-button ll-button--secondary" href={documents.links.code} target="_blank" rel="noreferrer"><Code size={20} aria-hidden />{t('plan.needed.code')}</a>
          </div>
        </Card>
      </div>
    </>
  );
}
