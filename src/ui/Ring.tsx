import { ViewTransition, type CSSProperties, type ReactNode } from 'react';
import './ring.css';

export interface RingSeat { id: string; /** The colour of the link that leaves this seat, clockwise: a name from tokens.css. */ colour: string; node?: ReactNode }
/** In the ring's own units: a square of 320. */
const SIZE = 320;
const CENTRE = 160;
const RADIUS = 118;

/** Seats around a centre, linked in a ring. The order in the page is clockwise from the top. An empty seat is dashed. */
export function Ring({ seats, children, label }: { seats: RingSeat[]; children: ReactNode; label?: string }) {
  const at = (i: number) => {
    const angle = ((i * 360) / seats.length - 90) * (Math.PI / 180);
    return { x: CENTRE + RADIUS * Math.cos(angle), y: CENTRE + RADIUS * Math.sin(angle) };
  };
  return (
    <div className="ll-orbit">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
        {seats.map((s, i) => {
          const [a, b] = [at(i), at(i + 1)];
          const open = !s.node || !seats[(i + 1) % seats.length]!.node;
          return <path key={s.id} d={`M${a.x} ${a.y}A${RADIUS} ${RADIUS} 0 0 1 ${b.x} ${b.y}`} data-open={open || undefined} style={{ stroke: `var(--${s.colour})` }} />;
        })}
      </svg>
      <div className="ll-orbit__centre">{children}</div>
      <ul aria-label={label}>
        {seats.map((s, i) => (
          <li key={s.id} style={{ '--x': `${(at(i).x / SIZE) * 100}%`, '--y': `${(at(i).y / SIZE) * 100}%` } as CSSProperties}>
            {s.node ?? <span className="ll-orbit__empty" aria-hidden />}
          </li>
        ))}
      </ul>
    </div>
  );
}
/** What stands in a seat: a round face or sign with a name under it. */
export function SeatFace({ children, name, badge, group, style, travel }: {
  children?: ReactNode; name: string; badge?: ReactNode; group?: boolean; style?: CSSProperties;
  /** The face moves to the element with the same name on the next page. Unique on the page: letters, digits, - and _. */ travel?: string;
}) {
  const face = <span className="ll-seat__face" data-group={group || undefined} aria-hidden style={style}>{children}</span>;
  return (
    <>
      {travel ? <ViewTransition name={travel} share="travel" default="none">{face}</ViewTransition> : face}
      {badge && <span className="ll-seat__badge">{badge}</span>}
      <span className="ll-seat__name">{name}</span>
    </>
  );
}
