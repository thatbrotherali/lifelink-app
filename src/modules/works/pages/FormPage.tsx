import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { memberPlace, useProfile, useStore, useT } from '@/core';
import { Banner, Button, PageHeader, SegmentedControl, TextArea, TextField } from '@/ui';
import { checkWork, knownKey } from '../signed';
import { publish, today, works } from '../store';
import { LENGTH, MOST, TERMS, type Terms, type Work } from '../types';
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
  return <Form old={old?.work} country={place.entries.find((e) => e.key === 'now')?.value.country} />;
}

const FIELDS = ['title', 'about', 'org', 'contact', 'place', 'day', 'when', 'hours', 'people', 'skills', 'pay', 'cover', 'checks'] as const;
type Field = (typeof FIELDS)[number];

function Form({ old, country }: { old?: Work; country?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const profile = useProfile();
  const [v, setV] = useState<Record<Field, string>>(() => ({
    title: old?.title ?? '', about: old?.about ?? '', org: old?.org ?? profile?.name ?? '', contact: old?.contact ?? '', place: old?.place ?? '', day: old?.day ?? '', when: old?.when ?? '',
    hours: String(old?.hours ?? 2), people: String(old?.people ?? 1), skills: old?.skills.join(', ') ?? '', pay: old?.pay ?? '', cover: old?.cover ?? '', checks: old?.checks ?? '',
  }));
  const [terms, setTerms] = useState<Terms>(old?.terms ?? 'voluntary');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failed, setFailed] = useState(false);
  const f = (key: Field) => ({ label: t(`works.field.${key}`), value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value }) });
  const hours = Number(v.hours.replace(',', '.'));
  const people = Number(v.people);
  const skills = v.skills.split(',').map((s) => s.trim()).filter(Boolean);
  const check = () => {
    const e: Partial<Record<Field, string>> = {};
    for (const key of ['title', 'about', 'org', 'place'] as const) if (!v[key].trim()) e[key] = t('works.error.needed');
    if (!v.contact.trim() && !old) e.contact = t('works.error.contact');
    if (terms === 'paid' && !v.pay.trim()) e.pay = t('works.error.pay');
    if (!(hours >= 0.25 && hours <= MOST.hours && Number.isInteger(hours * 4))) e.hours = t('works.error.hours', { count: MOST.hours });
    if (!(Number.isInteger(people) && people >= 1 && people <= MOST.people)) e.people = t('works.error.people', { count: MOST.people });
    if (v.day && !old && v.day < today()) e.day = t('works.error.day');
    if (skills.length > MOST.skills || skills.some((s) => s.length > LENGTH.skill)) e.skills = t('works.error.skills', { count: MOST.skills });
    return e;
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const e = check();
    setErrors(e);
    setFailed(false);
    if (Object.keys(e).length) return void requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    try {
      const { contact, when, cover, checks, day, pay, ...rest } = v;
      const work = checkWork({
        ...rest, id: old?.id ?? crypto.randomUUID(), hours, people, skills, terms, country: old?.country ?? country, contact, when, cover, checks, day: day || undefined,
        ...(terms === 'paid' && { pay }), at: new Date().toISOString(), closed: old?.closed,
      });
      await publish(work);
      if (!(await knownKey())) throw new Error('No key');
      await navigate(`/works/item/${work.id}`, { replace: true });
    } catch {
      setFailed(true);
    }
  };
  return (
    <>
      <PageHeader title={t(old ? 'works.edit' : 'works.new')} intro={t('works.new.intro')} back={old ? { to: `/works/item/${old.id}`, label: old.title } : { to: '/works', label: t('works.name') }} />
      <form className="ll-stack ll-measure" noValidate onSubmit={(e) => void submit(e)}>
        <TextField {...f('title')} hint={t('works.hint.title')} maxLength={LENGTH.title} />
        <TextArea {...f('about')} hint={t('works.hint.about')} maxLength={LENGTH.about} rows={5} />
        <TextField {...f('place')} hint={t('works.hint.place')} maxLength={LENGTH.short} />
        <div className="works-two"><TextField {...f('day')} type="date" optional /><TextField {...f('when')} optional hint={t('works.hint.when')} maxLength={LENGTH.short} /></div>
        <div className="works-two"><TextField {...f('hours')} inputMode="decimal" /><TextField {...f('people')} inputMode="numeric" /></div>
        <TextField {...f('skills')} optional hint={t('works.hint.skills')} />
        <SegmentedControl label={t('works.field.terms')} value={terms} onChange={setTerms} options={TERMS.map((x) => ({ value: x, label: t(`works.terms.${x}`) }))} />
        <p className="ll-muted">{t(`works.terms.${terms}.about`)}</p>
        {terms === 'paid' && <TextField {...f('pay')} hint={t('works.hint.pay')} maxLength={LENGTH.short} />}
        <TextField {...f('org')} hint={t('works.hint.org')} maxLength={LENGTH.short} />
        <TextField {...f('contact')} hint={t('works.hint.contact')} maxLength={LENGTH.short} />
        <TextField {...f('cover')} optional hint={t('works.hint.cover')} maxLength={LENGTH.short} />
        <TextField {...f('checks')} optional hint={t('works.hint.checks')} maxLength={LENGTH.short} />
        {failed && <Banner tone="danger" live>{t('works.failed')}</Banner>}
        <div><Button type="submit" variant="primary">{t(old ? 'common.save' : 'works.post')}</Button></div>
      </form>
    </>
  );
}
