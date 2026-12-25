import { HeartPulse } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'wellbeing',
  nameKey: 'wellbeing.name',
  descriptionKey: 'wellbeing.description',
  icon: HeartPulse,
  order: 30,
  status: 'building',
  routes: [{ path: '', load: () => import('./WellbeingPage') }],
  strings,
};

export default module;
