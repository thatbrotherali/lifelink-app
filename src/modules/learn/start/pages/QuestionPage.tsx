import { Check, CircleOff, Square, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { useQuiet, useT } from '@/core';
import { Button, EmptyState, PageHeader, useDeviceVoice, useReading, useToast } from '@/ui';
import { useSaving } from '../../parts/hooks';
import { loadQuestions, optionOrder, poolFor } from '../content';
import { nextQuestion, SESSION_LENGTH } from '../engine';
import { FigureView } from '../parts/FigureView';
import { useStart } from '../parts/hooks';
import { useSpokenParts } from '../parts/reading';
import { answer, finishSession, inSession, unfinished, type Answer, type StartState } from '../state';
import type { Question } from '../types';
import '../../learn.css';
import '../start.css';

/** One question at a time. Where the member is follows from the saved answers, so a reload changes nothing. */
export default function QuestionPage() {
  const t = useT();
  const { ready, state } = useStart();
  const [questions, setQuestions] = useState<Question[] | 'failed'>();
  useEffect(() => {
    let current = true;
    loadQuestions().then((q) => current && setQuestions(q), () => current && setQuestions('failed'));
    return () => { current = false; };
  }, []);
  if (ready && !state) return <Navigate to="/learn/start" replace />;
  if (state && !unfinished(state)) return <Navigate to="/learn/start/results" replace />;
  const back = { to: '/learn/start', label: t('learn.place.stop') };
  if (questions === 'failed')
    return (
      <>
        <PageHeader title={t('learn.place.name')} back={back} />
        <EmptyState icon={CircleOff} title={t('learn.place.failed')}><p>{t('learn.place.failedDetail')}</p></EmptyState>
      </>
    );
  if (!state || !questions) return null;
  return <Session key={`${state.seed}-${state.sessions.length}`} state={state} questions={questions} />;
}

interface Position {
  /** An answered question of this session, or undefined for the next new one. */
  at?: number;
  /** Until this answer has been saved, stay where we were. */
  after?: { id: string; choice: number; from?: number };
}

function Session({ state, questions }: { state: StartState; questions: Question[] }) {
  const saving = useSaving();
  const [position, setPosition] = useState<Position>({});
  const pool = useMemo(() => poolFor(questions, state.seed), [questions, state.seed]);
  const mine = inSession(state);
  const next = useMemo(
    () => nextQuestion(pool, state.answers, inSession(state).length, state.goal === 'unsure' ? undefined : state.goal),
    [pool, state],
  );
  const { after } = position;
  const saved = !after || mine.some((a) => a.id === after.id && a.choice === after.choice);
  const at = saved ? position.at : after.from;
  const old = at === undefined ? undefined : mine[at];
  const question = old ? pool.find((q) => q.id === old.id) : next;
  const over = !question;
  useEffect(() => {
    // Also when the app was closed between the last answer and this moment. The page then leads to the results.
    if (over) void saving(finishSession());
  }, [over, saving]);
  if (!question) return null;

  // An answer whose question has gone from the app cannot be shown again.
  const shown = (i: number) => pool.some((q) => q.id === mine[i]!.id);
  const number = at ?? mine.length;
  const before = [...mine.keys()].slice(0, number).reverse().find(shown);
  const later = at === undefined ? undefined : [...mine.keys()].slice(at + 1).find(shown);
  return (
    <Ask
      key={question.id}
      question={question}
      seed={state.seed}
      number={number + 1}
      old={old}
      onBack={before === undefined ? undefined : () => setPosition({ at: before })}
      onAnswer={async (choice, seconds, listened) => {
        if (await saving(answer(question, choice, seconds, listened))) setPosition({ at: later, after: { id: question.id, choice, from: at } });
      }}
    />
  );
}

const UNKNOWN = -1;

function Ask({ question: q, seed, number, old, onBack, onAnswer }: {
  question: Question;
  seed: string;
  number: number;
  old?: Answer;
  onBack?: () => void;
  onAnswer: (choice: number, seconds: number, listened: boolean) => Promise<void>;
}) {
  const t = useT();
  const page = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const listened = useRef(false);
  const [choice, setChoice] = useState(old?.choice);
  const [missing, setMissing] = useState(false);
  const order = useMemo(() => optionOrder(q, seed), [q, seed]);
  useEffect(() => {
    shownAt.current = performance.now();
    window.scrollTo(0, 0);
    page.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (choice === undefined) return setMissing(true);
    const seconds = (performance.now() - shownAt.current) / 1000;
    shownAt.current = performance.now();
    void onAnswer(choice, seconds, listened.current);
  };
  // Short answers stand side by side.
  const short = q.options.every((o) => o.text.length <= 22);
  const options = [...order.map((i) => ({ value: i, text: q.options[i]!.text })), { value: UNKNOWN, text: t('learn.place.unknown') }];
  return (
    <div className="learn-start learn-start-question" ref={page}>
      <PageHeader title={t('learn.place.question.of', { number, total: SESSION_LENGTH })} back={{ to: '/learn/start', label: t('learn.place.stop') }} />
      <div className="learn-steps" aria-hidden>{Array.from({ length: SESSION_LENGTH }, (_, i) => <span key={i} data-done={i < number || undefined} />)}</div>
      <form className="ll-stack" onSubmit={submit}>
        <Listen question={q} options={options.map((o) => o.text)} onListen={() => { listened.current = true; }} />
        {q.passage && <section className="learn-start-passage" lang="en" aria-label={t('learn.place.read')}><p>{q.passage}</p></section>}
        {q.figure && <div lang="en"><FigureView figure={q.figure} /></div>}
        <fieldset className="learn-start-options" data-short={short || undefined} aria-describedby={missing ? 'learn-start-missing' : undefined}>
          <legend lang="en">{q.prompt}</legend>
          {options.map((o) => (
            <label key={o.value} lang={o.value === UNKNOWN ? undefined : 'en'}>
              <input type="radio" name="answer" checked={choice === o.value} onChange={() => setChoice(o.value)} />
              <span>{o.text}</span>
              <Check size={24} strokeWidth={3} aria-hidden />
            </label>
          ))}
        </fieldset>
        <p id="learn-start-missing" role="alert" className="learn-start-error">{missing && choice === undefined && t('learn.place.choose')}</p>
        <div className="learn-start-nav">
          {onBack && <Button onClick={onBack}>{t('learn.place.back')}</Button>}
          <Button type="submit" variant="primary">{t(number === SESSION_LENGTH ? 'learn.place.finish' : 'learn.place.next')}</Button>
        </div>
      </form>
    </div>
  );
}

/** Nothing at all where the device has no voice of its own, and in SOS quiet mode. */
function Listen({ question, options, onListen }: { question: Question; options: string[]; onListen: () => void }) {
  const t = useT();
  const toast = useToast();
  const quiet = useQuiet();
  const voice = useDeviceVoice();
  const parts = useSpokenParts();
  const { reading, read, stop } = useReading(voice);
  if (!voice || quiet) return null;
  const listen = () => {
    if (read(parts(question, options))) onListen();
    else toast(t('common.listenBusy'));
  };
  return (
    <div className="learn-actions learn-actions--quiet">
      <Button variant="quiet" className="ll-listen" icon={reading ? Square : Volume2} onClick={reading ? stop : listen}>{t(reading ? 'common.listenStop' : 'common.listen')}</Button>
    </div>
  );
}
