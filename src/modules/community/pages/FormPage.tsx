import { useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Banner, Button, DraftNote, PageHeader, SegmentedControl, TextArea, TextField, useDraft } from '@/ui';
import { checkContent } from '../exchange';
import { addOwn, COUNT, drafts, isOwn, items, LENGTH, NEW_KINDS, type Content, type FormValues, type Kind } from '../items';
import { NotHere } from '../parts/common';
import { hereZone, momentOf } from '../time';
import '../community.css';

export default function FormPage() {
  const { id, kind } = useParams();
  const { status, entries } = useStore(items);
  if (!id) {
    const k = NEW_KINDS.find((x) => x === kind);
    return k ? <Form key={k} kind={k} /> : <NotHere />;
  }
  if (status === 'loading') return null;
  const item = entries.find((e) => e.key === id)?.value;
  // A poll that has gone out must stay the same, or answers would count for another question.
  if (!item || !isOwn(item) || item.demo || item.content.kind === 'poll') return <NotHere />;
  return <Form kind={item.content.kind} id={id} old={item.content} />;
}

type Values = FormValues;
type Errors = Partial<Record<keyof Values, string>>;

const toLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
function valuesOf(old: Content | undefined): Values {
  const text = (key: string) => {
    const v = (old as Record<string, unknown> | undefined)?.[key];
    return Array.isArray(v) ? v.join('\n') : typeof v === 'string' ? v : '';
  };
  return {
    title: text('title'), start: text('start'), end: text('end'), place: text('place'), details: text('details'), when: text('when'), contact: text('contact'),
    pros: text('pros'), cons: text('cons'), questions: text('questions'), options: text('options'),
    direction: old?.kind === 'offer' ? old.direction : 'offer',
  };
}

function Form({ kind, id, old }: { kind: Kind; id?: string; old?: Content }) {
  const t = useT();
  const navigate = useNavigate();
  const [start] = useState(() => valuesOf(old));
  const draft = useDraft(drafts, id ?? `new-${kind}`, start);
  const busy = useRef(false);
  const [errors, setErrors] = useState<Errors>({});
  const [failed, setFailed] = useState(false);
  if (!draft.ready) return null;
  const v = draft.value;
  const zone = old?.kind === 'event' ? old.zone : hereZone();
  const field = (key: Exclude<keyof Values, 'direction'>) => ({ value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => draft.change({ [key]: e.target.value }) });

  const check = (): Errors => {
    const e: Errors = {};
    if (!v.title.trim()) e.title = t('community.form.error.title');
    if (kind === 'event') {
      if (!v.start) e.start = t('community.form.error.start');
      else if (v.end && momentOf(v.end, zone) <= momentOf(v.start, zone)) e.end = t('community.form.error.end');
    }
    const many = (key: 'pros' | 'cons' | 'questions' | 'options', max: number, length: number) => {
      const lines = toLines(v[key]);
      if (lines.length > max) e[key] = t('community.form.error.many', { count: max });
      else if (lines.some((x) => x.length > length)) e[key] = t('community.form.error.long', { count: length });
    };
    if (kind === 'proposal') for (const key of ['pros', 'cons', 'questions'] as const) many(key, COUNT.list, LENGTH.short);
    if (kind === 'poll') {
      many('options', COUNT.options, LENGTH.option);
      const lines = toLines(v.options);
      if (lines.length < COUNT.optionsMin) e.options = t('community.form.error.options');
      else if (new Set(lines).size !== lines.length) e.options = t('community.form.error.same');
    }
    return e;
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const found = check();
    setErrors(found);
    setFailed(false);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const { title, details, place, when, contact, direction, start, end } = v;
    const raw =
      kind === 'event' ? { title, start, end: end || undefined, zone, place, details }
      : kind === 'offer' ? { title, direction, when, place, details, contact }
      : kind === 'proposal' ? { title, details, pros: toLines(v.pros), cons: toLines(v.cons), questions: toLines(v.questions) }
      : { title, details, options: toLines(v.options) };
    busy.current = true;
    try {
      const content = checkContent({ kind, ...raw });
      if (id) {
        const now = await items.get(id);
        if (!now) throw new Error('It was deleted meanwhile');
        await items.put(id, { ...now, content });
      }
      const to = id ?? (await addOwn(content));
      await draft.finish().catch(() => undefined);
      await navigate(`/community/item/${to}`, { replace: true });
    } catch {
      setFailed(true);
    }
    busy.current = false;
  };
  const lines = (key: 'pros' | 'cons' | 'questions' | 'options') => <TextArea label={t(`community.field.${key}`)} hint={t('community.form.lines')} optional={key !== 'options'} {...field(key)} />;
  return (
    <>
      <PageHeader title={t(`community.form.${kind}`)} intro={t(`community.form.${kind}.intro`)} back={id ? { to: `/community/item/${id}`, label: old!.title } : { to: '/community', label: t('community.name') }} />
      <form className="ll-stack community-form" noValidate onSubmit={(e) => void submit(e)}>
        {draft.returned && <DraftNote draft={draft} onDiscard={() => setErrors({})} />}
        {kind === 'offer' && (
          <SegmentedControl label={t('community.form.direction')} value={v.direction} onChange={(direction) => draft.change({ direction })} options={[{ value: 'offer', label: t('community.offer.offer') }, { value: 'need', label: t('community.offer.need') }]} />
        )}
        <TextField label={t(kind === 'poll' ? 'community.field.question' : 'community.field.title')} maxLength={LENGTH.title} {...field('title')} />
        {kind === 'event' && (
          <div className="community-form__two">
            <TextField type="datetime-local" label={t('community.field.start')} {...field('start')} />
            <TextField type="datetime-local" label={t('community.field.end')} optional {...field('end')} />
          </div>
        )}
        {kind === 'offer' && <TextField label={t('community.field.when')} optional hint={t('community.form.whenHint')} maxLength={LENGTH.short} {...field('when')} />}
        {(kind === 'event' || kind === 'offer') && <TextField label={t('community.field.place')} optional maxLength={LENGTH.short} {...field('place')} />}
        {kind === 'poll' && lines('options')}
        <TextArea label={t(kind === 'proposal' ? 'community.field.why' : 'community.field.details')} optional maxLength={LENGTH.details} {...field('details')} />
        {kind === 'proposal' && <>{lines('pros')}{lines('cons')}{lines('questions')}</>}
        {kind === 'offer' && <TextField label={t('community.field.contact')} optional hint={t('community.form.contactHint')} maxLength={LENGTH.short} {...field('contact')} />}
        {failed && <Banner tone="danger" live>{t('community.failed')}</Banner>}
        <div><Button type="submit" variant="primary">{t('common.save')}</Button></div>
        {!draft.returned && <DraftNote draft={draft} onDiscard={() => setErrors({})} />}
        <p className="ll-muted ll-small">{t('community.form.note')}</p>
      </form>
    </>
  );
}
