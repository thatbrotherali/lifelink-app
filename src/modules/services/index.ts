import { Landmark } from 'lucide-react';
import { emergencyNumber, memberPlace, t, type LifeLinkModule } from '@/core';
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
    { path: 'topic/:topic', load: () => import('./pages/TopicPage'), preload: true },
    { path: 'events', load: () => import('./pages/EventsPage'), preload: true },
    { path: 'events/:event', load: () => import('./pages/EventPage'), preload: true },
    { path: 'laws', load: () => import('./pages/LawsPage') },
    { path: 'in/:country', load: () => import('./pages/CountryPage') },
    { path: 'near', load: () => import('./pages/NearPage') },
  ],
  resume: async () => (await import('./resume')).resume(),
  async find() {
    const [{ countryName, loadPlace, placeName, topicsOf, TOPIC_WORDS, whereNow }, { EVENTS }] = await Promise.all([import('./places'), import('./events')]);
    const where = await whereNow();
    const p = await loadPlace(where ?? { country: '' });
    return [
      ...topicsOf(p).map((x) => ({ title: t(x === 'safety' ? 'services.event.support' : `services.topic.${x}`), detail: where ? t('services.find', { place: placeName(where) }) : t('services.title'), to: x === 'safety' ? '/services/events/support' : `/services/topic/${x}`, words: TOPIC_WORDS[x], ...(x !== 'start' && { needs: [x] }) })),
      ...EVENTS.map((e) => ({ title: t(`services.event.${e.id}`), detail: t('services.event.row'), to: `/services/events/${e.id}`, needs: e.needs, event: true })),
      { title: t('services.laws'), detail: where && placeName(where), to: '/services/laws', words: 'law laws act statute legislation constitution parliament rights rules' },
      { title: t('services.near'), detail: t('services.near.row'), to: '/services/near', words: 'nearby closest office hospital police library map' },
      ...(where ? [{ title: t('services.in', { country: countryName(where.country) }), detail: t('services.in.dues'), to: `/services/in/${where.country.toLowerCase()}`, words: 'country national benefits list due entitled portal' }] : []),
      { title: t('services.place'), to: '/services/place', words: 'country state region location' },
      ...p.services.map((s) => ({
        title: s.name, detail: s.about, to: s.topics[0] === 'safety' ? '/services/events/support' : `/services/topic/${s.topics[0]}`, words: 'government service', needs: s.topics.filter((x) => x !== 'start'),
        ...(s.phone && { call: s.phone }), ...(s.phoneFor && { callFor: s.phoneFor }),
      })),
    ];
  },
  tools: async () => (await import('./tools')).tools,
  strings,
  /** SOS and Health show the local number before the member has set anything up. */
  start() {
    let live = true;
    const suggest = async () => {
      const { basicsOf, whereNow } = await import('./places');
      const where = await whereNow();
      const numbers = where ? (basicsOf(where.country).emergency ?? []) : [];
      if (live) emergencyNumber.suggest(numbers.length === 1 ? numbers[0] : undefined);
    };
    const run = () => void suggest().catch(() => undefined);
    run();
    const stop = memberPlace.subscribe(run);
    return () => { live = false; stop(); };
  },
  stores: { place: 'standard', kept: 'standard', lists: 'private' },
  async deleteData() {
    (await import('./lists')).forgetTicks();
  },
};

export default module;
