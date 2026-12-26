import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatDate, useStore, useT, type Store } from '@/core';
import { Banner, Button, ButtonLink, Card, Dialog, ListRow, PageHeader, TextArea, TextField, VaultGate } from '@/ui';
import { appointments, dateOf, isPast, medicines } from '../journal';
import { Support } from '../parts/Support';
import type { Appointment, Medicine } from '../types';
import '../wellbeing.css';

export default function HealthPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('wellbeing.health')} intro={t('wellbeing.health.intro')} back={{ to: '/wellbeing', label: t('wellbeing.name') }} />
      <div className="wellbeing-tool">
        <VaultGate><Lists /></VaultGate>
        <Support />
      </div>
    </>
  );
}

export const whenOf = (a: Appointment): string =>
  formatDate(dateOf(a.day), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (a.time ? `, ${a.time}` : '');

function Lists() {
  const t = useT();
  const pills = useStore(medicines);
  const visits = useStore(appointments);
  const [medicine, setMedicine] = useState<{ id: string; value?: Medicine }>();
  const [visit, setVisit] = useState<{ id: string; value?: Appointment }>();
  const sorted = [...visits.entries].sort((a, b) => `${a.value.day}${a.value.time ?? ''}`.localeCompare(`${b.value.day}${b.value.time ?? ''}`));
  const coming = sorted.filter((v) => !isPast(v.value));
  const past = sorted.filter((v) => isPast(v.value)).reverse();
  const row = ({ key, value: a }: (typeof sorted)[number]) => (
    <ListRow key={key} title={a.who} detail={[whenOf(a), a.where, a.note].filter(Boolean).join(' · ')} end={t('wellbeing.edit')} onClick={() => setVisit({ id: key, value: a })} />
  );
  return (
    <>
      <Banner>{t('wellbeing.health.noReminders')}</Banner>
      <Card title={t('wellbeing.medicines')}>
        <div className="ll-stack">
          <p className="ll-muted">{t('wellbeing.medicines.body')}</p>
          {pills.entries.length > 0 && (
            <ul className="ll-list wellbeing-list">
              {pills.entries.map(({ key, value: m }) => (
                <ListRow key={key} title={m.name} detail={[m.amount, m.when, m.note].filter(Boolean).join(' · ')} end={t('wellbeing.edit')} onClick={() => setMedicine({ id: key, value: m })} />
              ))}
            </ul>
          )}
          <div><Button icon={Plus} onClick={() => setMedicine({ id: crypto.randomUUID() })}>{t('wellbeing.medicines.add')}</Button></div>
        </div>
      </Card>
      <Card title={t('wellbeing.appointments')}>
        <div className="ll-stack">
          {coming.length > 0 ? <ul className="ll-list wellbeing-list">{coming.map(row)}</ul> : <p className="ll-muted">{t('wellbeing.appointments.none')}</p>}
          <div><Button icon={Plus} onClick={() => setVisit({ id: crypto.randomUUID() })}>{t('wellbeing.appointments.add')}</Button></div>
          {past.length > 0 && <details><summary>{t('wellbeing.appointments.past', { count: past.length })}</summary><ul className="ll-list wellbeing-list">{past.map(row)}</ul></details>}
        </div>
      </Card>
      <div><ButtonLink to="/wellbeing/summary">{t('wellbeing.summary')}</ButtonLink></div>
      {medicine && <MedicineDialog {...medicine} onClose={() => setMedicine(undefined)} />}
      {visit && <VisitDialog {...visit} onClose={() => setVisit(undefined)} />}
    </>
  );
}

function useRecord<T>(store: Store<T>, id: string, onClose: () => void) {
  const [failed, setFailed] = useState(false);
  const run = (work: Promise<void>) => void work.then(onClose, () => setFailed(true));
  return { failed, save: (value: T) => run(store.put(id, value)), remove: () => run(store.delete(id)) };
}
function Actions({ known, failed, onRemove }: { known: boolean; failed: boolean; onRemove: () => void }) {
  const t = useT();
  return (
    <>
      {failed && <Banner tone="danger" live>{t('wellbeing.saveFailed')}</Banner>}
      <div className="ll-dialog__actions">
        {known && <Button variant="danger" onClick={onRemove}>{t('wellbeing.remove')}</Button>}
        <Button type="submit" variant="primary">{t('common.save')}</Button>
      </div>
    </>
  );
}
const orNothing = (s: string) => s.trim() || undefined;

function MedicineDialog({ id, value, onClose }: { id: string; value?: Medicine; onClose: () => void }) {
  const t = useT();
  const record = useRecord(medicines, id, onClose);
  const [m, setM] = useState({ name: value?.name ?? '', amount: value?.amount ?? '', when: value?.when ?? '', note: value?.note ?? '' });
  const [error, setError] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(!m.name.trim());
    if (m.name.trim()) record.save({ name: m.name.trim(), amount: orNothing(m.amount), when: orNothing(m.when), note: orNothing(m.note) });
  };
  return (
    <Dialog title={t(value ? 'wellbeing.medicines.edit' : 'wellbeing.medicines.add')} onClose={onClose}>
      <form className="ll-stack" onSubmit={submit} noValidate>
        <TextField label={t('wellbeing.medicines.name')} value={m.name} maxLength={100} autoComplete="off" onChange={(e) => setM({ ...m, name: e.target.value })} error={error ? t('wellbeing.nameError') : undefined} />
        <TextField label={t('wellbeing.medicines.amount')} hint={t('wellbeing.medicines.amountHint')} optional value={m.amount} maxLength={100} autoComplete="off" onChange={(e) => setM({ ...m, amount: e.target.value })} />
        <TextField label={t('wellbeing.medicines.when')} hint={t('wellbeing.medicines.whenHint')} optional value={m.when} maxLength={100} autoComplete="off" onChange={(e) => setM({ ...m, when: e.target.value })} />
        <TextArea label={t('wellbeing.note')} optional value={m.note} maxLength={500} onChange={(e) => setM({ ...m, note: e.target.value })} />
        <Actions known={!!value} failed={record.failed} onRemove={record.remove} />
      </form>
    </Dialog>
  );
}

function VisitDialog({ id, value, onClose }: { id: string; value?: Appointment; onClose: () => void }) {
  const t = useT();
  const record = useRecord(appointments, id, onClose);
  const [a, setA] = useState({ day: value?.day ?? '', time: value?.time ?? '', who: value?.who ?? '', where: value?.where ?? '', note: value?.note ?? '' });
  const [error, setError] = useState<{ day?: boolean; who?: boolean }>({});
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { day: !a.day, who: !a.who.trim() };
    setError(next);
    if (!next.day && !next.who) record.save({ day: a.day, time: orNothing(a.time), who: a.who.trim(), where: orNothing(a.where), note: orNothing(a.note) });
  };
  return (
    <Dialog title={t(value ? 'wellbeing.appointments.edit' : 'wellbeing.appointments.add')} onClose={onClose}>
      <form className="ll-stack" onSubmit={submit} noValidate>
        <TextField label={t('wellbeing.appointments.who')} value={a.who} maxLength={100} autoComplete="off" onChange={(e) => setA({ ...a, who: e.target.value })} error={error.who ? t('wellbeing.appointments.whoError') : undefined} />
        <TextField label={t('wellbeing.day')} type="date" value={a.day} onChange={(e) => setA({ ...a, day: e.target.value })} error={error.day ? t('wellbeing.appointments.dayError') : undefined} />
        <TextField label={t('wellbeing.appointments.time')} type="time" optional value={a.time} onChange={(e) => setA({ ...a, time: e.target.value })} />
        <TextField label={t('wellbeing.appointments.where')} optional value={a.where} maxLength={200} autoComplete="off" onChange={(e) => setA({ ...a, where: e.target.value })} />
        <TextArea label={t('wellbeing.note')} optional value={a.note} maxLength={500} onChange={(e) => setA({ ...a, note: e.target.value })} />
        <Actions known={!!value} failed={record.failed} onRemove={record.remove} />
      </form>
    </Dialog>
  );
}
