import { BadgeCheck } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

/** Training, tests and certificates: what a member may do, and the way to more. Civic Credits reads it before work is booked. */
const module: LifeLinkModule = {
  id: 'skills',
  nameKey: 'skills.name',
  descriptionKey: 'skills.description',
  tabKey: 'skills.tab',
  icon: BadgeCheck,
  area: 'learn',
  order: 45,
  placement: 'tab',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'fit', load: () => import('./pages/FitPage') },
    { path: ':id', load: () => import('./pages/CertificatePage') },
    { path: ':id/test', load: () => import('./pages/TestPage') },
  ],
  async find() {
    const { list } = await import('./data');
    return [{ title: t('skills.name'), detail: t('skills.description'), to: '/skills', words: 'certificate qualification licence training test ticket' },
      { title: t('skills.fit'), detail: t('skills.fit.detail'), to: '/skills/fit', words: 'health fit sick work' },
      // "Playground" would answer everyone who wants to play something.
      ...list.filter((q) => q.id !== 'playground').map((q) => ({ title: q.name, detail: t('skills.name'), to: `/skills/${q.id}`, words: `${q.plain} certificate licence training` }))];
  },
  record: async () => (await import('./record')).record(),
  ready: async () => ({ fit: await (await import('./fit')).lastFit(), held: (await (await import('./data')).held.list()).map((r) => r.value) }),
  strings,
  stores: { held: 'standard', fit: 'standard' },
};

export default module;
