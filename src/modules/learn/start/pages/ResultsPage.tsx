import { BookOpen } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useT } from '@/core';
import { Button, ButtonLink, ListRow, PageHeader } from '@/ui';
import { listCatalogue } from '../../adapters';
import { useLoaded, useSaving } from '../../parts/hooks';
import { pathOf } from '../../paths';
import type { LearningItem } from '../../types';
import { lessonsFor, loadPaths, loadQuestions } from '../content';
import { MAX_SESSIONS, stepBand } from '../engine';
import { DeleteStart } from '../parts/DeleteStart';
import { FigureView } from '../parts/FigureView';
import { useStart } from '../parts/hooks';
import { choose, complete, nextSession, startingPoints, unfinished, type Answer, type StartingPoint, type StartState } from '../state';
import { BANDS, type Learner, type Paths, type Question } from '../types';
import '../../learn.css';
import '../start.css';

export default function ResultsPage() {
  const t = useT();
  const { ready, state } = useStart();
  if (!ready) return null;
  const points = state ? startingPoints(state) : [];
  if (!state || (points.length === 0 && unfinished(state))) return <Navigate to="/learn/start" replace />;
  const finished = state.sessions.filter((s) => s.finishedAt).length;
  const answers = state.answers.filter((a) => a.session <= finished);
  return (
    <>
      <PageHeader title={t('learn.place.yours')} intro={t('learn.place.points.intro')} back={{ to: '/learn', label: t('learn.back') }} />
      <div className="learn-start-results">
        <More state={state} />
        <Points points={points} learner={state.learner} />
        <Noticed answers={answers} />
        <LookBack answers={answers} />
        <div className="learn-actions learn-actions--quiet">
          <ButtonLink variant="quiet" to="/learn/start/how">{t('learn.place.how')}</ButtonLink>
          <DeleteStart />
        </div>
      </div>
    </>
  );
}

function More({ state }: { state: StartState }) {
  const t = useT();
  const navigate = useNavigate();
  const saving = useSaving();
  if (complete(state)) return <p className="ll-measure">{t('learn.place.all')}</p>;
  const session = state.sessions.length;
  const waiting = unfinished(state);
  const go = async () => {
    if (await saving(nextSession())) await navigate('/learn/start/question');
  };
  return (
    <div className="learn-start-more">
      <p>{waiting ? t('learn.place.more.waiting', { session }) : t('learn.place.more')}</p>
      {waiting ? (
        <ButtonLink variant="primary" to="/learn/start/question">{t('learn.place.continue')}</ButtonLink>
      ) : (
        <Button variant="primary" onClick={() => void go()}>{t('learn.place.more.start', { session: session + 1, total: MAX_SESSIONS })}</Button>
      )}
    </div>
  );
}

function Points({ points, learner }: { points: StartingPoint[]; learner: Learner }) {
  const load = useCallback(() => Promise.all([loadPaths(), listCatalogue()]), []);
  const content = useLoaded(load);
  return (
    <div className="learn-start-points">
      {points.map((p) => <Point key={p.subject} point={p} learner={learner} paths={content?.[0]} items={content?.[1]} />)}
    </div>
  );
}

function Point({ point: p, learner, paths, items }: { point: StartingPoint; learner: Learner; paths?: Paths; items?: LearningItem[] }) {
  const t = useT();
  const saving = useSaving();
  const name = t(`learn.place.subject.${p.subject}`);
  const id = `learn-start-${p.subject}`;
  const lessons = paths && items && lessonsFor(paths, items, p.subject, p.use, learner);
  const step = (by: 1 | -1) => {
    const band = stepBand(p.use, by);
    if (band !== p.use) void saving(choose(p.subject, band === p.band ? undefined : band));
  };
  return (
    <section className="learn-start-point" aria-labelledby={id}>
      <h2 id={id}>{name}</h2>
      <div role="status" className="ll-stack-s">
        <p className="learn-start-point__band">{t(`learn.place.band.${p.use}`)}</p>
        <p>{t(`learn.place.band.${p.use}.about`)}</p>
        <p className="ll-muted ll-small">{p.chosen ? t('learn.place.chosen', { band: t(`learn.place.band.${p.band}`) }) : t(`learn.place.sure.${p.sure}`)}</p>
      </div>
      <div className="learn-start-point__step">
        {/* Not `disabled` at the ends: that would take the focus away from somebody using a keyboard. */}
        <Button aria-label={t('learn.place.easierIn', { subject: name })} aria-disabled={p.use === BANDS[0]} onClick={() => step(-1)}>{t('learn.place.easier')}</Button>
        <Button aria-label={t('learn.place.harderIn', { subject: name })} aria-disabled={p.use === BANDS.at(-1)} onClick={() => step(1)}>{t('learn.place.harder')}</Button>
        {p.chosen && <Button variant="quiet" onClick={() => void saving(choose(p.subject, undefined))}>{t('learn.place.useSuggestion')}</Button>}
      </div>
      {lessons && (
        <div className="ll-stack-s">
          <h3>{t('learn.place.lessons')}</h3>
          {lessons.length > 0 ? (
            <ul className="ll-list learn-start-point__lessons">
              {lessons.map((i) => <ListRow key={i.ref} icon={BookOpen} tint="learn-soft" title={i.title} detail={i.provider} to={pathOf(i.ref)} />)}
            </ul>
          ) : (
            <>
              <p>{t(`learn.place.noLessons.${learner}`)}</p>
              <div><ButtonLink to="/learn/find">{t('learn.place.find')}</ButtonLink></div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/** Plain facts about what the member did. Never what they are like. */
function Noticed({ answers }: { answers: Answer[] }) {
  const t = useT();
  const unknown = answers.filter((a) => a.choice < 0).length;
  const changed = answers.filter((a) => a.changed > 0).length;
  const listened = answers.filter((a) => a.listened).length;
  const minutes = Math.max(1, Math.round(answers.reduce((sum, a) => sum + a.seconds, 0) / 60));
  return (
    <section className="ll-stack-s ll-measure" aria-labelledby="learn-start-noticed">
      <h2 id="learn-start-noticed">{t('learn.place.noticed')}</h2>
      <ul className="learn-plain">
        <li>{t('learn.place.noticed.count', { count: answers.length })} {t('learn.place.noticed.time', { count: minutes })}</li>
        {unknown > 0 && <li>{t('learn.place.noticed.unknown', { count: unknown })}</li>}
        {changed > 0 && <li>{t('learn.place.noticed.changed', { count: changed })}</li>}
        {listened > 0 && <li>{t('learn.place.noticed.listened', { count: listened, total: answers.length })}</li>}
      </ul>
      {listened > 0 && (
        <>
          <p>{t('learn.place.noticed.offer')}</p>
          <div><ButtonLink to="/me/settings">{t('learn.place.noticed.settings')}</ButtonLink></div>
        </>
      )}
    </section>
  );
}

function LookBack({ answers }: { answers: Answer[] }) {
  const t = useT();
  const [questions, setQuestions] = useState<Question[]>();
  useEffect(() => {
    let current = true;
    // Without the questions the starting points still stand, so this is left out quietly.
    loadQuestions().then((q) => current && setQuestions(q), () => undefined);
    return () => { current = false; };
  }, []);
  if (!questions) return null;
  return (
    <section className="ll-stack-s ll-measure" aria-labelledby="learn-start-look">
      <h2 id="learn-start-look">{t('learn.place.look')}</h2>
      <p className="ll-muted">{t('learn.place.look.detail')}</p>
      <ol className="learn-start-look">
        {answers.map((a) => <li key={a.id}><Looked answer={a} question={questions.find((q) => q.id === a.id)} /></li>)}
      </ol>
    </section>
  );
}

function Looked({ answer: a, question: q }: { answer: Answer; question?: Question }) {
  const t = useT();
  if (!q) return <p className="ll-muted">{t('learn.place.look.gone')}</p>;
  const right = q.options.find((o) => o.right)!.text;
  const mine = q.options[a.choice]?.text ?? t('learn.place.unknown');
  return (
    <details>
      <summary lang="en">{q.prompt}</summary>
      <div className="ll-stack">
        {q.passage && <div className="learn-start-passage" lang="en"><p>{q.passage}</p></div>}
        {q.figure && <div lang="en"><FigureView figure={q.figure} /></div>}
        <dl>
          {mine === right ? (
            <div><dt>{t('learn.place.look.same')}</dt><dd lang="en">{right}</dd></div>
          ) : (
            <>
              <div><dt>{t('learn.place.look.yours')}</dt><dd lang={a.choice < 0 ? undefined : 'en'}>{mine}</dd></div>
              <div><dt>{t('learn.place.look.right')}</dt><dd lang="en">{right}</dd></div>
            </>
          )}
          <div><dt>{t('learn.place.look.why')}</dt><dd lang="en">{q.why}</dd></div>
        </dl>
      </div>
    </details>
  );
}
