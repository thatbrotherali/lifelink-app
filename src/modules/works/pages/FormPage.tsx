import { useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { memberPlace, useProfile, useStore, useT } from '@/core';
import { Banner, Button, DraftNote, PageHeader, SegmentedControl, TextArea, TextField, useDraft, useToast } from '@/ui';
import { checkWork } from '../signed';
import { drafts, publish, today, works, type FormValues } from '../store';
import { LENGTH, MOST, TERMS, type Work } from '../types';
import '../works.css';

export default function FormPage() {
  const t = useT();
  const { id } = useParams();
  const known = useStore(works);
  const place = useStore(memberPlace);
  const back = { to: '/works', label: t('works.name') };
  if (known.status === 'loading' || place.status === 'loading') return null;
  const old = id ? known.entries.find((e) => e.key === id)?.value : undefined;
  if (id && old?.from !== 'me') return <PageHeader title={t('works.notHere')} back={back} />;
  return <Form key={id ?? 'new'} old={old?.work} country={place.entries.find((e) => e.key === 'now')?.value.country} />;
}

type Field = Exclude<keyof FormValues, 'terms'>;
/** Everything that is not among the first four things. */
const DETAILS: readonly Field[] = ['about', 'hours', 'people', 'skills', 'pay', 'org', 'cover', 'checks'];

const valuesOf = (old: Work | undefined, name: string): FormValues => ({
  title: old?.title ?? '', about: old && old.about !== old.title ? old.about : '', org: old?.org ?? name, contact: old?.contact ?? '', place: old?.place ?? '', day: old?.day ?? '', when: old?.when ?? '',
  hours: String(old?.hours ?? 2), people: String(old?.people ?? 1), skills: old?.skills.join(', ') ?? '', pay: old?.pay ?? '', cover: old?.cover ?? '', checks: old?.checks ?? '', terms: old?.terms ?? 'voluntary',
});

function Form({ old, country }: { old?: Work; country?: string }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const profile = useProfile();
  // The name may change while a draft waits, and the start decides what counts as empty: read it once.
  const [start] = useState(() => valuesOf(old, profile?.name ?? ''));
  const draft = useDraft(drafts, old?.id ?? 'new', start, old?.at);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(!!old);
  const busy = useRef(false);
  if (!draft.ready) return null;
  const v = draft.value;
  const f = (key: Field) => ({ label: t(`works.field.${key}`), value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => draft.change({ [key]: e.target.value }) });
  const hours = Number(v.hours.replace(',', '.'));
  const people = Number(v.people);
  const skills = v.skills.split(',').map((s) => s.trim()).filter(Boolean);
  const check = () => {
    const e: Partial<Record<Field, string>> = {};
    for (const key of ['title', 'place', 'org'] as const) if (!v[key].trim()) e[key] = t('works.error.needed');
    if (!v.contact.trim() && !old) e.contact = t('works.error.contact');
    if (v.terms === 'paid' && !v.pay.trim()) e.pay = t('works.error.pay');
    if (!(hours >= 0.25 && hours <= MOST.hours && Number.isInteger(hours * 4))) e.hours = t('works.error.hours', { count: MOST.hours });
    if (!(Number.isInteger(people) && people >= 1 && people <= MOST.people)) e.people = t('works.error.people', { count: MOST.people });
    if (v.day && v.day !== old?.day && v.day < today()) e.day = t('works.error.day');
    if (skills.length > MOST.skills || skills.some((s) => s.length > LENGTH.skill)) e.skills = t('works.error.skills', { count: MOST.skills });
    return e;
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const e = check();
    setErrors(e);
    setFailed(false);
    if (Object.keys(e).length) {
      if (DETAILS.some((key) => e[key])) setMore(true);
      return void requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    }
    busy.current = true;
    try {
      const { pay, day, about, terms, ...rest } = v;
      const work = checkWork({
        ...rest, id: old?.id ?? crypto.randomUUID(), hours, people, skills, terms, country: old?.country ?? country, day: day || undefined,
        // Every version of LifeLink expects something here. The page leaves out what only repeats the title.
        about: about.trim() || rest.title, ...(terms === 'paid' && { pay }), at: new Date().toISOString(), closed: old?.closed,
      });
      await publish(work);
      await draft.finish().catch(() => undefined);
      if (old) toast(t('common.saved'));
      await navigate(`/works/item/${work.id}`, { replace: true });
    } catch {
      setFailed(true);
    }
    busy.current = false;
  };
  const facts = [
    v.terms === 'paid' && v.pay.trim() ? `${t('works.terms.paid')}: ${v.pay.trim()}` : t(`works.terms.${v.terms}`), hours > 0 && t('works.hours', { count: hours }), people > 0 && t('works.more.people', { count: people }),
    v.org.trim() && t('works.more.by', { org: v.org.trim() }), !v.cover.trim() && t('works.more.cover'),
  ].filter(Boolean).join(', ');
  return (
    <>
      <PageHeader title={t(old ? 'works.edit' : 'works.new')} intro={old ? undefined : t('works.new.intro')} back={old ? { to: `/works/item/${old.id}`, label: old.title } : { to: '/works', label: t('works.name') }} />
      <form className="ll-stack ll-measure" noValidate onSubmit={(e) => void submit(e)}>
        {draft.returned && <DraftNote draft={draft} onDiscard={() => setErrors({})} />}
        <TextField {...f('title')} hint={t('works.hint.title')} maxLength={LENGTH.title} />
        <TextField {...f('place')} hint={t('works.hint.place')} maxLength={LENGTH.short} />
        <div className="works-two"><TextField {...f('day')} type="date" optional /><TextField {...f('when')} optional maxLength={LENGTH.short} /></div>
        <TextField {...f('contact')} hint={t('works.hint.contact')} maxLength={LENGTH.short} />
        <details className="ll-more works-details" open={more} onToggle={(e) => setMore(e.currentTarget.open)}>
          <summary>{t('works.more')}</summary>
          <div className="ll-stack">
            <TextArea {...f('about')} optional hint={t('works.hint.about')} maxLength={LENGTH.about} rows={3} />
            <SegmentedControl label={t('works.field.terms')} value={v.terms} onChange={(terms) => draft.change({ terms })} options={TERMS.map((x) => ({ value: x, label: t(`works.terms.${x}`) }))} />
            <p className="ll-muted">{t(`works.terms.${v.terms}.about`)}</p>
            {v.terms === 'paid' && <TextField {...f('pay')} hint={t('works.hint.pay')} maxLength={LENGTH.short} />}
            <div className="works-two"><TextField {...f('hours')} inputMode="decimal" /><TextField {...f('people')} inputMode="numeric" /></div>
            <TextField {...f('skills')} optional hint={t('works.hint.skills')} />
            <TextField {...f('org')} hint={t('works.hint.org')} maxLength={LENGTH.short} />
            <TextField {...f('cover')} optional hint={t('works.hint.cover')} maxLength={LENGTH.short} />
            <TextField {...f('checks')} optional hint={t('works.hint.checks')} maxLength={LENGTH.short} />
          </div>
        </details>
        <p>{t('works.more.say', { facts })}</p>
        {failed && <Banner tone="danger" live>{t('works.failed')}</Banner>}
        <div className="ll-row"><Button type="submit" variant="primary">{t(old ? 'common.save' : 'works.post')}</Button></div>
        {!draft.returned && <DraftNote draft={draft} onDiscard={() => setErrors({})} />}
      </form>
    </>
  );
}
