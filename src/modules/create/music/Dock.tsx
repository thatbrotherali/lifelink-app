import { Radio, SkipForward, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useEffect, useState } from 'react';
import { onSoundInterruption, soundInterruption, useT } from '@/core';
import { IconButton } from '@/ui';
import { useValue } from '../observable';
import { PlayButton } from '../parts/PlayerControls';
import { closeRadio, again, onAir, stop } from '../radio/radio';
import { RadioButton } from '../radio/RadioButton';
import { trackPath } from './catalogue';
import { Cover } from './Cover';
import { close, hasNext, next, place, playing } from './player';
import '../create.css';

/** The small player. Absent during a call or an SOS, and on the page that shows the full player. */
export default function Dock() {
  const t = useT();
  const p = useValue(playing);
  const radio = useValue(onAir);
  const { pathname } = useLocation();
  const [waiting, setWaiting] = useState(soundInterruption);
  useEffect(() => onSoundInterruption(() => setWaiting(soundInterruption())), []);
  if (waiting) return null;
  // Only one of the two can be heard. The other steps aside, and is back when this one is closed.
  if (radio && p?.status !== 'playing' && p?.status !== 'loading') {
    if (pathname === '/create/radio') return null;
    const on = radio.status === 'playing' || radio.status === 'loading';
    return (
      <section className="create-dock" aria-label={t('create.radio')}>
        <Link to="/create/radio" className="create-dock__now">
          <span className="create-dock__icon"><Radio size={24} aria-hidden /></span>
          <span className="create-dock__text">
            <strong>{radio.station.name}</strong>
            <span role={radio.problem ? 'status' : undefined}>{t(radio.status === 'failed' ? 'create.dock.failed' : on ? `create.radio.${radio.status}` : 'create.radio.stopped')}</span>
          </span>
        </Link>
        <RadioButton station={radio.station} now={radio} onPlay={again} onStop={stop} />
        <IconButton icon={X} label={t('create.radio.close')} onClick={closeRadio} />
      </section>
    );
  }
  if (!p || pathname === trackPath(p.album, p.track)) return null;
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
