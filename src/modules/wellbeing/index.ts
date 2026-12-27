import { Heart } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'wellbeing',
  nameKey: 'wellbeing.name',
  descriptionKey: 'wellbeing.description',
  icon: Heart,
  area: 'health',
  order: 50,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/WellbeingPage') },
    { path: 'breathing', load: () => import('./pages/BreathingPage') },
    { path: 'grounding', load: () => import('./pages/GroundingPage') },
    { path: 'evening', load: () => import('./pages/EveningPage') },
    { path: 'health', load: () => import('./pages/HealthPage') },
    { path: 'summary', load: () => import('./pages/SummaryPage') },
    { path: 'about', load: () => import('./pages/AboutPage') },
  ],
  // Home can be seen by others, so its row is the same whatever the member wrote or did not write.
  HomeRow: lazy(() => import('./HomeRow')),
  find: async () => (['breathing', 'grounding', 'evening', 'health', 'summary', 'support', 'about'] as const).map((p) => ({
    title: t(`wellbeing.${p}`), detail: t('wellbeing.name'), to: p === 'support' ? '/wellbeing' : `/wellbeing/${p}`, words: 'wellbeing calm journal mood sleep doctor helpline',
  })),
  record: async () => (await import('./record')).record(),
  strings,
  stores: { entries: 'private', medicines: 'private', appointments: 'private', people: 'private' },
};

export default module;
