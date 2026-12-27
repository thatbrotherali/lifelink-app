import { Hammer } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'works',
  nameKey: 'works.name',
  descriptionKey: 'works.description',
  icon: Hammer,
  area: 'home',
  order: 7,
  placement: 'home',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/WorksPage') },
    { path: 'new', load: () => import('./pages/FormPage') },
    { path: 'open', load: () => import('./pages/OpenPage') },
    { path: 'open/:code', load: () => import('./pages/OpenPage') },
    { path: 'about', load: () => import('./pages/AboutPage') },
    { path: 'item/:id', load: () => import('./pages/WorkPage') },
    { path: 'item/:id/edit', load: () => import('./pages/FormPage') },
  ],
  resume: async () => (await import('./resume')).resume(),
  async find() {
    const { isOver, loadBoard, merge, works } = await import('./store');
    const list = merge((await works.list()).map((e) => e.value), await loadBoard()).filter((k) => !isOver(k.work));
    return [
      { title: t('works.new'), detail: t('works.name'), to: '/works/new', words: 'post organise task help needed volunteers' },
      { title: t('works.open'), detail: t('works.name'), to: '/works/open', words: 'link code scan' },
      ...list.map((k) => ({ title: k.work.title, detail: k.work.place, to: `/works/item/${k.work.id}`, words: `work volunteer job task ${k.work.skills.join(' ')} ${k.work.org}` })),
    ];
  },
  tools: async () => (await import('./tools')).tools,
  async record() {
    const { helperStage, mine, readDone, works } = await import('./store');
    const { linkOf } = await import('./signed');
    const [list, known] = [await mine.list(), await works.list()];
    const workOf = (id: string) => known.find((k) => k.key === id)?.value.work;
    const facts = await Promise.all(list.map(async ({ key, value: m }) => {
      const to = `/works/item/${key}`;
      if (m.state === 'confirmed' && m.done) {
        const d = readDone(m.done);
        return { area: 'work' as const, kind: 'done' as const, title: d.title, detail: t('works.record.done', { org: d.org, count: d.hours }), at: d.day, to, proof: { by: d.org, link: await linkOf(m.done), hours: d.hours, skills: d.skills } };
      }
      return m.state === 'off' ? undefined : { area: 'work' as const, kind: 'next' as const, title: workOf(key)?.title ?? t('works.name'), detail: t(`works.mine.${helperStage(m)}`, { org: workOf(key)?.org ?? '' }), to };
    }));
    return facts.filter((f) => f !== undefined);
  },
  strings,
  stores: { known: 'standard', mine: 'standard', helpers: 'standard', drafts: 'standard', key: 'standard' },
  // The key cannot be read out, so it cannot be in a file.
  notExported: ['key'],
};

export default module;
