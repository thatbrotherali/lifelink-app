import { Music } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'create',
  nameKey: 'create.name',
  descriptionKey: 'create.description',
  icon: Music,
  order: 40,
  status: 'building',
  routes: [{ path: '', load: () => import('./CreatePage') }],
  strings,
};

export default module;
