import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useT } from '@/core';
import { Button, ButtonLink, Card, PageHeader } from '@/ui';
import { useSaving } from '../../parts/hooks';
import { MAX_SESSIONS } from '../engine';
import { DeleteStart } from '../parts/DeleteStart';
import { useStart } from '../parts/hooks';
import { begin, inSession, unfinished, type StartState } from '../state';
import { GOALS, LEARNERS, type Goal, type Learner } from '../types';
import '../../learn.css';
import '../start.css';

export default function StartPage() {
  const t = useT();
  const { ready, state } = useStart();
  if (ready && state && !unfinished(state)) return <Navigate to="/learn/start/results" replace />;
  return (
    <>
      <PageHeader title={t('learn.place.name')} intro={t('learn.place.intro')} back={{ to: '/learn', label: t('learn.back') }} />
      {ready && (state ? <Waiting state={state} /> : <Invitation />)}
    </>
  );
}

function Waiting({ state }: { state: StartState }) {
  const t = useT();
  return (
    <div className="ll-stack ll-measure">
      <Card title={t('learn.place.waiting', { number: inSession(state).length + 1 })}>
        <div className="ll-stack">
          <p>{t('learn.place.waitingDetail', { session: state.sessions.length, total: MAX_SESSIONS })}</p>
          <div><ButtonLink variant="primary" to="/learn/start/question">{t('learn.place.continue')}</ButtonLink></div>
        </div>
      </Card>
      <div className="learn-actions learn-actions--quiet">
        {state.sessions.length > 1 && <ButtonLink variant="quiet" to="/learn/start/results">{t('learn.place.seePoints')}</ButtonLink>}
        <ButtonLink variant="quiet" to="/learn/start/how">{t('learn.place.how')}</ButtonLink>
        <DeleteStart />
      </div>
    </div>
  );
}

function Invitation() {
  const t = useT();
  const navigate = useNavigate();
  const saving = useSaving();
  const [goal, setGoal] = useState<Goal>();
  const [learner, setLearner] = useState<Learner>();
  const [missing, setMissing] = useState(false);
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (!goal || !learner) return setMissing(true);
    if (await saving(begin(learner, goal))) await navigate('/learn/start/question');
  };
  return (
    <div className="learn-start ll-stack">
      <ul className="learn-plain">
        {([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`learn.place.facts.${n}`)}</li>)}
      </ul>
      <div className="learn-actions learn-actions--quiet"><ButtonLink variant="quiet" to="/learn/start/how">{t('learn.place.how')}</ButtonLink></div>
      <form className="learn-start-form" onSubmit={(e) => void go(e)}>
        <h2>{t('learn.place.first')}</h2>
        <fieldset className="learn-start-options">
          <legend>{t('learn.place.goal')}</legend>
          {GOALS.map((g) => (
            <label key={g}><input type="radio" name="goal" checked={goal === g} onChange={() => setGoal(g)} /><span>{t(`learn.place.goal.${g}`)}</span></label>
          ))}
        </fieldset>
        <fieldset className="learn-start-options">
          <legend>{t('learn.place.learner')}</legend>
          {LEARNERS.map((l) => (
            <label key={l}><input type="radio" name="learner" checked={learner === l} onChange={() => setLearner(l)} /><span>{t(`learn.place.learner.${l}`)}</span></label>
          ))}
        </fieldset>
        <p role="alert" className="learn-start-error">{missing && !(goal && learner) && t('learn.place.missing')}</p>
        <div className="learn-start-nav"><Button type="submit" variant="primary">{t('learn.place.begin')}</Button></div>
      </form>
    </div>
  );
}
