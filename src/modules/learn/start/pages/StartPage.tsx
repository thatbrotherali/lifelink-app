import { Atom, BookOpen, Calculator, CircleHelp, Globe, GraduationCap, Smartphone, Sprout } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useT } from '@/core';
import { Button, ButtonLink, Card, Choice, Listen, PageHeader, type IconType } from '@/ui';
import { useSaving } from '../../parts/hooks';
import { MAX_SESSIONS } from '../engine';
import { DeleteStart } from '../parts/DeleteStart';
import { useStart } from '../parts/hooks';
import { begin, inSession, unfinished, type StartState } from '../state';
import { GOALS, LEARNERS, type Goal, type Learner } from '../types';
import '../../learn.css';
import '../start.css';

const goalIcons: Record<Goal, IconType> = { language: BookOpen, maths: Calculator, digital: Smartphone, science: Atom, world: Globe, unsure: CircleHelp };
const learnerIcons: Record<Learner, IconType> = { adult: GraduationCap, young: Sprout };

/** Kept with the page in the browser's history, so Back and a reload lead to the same question. */
type Asking = { ask: 'goal' } | { ask: 'learner'; goal: Goal };
const askingFrom = (state: unknown): Asking | undefined => {
  const s = state as { ask?: string; goal?: Goal } | null;
  if (s?.ask === 'goal') return { ask: 'goal' };
  return s?.ask === 'learner' && s.goal && GOALS.includes(s.goal) ? { ask: 'learner', goal: s.goal } : undefined;
};

export default function StartPage() {
  const { ready, state } = useStart();
  const asking = askingFrom(useLocation().state);
  if (!ready) return null;
  if (state && !unfinished(state)) return <Navigate to="/learn/start/results" replace />;
  return state ? <Waiting state={state} /> : asking ? <About key={asking.ask} asking={asking} /> : <Invitation />;
}

function Waiting({ state }: { state: StartState }) {
  const t = useT();
  return (
    <>
      <PageHeader title={t('learn.place.name')} back={{ to: '/learn', label: t('learn.back') }} />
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
    </>
  );
}

/** One sentence and one button. Everything else about it is on "How this works". */
function Invitation() {
  const t = useT();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title={t('learn.place.name')} back={{ to: '/learn', label: t('learn.back') }} />
      <div className="learn-start ll-stack">
        <p className="learn-start-lead">{t('learn.place.intro')}</p>
        <Button full variant="primary" onClick={() => void navigate('/learn/start', { state: { ask: 'goal' } })}>{t('learn.place.begin')}</Button>
        <p className="ll-muted">{t('learn.place.private')}</p>
        <div className="learn-actions learn-actions--quiet"><Listen /><ButtonLink variant="quiet" to="/learn/start/how">{t('learn.place.how')}</ButtonLink></div>
      </div>
    </>
  );
}

/** Two questions about the member, one on each screen. A tap answers and goes on. */
function About({ asking }: { asking: Asking }) {
  const t = useT();
  const navigate = useNavigate();
  const saving = useSaving();
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    page.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, []);
  const start = async (learner: Learner, goal: Goal) => {
    // In the place of this question, so that Back from the test does not ask it again.
    if (await saving(begin(learner, goal))) await navigate('/learn/start/question', { replace: true });
  };
  return (
    <div className="learn-start" ref={page}>
      <PageHeader title={t(`learn.place.${asking.ask}`)} back={{ to: '/learn', label: t('learn.place.stop') }} />
      <div className="ll-stack">
        <ul className="ll-choices" data-large>
          {asking.ask === 'goal'
            ? GOALS.map((g) => <Choice key={g} icon={goalIcons[g]} tint="learn-soft" title={t(`learn.place.goal.${g}`)} onClick={() => void navigate('/learn/start', { state: { ask: 'learner', goal: g } })} />)
            : LEARNERS.map((l) => <Choice key={l} icon={learnerIcons[l]} tint="learn-soft" title={t(`learn.place.learner.${l}`)} onClick={() => void start(l, asking.goal)} />)}
        </ul>
        <div className="learn-actions learn-actions--quiet">
          <Button variant="quiet" onClick={() => void navigate(-1)}>{t('learn.place.back')}</Button>
          <Listen />
        </div>
      </div>
    </div>
  );
}
