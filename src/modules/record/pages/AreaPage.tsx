import { ArrowRight, Check as CheckIcon, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { formatDate, RECORD_AREAS, useT, type RecordArea, type RecordFact, type StoreEntry } from '@/core';
import { Button, ButtonLink, Card, Checkbox, Dialog, Finish, IconButton, ListRow, PageHeader, TextArea, TextField, useToast } from '@/ui';
import { RecordGate } from '../parts/RecordGate';
import { useRecord } from '../parts/useRecord';
import { doneIn, goals, inPlace, latest, nextIn, QUESTIONS, standing, type Check, type Goal } from '../store';
import '../record.css';

export default function AreaPage() {
  const t = useT();
  const { area: asked } = useParams();
  const area = RECORD_AREAS.find((a) => a === asked);
  const back = { to: '/record', label: t('record.name') };
  if (!area) return <PageHeader title={t('record.notHere')} back={back} />;
  return <><PageHeader title={t(`record.area.${area}`)} intro={area === 'health' ? <>{t('record.health.longer')} <Link to="/wellbeing">{t('record.health.today')}</Link></> : undefined} back={back} /><RecordGate><Area key={area} area={area} /></RecordGate></>;
}

function Area({ area }: { area: RecordArea }) {
  const t = useT();
  const r = useRecord();
  const [adding, setAdding] = useState(false);
  const [reached, setReached] = useState<StoreEntry<Goal>>();
  const toast = useToast();
  if (!r.ready) return <p>{t('common.loading')}</p>;
  const act = (work: Promise<unknown>) => void work.catch(() => toast(t('record.failed')));
  const facts = (kind: RecordFact['kind']) => r.facts.filter((f) => f.area === area && f.kind === kind);
  const all = r.goals.filter((g) => g.value.area === area);
  const open = all.filter((g) => !g.value.doneAt);
  const done = doneIn(area, all.map((g) => g.value), r.facts);
  const { now, before } = latest(r.checks, area);
  const next = nextIn(area, r.checks, r.goals.map((g) => g.value), r.facts);
  const list = (items: RecordFact[]) => <ul className="ll-list">{items.map((f, i) => <ListRow key={`${f.title}${i}`} title={f.title} detail={[f.detail, f.kind === 'done' && f.at && formatDate(f.at)].filter(Boolean).join(', ') || undefined} end={f.proof && <span className="record-proof"><ShieldCheck size={18} aria-hidden />{t('record.confirmed')}</span>} to={f.to} />)}</ul>;
  const reach = (g: StoreEntry<Goal>) => act(goals.put(g.key, { ...g.value, doneAt: new Date().toISOString() }).then(() => setReached(g)));
  const add = () => { setReached(undefined); setAdding(true); };
  // One filled button: after a goal the next goal, otherwise the next step, otherwise a first look.
  const goalIsNext = !!next && 'goal' in next;
  return (
    <div className="ll-stack ll-measure">
      {reached && (
        <Finish arrived title={t('record.reached', { title: reached.value.title })} actions={<><Button variant="primary" icon={Plus} onClick={add}>{t('record.reached.next')}</Button><Button variant="quiet" onClick={() => act(goals.put(reached.key, reached.value).then(() => setReached(undefined)))}>{t('record.reached.undo')}</Button></>}>
          <p>{t('record.reached.body')}</p>
        </Finish>
      )}
      <Card title={t('record.look')}>
        <div className="ll-stack">
          {now ? <Summary now={now} before={before} /> : <p>{t('record.look.none')}</p>}
          <div className="ll-row">
            {now && next && !goalIsNext && !reached && <ButtonLink variant="primary" icon={ArrowRight} to={next.to}>{'title' in next ? next.title : t(`record.help.${next.help}`)}</ButtonLink>}
            <ButtonLink variant={!now && !reached && !goalIsNext ? 'primary' : 'secondary'} to={`/record/area/${area}/check`}>{t(now ? 'record.again' : 'record.check')}</ButtonLink>
          </div>
          {now && <Look now={now} before={before} main={!goalIsNext && !reached && next && 'help' in next ? next.help : undefined} />}
        </div>
      </Card>
      <Card title={t('record.goals')}>
        <div className="ll-stack">
          {open.length === 0 && <p>{t('record.goals.none')}</p>}
          <ul className="record-goals">
            {open.map((entry, n) => {
              const { key, value: g } = entry;
              const ready = g.steps.every((s) => s.done);
              return (
                <li key={key}>
                  <h3>{g.title}</h3>
                  {g.by && <p className="ll-muted">{t('record.goal.by', { date: formatDate(`${g.by}T12:00:00`) })}</p>}
                  {g.steps.map((s, i) => <Checkbox key={i} label={s.text} checked={!!s.done} onChange={(on) => act(goals.put(key, { ...g, steps: g.steps.map((x, j) => (j === i ? { text: x.text, ...(on && { done: true as const }) } : x)) }))} />)}
                  <div className="ll-row">
                    <Button variant={n === 0 && ready && !reached ? 'primary' : 'secondary'} icon={CheckIcon} onClick={() => reach(entry)}>{t('record.goal.reached')}<span className="ll-visually-hidden"> {g.title}</span></Button>
                    <IconButton icon={Trash2} label={t('record.goal.remove', { title: g.title })} onClick={() => act(goals.delete(key).then(() => toast(t('record.goal.removed'), { action: { label: t('record.goal.putBack'), run: () => act(goals.put(key, g)) } })))} />
                  </div>
                </li>
              );
            })}
          </ul>
          <div><Button variant={now && !next && !reached ? 'primary' : 'secondary'} icon={Plus} onClick={add}>{t('record.goal.add')}</Button></div>
        </div>
      </Card>
      {facts('next').length > 0 && <Card title={t('record.ideas')} flush className="record-list">{list(facts('next'))}</Card>}
      {facts('now').length > 0 && <Card title={t('record.now')} flush className="record-list">{list(facts('now'))}</Card>}
      <Card title={t('record.done')} flush={done.length > 0} className="record-list">{done.length ? list(done) : <p>{t('record.done.none')}</p>}</Card>
      {adding && <AddGoal area={area} onClose={() => setAdding(false)} onAdd={(g) => goals.put(`${new Date().toISOString()}-${crypto.randomUUID().slice(0, 8)}`, g).then(() => setAdding(false), () => toast(t('record.failed')))} />}
    </div>
  );
}

/** The last answers, beside the ones before. Words, not marks. */
function Summary({ now, before }: { now: Check; before?: Check }) {
  const t = useT();
  return <p><strong>{t(`record.standing.${standing(now)}`)}</strong> {t('record.inPlace', { count: inPlace(now).yes, of: inPlace(now).of })} {t('record.lookedOn', { date: formatDate(now.at) })}{before && ` ${t('record.before', { count: inPlace(before).yes, date: formatDate(before.at) })}`}</p>;
}
function Look({ now, before, main }: { now: Check; before?: Check; /** This help has the button above. */ main?: string }) {
  const t = useT();
  return (
    <ul className="record-look">
        {QUESTIONS[now.area].filter((q) => now.replies[q.id]).map((q) => {
          const reply = now.replies[q.id]!;
          const old = before?.replies[q.id];
          return (
            <li key={q.id} data-reply={reply}>
              <span>{t(`record.q.${q.id}`)}</span>
              <strong>{t(`record.reply.${reply}`)}{old && old !== reply && <span className="ll-muted"> {t('record.was', { reply: t(`record.reply.${old}`).toLowerCase() })}</span>}</strong>
              {reply !== 'yes' && q.id !== main && <Link to={q.help}>{t(`record.help.${q.id}`)}</Link>}
            </li>
          );
        })}
    </ul>
  );
}

function AddGoal({ area, onClose, onAdd }: { area: RecordArea; onClose: () => void; onAdd: (g: Goal) => Promise<void> }) {
  const t = useT();
  const [v, setV] = useState({ title: '', by: '', steps: '' });
  const [error, setError] = useState<string>();
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!v.title.trim()) return setError(t('record.goal.needed'));
    const steps = v.steps.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12).map((text) => ({ text: text.slice(0, 120) }));
    void onAdd({ area, title: v.title.trim(), ...(v.by && { by: v.by }), steps, madeAt: new Date().toISOString() });
  };
  return (
    <Dialog title={t('record.goal.add')} onClose={onClose} actions={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="record-goal" variant="primary">{t('common.save')}</Button></>}>
      <form id="record-goal" className="ll-stack" noValidate onSubmit={add}>
        <TextField label={t('record.goal.title')} hint={t(`record.goal.hint.${area}`)} maxLength={120} value={v.title} error={error} onChange={(e) => setV({ ...v, title: e.target.value })} />
        <TextArea label={t('record.goal.steps')} optional hint={t('record.goal.stepsHint')} rows={3} value={v.steps} onChange={(e) => setV({ ...v, steps: e.target.value })} />
        <TextField label={t('record.goal.when')} optional type="date" value={v.by} onChange={(e) => setV({ ...v, by: e.target.value })} />
      </form>
    </Dialog>
  );
}
