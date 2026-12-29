import { BookOpen } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { pathOf } from './paths';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'learn',
  nameKey: 'learn.name',
  descriptionKey: 'learn.description',
  icon: BookOpen,
  area: 'learn',
  tabKey: 'learn.tab',
  order: 40,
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
    { path: 'start', load: () => import('./start/pages/StartPage') },
    { path: 'start/question', load: () => import('./start/pages/QuestionPage') },
    { path: 'start/results', load: () => import('./start/pages/ResultsPage') },
    { path: 'start/how', load: () => import('./start/pages/HowPage') },
    { path: 'games', load: () => import('./games/pages/GamesPage') },
    { path: 'games/decision', load: () => import('./games/pages/DecisionPage') },
    { path: 'games/memory', load: () => import('./games/pages/MemoryPage') },
    { path: 'games/focus', load: () => import('./games/pages/FocusPage') },
    { path: 'games/results', load: () => import('./games/pages/ResultsPage') },
    { path: 'files', load: () => import('./pages/FilesPage') },
    { path: 'file/:file', load: () => import('./pages/FilePage') },
    { path: 'file/:file/:page', load: () => import('./pages/ReaderPage') },
  ],
  resume: async () => (await import('./resume')).resume(),
  async find() {
    const [{ listCatalogue }, { courses }, { GAMES }] = await Promise.all([import('./adapters'), import('./courses'), import('./games/types')]);
    return [
      { title: t('learn.place.name'), detail: t('learn.place.detail'), to: '/learn/start', words: t('learn.place.words') },
      ...GAMES.map((g) => ({ title: t(`learn.games.${g}`), detail: t('learn.games.name'), to: `/learn/games/${g}`, words: 'brain game play' })),
      ...(['mine', 'files', 'notes'] as const).map((p) => ({ title: t(`learn.${p}`), detail: t('learn.name'), to: `/learn/${p}` })),
      ...courses.flatMap((c) => c.lessons.map((l) => ({ title: l.title, detail: c.title, to: `/learn/course/${c.id}`, words: 'lesson' }))),
      ...(await listCatalogue()).map((i) => ({ title: i.title, detail: i.provider, to: pathOf(i.ref), words: `${i.keywords} lesson course ${i.topics.map((x) => t(`learn.topic.${x}`)).join(' ')}` })),
    ];
  },
  record: async () => (await import('./record')).record(),
  strings,
  stores: { games: 'standard', gamePrefs: 'standard', progress: 'standard', start: 'standard', files: 'standard', pages: 'standard', pictures: 'standard', notes: 'private' },
};

export default module;
