import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { isCurrent, useT } from '@/core';
import { Button, ButtonLink, Finish, SegmentedControl, Select, Steps } from '@/ui';
import { DAY, decide, due, worth, type Command, type Rule } from '../engine/rules';
import { amount, Header, PaperLink, Refused } from '../parts';
import { act, usePractice } from '../practice';
import { bodyNote, missingFor, openJobs, useReady } from '../ready';
import { actor, areas, bookFor, confirmersFor, jobById, ME, START_DAY, shiftTimes } from '../town';

const PARTS = ['book', 'work', 'first', 'second', 'night'] as const;

export default function ShiftPage() {
  const t = useT();
  const [query] = useSearchParams();
  const { world } = usePractice();
  const now = useReady();
  const open = now ? openJobs(now) : [];
  const all = Object.values(world.state.shifts).filter((s) => s.worker === ME);
  // The shift that is under way, wherever the member left it.
  const current = all.find((s) => ['booked', 'recorded', 'confirmed', 'held'].includes(s.status));
  const [picked, setJob] = useState(query.get('job') ?? '');
  const job = (open.find((j) => j.id === picked) ?? open.find((j) => j.requires.length) ?? open[0])?.id ?? 'tree-planter';
  const [hours, setHours] = useState(4);
  const [rule, setRule] = useState<Rule>();
  const [paid, setPaid] = useState<string>();
  const at = !current ? 0 : current.status === 'booked' ? 1 : current.status === 'recorded' ? 2 + current.confirmedBy.length : 4;
  const chosen = jobById(current?.job ?? job)!;
  const done = paid ? world.state.shifts[paid] : undefined;
  const [first, second] = confirmersFor(all.length - (current ? 1 : 0));
  const asCash = paid ? Number(world.entries.findLast((e) => e.ref === paid && (e.type === 'created' || e.type === 'paid_in_cash'))?.facts?.asCash ?? 0) : 0;
  const later = (at_: number) => Math.max(world.now, at_);
  const run = (...c: Command[]) => { const r = act(...c); setRule(r); return r === undefined; };

  const go = () => {
    if (!current) {
      // The next free morning. When that week is full, the Monday after it.
      const last = all.reduce((n, s) => Math.max(n, Math.floor(s.start / DAY) + 1), START_DAY);
      let day = Math.max(last, Math.ceil((world.now - 8 * 60) / DAY));
      const booking = (d: number) => bookFor(`me-${all.length + 1}`, ME, job, d, hours, later(d * DAY), now?.held.filter((h) => isCurrent(h)).map((h) => h.id));
      const full = decide(world.state, booking(day));
      if (!full.ok && full.rule === 'too_many_hours') day = (Math.floor(day / 7) + 1) * 7;
      run(booking(day));
      return;
    }
    const day = Math.floor(current.start / DAY);
    const { end } = current;
    if (at === 1) run({ do: 'record', at: later(end + 5), by: actor('worker', ME), shift: current.id, start: current.start, end, breakMinutes: current.breakMinutes });
    else if (at === 2) run({ do: 'confirm', at: later(end + 10), by: actor('confirmer', first), shift: current.id });
    else if (at === 3) run({ do: 'confirm', at: later(end + 20), by: actor('confirmer', second), shift: current.id });
    else if (run({ do: 'pay', at: later((day + 1) * DAY), by: actor('clearinghouse', 'clearinghouse'), second: 'council', shift: current.id })) setPaid(current.id);
  };
  const inDollars = () => { if (current && run({ do: 'backup', at: later(0), by: actor('clearinghouse', 'clearinghouse'), second: 'council', shift: current.id })) setPaid(current.id); };
  if (done && !current) {
    return (
      <>
        <Header title={t('credits.shift')} />
        <div className="ll-stack credits ll-measure">
          <Finish arrived title={done.status === 'paid_cash' ? t('credits.shift.cash', { amount: amount(due(done)) }) : t('credits.shift.done', { amount: amount(worth(done) - asCash) })} actions={<><ButtonLink variant="primary" to="/credits/spend">{t('credits.spend')}</ButtonLink><Button onClick={() => setPaid(undefined)}>{t('credits.shift.another')}</Button></>}>
            <p>{t(done.status === 'paid_cash' ? 'credits.shift.cash.body' : 'credits.shift.done.body', { job: chosenName(done.job) })}</p>
            {asCash > 0 && <p>{t('credits.shift.over', { amount: amount(asCash) })}</p>}
          </Finish>
          <PaperLink id="V1" /><PaperLink id="P1" />
        </div>
      </>
    );
  }
  // Two doors before a new shift: fit for work this week, and trained for the task. Neither ever closes a shift that has begun.
  if (!current && now && (!now.fit || now.fit.answer === 'rest' || (picked && jobById(picked) && missingFor(jobById(picked)!, now).length > 0))) {
    const door = !now.fit ? 'fit' : now.fit.answer === 'rest' ? 'rest' : 'train';
    return (
      <>
        <Header title={t('credits.shift')} intro={t('credits.shift.intro')} />
        <div className="ll-stack credits ll-measure">
          <section className="credits-step">
            <h2>{t(`credits.door.${door}`)}</h2>
            <p>{t(`credits.door.${door}.body`, { job: jobById(picked)?.name ?? '' })}</p>
            <div className="ll-row"><ButtonLink variant="primary" to={door === 'train' ? `/credits/jobs/${picked}` : '/skills/fit'}>{t(`credits.door.${door}.go`)}</ButtonLink><ButtonLink to="/credits/jobs">{t('credits.jobs')}</ButtonLink></div>
          </section>
          <PaperLink id="V6" />
        </div>
      </>
    );
  }
  const key = PARTS[at]!;
  const pay = current ? worth(current) : worth({ ...shiftTimes(0, hours), rate: Math.round(chosen.casual_rate * 100) });
  return (
    <>
      <Header title={t('credits.shift')} intro={t('credits.shift.intro')} />
      <div className="ll-stack credits ll-measure">
        <Steps label={t('credits.shift')} steps={PARTS.map((p) => t(`credits.step.${p}`))} current={at} />
        <section className="credits-step" aria-live="polite">
          <h2>{t(`credits.step.${key}.title`)}</h2>
          <p>{t(`credits.step.${key}.body`, { first, second })}</p>
          {!current && <>
            <Select label={t('credits.job')} value={job} onChange={(e) => setJob(e.target.value)} options={areas.flatMap((a) => open.filter((j) => j.domain === a).map((j) => ({ value: j.id, label: `${j.name} (${a})` })))} />
            <SegmentedControl label={t('credits.hours')} value={hours} onChange={setHours} options={[2, 4, 6, 8].map((n) => ({ value: n, label: t('credits.hours.n', { count: n }) }))} />
          </>}
          <dl className="credits-sum">
            <div><dt>{chosen.name}</dt><dd>{t('credits.anhour', { amount: amount(Math.round(chosen.casual_rate * 100)) })}</dd></div>
            <div><dt>{t('credits.shift.worth')}</dt><dd>{amount(pay)}</dd></div>
          </dl>
          {!current && <p>{t(`credits.body.${bodyNote(chosen)}`)}{now?.fit?.answer === 'change' && ` ${t('credits.body.change')}`}</p>}
          {rule && <Refused rule={rule} />}
          {rule === 'stopped' && at === 4 && <div><Button onClick={inDollars}>{t('credits.backup')}</Button></div>}
          {rule === 'stopped' && at === 0 && <div><ButtonLink to="/credits/town">{t('credits.try.restart')}</ButtonLink></div>}
          {rule === 'cover' && <div><ButtonLink to="/credits/town">{t('credits.cover.go')}</ButtonLink></div>}
          <div><Button variant="primary" onClick={go}>{t(`credits.step.${key}.go`)}</Button></div>
        </section>
        <PaperLink id={at === 0 ? 'T1' : at === 4 ? 'P1' : 'V1'} />
      </div>
    </>
  );
}
const chosenName = (id: string) => jobById(id)?.name ?? '';
