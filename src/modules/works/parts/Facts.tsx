import { useT } from '@/core';
import { Banner } from '@/ui';
import type { Work } from '../types';
import { dayText } from './WorkRow';

/** Everything the organiser said, as plain text. What they did not say is named where it matters. */
export function Facts({ work: w }: { work: Work }) {
  const t = useT();
  const rows: [string, string | undefined][] = [
    ['place', w.place], ['day', [w.day && dayText(w.day), w.when].filter(Boolean).join(', ') || t('works.anyDay')], ['hours', t('works.hours', { count: w.hours })], ['people', String(w.people)],
    ['terms', w.terms === 'paid' ? `${t('works.terms.paid')}: ${w.pay}` : t(`works.terms.${w.terms}`)], ['skills', w.skills.join(', ') || undefined], ['org', w.org], ['contact', w.contact],
    ['cover', w.cover ?? t('works.cover.none')], ['checks', w.checks],
  ];
  return (
    <div className="ll-stack">
      {w.closed && <Banner tone="warn">{t('works.closed.body')}</Banner>}
      {w.about !== w.title && <p className="works-text">{w.about}</p>}
      <dl className="works-facts">{rows.map(([key, value]) => value && <div key={key}><dt>{t(`works.field.${key}`)}</dt><dd>{value}</dd></div>)}</dl>
    </div>
  );
}
