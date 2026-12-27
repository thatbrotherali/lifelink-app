import { Check, Pause, Play } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useT } from '@/core';
import { Button, Card, PageHeader } from '@/ui';
import { clock, megabytes, spoken } from '../format';
import links from '../links.json';
import { albumById, artist, trackPath, type Album } from '../music/catalogue';
import { Cover } from '../music/Cover';
import { pause, playFrom, playing } from '../music/player';
import { useValue } from '../observable';
import { Credits, MusicNotice, SaveOffline, useMusic } from '../parts/MusicParts';
import { OutLinks } from '../parts/OutLinks';
import { NotHere } from '../parts/NotHere';
import '../create.css';

export default function AlbumPage() {
  const album = albumById(useParams().album);
  return album ? <AlbumView album={album} /> : <NotHere />;
}

function AlbumView({ album }: { album: Album }) {
  const t = useT();
  const p = useValue(playing);
  const { playable, saved } = useMusic();
  const here = p?.album.id === album.id;
  const on = here && (p.status === 'playing' || p.status === 'loading');
  const first = here && p.status !== 'finished' ? p.track : album.tracks.find((x) => playable(x.track))?.track;
  return (
    <>
      <PageHeader title={album.title} intro={t('create.album.by', { artist, year: String(album.year) })} back={{ to: '/create/listen', label: t('create.listen') }} />
      <div className="create-two">
        <div className="ll-stack create-album__side">
          <div className="create-album__top">
            <Cover album={album} />
            <div className="ll-stack-s">
              <p>{t('create.album.length', { count: album.tracks.length, minutes: Math.round(album.seconds / 60), size: megabytes(album.bytes) })}</p>
              <div>
                <Button variant="primary" icon={on ? Pause : Play} disabled={!first} onClick={() => (on ? pause() : first && playFrom(album, first))}>
                  {t(on ? 'create.player.pause' : here && p.status === 'paused' ? 'create.album.carryOn' : 'create.album.play')}
                </Button>
              </div>
            </div>
          </div>
          <MusicNotice />
          <SaveOffline tracks={album.tracks.map((x) => x.track)} whole />
        </div>
        <div className="create-album__tracks">
          <h2 className="ll-visually-hidden">{t('create.album.tracks')}</h2>
          <ol className="create-tracks">
            {album.tracks.map(({ track, number }) => {
              const current = here && p.track.id === track.id;
              const sounding = current && on;
              return (
                <li key={track.id} data-current={current || undefined}>
                  <span aria-hidden className="create-tracks__number">{number}</span>
                  <button
                    type="button" className="create-tracks__play" disabled={!playable(track)}
                    aria-label={t(sounding ? 'create.track.pause' : 'create.track.play', { title: track.title })}
                    onClick={() => (sounding ? pause() : playFrom(album, track))}
                  >
                    {sounding ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
                  </button>
                  <Link to={trackPath(album, track)} aria-current={current || undefined}>
                    <span>{track.title}</span>
                    <span className="create-tracks__end">
                      {saved?.has(track.id) && <><Check size={16} aria-hidden /><span className="ll-visually-hidden">{t('create.save.done')}</span></>}
                      <span aria-hidden>{clock(track.seconds)}</span><span className="ll-visually-hidden">{spoken(t, track.seconds)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {album.missing.length > 0 && <p className="ll-muted ll-small">{t('create.album.missing', { titles: album.missing.join(', ') })}</p>}
        </div>
        <div className="ll-stack create-album__about">
          <Card title={t('create.elsewhere')}><OutLinks links={links[album.id as 'anthology-1']} /></Card>
          <Credits />
          <p className="ll-muted ll-small">{t('create.cover.about')}</p>
        </div>
      </div>
    </>
  );
}
