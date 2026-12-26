import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { useT, type Translate } from '@/core';
import { Button } from '@/ui';
import { answerDecision, beginDecision, decisionRules, decisionRun, nextDecision, QUESTIONS, type Answered, type Question } from '../decision';
import { effects } from '../sound';
import { Picture } from './pictures';
import { Feedback, Figures, Stage, useAnswerSounds, useEnding, useGameKeys, useStageFocus, type PlayProps } from './Play';
import { PressButton } from './PressButton';
import { seconds } from './text';
import { useRound } from './useRound';

const wordOf = (t: Translate, q: Question) => t(`learn.games.word.${q.word}`);
const pictureOf = (t: Translate, q: Question) => t(`learn.games.word.${q.picture}`);
const sentence = (t: Translate, q: Question) =>
  t(q.not ? 'learn.games.decision.sentence.not' : 'learn.games.decision.sentence.is', { picture: pictureOf(t, q), word: wordOf(t, q) });
const explain = (t: Translate, { question }: Answered) =>
  t(question.truth ? 'learn.games.decision.wasTrue' : 'learn.games.decision.wasFalse', { sentence: sentence(t, question) });

export function DecisionPlay({ mode, way, sound, random, onEnd }: PlayProps) {
  const t = useT();
  const relaxed = way === 'relaxed';
  const { state: s, send, resume } = useRound(() => beginDecision(mode, relaxed, random(), performance.now()), decisionRules, { timed: !relaxed });
  const { question, last } = s;
  const done = s.marks.length;
  const total = QUESTIONS[mode];
  const waiting = relaxed && s.phase === 'answered';
  const stage = useStageFocus(waiting || s.phase === 'paused' ? undefined : relaxed ? done : 0);
  const answer = (said: boolean, at: number) => send((x) => answerDecision(x, said, at));

  useAnswerSounds(sound, s.marks);
  useEffect(() => {
    if (sound && s.count) effects.count(s.count);
  }, [sound, s.count]);
  useGameKeys((key, at) => {
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
    answer(key === 'ArrowRight', at);
    return true;
  });
  useEnding(s.phase === 'over', () => onEnd(decisionRun(s), s.ending!, last && !last.right && mode === 'endless' ? explain(t, last) : undefined));

  const asking = s.phase === 'question' || s.phase === 'answered' || s.phase === 'over';
  return (
    <Stage
      label={t('learn.games.decision')}
      stageRef={stage}
      paused={s.phase === 'paused'}
      onResume={resume}
      onStop={() => onEnd(decisionRun(s), 'stopped')}
      figures={
        <Figures
          items={[
            { label: t('learn.games.figure.question'), value: Number.isFinite(total) ? t('learn.games.score.of', { n: Math.min(done + (s.phase === 'answered' ? 0 : 1), total), total }) : done + (s.phase === 'answered' ? 0 : 1) },
            { label: t('learn.games.figure.right'), value: s.correct },
            ...(relaxed ? [] : [{ label: t('learn.games.figure.average'), value: seconds(t, done ? s.reactionMs / done : 0) }]),
            ...(s.limitMs ? [{ label: t('learn.games.figure.limit'), value: seconds(t, s.limitMs) }] : []),
          ]}
        />
      }
    >
      {asking ? (
        <div className="learn-g-sentence">
          <div className="learn-g-tile"><Picture word={question.picture} /></div>
          <p aria-hidden>
            <span className="learn-g-rel" data-not={question.not || undefined}>{t(question.not ? 'learn.games.decision.isNot' : 'learn.games.decision.is')}</span>
            <span className="learn-g-word">{wordOf(t, question)}</span>
          </p>
          <p className="ll-visually-hidden" role="status">{s.phase === 'question' ? sentence(t, question) : ''}</p>
        </div>
      ) : (
        <div className="learn-g-count" role="status">{s.count ?? t('learn.games.ready')}</div>
      )}
      {waiting ? (
        <>
          <Feedback right={last!.right}>{t(last!.right ? 'learn.games.right' : 'learn.games.wrong')} {explain(t, last!)}</Feedback>
          <Button variant="primary" full autoFocus onClick={() => send(nextDecision)}>{t('learn.games.next')}</Button>
        </>
      ) : (
        <>
          {!relaxed && <Feedback right={last?.right} quiet>{last ? t(last.right ? 'learn.games.right' : 'learn.games.wrong') : ''}</Feedback>}
          <div className="learn-g-answers">
            <PressButton disabled={!asking} onPress={(at) => answer(false, at)}><ArrowLeft size={24} aria-hidden />{t('learn.games.decision.false')}</PressButton>
            <PressButton disabled={!asking} onPress={(at) => answer(true, at)}>{t('learn.games.decision.true')}<ArrowRight size={24} aria-hidden /></PressButton>
          </div>
        </>
      )}
    </Stage>
  );
}
