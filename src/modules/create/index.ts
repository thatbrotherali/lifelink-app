import { Music } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'create',
  nameKey: 'create.name',
  descriptionKey: 'create.description',
  icon: Music,
  area: 'enjoy',
  order: 30,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'listen', load: () => import('./pages/ListenPage') },
    { path: 'music/:album', load: () => import('./pages/AlbumPage') },
    { path: 'music/:album/:track', load: () => import('./pages/TrackPage') },
    { path: 'saved', load: () => import('./pages/SavedPage') },
    { path: 'read', load: () => import('./pages/ReadPage') },
    { path: 'book/:file', load: () => import('./pages/BookPage') },
    { path: 'book/:file/:page', load: () => import('./pages/ReaderPage') },
    { path: 'watch', load: () => import('./pages/WatchPage') },
    { path: 'watch/:film', load: () => import('./pages/FilmPage') },
    { path: 'radio', load: () => import('./pages/RadioPage') },
    { path: 'make', load: () => import('./pages/MakePage') },
    { path: 'make/:kind/:id', load: () => import('./pages/WorkPage') },
  ],
  resume: async () => (await import('./resume')).resume(),
  async find() {
    const [{ albums, albumPath, trackPath, artist }, { default: stations }, { all: films }] = await Promise.all([import('./music/catalogue'), import('./radio/stations.json'), import('./films/films')]);
    return [
      { title: t('create.name'), detail: t('create.description'), to: '/create', words: 'bored boring fun funny laugh entertain entertainment something to do' },
      ...(['listen', 'saved', 'read', 'watch', 'radio', 'make'] as const).map((p) => ({ title: t(`create.${p}`), detail: t('create.name'), to: `/create/${p}`, words: 'book film video write draw record offline' })),
      ...stations.map((s) => ({ title: s.name, detail: t('create.radio'), to: '/create/radio', words: 'radio station live listen' })),
      ...films.map((f) => ({ title: f.title, detail: t('create.films'), to: `/create/watch/${f.id}`, words: 'film movie video watch' })),
      ...albums.map((a) => ({ title: a.title, detail: artist, to: albumPath(a), words: 'album music' })),
      ...albums.flatMap((a) => a.tracks.map(({ track }) => ({ title: track.title, detail: a.title, to: trackPath(a, track), words: `song music ${artist}` }))),
    ];
  },
  tools: async () => (await import('./tools')).tools,
  Dock: lazy(() => import('./music/Dock')),
  strings,
  stores: { files: 'standard', pages: 'standard', pictures: 'standard', places: 'standard', works: 'private', media: 'private', recent: 'standard', agreed: 'standard' },
  // Saved music is a copy of the owner's recordings, so the export only names the tracks.
  async exportData() {
    const { readSaved } = await import('./music/saved');
    const saved = [...(await readSaved()).keys()];
    return saved.length ? { savedMusic: saved } : undefined;
  },
  async deleteData() {
    const [{ close }, { closeRadio }, { removeAllSaved }] = await Promise.all([import('./music/player'), import('./radio/radio'), import('./music/saved')]);
    close();
    closeRadio();
    await removeAllSaved();
  },
};

export default module;
