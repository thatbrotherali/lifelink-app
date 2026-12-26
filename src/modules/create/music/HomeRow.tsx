import { Play } from 'lucide-react';
import { useStore, useT } from '@/core';
import { ListRow } from '@/ui';
import { spoken } from '../format';
import { albumById, artist, trackPath } from './catalogue';
import { recent } from './recent';

/** The track last played. It opens its page and does not start by itself. */
export default function HomeRow() {
  const t = useT();
  const last = useStore(recent).entries[0]?.value;
  const album = albumById(last?.album);
  const track = album?.tracks.find((x) => x.track.id === last?.track)?.track;
  if (!album || !track) return null;
  return <ListRow icon={Play} tint="enjoy" title={track.title} detail={t('create.home.last', { artist, length: spoken(t, track.seconds) })} to={trackPath(album, track)} />;
}
