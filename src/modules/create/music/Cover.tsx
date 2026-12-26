import { coverColours, isUpright, SIZE, stripes } from './coverShape';
import type { Album, Track } from './catalogue';

/** Decorative: the album is always named next to it. `track` picks out one stripe. */
export function Cover({ album, track, className }: { album: Album; track?: Track; className?: string }) {
  const colours = coverColours(album);
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className={className ? `create-cover ${className}` : 'create-cover'}>
      <rect width={SIZE} height={SIZE} fill={`var(${colours.ground})`} />
      {stripes(album).map((s, i) =>
        s.track ? (
          <rect
            key={i} x={s.x} y={s.y} width={s.width} height={s.height} rx={isUpright(album) ? s.width / 2 : s.height / 2}
            fill={`var(${s.track === track?.id ? colours.chosen : colours.stripe})`}
          />
        ) : null,
      )}
    </svg>
  );
}
