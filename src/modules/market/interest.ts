/** An organisation's offer to take part. A plain note that the member sends themselves; LifeLink sends nothing. */
import { getStore } from '@/core';

export const KINDS = ['business', 'service', 'program'] as const;
/** Ways to take part. "sponsor" and "donate" are about money, which the prototype never handles. */
export const WAYS = ['goods', 'hours', 'place', 'sponsor', 'donate'] as const;
export interface Interest {
  kind: (typeof KINDS)[number];
  name: string;
  ways: (typeof WAYS)[number][];
  offer: string;
  contact: string;
}
export const draft = getStore<Interest>('market', 'interest');

export function interestText(t: (key: string) => string, i: Interest): string {
  const line = (label: string, value: string) => (value.trim() ? [`${t(label)}: ${value.trim()}`] : []);
  return [
    t('market.join.fileTitle'), '',
    ...line('market.join.name', i.name),
    ...line('market.join.kind', t(`market.join.kind.${i.kind}`)),
    ...line('market.join.ways', i.ways.map((w) => t(`market.join.way.${w}`)).join('; ')),
    ...line('market.join.offer', i.offer),
    ...line('market.join.contact', i.contact), '',
    t('market.join.fileNote'),
  ].join('\n');
}
