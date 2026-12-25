import { BookOpen } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'learn',
  nameKey: 'learn.name',
  descriptionKey: 'learn.description',
  icon: BookOpen,
  order: 20,
  status: 'building',
  routes: [{ path: '', load: () => import('./LearnPage') }],
  strings,
};

export default module;
