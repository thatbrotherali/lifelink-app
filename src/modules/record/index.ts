import { FolderHeart } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'record',
  nameKey: 'record.name',
  descriptionKey: 'record.description',
  icon: FolderHeart,
  area: 'home',
  order: 8,
  placement: 'home',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/RecordPage') },
    { path: 'area/:area', load: () => import('./pages/AreaPage') },
    { path: 'area/:area/check', load: () => import('./pages/CheckPage') },
    { path: 'cv', load: () => import('./pages/CvPage') },
    { path: 'cv/add', load: () => import('./pages/EntryPage') },
    { path: 'cv/entry/:id', load: () => import('./pages/EntryPage') },
  ],
  find: async () => [
    { title: t('record.cv'), detail: t('record.name'), to: '/record/cv', words: 'resume curriculum vitae job application skills certificate experience' },
    ...(['health', 'learning', 'safety', 'work'] as const).map((a) => ({ title: t(`record.area.${a}`), detail: t('record.name'), to: `/record/area/${a}`, words: 'goal goals progress improve track check' })),
  ],
  strings,
  // Everything here is private. Nothing is offered to an AI, to the government, or to anyone else.
  stores: { entries: 'private', goals: 'private', checks: 'private', about: 'private', drafts: 'private' },
};

export default module;
