import { Check as CheckIcon, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { formatDate, RECORD_AREAS, useT, type RecordArea, type RecordFact, type StoreEntry } from '@/core';
import { Button, ButtonLink, Card, Checkbox, Dialog, IconButton, ListRow, PageHeader, TextArea, TextField, useToast, VaultGate } from '@/ui';
import { useRecord } from '../parts/useRecord';
import { goals, inPlace, latest, QUESTIONS, type Check, type Goal } from '../store';
import '../record.css';

export default function AreaPage() {
  const t = useT();
  const { area: asked } = useParams();
  const area = RECORD_AREAS.find((a) => a === asked);
  const back = { to: '/record', label: t('record.name') };
  if (!area) return <PageHeader title={t('record.notHere')} back={back} />;
  return <><PageHeader title={t(`record.area.${area}`)} back={back} /><VaultGate><Area area={area} /></VaultGate></>;
}

function Area({ area }: { area: RecordArea }) {
  const t = useT();
  const r = useRecord();
  if (!r.ready) return <p>{t('common.loading')}</p>;
  const facts = (kind: RecordFact['kind']) => r.facts.filter((f) => f.area === area && f.kind === kind);
  const all = r.goals.filter((g) => g.value.area === area);
  const done: RecordFact[] = [...facts('done'), ...all.filter((g) => g.value.doneAt).map((g): RecordFact => ({ area, kind: 'done', title: g.value.title, at: g.value.doneAt }))].sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));
  const { now, before } = latest(r.checks, area);
  const list = (items: RecordFact[]) => <ul className="ll-list">{items.map((f, i) => <ListRow key={`${f.title}${i}`} title={f.title} detail={[f.detail, f.kind === 'done' && f.at && formatDate(f.at)].filter(Boolean).join(', ') || undefined} end={f.proof && <span className="record-proof"><ShieldCheck size={18} aria-hidden />{t('record.confirmed')}</span>} to={f.to} />)}</ul>;
  return (
    <div className="ll-stack ll-measure">
      <Card title={t('record.look')} action={<ButtonLink to={`/record/area/${area}/check`}>{t(now ? 'record.again' : 'record.check')}</ButtonLink>}>
        {now ? <Look now={now} before={before} /> : <p>{t('record.look.none')}</p>}
      </Card>
      <Goals area={area} list={all.filter((g) => !g.value.doneAt)} />
      {facts('next').length > 0 && <Card title={t('record.ideas')} flush className="record-list">{list(facts('next'))}</Card>}
      {facts('now').length > 0 && <Card title={t('record.now')} flush className="record-list">{list(facts('now'))}</Card>}
      <Card title={t('record.done')} flush={done.length > 0} className="record-list">{done.length ? list(done) : <p>{t('record.done.none')}</p>}</Card>
    </div>
  );
}

/** The last answers, beside the ones before. Words, not marks. */
function Look({ now, before }: { now: Check; before?: Check }) {
  const t = useT();
  return (
    <div className="ll-stack-s">
      <p><strong>{t('record.inPlace', { count: inPlace(now).yes, of: inPlace(now).of })}</strong> {t('record.lookedOn', { date: formatDate(now.at) })}{before && ` ${t('record.before', { count: inPlace(before).yes, date: formatDate(before.at) })}`}</p>
      <ul className="record-look">
        {QUESTIONS[now.area].filter((q) => now.replies[q.id]).map((q) => {
          const reply = now.replies[q.id]!;
          const old = before?.replies[q.id];
          return (
            <li key={q.id} data-reply={reply}>
              <span>{t(`record.q.${q.id}`)}</span>
              <strong>{t(`record.reply.${reply}`)}{old && old !== reply && <span className="ll-muted"> {t('record.was', { reply: t(`record.reply.${old}`).toLowerCase() })}</span>}</strong>
              {reply !== 'yes' && <ButtonLink to={q.help}>{t(`record.help.${q.id}`)}</ButtonLink>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Goals({ area, list }: { area: RecordArea; list: StoreEntry<Goal>[] }) {
  const t = useT();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState({ title: '', by: '', steps: '' });
  const [error, setError] = useState<string>();
  const act = (work: Promise<unknown>) => void work.catch(() => toast(t('record.failed')));
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!v.title.trim()) return setError(t('record.goal.needed'));
    const steps = v.steps.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12).map((text) => ({ text: text.slice(0, 120) }));
    act(goals.put(`${new Date().toISOString()}-${crypto.randomUUID().slice(0, 8)}`, { area, title: v.title.trim(), ...(v.by && { by: v.by }), steps, madeAt: new Date().toISOString() }));
    setAdding(false);
    setV({ title: '', by: '', steps: '' });
  };
  return (
    <Card title={t('record.goals')} action={<Button icon={Plus} onClick={() => setAdding(true)}>{t('record.goal.add')}</Button>}>
      {list.length === 0 && <p>{t('record.goals.none')}</p>}
      <ul className="record-goals">
        {list.map(({ key, value: g }) => (
          <li key={key}>
            <h3>{g.title}</h3>
            {g.by && <p className="ll-muted">{t('record.goal.by', { date: formatDate(`${g.by}T12:00:00`) })}</p>}
            {g.steps.map((s, i) => <Checkbox key={i} label={s.text} checked={!!s.done} onChange={(on) => act(goals.put(key, { ...g, steps: g.steps.map((x, j) => (j === i ? { text: x.text, ...(on && { done: true as const }) } : x)) }))} />)}
            <div className="ll-row">
              <Button icon={CheckIcon} onClick={() => act(goals.put(key, { ...g, doneAt: new Date().toISOString() }))}>{t('record.goal.reached')}<span className="ll-visually-hidden"> {g.title}</span></Button>
              <IconButton icon={Trash2} label={t('record.goal.remove', { title: g.title })} onClick={() => act(goals.delete(key))} />
            </div>
          </li>
        ))}
      </ul>
      {adding && (
        <Dialog title={t('record.goal.add')} onClose={() => setAdding(false)} actions={<><Button onClick={() => setAdding(false)}>{t('common.cancel')}</Button><Button type="submit" form="record-goal" variant="primary">{t('common.save')}</Button></>}>
          <form id="record-goal" className="ll-stack" noValidate onSubmit={add}>
            <TextField label={t('record.goal.title')} hint={t(`record.goal.hint.${area}`)} maxLength={120} value={v.title} error={error} onChange={(e) => setV({ ...v, title: e.target.value })} />
            <TextArea label={t('record.goal.steps')} optional hint={t('record.goal.stepsHint')} rows={3} value={v.steps} onChange={(e) => setV({ ...v, steps: e.target.value })} />
            <TextField label={t('record.goal.when')} optional type="date" value={v.by} onChange={(e) => setV({ ...v, by: e.target.value })} />
          </form>
        </Dialog>
      )}
    </Card>
  );
}
