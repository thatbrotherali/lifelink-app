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
    { path: 'music/:album', load: () => import('./pages/AlbumPage') },
    { path: 'music/:album/:track', load: () => import('./pages/TrackPage') },
    { path: 'saved', load: () => import('./pages/SavedPage') },
    { path: 'read', load: () => import('./pages/ReadPage') },
    { path: 'book/:file', load: () => import('./pages/BookPage') },
    { path: 'book/:file/:page', load: () => import('./pages/ReaderPage') },
    { path: 'watch', load: () => import('./pages/WatchPage') },
    { path: 'make', load: () => import('./pages/MakePage') },
    { path: 'make/:kind/:id', load: () => import('./pages/WorkPage') },
  ],
  HomeRow: lazy(() => import('./music/HomeRow')),
  async find() {
    const { albums, albumPath, trackPath, artist } = await import('./music/catalogue');
    return [
      ...(['saved', 'read', 'watch', 'make'] as const).map((p) => ({ title: t(`create.${p}`), detail: t('create.name'), to: `/create/${p}`, words: 'book film video write draw record offline' })),
      ...albums.map((a) => ({ title: a.title, detail: artist, to: albumPath(a), words: 'album music' })),
      ...albums.flatMap((a) => a.tracks.map(({ track }) => ({ title: track.title, detail: a.title, to: trackPath(a, track), words: `song music ${artist}` }))),
    ];
  },
  Dock: lazy(() => import('./music/Dock')),
  strings,
  stores: { files: 'standard', pages: 'standard', pictures: 'standard', places: 'standard', works: 'private', media: 'private', recent: 'standard' },
  // Saved music is a copy of the owner's recordings, so the export only names the tracks.
  async exportData() {
    const { readSaved } = await import('./music/saved');
    const saved = [...(await readSaved()).keys()];
    return saved.length ? { savedMusic: saved } : undefined;
  },
  async deleteData() {
    const [{ close }, { removeAllSaved }] = await Promise.all([import('./music/player'), import('./music/saved')]);
    close();
    await removeAllSaved();
  },
};

export default module;
