import { Check } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { useT } from '@/core/react';

/** Where the member is in something with a few steps. `current` counts from 0; equal to the length when all is done. */
export function Steps({ label, steps, current }: { label: string; steps: string[]; current: number }) {
  const t = useT();
  return (
    <ol className="ll-steps" aria-label={label}>
      {steps.map((s, i) => (
        <li key={s} data-done={i < current || undefined} aria-current={i === current ? 'step' : undefined}>
          <span className="ll-steps__dot" aria-hidden>{i < current ? <Check size={16} strokeWidth={3} /> : i + 1}</span>
          <span>{s}{i < current && <span className="ll-visually-hidden"> ({t('common.done')})</span>}</span>
        </li>
      ))}
    </ol>
  );
}

/** The end of something real: what is done, what it is good for, and one thing to do next. Never points, never a party. */
export function Finish({ title, children, actions, arrived }: { title: string; children?: ReactNode; actions?: ReactNode; /** It just happened: a screen reader is taken here. */ arrived?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (arrived) heading.current?.focus(); }, [arrived]);
  return (
    <section className="ll-finish">
      <span className="ll-finish__tick" aria-hidden><Check size={34} strokeWidth={3} /></span>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      {children && <div className="ll-stack-s">{children}</div>}
      {actions && <div className="ll-row">{actions}</div>}
    </section>
  );
}
