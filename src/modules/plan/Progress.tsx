import { Check, CircleDashed, FlaskConical } from 'lucide-react';
import { Link } from 'react-router';
import { useProfile, useT } from '@/core';
import { PROGRESS, STATES, type PlanPart, type State } from './progress';

const ICONS = { works: Check, trial: FlaskConical, none: CircleDashed } as const;

/** One part of the plan, line by line. The state is said in words above each group, and never by colour alone. */
export function Progress({ part, level: Heading = 'h3' }: { part: PlanPart; level?: 'h3' | 'h4' }) {
  const t = useT();
  // Without a name, the rest of LifeLink would only lead back to the welcome.
  const named = !!useProfile();
  return (
    <div className="plan-progress">
      {STATES.map((state: State) => {
        const items = PROGRESS.filter((p) => p.part === part && p.state === state);
        const Icon = ICONS[state];
        return items.length > 0 && (
          <div key={state} data-state={state}>
            <Heading>{t(`plan.state.${state}`)}</Heading>
            <ul>
              {items.map((p) => <li key={p.id}><Icon size={20} aria-hidden /><span>{t(`plan.item.${p.id}`)}{p.to && (named || /^\/(services|plan|credits|skills|safety)/.test(p.to)) && <> <Link to={p.to} className="plan-see">{t('plan.item.see')}<span className="ll-visually-hidden">: {t(`plan.item.${p.id}`)}</span></Link></>}</span></li>)}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
