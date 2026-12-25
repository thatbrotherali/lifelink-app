import { UsersRound } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'community',
  nameKey: 'community.name',
  descriptionKey: 'community.description',
  icon: UsersRound,
  order: 50,
  status: 'building',
  routes: [{ path: '', load: () => import('./CommunityPage') }],
  strings,
};

export default module;
