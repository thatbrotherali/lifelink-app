import { BookOpen } from 'lucide-react';
import { lazy } from 'react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'learn',
  nameKey: 'learn.name',
  descriptionKey: 'learn.description',
  icon: BookOpen,
  order: 20,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/LearnPage') },
    { path: 'find', load: () => import('./pages/FindPage') },
    { path: 'item/:id', load: () => import('./pages/ItemPage') },
    { path: 'mine', load: () => import('./pages/MinePage') },
    { path: 'notes', load: () => import('./pages/NotesPage') },
    { path: 'notes/:ref', load: () => import('./pages/NotePage') },
    { path: 'course/:course', load: () => import('./pages/CoursePage') },
    { path: 'course/:course/:lesson/done', load: () => import('./pages/LessonDonePage') },
    { path: 'course/:course/:lesson/:step', load: () => import('./pages/LessonPage') },
    { path: 'games', load: () => import('./games/pages/GamesPage') },
    { path: 'games/decision', load: () => import('./games/pages/DecisionPage') },
    { path: 'games/memory', load: () => import('./games/pages/MemoryPage') },
    { path: 'games/focus', load: () => import('./games/pages/FocusPage') },
    { path: 'games/results', load: () => import('./games/pages/ResultsPage') },
    { path: 'files', load: () => import('./pages/FilesPage') },
    { path: 'file/:file', load: () => import('./pages/FilePage') },
    { path: 'file/:file/:page', load: () => import('./pages/ReaderPage') },
  ],
  HomeCard: lazy(() => import('./parts/HomeCard')),
  strings,
  stores: { games: 'standard', gamePrefs: 'standard', progress: 'standard', files: 'standard', pages: 'standard', pictures: 'standard', notes: 'private' },
};

export default module;
