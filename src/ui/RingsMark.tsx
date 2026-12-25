import { useId, type CSSProperties } from 'react';

/**
 * The LifeLink mark: two rings, each passing over the other once. Colours come from `left` and
 * `right`; it is decorative unless `label` is given.
 */
export function RingsMark({
  size = 32,
  left = 'var(--ink)',
  right = 'var(--accent)',
  strokeWidth = 9,
  apart,
  label,
  className,
  style,
}: {
  /** Width in px. Height is 0.62 of it. */
  size?: number | string;
  left?: string;
  right?: string;
  strokeWidth?: number;
  /** How far each ring sits from its linked position, in viewBox units. Changes are animated. */
  apart?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const id = useId();
  const animated = apart !== undefined;
  const shift = (x: number): CSSProperties =>
    animated ? { transform: `translateX(${x}px)`, transition: 'transform 500ms ease-in-out' } : {};
  const a = { cx: 34.5, cy: 31, r: 22, style: shift(-(apart ?? 0)) };
  const b = { cx: 65.5, cy: 31, r: 22, style: shift(apart ?? 0) };
  const wide = strokeWidth + 6;
  const box = { maskUnits: 'userSpaceOnUse' as const, x: -40, y: 0, width: 180, height: 62 };
  return (
    <svg
      viewBox="4 3 92 56"
      width={size}
      className={className}
      style={style}
      fill="none"
      strokeWidth={strokeWidth}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <clipPath id={`${id}t`}><rect x="-40" width="180" height="31" /></clipPath>
      <clipPath id={`${id}l`}><rect x="-40" y="31" width="180" height="31" /></clipPath>
      <mask id={`${id}a`} {...box}>
        <rect x="-40" width="180" height="62" fill="#fff" />
        <g clipPath={`url(#${id}l)`}><circle {...b} stroke="#000" strokeWidth={wide} /></g>
      </mask>
      <mask id={`${id}b`} {...box}>
        <rect x="-40" width="180" height="62" fill="#fff" />
        <g clipPath={`url(#${id}t)`}><circle {...a} stroke="#000" strokeWidth={wide} /></g>
      </mask>
      <g mask={`url(#${id}a)`}><circle {...a} style={{ ...a.style, stroke: left }} /></g>
      <g mask={`url(#${id}b)`}><circle {...b} style={{ ...b.style, stroke: right }} /></g>
    </svg>
  );
}
