import type { Translate } from '@/core';
import type { KnownWork } from './store';
import type { Work } from './types';

/** Made up, so that the page can be understood before anyone has posted. They are never kept, shared or taken. */
const EXAMPLES: [string, Partial<Work>][] = [
  ['garden', { hours: 3, people: 8, terms: 'voluntary' }],
  ['phones', { hours: 2, people: 3, terms: 'credited' }],
  ['fence', { hours: 6, people: 2, terms: 'paid' }],
];
export const isExample = (id: string) => id.startsWith('example-');
export const examples = (t: Translate): KnownWork[] => EXAMPLES.map(([name, w]) => ({
  key: '', from: 'board' as const, signed: { kind: 'work' as const, body: '', key: '', sig: '' },
  work: {
    id: `example-${name}`, title: t(`works.example.${name}`), about: t(`works.example.${name}.about`), org: t(`works.example.${name}.org`), place: t('works.example.place'),
    skills: t(`works.example.${name}.skills`).split(', '), at: '2026-01-01T00:00:00.000Z', hours: 1, people: 1, terms: 'voluntary' as const, ...(name === 'fence' && { pay: t('works.example.fence.pay') }), ...w,
  },
}));
