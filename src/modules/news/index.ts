import { Newspaper } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'news',
  nameKey: 'news.name',
  descriptionKey: 'news.description',
  icon: Newspaper,
  area: 'news',
  order: 20,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'story/:id', load: () => import('./pages/StoryPage') },
    { path: 'about', load: () => import('./pages/AboutPage') },
  ],
  HomeRow: lazy(() => import('./pages/HomeRow')),
  async find() {
    const { loadNews } = await import('./stories');
    const stories = await loadNews().then((n) => n.stories, () => []);
    return [
      { title: t('news.about'), detail: t('news.find.about'), to: '/news/about', words: 'newspaper sources' },
      ...stories.map((s) => ({ title: s.title, detail: s.source, to: `/news/story/${s.id}`, words: s.author })),
    ];
  },
  tools: async () => (await import('./tools')).tools,
  strings,
  // "kept" holds the headline of every story the member has written about, because old ones leave the news file.
  stores: { prefs: 'standard', posts: 'standard', questions: 'standard', kept: 'standard', last: 'standard' },
  notExported: ['last'],
};

export default module;
