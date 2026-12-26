import { Ear } from 'lucide-react';
import { useCallback } from 'react';
import { useT } from '@/core';
import { beginFocus, chancesLeft, focusRules, focusRun, holdFocus, pressFocus, SIGNS, type FocusState } from '../focus';
import { playSign } from '../sound';
import { Feedback, Figures, Stage, useAnswerSounds, useEnding, useGameKeys, useStageFocus, type PlayProps } from './Play';
import { PressButton } from './PressButton';
import { seconds } from './text';
import { useRound } from './useRound';

export function Sign({ circled }: { circled: boolean }) {
  return (
    <svg className="learn-g-sign" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden>
      <path d="M60 34V86M34 60H86" strokeWidth="12" />
      {circled && <circle cx="60" cy="60" r="52" strokeWidth="8" />}
    </svg>
  );
}

export function FocusPlay({ mode, way, sound, random, onEnd }: PlayProps) {
  const t = useT();
  const relaxed = way === 'relaxed';
  const heard = way === 'sound';
  const present = useCallback((s: FocusState) => playSign(s.sign.circled), []);
  const { state: s, send, resume } = useRound(
    () => beginFocus(mode as FocusState['mode'], relaxed, random(), performance.now()),
    focusRules,
    { timed: !relaxed, present: heard ? present : undefined },
  );
  const stage = useStageFocus(s.phase === 'paused' ? undefined : 0);
  const press = (at: number) => send((x) => pressFocus(x, at));
  const total = SIGNS[mode as FocusState['mode']];
  const chances = chancesLeft(s);

  useAnswerSounds(sound && !heard, s.marks);
  useGameKeys((key, at) => {
    if (key !== ' ' && key !== 'Enter') return false;
    // Relaxed has two buttons, so Space and Enter belong to whichever is chosen.
    if (relaxed) return false;
    press(at);
    return true;
  });
  useEnding(s.phase === 'over', () => onEnd(focusRun(s), s.ending!));

  const result = s.last && t(`learn.games.focus.${s.last}`);
  return (
    <Stage
      label={t('learn.games.focus')}
      stageRef={stage}
      paused={s.phase === 'paused'}
      onResume={resume}
      onStop={() => onEnd(focusRun(s), 'stopped')}
      figures={
        <Figures
          items={[
            { label: t('learn.games.figure.sign'), value: Number.isFinite(total) ? t('learn.games.score.of', { n: Math.min(s.marks.length + 1, total), total }) : s.marks.length + 1 },
            { label: t('learn.games.figure.mistakes'), value: s.marks.filter((x) => !x).length },
            ...(relaxed ? [] : [{ label: t('learn.games.figure.average'), value: seconds(t, s.hits ? s.reactionMs / s.hits : 0) }]),
            ...(chances === undefined ? [] : [{ label: t('learn.games.figure.chances'), value: chances }]),
            ...(mode === 'endless' && !relaxed ? [{ label: t('learn.games.figure.limit'), value: seconds(t, s.windowMs) }] : []),
          ]}
        />
      }
    >
      <div className="learn-g-watch">
        {heard ? <span className="learn-g-listen"><Ear size={48} aria-hidden />{t('learn.games.focus.listen')}</span>
          : s.phase === 'sign' ? <Sign circled={s.sign.circled} />
          : <span className="learn-g-dot" />}
      </div>
      {relaxed && (
        <p className="ll-visually-hidden" role="status">
          {s.phase === 'sign' ? t(s.sign.circled ? 'learn.games.focus.spoken.circled' : 'learn.games.focus.spoken.plus', { n: s.marks.length + 1 }) : result}
        </p>
      )}
      {/* With sound signs, spoken words would cover the next sound. */}
      <Feedback right={s.last && s.marks.at(-1)} quiet={heard || relaxed}>{result}</Feedback>
      {relaxed ? (
        <div className="learn-g-answers">
          <PressButton disabled={s.phase !== 'sign'} onPress={(at) => send((x) => holdFocus(x, at))}>{t('learn.games.focus.holdBack')}</PressButton>
          <PressButton disabled={s.phase !== 'sign'} onPress={press}>{t('learn.games.focus.press')}</PressButton>
        </div>
      ) : <PressButton className="learn-g-press--big" onPress={press}>{t('learn.games.focus.press')}</PressButton>}
    </Stage>
  );
}
