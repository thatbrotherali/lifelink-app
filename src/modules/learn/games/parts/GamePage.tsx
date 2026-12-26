/** One game: choose how to play, play, see the result. */
import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, PageHeader, SegmentedControl, Switch } from '@/ui';
import { dailyRandom, dayOf, puzzleNumber } from '../random';
import { bestOf, dailyOf, finishRun, gamePrefs, runs, savePrefs, type Verdict } from '../results';
import { effects, startSound } from '../sound';
import type { GameId, Mode, Run, Way } from '../types';
import type { PlayProps } from './Play';
import { kindText, scoreText, seconds } from './text';
import '../../learn.css';
import '../games.css';

export interface GameInfo {
  game: GameId;
  modes: Mode[];
  ways: Way[];
  Play: ComponentType<PlayProps>;
  /** How it works, with an example. */
  HowTo: ComponentType<{ way: Way }>;
}

interface Playing { view: 'play'; go: number; mode: Mode; way: Way; sound: boolean; day?: string }
interface Finished { view: 'result'; run: Run; why?: string; verdict?: Verdict | 'failed'; again: Playing }

export function GamePage({ info }: { info: GameInfo }) {
  const t = useT();
  const { game, Play } = info;
  const [state, setState] = useState<{ view: 'setup' } | Playing | Finished>({ view: 'setup' });

  const finish = (from: Playing): PlayProps['onEnd'] => (result, ending, why) => {
    const run: Run = { game, mode: from.mode, way: from.way, at: new Date().toISOString(), day: from.day, ...result };
    if (from.sound) effects.end();
    const next: Finished = { view: 'result', run, why, again: { ...from, go: from.go + 1 } };
    setState(next);
    const show = (verdict: Finished['verdict']) => setState((now) => (now === next ? { ...next, verdict } : now));
    finishRun(run, ending).then(show, () => show('failed'));
  };
  const start = (next: Playing) => setState({ ...next, day: next.mode === 'daily' ? dayOf(new Date()) : undefined });

  return (
    // While playing, the header shrinks so that the answers fit on a small phone. Stop leads back.
    <div className={state.view === 'play' ? 'learn-g-playing' : undefined}>
      <PageHeader
        title={t(`learn.games.${game}`)}
        intro={state.view === 'setup' ? t(`learn.games.${game}.intro`) : undefined}
        back={state.view === 'play' ? undefined : { to: '/learn/games', label: t('learn.games.name') }}
      />
      {state.view === 'setup' && <Setup info={info} onStart={start} />}
      {state.view === 'play' && (
        <Play
          key={state.go}
          mode={state.mode}
          way={state.way}
          sound={state.sound}
          random={() => (state.day ? dailyRandom(game, state.day) : Math.random)}
          onEnd={finish(state)}
        />
      )}
      {state.view === 'result' && (
        <Result {...state} onAgain={() => start(state.again)} onBack={() => setState({ view: 'setup' })} />
      )}
    </div>
  );
}

function Setup({ info, onStart }: { info: GameInfo; onStart: (playing: Playing) => void }) {
  const t = useT();
  const { game, modes, ways, HowTo } = info;
  const { status, entries } = useStore(gamePrefs);
  const all = useStore(runs).entries.map((e) => e.value);
  const prefs = entries[0]?.value;
  const [chosen, setChosen] = useState<{ mode?: Mode; way?: Way; sound?: boolean }>({});
  const [noSound, setNoSound] = useState(false);
  const mode = chosen.mode ?? prefs?.choices?.[game]?.mode ?? 'daily';
  const way = chosen.way ?? prefs?.choices?.[game]?.way ?? 'timed';
  const sound = chosen.sound ?? prefs?.sound ?? false;
  const today = mode === 'daily' ? dailyOf(all, game) : undefined;
  const best = mode === 'practice' ? undefined : bestOf(all.filter((r) => r.game === game && r.mode === mode && r.way === way));

  const start = async () => {
    // Remembering the choice is a convenience: playing does not depend on it.
    savePrefs({ sound, choices: { [game]: { mode, way } } }).catch(() => undefined);
    if ((sound || way === 'sound') && !(await startSound()) && way === 'sound') return setNoSound(true);
    onStart({ view: 'play', go: 0, mode, way, sound });
  };
  if (status === 'loading') return null;
  return (
    <div className="learn-g-setup">
      <Card>
        <div className="ll-stack">
          <Choice hint={t(`learn.games.${game}.mode.${mode}`)}>
            <SegmentedControl label={t('learn.games.mode')} value={mode} onChange={(x) => setChosen({ ...chosen, mode: x })} options={modes.map((value) => ({ value, label: t(`learn.games.mode.${value}`) }))} />
          </Choice>
          <Choice hint={t(`learn.games.${game}.way.${way}`)}>
            <SegmentedControl label={t('learn.games.way')} value={way} onChange={(x) => setChosen({ ...chosen, way: x })} options={ways.map((value) => ({ value, label: t(`learn.games.way.${value}`) }))} />
          </Choice>
          {way !== 'sound' && <Switch label={t('learn.games.sound')} checked={sound} onChange={(x) => setChosen({ ...chosen, sound: x })} />}
          {today && <p>{t('learn.games.today.done', { score: scoreText(t, today) })}</p>}
          {best && !today && <p className="ll-muted">{t('learn.games.best.line', { score: scoreText(t, best) })}</p>}
          {noSound && <Banner tone="warn" live>{t('learn.games.noSound')}</Banner>}
          <Button variant="primary" full icon={way === 'sound' ? Volume2 : undefined} onClick={() => void start()}>
            {mode === 'daily' ? t('learn.games.start.daily', { n: puzzleNumber(dayOf(new Date())) }) : t('learn.games.start')}
          </Button>
        </div>
      </Card>
      <div className="ll-stack learn-g-about">
        <section className="ll-stack-s"><h2>{t('learn.games.how')}</h2><HowTo way={way} /></section>
        <section className="ll-stack-s">
          <h2>{t('learn.games.practises')}</h2>
          <p>{t(`learn.games.${game}.practises`)}</p>
          <p className="ll-muted">{t('learn.games.honest')}</p>
        </section>
      </div>
    </div>
  );
}

function Choice({ hint, children }: { hint: string; children: ReactNode }) {
  return <div className="ll-stack-s">{children}<p className="ll-muted ll-small" aria-live="polite">{hint}</p></div>;
}

function Result({ run, why, verdict, onAgain, onBack }: Finished & { onAgain: () => void; onBack: () => void }) {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const wrong = run.questions - run.correct;
  return (
    <div className="ll-card learn-g-result">
      <div>
        <p className="ll-muted">{kindText(t, run)}</p>
        <h2 ref={heading} tabIndex={-1}>{run.questions ? t('learn.games.result', { score: scoreText(t, run) }) : t('learn.games.result.none')}</h2>
      </div>
      {why && <p>{why}</p>}
      <p className="learn-g-verdict" role="status">{verdict ? t(`learn.games.verdict.${verdict}`) : ''}</p>
      {run.questions > 0 && (
        <dl className="learn-g-figures">
          <div><dt>{t('learn.games.figure.right')}</dt><dd>{run.correct}</dd></div>
          {run.slips && wrong > 0 ? (
            <>
              <div><dt>{t('learn.games.slip.circle')}</dt><dd>{run.slips.circle}</dd></div>
              <div><dt>{t(run.way === 'relaxed' ? 'learn.games.slip.held' : 'learn.games.slip.slow')}</dt><dd>{run.slips.slow}</dd></div>
              {run.way !== 'relaxed' && <div><dt>{t('learn.games.slip.soon')}</dt><dd>{run.slips.soon}</dd></div>}
            </>
          ) : <div><dt>{t('learn.games.figure.wrong')}</dt><dd>{wrong}</dd></div>}
          {run.averageMs !== undefined && <div><dt>{t('learn.games.figure.average')}</dt><dd>{seconds(t, run.averageMs)}</dd></div>}
        </dl>
      )}
      {run.questions > 0 && run.questions <= 30 && <Marks marks={run.marks} />}
      <div className="ll-row">
        <Button variant="primary" onClick={onAgain}>{t('learn.games.again')}</Button>
        <Button onClick={onBack}>{t('learn.games.change')}</Button>
        <ButtonLink variant="quiet" to="/learn/games/results">{t('learn.games.results')}</ButtonLink>
      </div>
    </div>
  );
}

/** Right and wrong in order: a filled square for right, an empty one with a cross for wrong. */
function Marks({ marks }: { marks: boolean[] }) {
  const t = useT();
  const wrong = marks.flatMap((right, i) => (right ? [] : [i + 1]));
  return (
    <div className="learn-g-marks" role="img" aria-label={wrong.length ? t('learn.games.marks.wrong', { list: wrong.join(', ') }) : t('learn.games.marks.allRight')}>
      {marks.map((right, i) => (
        <svg key={i} data-right={right} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3"><path d={right ? 'M4.5 10.5 8.5 14.5 15.5 6' : 'M5.5 5.5 14.5 14.5M14.5 5.5 5.5 14.5'} /></svg>
      ))}
    </div>
  );
}
