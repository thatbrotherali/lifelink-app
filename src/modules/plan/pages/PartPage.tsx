import { useParams } from 'react-router';
import { useT } from '@/core';
import { ButtonLink, Card, PageHeader } from '@/ui';
import { documents, Documents } from '../Documents';
import { Progress } from '../Progress';
import { DIFFERENT, PARTS, STEPS } from '../progress';
import '../plan.css';

export default function PartPage() {
  const t = useT();
  const { part: asked } = useParams();
  const part = PARTS.find((p) => p === asked);
  const back = { to: '/plan', label: t('plan.name') };
  if (!part) return <PageHeader title={t('plan.part.unknown')} back={back} />;
  return (
    <>
      <PageHeader title={t(`plan.part.${part}`)} intro={t(`plan.${part}.about`)} back={back} />
      <div className="ll-stack plan">
        <section className="ll-stack-s ll-measure" aria-labelledby="part-how">
          <h2 id="part-how">{t('plan.part.how')}</h2>
          <ol className="plan-steps">{Array.from({ length: STEPS[part] }, (_, i) => <li key={i}><span aria-hidden>{i + 1}</span><p>{t(`plan.${part}.step.${i + 1}`)}</p></li>)}</ol>
          {part === 'credits' && <div><ButtonLink variant="primary" to="/credits">{t('plan.credits.try')}</ButtonLink></div>}
        </section>
        <section className="ll-stack-s ll-measure" aria-labelledby="part-now">
          <h2 id="part-now">{t('plan.part.now')}</h2>
          <Progress part={part} />
          <div><ButtonLink to="/plan/needed">{t('plan.needed')}</ButtonLink></div>
        </section>
        <Card title={t('plan.part.different')} className="ll-measure"><ul className="plan-points">{DIFFERENT[part].map((d) => <li key={d}>{t(`plan.${part}.different.${d}`)}</li>)}</ul></Card>
        <section className="ll-stack-s ll-measure" aria-labelledby="part-papers">
          <h2 id="part-papers">{t('plan.part.papers')}</h2>
          <Documents list={documents[part].slice(0, 4)} />
          <div><ButtonLink variant="quiet" to="/plan/read">{t('plan.read')}</ButtonLink></div>
        </section>
      </div>
    </>
  );
}
