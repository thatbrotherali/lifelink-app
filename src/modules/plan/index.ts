import { Sprout } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

/** The goal that LifeLink is one part of, open to anyone without a name, with what is built and what is not. */
const module: LifeLinkModule = {
  id: 'plan',
  nameKey: 'plan.name',
  descriptionKey: 'plan.description',
  icon: Sprout,
  area: 'home',
  order: 75,
  status: 'ready',
  placement: 'home',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'part/:part', load: () => import('./pages/PartPage') },
    { path: 'progress', load: () => import('./pages/ProgressPage') },
    { path: 'needed', load: () => import('./pages/NeededPage') },
    { path: 'questions', load: () => import('./pages/QuestionsPage') },
    { path: 'read', load: () => import('./pages/ReadPage') },
  ],
  find: async () => [
    { title: t('plan.name'), detail: t('plan.description'), to: '/plan', words: 'end poverty 2050 goal mission why purpose people of the world' },
    { title: t('plan.part.credits'), detail: t('plan.name'), to: '/plan/part/credits', words: 'civic credits money currency' },
    { title: t('plan.part.centers'), detail: t('plan.name'), to: '/plan/part/centers', words: 'pec pecs centre center campus' },
    { title: t('plan.part.lifelink'), detail: t('plan.name'), to: '/plan/part/lifelink', words: 'lifelink tablet' },
    { title: t('plan.progress'), detail: t('plan.name'), to: '/plan/progress', words: 'status roadmap built missing' },
    { title: t('plan.needed'), detail: t('plan.name'), to: '/plan/needed', words: 'help partner volunteer developer sponsor join contribute' },
    { title: t('plan.questions'), detail: t('plan.name'), to: '/plan/questions', words: 'risks criticism doubts' },
    { title: t('plan.read'), detail: t('plan.name'), to: '/plan/read', words: 'documents papers chapters book' },
  ],
  strings,
};

export default module;
