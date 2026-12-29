import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { useT } from '@/core';
import { Button, ButtonLink, Card, Finish, PageHeader } from '@/ui';
import { byId, keep, lastDay, passes, RIGHT, testOf, type Question } from '../data';
import { dayText } from '../parts';
import '../skills.css';

/** A new order every time, so that nobody passes by learning where the right answer stands. */
const mixed = <T,>(xs: T[]): T[] => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const deal = (qs: Question[]) => qs.map((q) => ({ ...q, options: mixed(q.options) }));

export default function TestPage() {
  const t = useT();
  const q = byId(useParams().id);
  const test = q && testOf(q.id);
  const [asked, setAsked] = useState(() => deal(test?.questions ?? []));
  /** -1: reading. */
  const [at, setAt] = useState(-1);
  const [given, setGiven] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number>();
  const [missing, setMissing] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (at >= 0) head.current?.focus(); }, [at]);
  const back = { to: q ? `/skills/${q.id}` : '/skills', label: q?.name ?? t('skills.name') };
  if (!q || !test) return <PageHeader title={t('skills.unknown')} back={back} />;
  const all = asked.length;
  const right = given.map((g, i) => asked[i]!.options[g]!.right);
  const count = right.filter(Boolean).length;
  const next = (e: FormEvent) => {
    e.preventDefault();
    if (chosen === undefined) { setMissing(true); return; }
    const now = [...given, chosen];
    setGiven(now);
    setChosen(undefined);
    setAt(at + 1);
    if (now.length === all && passes(test, now.map((g, i) => asked[i]!.options[g]!.right))) void keep(q, 'test');
  };
  const again = () => { setAsked(deal(test.questions)); setGiven([]); setAt(-1); };
  if (at === all) {
    const passed = passes(test, right);
    const wrong = asked.filter((_, i) => !right[i]);
    return (
      <>
        <PageHeader title={q.name} back={back} />
        <div className="ll-stack skills ll-measure">
          {passed ? (
            <Finish arrived title={t('skills.test.pass', { name: q.name })} actions={<><ButtonLink variant="primary" to="/credits/jobs">{t('skills.test.jobs')}</ButtonLink><ButtonLink to="/skills">{t('skills.test.back')}</ButtonLink></>}>
              <p>{t('skills.test.pass.body', { right: count, all, date: dayText(lastDay(q)!) })}</p>
              <p>{t('skills.passed.body')}</p>
            </Finish>
          ) : (
            <section className="ll-stack-s">
              <h2 ref={head} tabIndex={-1}>{t('skills.test.notyet')}</h2>
              <p>{t('skills.test.notyet.body', { right: count, all, need: RIGHT })}</p>
              <div><Button variant="primary" onClick={again}>{t('skills.test.retry')}</Button></div>
            </section>
          )}
          {wrong.map((x) => <Card key={x.q} title={x.q}><p><strong>{t('skills.test.right', { answer: x.options.find((o) => o.right)!.text })}</strong></p><p>{x.why}</p></Card>)}
        </div>
      </>
    );
  }
  if (at < 0) {
    return (
      <>
        <PageHeader title={q.name} intro={t('skills.tests.body')} back={back} />
        <div className="ll-stack skills ll-measure">
          <Card title={t('skills.test.know')}><ul className="skills-know">{test.know.map((k) => <li key={k}>{k}</li>)}</ul><p className="ll-muted ll-small">{t('skills.test.source', { source: test.source })}</p></Card>
          <div><Button variant="primary" onClick={() => setAt(0)}>{t('skills.test.begin')}</Button></div>
        </div>
      </>
    );
  }
  const x = asked[at]!;
  return (
    <>
      <PageHeader title={q.name} back={back} />
      <form className="ll-stack skills ll-measure" onSubmit={next} noValidate>
        <p>{t('skills.test.of', { n: at + 1, all })}</p>
        <progress max={all} value={at} aria-hidden />
        <h2 ref={head} tabIndex={-1} id="skills-q">{x.q}</h2>
        <div role="radiogroup" aria-labelledby="skills-q" aria-describedby={missing ? 'skills-missing' : undefined} className="skills-options">
          {x.options.map((o, i) => <label key={o.text} className="skills-option"><input type="radio" name="answer" checked={chosen === i} onChange={() => { setChosen(i); setMissing(false); }} /><span>{o.text}</span></label>)}
        </div>
        {missing && <p id="skills-missing" role="alert" className="skills-missing">{t('skills.test.pick')}</p>}
        <div><Button type="submit" variant="primary">{t(at === all - 1 ? 'skills.test.finish' : 'skills.test.next')}</Button></div>
      </form>
    </>
  );
}
