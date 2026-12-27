import { BookOpen, Clapperboard, Gamepad2, Headphones, PenLine, Play } from 'lucide-react';
import { Link } from 'react-router';
import { useStore, useT } from '@/core';
import { Choice, PageHeader } from '@/ui';
import { albumById, albumPath, albums, artist, trackPath } from '../music/catalogue';
import { Cover } from '../music/Cover';
import { playFrom } from '../music/player';
import { recent } from '../music/recent';
import { useMusic } from '../parts/MusicParts';
import { books } from '../read/library';
import '../create.css';

const first = albums.find((a) => a.id === 'ease-your-mind') ?? albums[0]!;

/** The music the member had on last, or else the first album. Then five ways to go on. */
export default function FrontPage() {
  const t = useT();
  const { state, playable } = useMusic();
  const last = useStore(recent);
  const { entries } = useStore(books);
  const shelf = entries.filter((e) => e.value.ready).length;
  const was = last.entries[0]?.value;
  const album = albumById(was?.album) ?? first;
  const heard = album.tracks.find((x) => x.track.id === was?.track)?.track;
  const track = heard ?? album.tracks[0]!.track;
  const can = playable(track);
  const title = heard ? heard.title : album.title;
  const WAYS = [
    ['listen', Headphones, 'enjoy-soft', '/create/listen', t('create.listen.detail')],
    ['watch', Clapperboard, 'people-soft', '/create/watch', t('create.watch.detail')],
    ['read', BookOpen, 'learn-soft', '/create/read', shelf ? t('create.read.count', { count: shelf }) : t('create.read.detail')],
    ['make', PenLine, 'news-soft', '/create/make', t('create.make.detail')],
    ['play', Gamepad2, 'health-soft', '/learn/games', t('create.play.detail')],
  ] as const;
  return (
    <>
      <PageHeader title={t('create.name')}>
        {last.status !== 'loading' && (
          <div className="create-hero">
            <Cover album={album} track={heard} />
            <Link to={heard ? trackPath(album, heard) : albumPath(album)}>
              {heard && <span>{t('create.carryOn')}</span>}
              <strong>{title}</strong>
              <span>{can ? artist : t(state === 'offline' ? 'create.hero.offline' : 'create.music.missing')}</span>
            </Link>
            {can && <button type="button" className="create-play" aria-label={t('create.hero.play', { title })} onClick={() => playFrom(album, track)}><Play aria-hidden fill="currentColor" /></button>}
          </div>
        )}
      </PageHeader>
      <div className="ll-stack">
        <ul className="ll-choices create-ways" data-large>
          {WAYS.map(([id, icon, tint, to, detail]) => <Choice key={id} icon={icon} tint={tint} title={t(`create.${id}`)} detail={detail} to={to} />)}
        </ul>
        <p className="ll-muted ll-measure">{t('create.intro')}</p>
      </div>
    </>
  );
}
