import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Banner, Button, PageHeader, Select, TextArea, TextField, VaultGate } from '@/ui';
import { entries, ENTRY_KINDS, type Entry, type EntryKind } from '../store';
import '../record.css';

export default function EntryPage() {
  const t = useT();
  const { id } = useParams();
  return <><PageHeader title={t(id ? 'record.entry.edit' : 'record.entry.add')} back={{ to: '/record/cv', label: t('record.cv') }} /><VaultGate><Load id={id} /></VaultGate></>;
}
function Load({ id }: { id?: string }) {
  const t = useT();
  const { status, entries: list } = useStore(entries);
  if (status === 'loading') return null;
  const old = list.find((e) => e.key === id)?.value;
  return id && !old ? <p>{t('record.notHere')}</p> : <Form id={id} old={old} />;
}
function Form({ id, old }: { id?: string; old?: Entry }) {
  const t = useT();
  const navigate = useNavigate();
  const [kind, setKind] = useState<EntryKind>(old?.kind ?? 'job');
  const [v, setV] = useState({ title: old?.title ?? '', org: old?.org ?? '', from: old?.from ?? '', to: old?.to ?? '', details: old?.details ?? '' });
  const [error, setError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const field = (key: keyof typeof v) => ({ value: v[key], onChange: (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value }) });
  const long = kind === 'job' || kind === 'study' || kind === 'certificate';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!v.title.trim()) return setError(t('record.entry.needed'));
    const given = Object.fromEntries(Object.entries(long ? v : { title: v.title, details: v.details }).map(([k, x]) => [k, x.trim()]).filter(([, x]) => x));
    entries.put(id ?? `${new Date().toISOString()}-${crypto.randomUUID().slice(0, 8)}`, { kind, ...given } as Entry).then(() => navigate('/record/cv', { replace: true }), () => setFailed(true));
  };
  return (
    <form className="ll-stack ll-measure" noValidate onSubmit={submit}>
      <Select label={t('record.entry.kind')} value={kind} onChange={(e) => setKind(e.target.value as EntryKind)} options={ENTRY_KINDS.map((k) => ({ value: k, label: t(`record.kind.${k}`) }))} />
      <TextField label={t(`record.entry.title.${kind}`)} maxLength={120} error={error} {...field('title')} />
      {long && <TextField label={t(`record.entry.org.${kind}`)} optional maxLength={120} {...field('org')} />}
      {long && <div className="record-two"><TextField label={t('record.entry.from')} optional hint={t('record.entry.yearHint')} maxLength={20} {...field('from')} /><TextField label={t('record.entry.to')} optional maxLength={20} {...field('to')} /></div>}
      <TextArea label={t('record.entry.details')} optional rows={3} maxLength={600} {...field('details')} />
      {failed && <Banner tone="danger" live>{t('record.failed')}</Banner>}
      <div className="ll-row"><Button type="submit" variant="primary">{t('common.save')}</Button>{id && <Button variant="danger" onClick={() => void entries.delete(id).then(() => navigate('/record/cv', { replace: true }), () => setFailed(true))}>{t('record.entry.remove')}</Button>}</div>
    </form>
  );
}
