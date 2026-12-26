import { LoaderCircle, Play, Square } from 'lucide-react';
import { useT } from '@/core';
import type { OnAir, Station } from './radio';

export function RadioButton({ station, now, onPlay, onStop }: { station: Station; now?: OnAir; onPlay: () => void; onStop: () => void }) {
  const t = useT();
  const mine = now?.station.id === station.id;
  const on = mine && (now.status === 'playing' || now.status === 'loading');
  return (
    <button type="button" className="create-play create-play--small" aria-label={t(on ? 'create.radio.stop' : 'create.track.play', { title: station.name })} onClick={on ? onStop : onPlay}>
      {on && now.status === 'loading' ? <LoaderCircle aria-hidden className="create-play__wait" /> : on ? <Square aria-hidden fill="currentColor" /> : <Play aria-hidden fill="currentColor" />}
    </button>
  );
}
