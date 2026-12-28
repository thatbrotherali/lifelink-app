import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { memberPlace, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Checkbox, PageHeader, TextField } from '@/ui';
import { RecordGate } from '../../parts/RecordGate';
import { dayKey } from '../../store';
import { AGES, DAYS, EMPTY, factsFor, PARTS, SITUATION, stand, WHO, type DayFact, type Part, type Stand } from '../dues';
import '../../record.css';

const QUESTIONS = ['who', 'safe', ...PARTS, 'age', 'has', 'days'] as const;
type Question = (typeof QUESTIONS)[number];

/** One question at a time, each answer saved at once, each may be skipped. One of them alone, when a part is changed. */
export default function TellPage() {
  const t = useT();
  const { part } = useParams();
  const one = QUESTIONS.find((q) => q === part);
  if (part && !one) return <PageHeader title={t('record.notHere')} back={{ to: '/record/stand', label: t('record.stand') }} />;
  return <><PageHeader title={t(one ? 'record.tell.change' : 'record.stand.tell')} back={{ to: '/record/stand', label: t('record.stand') }} /><RecordGate><Load one={one} /></RecordGate></>;
}
function Load({ one }: { one?: Question }) {
  const { status, entries } = useStore(stand);
  if (status === 'loading') return null;
  return <Ask list={one ? [one] : QUESTIONS} old={entries.find((e) => e.key === 'me')?.value ?? EMPTY} />;
}

function Ask({ list, old }: { list: readonly Question[]; old: Stand }) {
  const t = useT();
  const navigate = useNavigate();
  const [me, setMe] = useState(old);
  const [at, setAt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [unsafe, setUnsafe] = useState(false);
  const country = useStore(memberPlace).entries.find((e) => e.key === 'now')?.value.country;
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const busy = useRef(false);
  const latest = useRef(old);
  useEffect(() => { if (moved.current) heading.current?.focus(); moved.current = true; }, [at, unsafe]);
  const q = list[at]!;
  const on = () => (at + 1 < list.length ? setAt(at + 1) : navigate('/record/stand', { replace: list.length > 1 }));
  /** Also when nothing was answered: having looked is enough to see the page. */
  const save = async (change: Partial<Stand>, then = true) => {
    if (then && busy.current) return;
    if (then) busy.current = true;
    // Two ticks in a row must both count, so each builds on the latest and not on what was last drawn.
    const next = { ...latest.current, ...change, at: new Date().toISOString() };
    latest.current = next;
    setMe(next);
    try {
      await stand.put('me', next);
      setFailed(false);
      if (then) await on();
    } catch { setFailed(true); }
    if (then) busy.current = false;
  };
  const without = (): Partial<Stand> => {
    if (q === 'who' || q === 'age') return { [q]: undefined };
    if (q === 'has' || q === 'days' || q === 'safe') return {};
    const { [q]: _gone, ...parts } = me.parts;
    return { parts };
  };
  const several = q === 'has' || q === 'days';
  const choices: readonly string[] = q === 'who' ? WHO : q === 'age' ? AGES : q === 'safe' ? ['no', 'yes'] : several ? [] : SITUATION[q];
  const chosen = q === 'who' ? me.who : q === 'age' ? me.age : several || q === 'safe' ? undefined : me.parts[q];
  const pick = (x: string) => {
    if (q === 'safe') { if (x === 'no') setUnsafe(true); else void save({}); }
    else if (q === 'who' || q === 'age') void save({ [q]: x });
    else void save({ parts: { ...me.parts, [q as Part]: x } });
  };
  if (unsafe)
    return (
      <div className="ll-stack ll-measure">
        <h2 ref={heading} tabIndex={-1} className="record-question">{t('record.unsafe')}</h2>
        <p>{t('record.unsafe.body')}</p>
        <div className="ll-row"><ButtonLink variant="primary" to="/services/events/support">{t('record.unsafe.help')}</ButtonLink><Button onClick={() => { setUnsafe(false); void save({}); }}>{t('record.unsafe.on')}</Button></div>
      </div>
    );
  return (
    <div className="ll-stack ll-measure">
      {list.length > 1 && <p className="ll-muted">{t('record.check.of', { count: at + 1, of: list.length })}</p>}
      <div className="ll-stack-s">
        <h2 ref={heading} tabIndex={-1} className="record-question stand-question" id="record-question">{t(`record.tell.${q}`)}</h2>
        {(q === 'who' || q === 'safe' || several) && <p>{t(`record.tell.${q}.why`)}</p>}
      </div>
      {q === 'has' ? <div role="group" aria-labelledby="record-question">{factsFor(country).map((f) => <Checkbox key={f} label={t(`record.has.${f}`)} checked={me.has.includes(f)} onChange={(yes) => void save({ has: yes ? [...latest.current.has, f] : latest.current.has.filter((x) => x !== f) }, false)} />)}</div>
        : q === 'days' ? <div role="group" aria-labelledby="record-question" className="ll-stack-s">{DAYS.map((d: DayFact) => <TextField key={d} type="date" optional max={dayKey()} label={t(`record.days.${d}`)} value={me.days[d] ?? ''} onChange={(e) => void save({ days: { ...latest.current.days, [d]: e.target.value || undefined } }, false)} />)}</div>
          : (
            <div role="group" aria-labelledby="record-question" className="record-replies">
              {choices.map((x) => <button key={x} type="button" className="ll-choice" aria-pressed={chosen === x} onClick={() => pick(x)}>{t(q === 'who' ? `record.who.${x}` : q === 'age' ? `record.age.${x}` : q === 'safe' ? `record.safe.${x}` : `record.part.${q}.${x}`)}</button>)}
            </div>
          )}
      {failed && <Banner tone="danger" live>{t('record.failed')}</Banner>}
      <div className="ll-row">
        {at > 0 && <Button variant="quiet" icon={ChevronLeft} onClick={() => setAt(at - 1)}>{t('record.check.back')}</Button>}
        {several ? <Button variant="primary" onClick={() => void save({})}>{t(at + 1 === list.length ? 'record.tell.see' : 'record.tell.on')}</Button>
          : <Button variant="quiet" onClick={() => void save(without())}>{t(q === 'who' || q === 'safe' ? 'record.tell.rather' : 'record.reply.skip')}</Button>}
      </div>
      <p className="ll-muted">{t(q === 'safe' ? 'record.tell.safe.private' : 'record.check.private')}</p>
    </div>
  );
}
