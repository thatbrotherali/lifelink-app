import { SkipForward, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useEffect, useState } from 'react';
import { onSoundInterruption, soundInterruption, useT } from '@/core';
import { IconButton } from '@/ui';
import { useValue } from '../observable';
import { PlayButton } from '../parts/PlayerControls';
import { trackPath } from './catalogue';
import { Cover } from './Cover';
import { close, hasNext, next, place, playing } from './player';
import '../create.css';

/** The small player. Absent during a call or an SOS, and on the page that shows the full player. */
export default function Dock() {
  const t = useT();
  const p = useValue(playing);
  const { pathname } = useLocation();
  const [waiting, setWaiting] = useState(soundInterruption);
  useEffect(() => onSoundInterruption(() => setWaiting(soundInterruption())), []);
  if (!p || waiting || pathname === trackPath(p.album, p.track)) return null;
  const detail = p.problem ? t(`create.dock.${p.status === 'failed' ? 'failed' : 'paused'}`) : p.status === 'finished' ? t('create.dock.finished') : p.album.title;
  return (
    <section className="create-dock" aria-label={t('create.player')}>
      <Progress />
      <Link to={trackPath(p.album, p.track)} className="create-dock__now">
        <Cover album={p.album} track={p.track} />
        <span className="create-dock__text">
          <strong>{p.track.title}</strong>
          <span role={p.problem ? 'status' : undefined}>{detail}</span>
        </span>
      </Link>
      <PlayButton className="create-play--small" />
      <IconButton icon={SkipForward} label={t('create.player.next')} onClick={next} disabled={!hasNext()} className="create-dock__next" />
      <IconButton icon={X} label={t('create.player.close')} onClick={close} />
    </section>
  );
}

function Progress() {
  const { at, of } = useValue(place);
  return <span className="create-dock__progress" aria-hidden style={{ inlineSize: `${of ? (at / of) * 100 : 0}%` }} />;
}
