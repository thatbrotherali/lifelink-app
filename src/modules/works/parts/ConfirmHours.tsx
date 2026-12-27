import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useT } from '@/core';
import { Button, Checkbox, TextField } from '@/ui';
import { confirmHours, type KnownWork } from '../store';
import { LENGTH, MOST } from '../types';

const numberOf = (s: string) => Number(s.replace(',', '.'));
const good = (n: number) => n >= 0.25 && n <= MOST.hours && Number.isInteger(n * 4);

/** Hours for everyone who was there, in one go. They are signed one by one, because each person gets their own proof. */
export function ConfirmHours({ k, people, before, onDone, onFail }: {
  k: KnownWork;
  people: { person: string; name: string }[];
  /** Something to keep first. */
  before?: () => Promise<unknown>;
  onDone?: () => void;
  onFail: () => void;
}) {
  const t = useT();
  const [hours, setHours] = useState<Record<string, string>>({});
  const [away, setAway] = useState<ReadonlySet<string>>(new Set());
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const several = people.length > 1;
  const textOf = (person: string) => hours[person] ?? String(k.work.hours);
  const there = people.filter((p) => !away.has(p.person));
  const allGood = there.length > 0 && there.every((p) => good(numberOf(textOf(p.person))));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !allGood) return;
    setBusy(true);
    try {
      await before?.();
      for (const p of there) await confirmHours(k, p.person, numberOf(textOf(p.person)), result);
      onDone?.();
    } catch {
      onFail();
    }
    setBusy(false);
  };
  const first = there[0] && numberOf(textOf(there[0].person));
  return (
    <form className="ll-stack" noValidate onSubmit={(e) => void submit(e)}>
      {people.map(({ person, name }) => (
        <div key={person} className="ll-stack-s">
          {several && <Checkbox label={t('works.person.came', { name })} checked={!away.has(person)} onChange={(on) => setAway((s) => { const n = new Set(s); if (on) n.delete(person); else n.add(person); return n; })} />}
          {!away.has(person) && <TextField className="works-hours" label={t('works.person.hours', { name })} inputMode="decimal" value={textOf(person)} error={good(numberOf(textOf(person))) ? undefined : t('works.error.hours', { count: MOST.hours })} onChange={(e) => setHours({ ...hours, [person]: e.target.value })} />}
        </div>
      ))}
      <TextField label={t('works.confirm.result')} optional hint={t('works.confirm.resultHint')} maxLength={LENGTH.note} value={result} onChange={(e) => setResult(e.target.value)} />
      <div><Button type="submit" variant="primary" icon={Check} disabled={!allGood || busy}>{several ? t('works.confirm.people', { count: there.length }) : allGood ? t('works.confirm', { count: first! }) : t('works.confirm')}</Button></div>
    </form>
  );
}
