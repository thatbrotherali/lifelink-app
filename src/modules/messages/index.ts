import { MessagesSquare } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'messages',
  nameKey: 'messages.name',
  descriptionKey: 'messages.description',
  icon: MessagesSquare,
  order: 10,
  status: 'building',
  routes: [{ path: '', load: () => import('./MessagesPage') }],
  strings,
};

export default module;
