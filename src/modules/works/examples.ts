import type { Translate } from '@/core';
import type { KnownWork } from './store';

/** Made up, so that the page can be understood before anyone has posted. It is never kept, sent or taken. */
export const EXAMPLE = 'example-garden';
export const example = (t: Translate): KnownWork => ({
  key: '', from: 'board', signed: { kind: 'work', body: '', key: '', sig: '' },
  work: {
    id: EXAMPLE, title: t('works.example.garden'), about: t('works.example.garden.about'), org: t('works.example.garden.org'), place: t('works.example.place'),
    skills: [t('works.example.garden.skills')], at: '2026-01-01T00:00:00.000Z', hours: 3, people: 8, terms: 'voluntary',
  },
});
