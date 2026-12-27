import { useEffect, useRef, type ReactNode } from 'react';
import { useT } from '@/core';
import { LinkMark, Steps, type LinkState } from '@/ui';

const STEPS = { help: ['chosen', 'told', 'done', 'confirmed'], organise: ['posted', 'down', 'done', 'confirmed'] } as const;

/** Where a work stands, the same for both sides: the steps, the sign for the two people, and what to do now. */
export function Tracker({ side, step, link, words, children }: { side: keyof typeof STEPS; step: number; link?: LinkState; words?: string; children?: ReactNode }) {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  const last = useRef(words);
  useEffect(() => {
    if (last.current === words) return;
    last.current = words;
    // The button that was pressed is gone, so the member would be left at the top of the page.
    if (!document.activeElement || document.activeElement === document.body) heading.current?.focus();
  }, [words]);
  return (
    <div className="ll-stack works-track">
      <Steps label={t(`works.steps.${side}`)} steps={STEPS[side].map((s) => t(`works.steps.${side}.${s}`))} current={step} />
      {link && <LinkMark state={link}><h2 ref={heading} tabIndex={-1}>{words}</h2></LinkMark>}
      {children}
    </div>
  );
}
