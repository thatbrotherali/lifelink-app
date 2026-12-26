import { Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useT } from '@/core';
import { Button, PageHeader } from '@/ui';
import { clock } from '../format';
import { albumById, albumPath, artist, trackPath, type Album, type Track } from '../music/catalogue';
import { Cover } from '../music/Cover';
import { playFrom, playing } from '../music/player';
import { useValue } from '../observable';
import { Credits, MusicNotice, SaveOffline, useMusic } from '../parts/MusicParts';
import { NotHere } from '../parts/NotHere';
import { PlayerControls } from '../parts/PlayerControls';
import '../create.css';

export default function TrackPage() {
  const params = useParams();
  const album = albumById(params.album);
  const track = album?.tracks.find((x) => x.track.id === params.track)?.track;
  return album && track ? <TrackView album={album} track={track} /> : <NotHere />;
}

function TrackView({ album, track }: { album: Album; track: Track }) {
  const t = useT();
  const navigate = useNavigate();
  const p = useValue(playing);
  const { playable } = useMusic();
  const current = p?.album.id === album.id && p.track.id === track.id ? p : undefined;
  // When the music moves on to another track, a page that was following it moves along.
  const followed = useRef(false);
  useEffect(() => {
    if (current) followed.current = true;
    else if (followed.current && p?.album.id === album.id) void navigate(trackPath(album, p.track), { replace: true });
  }, [current, p, album, navigate]);
  const number = album.tracks.find((x) => x.track.id === track.id)!.number;
  return (
    <>
      <PageHeader title={track.title} intro={t('create.track.by', { artist, number, length: clock(track.seconds) })} back={{ to: albumPath(album), label: album.title }} />
      <div className="create-two create-track">
        <Cover album={album} track={track} />
        <div className="ll-stack">
          {current ? <PlayerControls p={current} /> : (
            <div><Button variant="primary" icon={Play} disabled={!playable(track)} onClick={() => playFrom(album, track)}>{t('create.player.play')}</Button></div>
          )}
          <MusicNotice />
          <SaveOffline tracks={[track]} />
          <Credits />
        </div>
      </div>
    </>
  );
}
