import { Check, X } from 'lucide-react';
import { useT, type Translate } from '@/core';
import { Button, cx } from '@/ui';
import { answerMemory, beginMemory, continueMemory, isShape, memoryRules, memoryRun, ROUNDS, type Item, type MemoryState, type Shape } from '../memory';
import { Feedback, Figures, Stage, useAnswerSounds, useEnding, useStageFocus, type PlayProps } from './Play';
import { useRound } from './useRound';

const SHAPE_PATHS: Record<Shape, string> = {
  circle: 'M20 5a15 15 0 1 0 0 30a15 15 0 1 0 0-30z',
  triangle: 'M20 4 37 34H3z',
  square: 'M6 6h28v28H6z',
  diamond: 'M20 3 37 20 20 37 3 20z',
  star: 'M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z',
  cross: 'M15 4h10v11h11v10H25v11H15V25H4V15h11z',
  hexagon: 'M11 4h18l9 16-9 16H11L2 20z',
  heart: 'M20 35S4 25 4 14a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z',
};
const nameOf = (t: Translate, item: Item) => (isShape(item) ? t(`learn.games.shape.${item}`) : item);

export function ItemTile({ item }: { item: Item }) {
  const t = useT();
  return isShape(item) ? (
    <svg viewBox="0 0 40 40" fill="currentColor" role="img" aria-label={nameOf(t, item)}><path d={SHAPE_PATHS[item]} /></svg>
  ) : <>{item}</>;
}

export function MemoryPlay({ mode, way, sound, random, onEnd }: PlayProps) {
  const t = useT();
  const relaxed = way === 'relaxed';
  const { state: s, send, resume } = useRound(() => beginMemory(mode as MemoryState['mode'], relaxed, random()), memoryRules, { timed: !relaxed });
  const { round } = s;
  const answered = s.phase === 'answered' || s.phase === 'over';
  const right = answered ? s.said === round.answer : undefined;
  // Every new set and every question moves the focus here, and the text below says what is shown.
  const stage = useStageFocus(s.phase === 'answered' || s.phase === 'paused' ? undefined : `${s.phase === 'ask'}${s.marks.length}`);
  const list = (items: Item[]) => new Intl.ListFormat(document.documentElement.lang || 'en').format(items.map((x) => nameOf(t, x)));

  useAnswerSounds(sound, s.marks);
  useEnding(s.phase === 'over', () => onEnd(memoryRun(s), s.ending!));

  const title =
    s.phase === 'study' ? t('learn.games.memory.study', { count: round.set.length })
    : s.phase === 'gap' ? t('learn.games.memory.gap')
    : t(round.missing ? 'learn.games.memory.missing' : 'learn.games.memory.new');
  const spoken =
    s.phase === 'study' ? `${title} ${list(round.set)}`
    : s.phase === 'ask' ? (round.missing ? t('learn.games.memory.missing.spoken', { rest: list(round.rest), options: list(round.options) }) : t('learn.games.memory.new.spoken', { options: list(round.options) }))
    : '';
  return (
    <Stage
      label={t('learn.games.memory')}
      stageRef={stage}
      paused={s.phase === 'paused'}
      onResume={resume}
      onStop={() => onEnd(memoryRun(s), 'stopped')}
      figures={
        <Figures
          items={[
            { label: t('learn.games.figure.level'), value: mode === 'daily' ? t('learn.games.score.of', { n: s.level, total: ROUNDS.daily }) : s.level },
            { label: t('learn.games.figure.right'), value: s.correct },
            { label: t('learn.games.figure.wrong'), value: s.marks.length - s.correct },
            ...(s.lives === undefined ? [] : [{ label: t('learn.games.figure.lives'), value: s.lives }]),
          ]}
        />
      }
    >
      <div className="learn-g-memory">
        <h2>{title}</h2>
        <p className="ll-visually-hidden" role="status">{spoken}</p>
        {s.phase === 'study' && <Tiles items={round.set} />}
        {s.phase !== 'study' && s.phase !== 'gap' && (
          <>
            {round.missing && (
              <div className="learn-g-rest">
                <h3>{t('learn.games.memory.still')}</h3>
                <Tiles items={round.rest} />
              </div>
            )}
            {round.missing && <h3>{t('learn.games.memory.pick')}</h3>}
            <ul className="learn-g-tiles">
              {round.options.map((item) => {
                const isAnswer = answered && item === round.answer;
                const isWrong = answered && item === s.said && !isAnswer;
                return (
                  <li key={item}>
                    <button
                      type="button"
                      className={cx('learn-g-item', 'learn-g-item--choice', isAnswer && 'is-answer', isWrong && 'is-wrong')}
                      aria-disabled={answered || undefined}
                      onClick={(e) => { const at = e.timeStamp; send((x) => answerMemory(x, item, at)); }}
                    >
                      <ItemTile item={item} />
                      {isAnswer && <Check className="learn-g-item__mark" size={18} strokeWidth={3.5} aria-hidden />}
                      {isWrong && <X className="learn-g-item__mark" size={18} strokeWidth={3.5} aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
      <Feedback right={right}>{right === undefined ? '' : right ? t('learn.games.right') : t('learn.games.memory.itWas', { item: nameOf(t, round.answer) })}</Feedback>
      {relaxed && s.phase === 'study' && <Button variant="primary" full onClick={() => send(continueMemory)}>{t('learn.games.memory.ready')}</Button>}
      {relaxed && s.phase === 'answered' && <Button variant="primary" full autoFocus onClick={() => send(continueMemory)}>{t('learn.games.next')}</Button>}
    </Stage>
  );
}

function Tiles({ items }: { items: Item[] }) {
  return <ul className="learn-g-tiles">{items.map((item) => <li key={item} className="learn-g-item"><ItemTile item={item} /></li>)}</ul>;
}
