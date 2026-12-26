/** What the three games share while they are being played. */
import { Check, X } from 'lucide-react';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { useT } from '@/core';
import { Button } from '@/ui';
import type { Random } from '../random';
import { effects } from '../sound';
import type { Ending, Mode, Run, Way } from '../types';

export interface PlayProps {
  mode: Mode;
  way: Way;
  /** Sound effects are on. */
  sound: boolean;
  random: () => Random;
  /** `why` explains how it ended, when that is worth knowing. */
  onEnd: (result: Pick<Run, 'questions' | 'correct' | 'marks'> & Partial<Run>, ending: Ending, why?: string) => void;
}

/** The figures above a game, such as "Question 3 of 10". */
export function Figures({ items }: { items: { label: string; value: string | number }[] }) {
  return (
    <dl className="learn-g-figures">
      {items.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}
    </dl>
  );
}

/** Whether the last answer was right, by sign and word. It stays put and never flashes. */
export function Feedback({ right, children, quiet }: { right?: boolean; children?: ReactNode; /** Not read out. */ quiet?: boolean }) {
  return (
    <p className="learn-g-feedback" data-right={right} role={quiet ? undefined : 'status'}>
      {right !== undefined && (right ? <Check size={22} strokeWidth={3} aria-hidden /> : <X size={22} strokeWidth={3} aria-hidden />)}
      <span>{children}</span>
    </p>
  );
}

export function Stage({
  label,
  figures,
  paused,
  onResume,
  onStop,
  stageRef,
  children,
}: {
  label: string;
  figures: ReactNode;
  paused: boolean;
  onResume: () => void;
  onStop: () => void;
  stageRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="ll-card learn-g-stage" role="group" aria-label={label} tabIndex={-1} ref={stageRef}>
      <div className="learn-g-stage__top">
        {figures}
        <Button onClick={onStop}>{t('learn.games.stop')}</Button>
      </div>
      {paused ? (
        <div className="learn-g-paused">
          <h2>{t('learn.games.paused')}</h2>
          <p>{t('learn.games.paused.body')}</p>
          <Button variant="primary" autoFocus onClick={onResume}>{t('learn.games.resume')}</Button>
        </div>
      ) : children}
    </div>
  );
}

/** Puts keyboard and screen reader focus on the game when it starts and whenever `step` changes, unless it is undefined. */
export function useStageFocus(step: string | number | undefined): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step !== undefined) ref.current?.focus();
  }, [step]);
  return ref;
}

export function useAnswerSounds(on: boolean, marks: boolean[]): void {
  const heard = useRef(0);
  useEffect(() => {
    if (on && marks.length > heard.current) (marks.at(-1) ? effects.right : effects.wrong)();
    heard.current = marks.length;
  }, [on, marks]);
}

/** Keys that work anywhere on the page while a game runs, except where the key already does something. */
export function useGameKeys(handle: (key: string, at: number) => boolean): void {
  const latest = useRef(handle);
  useEffect(() => {
    latest.current = handle;
  });
  useEffect(() => {
    const own = (e: KeyboardEvent) => {
      const on = e.target instanceof Element ? e.target.closest('a, button, input, select, textarea, dialog') : null;
      return on !== null && !on.classList.contains('learn-g-press') && (e.key === ' ' || e.key === 'Enter' || on.matches('input, select, textarea, dialog'));
    };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || own(e)) return;
      if (e.repeat ? e.key === ' ' : latest.current(e.key, e.timeStamp)) e.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);
}

/** Reports the end once, however often the page renders. */
export function useEnding(over: boolean, report: () => void): void {
  const done = useRef(false);
  useEffect(() => {
    if (!over || done.current) return;
    done.current = true;
    report();
  });
}
