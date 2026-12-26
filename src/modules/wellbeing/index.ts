import { HeartPulse } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'wellbeing',
  nameKey: 'wellbeing.name',
  descriptionKey: 'wellbeing.description',
  icon: HeartPulse,
  order: 30,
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
  // No Home card: Home can be seen by others, and nothing here should call for attention.
  strings,
  stores: { entries: 'private', medicines: 'private', appointments: 'private', people: 'private' },
};

export default module;
