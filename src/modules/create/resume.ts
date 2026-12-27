import { t, type Resume } from '@/core';
import { spoken } from './format';
import { albumById, artist, trackPath } from './music/catalogue';
import { recent } from './music/recent';

/** The track last played. It opens its page and does not start by itself. */
export async function resume(): Promise<Resume[]> {
  const last = (await recent.list())[0]?.value;
  const album = albumById(last?.album);
  const track = album?.tracks.find((x) => x.track.id === last?.track)?.track;
  return album && track ? [{ title: track.title, detail: t('create.home.last', { artist, length: spoken(t, track.seconds) }), to: trackPath(album, track), why: 'recent' }] : [];
}
