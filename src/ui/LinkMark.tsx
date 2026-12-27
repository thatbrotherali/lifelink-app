import type { ReactNode } from 'react';
import { RingsMark } from './RingsMark';

/**
 * open: nobody there yet. asked: one side acted and waits for the other. linked: both sides acted. broken: could not be checked.
 * "linked" says that another person's device answered. It does not say who they are, and SOS never uses it.
 */
export type LinkState = 'open' | 'asked' | 'linked' | 'broken';
const APART = { open: 13, asked: 6.5, linked: 0, broken: 13 } as const;

/** LifeLink's own sign: two rings that join only when both people have acted. The words always say the same. */
export function LinkMark({ state, children, size = 56 }: { state: LinkState; children: ReactNode; size?: number }) {
  return (
    <div className="ll-link" data-state={state}>
      <RingsMark size={size} apart={APART[state]} left="var(--link-you)" right="var(--link-other)" />
      <div className="ll-link__words">{children}</div>
    </div>
  );
}
