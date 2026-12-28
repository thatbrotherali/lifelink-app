import { useT } from '@/core';
import { ButtonLink, PageHeader } from '@/ui';
import { Progress } from '../Progress';
import { PARTS, PROGRESS } from '../progress';
import '../plan.css';

export default function ProgressPage() {
  const t = useT();
  const count = (state: string) => PROGRESS.filter((p) => p.state === state).length;
  return (
    <>
      <PageHeader title={t('plan.progress')} intro={t('plan.progress.intro')} back={{ to: '/plan', label: t('plan.name') }} />
      <div className="ll-stack plan">
        <p className="plan-count">{t('plan.progress.count', { works: count('works'), trial: count('trial'), none: count('none') })}</p>
        {PARTS.map((p) => <section key={p} className="ll-stack-s ll-measure" aria-labelledby={`progress-${p}`}><h2 id={`progress-${p}`}>{t(`plan.part.${p}`)}</h2><Progress part={p} /></section>)}
        <div><ButtonLink variant="primary" to="/plan/needed">{t('plan.needed')}</ButtonLink></div>
      </div>
    </>
  );
}
