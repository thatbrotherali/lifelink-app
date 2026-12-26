import { Landmark } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'services',
  nameKey: 'services.name',
  descriptionKey: 'services.description',
  tabKey: 'services.tab',
  icon: Landmark,
  area: 'people',
  order: 65,
  placement: 'tab',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'place', load: () => import('./pages/PlacePage') },
    { path: 'topic/:topic', load: () => import('./pages/TopicPage') },
    { path: 'laws', load: () => import('./pages/LawsPage') },
    { path: 'near', load: () => import('./pages/NearPage') },
  ],
  HomeRow: lazy(() => import('./parts/HomeRow')),
  async find() {
    const { loadPlace, placeName, topicsOf, TOPIC_WORDS, whereNow } = await import('./places');
    const where = await whereNow();
    const p = where && (await loadPlace(where));
    return [
      { title: t('services.laws'), detail: where && placeName(where), to: '/services/laws', words: 'law act statute legislation constitution parliament rights rules' },
      { title: t('services.near'), detail: t('services.near.row'), to: '/services/near', words: 'nearby closest office hospital police library map' },
      { title: t('services.place'), to: '/services/place', words: 'country state region location' },
      ...(p ? topicsOf(p).map((x) => ({ title: t(`services.topic.${x}`), detail: t('services.find', { place: placeName(p) }), to: `/services/topic/${x}`, words: TOPIC_WORDS[x] })) : []),
      ...(p ? p.services.map((s) => ({ title: s.name, detail: s.about, to: `/services/topic/${s.topics[0]}`, words: 'government service' })) : []),
    ];
  },
  tools: async () => (await import('./tools')).tools,
  strings,
  stores: { place: 'standard', kept: 'standard' },
};

export default module;
