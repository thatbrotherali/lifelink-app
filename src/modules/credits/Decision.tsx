import { useT } from '@/core';
import { Tag } from '@/ui';
import type { Decision } from './content';

export function DecisionItem({ decision: d, open }: { decision: Decision; open?: boolean }) {
  const t = useT();
  return (
    <details className="credits-decision" open={open}>
      <summary><span><strong>{d.question}</strong><span>{d.decided}</span></span><Tag tone={d.status === 'settled' ? 'ok' : 'neutral'}>{t(`credits.status.${d.status}`)}</Tag></summary>
      <p>{d.why}</p>
      {d.dissent.map((x) => <blockquote key={x.member + x.text}><p>{x.text}</p><cite>{t('credits.disagreed', { member: x.member })}</cite></blockquote>)}
      {d.votes && <p className="credits-small">{t('credits.votes', d.votes)}</p>}
    </details>
  );
}
