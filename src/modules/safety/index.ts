import { LifeBuoy } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'safety',
  nameKey: 'safety.name',
  descriptionKey: 'safety.description',
  icon: LifeBuoy,
  order: 90,
  status: 'building',
  placement: 'sos',
  routes: [{ path: '', load: () => import('./SafetyPage') }],
  strings,
};

export default module;
