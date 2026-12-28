import { ExternalLink } from 'lucide-react';
import { useT } from '@/core';
import { PageHeader } from '@/ui';
import { documents } from '../Documents';
import { QUESTIONS } from '../progress';
import '../plan.css';

export default function QuestionsPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('plan.questions')} intro={t('plan.questions.intro')} back={{ to: '/plan', label: t('plan.name') }} />
      <div className="ll-stack plan">
        {QUESTIONS.map((q) => <section key={q} className="plan-question ll-measure"><h2>{t(`plan.question.${q}`)}</h2><p>{t(`plan.question.${q}.body`)}</p></section>)}
        <p className="ll-measure">{t('plan.questions.more')}</p>
        <div><a className="ll-button ll-button--secondary" href={documents.links.overview} target="_blank" rel="noreferrer"><ExternalLink size={20} aria-hidden />{t('plan.questions.overview')}</a></div>
      </div>
    </>
  );
}
