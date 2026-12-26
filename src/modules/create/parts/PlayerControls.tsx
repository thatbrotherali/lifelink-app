import { LoaderCircle, Moon, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDate, useT } from '@/core';
import { Banner, IconButton, Select } from '@/ui';
import { clock, spoken } from '../format';
import { canSetVolume, hasNext, next, place, playing, previous, resume, seek, setSleep, setVolume, sleep, toggle, volume, type Playing } from '../music/player';
import { useValue } from '../observable';

export function PlayButton({ className }: { className?: string }) {
  const t = useT();
  const p = useValue(playing);
  const on = p?.status === 'playing' || p?.status === 'loading';
  return (
    <button type="button" className={`create-play ${className ?? ''}`} aria-label={t(on ? 'create.player.pause' : 'create.player.play')} onClick={p ? toggle : resume}>
      {p?.status === 'loading' ? <LoaderCircle aria-hidden className="create-play__wait" /> : on ? <Pause aria-hidden fill="currentColor" /> : <Play aria-hidden fill="currentColor" />}
    </button>
  );
}

export function PlayerProblem({ p }: { p: Playing }) {
  const t = useT();
  if (!p.problem) return null;
  return <Banner tone="warn" live>{t(`create.player.problem.${p.problem}`)}</Banner>;
}

function SeekBar() {
  const t = useT();
  const { at, of } = useValue(place);
  // While dragging, the handle follows the finger and not the music.
  const [held, setHeld] = useState<number>();
  const shown = held ?? at;
  const letGo = () => {
    if (held !== undefined) seek(held);
    setHeld(undefined);
  };
  return (
    <div className="create-seek">
      <input
        type="range" className="create-range" min={0} max={Math.max(1, Math.floor(of))} step={1} value={Math.floor(shown)}
        aria-label={t('create.player.place')} aria-valuetext={t('create.player.placeOf', { at: spoken(t, shown), of: spoken(t, of) })}
        style={{ '--done': `${of ? (shown / of) * 100 : 0}%` } as React.CSSProperties}
        onPointerDown={() => setHeld(Math.floor(at))}
        onChange={(e) => (held === undefined ? seek(Number(e.target.value)) : setHeld(Number(e.target.value)))}
        onPointerUp={letGo} onPointerCancel={letGo} onBlur={letGo}
      />
      <span aria-hidden>{clock(shown)}</span><span aria-hidden>{clock(of)}</span>
    </div>
  );
}

const MINUTES = [15, 30, 45, 60];

function SleepTimer() {
  const t = useT();
  const s = useValue(sleep);
  return (
    <div className="create-extra">
      <Moon size={20} aria-hidden />
      <Select
        label={t('create.sleep')}
        value={!s ? 'off' : s.is === 'track' ? 'track' : String(s.minutes)}
        onChange={(e) => setSleep(e.target.value === 'off' ? undefined : e.target.value === 'track' ? 'track' : Number(e.target.value))}
        options={[
          { value: 'off', label: t('create.sleep.off') },
          { value: 'track', label: t('create.sleep.track') },
          ...MINUTES.map((n) => ({ value: String(n), label: t('create.sleep.minutes', { count: n }) })),
        ]}
        hint={s?.is === 'at' ? t('create.sleep.until', { time: formatDate(new Date(s.time), { timeStyle: 'short' }) }) : undefined}
      />
    </div>
  );
}

function Volume() {
  const t = useT();
  const v = useValue(volume);
  const [can, setCan] = useState(false);
  useEffect(() => setCan(canSetVolume()), []);
  if (!can) return null;
  const percent = Math.round(v * 100);
  return (
    <div className="create-extra">
      <Volume2 size={20} aria-hidden />
      <div className="ll-field">
        <label className="ll-field__label" htmlFor="create-volume">{t('create.player.volume')}</label>
        <input
          id="create-volume" type="range" className="create-range" min={0} max={100} step={5} value={percent} aria-valuetext={`${percent}%`}
          style={{ '--done': `${percent}%` } as React.CSSProperties} onChange={(e) => setVolume(Number(e.target.value) / 100)}
        />
      </div>
    </div>
  );
}

/** Everything for the track that is chosen now. */
export function PlayerControls({ p }: { p: Playing }) {
  const t = useT();
  return (
    <section aria-label={t('create.player')} className="create-player">
      <PlayerProblem p={p} />
      <SeekBar />
      <div className="create-player__buttons">
        <IconButton icon={SkipBack} label={t('create.player.previous')} onClick={previous} />
        <PlayButton />
        <IconButton icon={SkipForward} label={t('create.player.next')} onClick={next} disabled={!hasNext()} />
      </div>
      <p className="ll-muted ll-small create-player__end">{p.status === 'finished' ? t('create.player.finished') : t(hasNext() ? 'create.player.goesOn' : 'create.player.last')}</p>
      <div className="create-player__extras">
        <SleepTimer />
        <Volume />
      </div>
    </section>
  );
}
