import { Newspaper } from 'lucide-react';
import { lazy } from 'react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'news',
  nameKey: 'news.name',
  descriptionKey: 'news.description',
  icon: Newspaper,
  order: 45,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'story/:id', load: () => import('./pages/StoryPage') },
    { path: 'about', load: () => import('./pages/AboutPage') },
  ],
  HomeCard: lazy(() => import('./pages/HomeCard')),
  strings,
  // "kept" holds the headline of every story the member has written about, because old ones leave the news file.
  stores: { prefs: 'standard', posts: 'standard', questions: 'standard', kept: 'standard', last: 'standard' },
  notExported: ['last'],
};

export default module;
