import { BookOpenText, CircleHelp, Coins, HandHelping, House, ListChecks, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { useT } from '@/core';
import { ButtonLink, Card, ListRow, PageHeader } from '@/ui';
import { PARTS } from '../progress';
import '../plan.css';

const ICONS = { lifelink: UserRound, credits: Coins, centers: House } as const;

export default function FrontPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('plan.name')} intro={t('plan.intro')} />
      <div className="ll-stack plan">
        <section className="ll-stack-s ll-measure" aria-labelledby="plan-idea">
          <h2 id="plan-idea">{t('plan.idea')}</h2>
          <p>{t('plan.idea.1')}</p><p>{t('plan.idea.2')}</p>
          <p className="plan-free">{t('plan.idea.free')}</p>
        </section>
        <section className="ll-stack-s" aria-labelledby="plan-three">
          <h2 id="plan-three">{t('plan.three')}</h2>
          <ul className="plan-parts">
            {PARTS.map((p) => { const Icon = ICONS[p]; return <li key={p} data-part={p}><Link to={`/plan/part/${p}`}><Icon size={30} aria-hidden /><strong>{t(`plan.part.${p}`)}</strong><span>{t(`plan.part.${p}.short`)}</span></Link></li>; })}
          </ul>
          <h3>{t('plan.circle')}</h3>
          <ol className="plan-steps ll-measure">{([1, 2, 3] as const).map((n) => <li key={n}><span aria-hidden>{n}</span><p>{t(`plan.circle.${n}`)}</p></li>)}</ol>
        </section>
        <section className="plan-where" aria-labelledby="plan-where">
          <h2 id="plan-where">{t('plan.where')}</h2>
          <p>{t('plan.where.body')}</p>
          <div><ButtonLink variant="primary" icon={ListChecks} to="/plan/progress">{t('plan.progress')}</ButtonLink></div>
        </section>
        <Card flush>
          <ul className="ll-list">
            <ListRow icon={HandHelping} tint="works-soft" title={t('plan.needed')} detail={t('plan.needed.row')} to="/plan/needed" />
            <ListRow icon={CircleHelp} tint="news-soft" title={t('plan.questions')} detail={t('plan.questions.row')} to="/plan/questions" />
            <ListRow icon={BookOpenText} tint="learn-soft" title={t('plan.read')} detail={t('plan.read.row')} to="/plan/read" />
          </ul>
        </Card>
      </div>
    </>
  );
}
