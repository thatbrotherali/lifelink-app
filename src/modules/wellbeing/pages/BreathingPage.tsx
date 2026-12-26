import { useEffect, useRef, useState } from 'react';
import { formatNumber, useQuiet, useSettings, useT } from '@/core';
import { Button, Card, PageHeader, SegmentedControl, Switch } from '@/ui';
import { MINUTES, momentAt, PACES, softTone, type Pace } from '../breathing';
import { Support } from '../parts/Support';
import '../wellbeing.css';

function useStill(): boolean {
  const chosen = useSettings().motion === 'reduced';
  const [device] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return chosen || device;
}

export default function BreathingPage() {
  const t = useT();
  const quiet = useQuiet();
  const [pace, setPace] = useState<Pace>('slow');
  const [minutes, setMinutes] = useState<number>(1);
  const [tone, setTone] = useState(false);
  const [state, setState] = useState<'ready' | 'running' | 'over'>('ready');
  // Back from the exercise, the keyboard and screen reader go on from where they started it.
  const [been, setBeen] = useState(false);
  return (
    <>
      <PageHeader title={t('wellbeing.breathing')} intro={t('wellbeing.breathing.intro')} back={{ to: '/wellbeing', label: t('wellbeing.name') }} />
      <div className="wellbeing-tool">
        <p className="wellbeing-care">{t('wellbeing.breathing.dizzy')}</p>
        {state === 'running' ? <Exercise pace={pace} minutes={minutes} tone={tone && !quiet} onEnd={(over) => setState(over ? 'over' : 'ready')} /> : (
          <Card>
            <div className="ll-stack">
              <p role="status">{state === 'over' && t('wellbeing.breathing.over')}</p>
              <SegmentedControl label={t('wellbeing.breathing.pace')} value={pace} options={(Object.keys(PACES) as Pace[]).map((p) => ({ value: p, label: t('wellbeing.breathing.of', PACES[p]) }))} onChange={setPace} />
              <SegmentedControl label={t('wellbeing.breathing.length')} value={minutes} options={MINUTES.map((m) => ({ value: m as number, label: t('wellbeing.breathing.minutes', { count: m }) }))} onChange={setMinutes} />
              {quiet ? <p className="ll-muted">{t('wellbeing.breathing.quiet')}</p> : <Switch label={t('wellbeing.breathing.tone')} hint={t('wellbeing.breathing.toneHint')} checked={tone} onChange={setTone} />}
              <Button variant="primary" autoFocus={been} onClick={() => { setBeen(true); setState('running'); }}>{t('wellbeing.breathing.start')}</Button>
            </div>
          </Card>
        )}
        <Support />
      </div>
    </>
  );
}

function Exercise({ pace, minutes, tone, onEnd }: { pace: Pace; minutes: number; tone: boolean; onEnd: (over: boolean) => void }) {
  const t = useT();
  const still = useStill();
  const [began] = useState(() => performance.now());
  const [seconds, setSeconds] = useState(0);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'center' });
    box.current?.querySelector('button')?.focus({ preventScroll: true });
  }, []);
  const now = momentAt(seconds, pace, minutes);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((performance.now() - began) / 1000), 200);
    return () => clearInterval(timer);
  }, [began]);
  const over = !now;
  useEffect(() => { if (over) onEnd(true); }, [over, onEnd]);
  const sound = useRef<ReturnType<typeof softTone>>(undefined);
  useEffect(() => {
    if (!tone) return;
    sound.current = softTone();
    return () => sound.current?.stop();
  }, [tone]);
  const phase = now?.phase;
  useEffect(() => { if (phase && tone) sound.current?.play(phase, PACES[pace][phase]); }, [phase, pace, tone]);
  // The first breath starts from the small ring, so that there is something to grow from.
  const [grown, setGrown] = useState(false);
  useEffect(() => { const frame = requestAnimationFrame(() => setGrown(phase === 'in')); return () => cancelAnimationFrame(frame); }, [phase]);
  if (!now) return null;
  const length = PACES[pace][now.phase];
  return (
    <section ref={box} className="wellbeing-breath" aria-label={t('wellbeing.breathing')}>
      <div className="wellbeing-breath__space" data-still={still || undefined}>
        {!still && <span className="wellbeing-breath__ring" aria-hidden style={{ transform: `scale(${grown ? 1 : 0.55})`, transitionDuration: `${length}s` }} />}
        <div className="wellbeing-breath__words">
          <strong role="status">{t(`wellbeing.breathing.${now.phase}`)}</strong>
          <span aria-hidden>{formatNumber(now.left)}</span>
          {still && <span className="wellbeing-breath__beats" aria-hidden>{Array.from({ length }, (_, i) => <i key={i} data-on={(now.phase === 'in' ? i < length - now.left + 1 : i < now.left) || undefined} />)}</span>}
        </div>
      </div>
      <p className="ll-muted" aria-hidden>{t('wellbeing.breathing.left', { minutes: Math.floor(now.remaining / 60), seconds: String(now.remaining % 60).padStart(2, '0') })}</p>
      <Button full onClick={() => onEnd(false)}>{t('wellbeing.breathing.stop')}</Button>
    </section>
  );
}
