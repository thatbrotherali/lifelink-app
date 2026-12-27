import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Banner, Button, DraftNote, PageHeader, Select, TextArea, TextField, useDraft } from '@/ui';
import { RecordGate } from '../parts/RecordGate';
import { drafts, entries, ENTRY_KINDS, type Entry, type EntryKind, type EntryValues } from '../store';
import '../record.css';

export default function EntryPage() {
  const t = useT();
  const { id } = useParams();
  return <><PageHeader title={t(id ? 'record.entry.edit' : 'record.entry.add')} back={{ to: '/record/cv', label: t('record.cv') }} /><RecordGate><Load id={id} /></RecordGate></>;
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
  const [start] = useState<EntryValues>(() => ({ kind: old?.kind ?? 'job', title: old?.title ?? '', org: old?.org ?? '', from: old?.from ?? '', to: old?.to ?? '', details: old?.details ?? '' }));
  const draft = useDraft(drafts, id ?? 'new', start);
  const [error, setError] = useState<string>();
  const [failed, setFailed] = useState(false);
  if (!draft.ready) return null;
  const { kind, ...v } = draft.value;
  const field = (key: keyof typeof v) => ({ value: v[key], onChange: (e: { target: { value: string } }) => draft.change({ [key]: e.target.value }) });
  const long = kind === 'job' || kind === 'study' || kind === 'certificate';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!v.title.trim()) return setError(t('record.entry.needed'));
    const given = Object.fromEntries(Object.entries(long ? v : { title: v.title, details: v.details }).map(([k, x]) => [k, x.trim()]).filter(([, x]) => x));
    entries.put(id ?? `${new Date().toISOString()}-${crypto.randomUUID().slice(0, 8)}`, { kind, ...given } as Entry).then(() => draft.finish().catch(() => undefined)).then(() => navigate('/record/cv', { replace: true }), () => setFailed(true));
  };
  return (
    <form className="ll-stack ll-measure" noValidate onSubmit={submit}>
      {draft.returned && <DraftNote draft={draft} />}
      <Select label={t('record.entry.kind')} value={kind} onChange={(e) => draft.change({ kind: e.target.value as EntryKind })} options={ENTRY_KINDS.map((k) => ({ value: k, label: t(`record.kind.${k}`) }))} />
      <TextField label={t(`record.entry.title.${kind}`)} maxLength={120} error={error} {...field('title')} />
      {long && <TextField label={t(`record.entry.org.${kind}`)} optional maxLength={120} {...field('org')} />}
      {long && <div className="record-two"><TextField label={t('record.entry.from')} optional hint={t('record.entry.yearHint')} maxLength={20} {...field('from')} /><TextField label={t('record.entry.to')} optional maxLength={20} {...field('to')} /></div>}
      <TextArea label={t('record.entry.details')} optional rows={3} maxLength={600} {...field('details')} />
      {failed && <Banner tone="danger" live>{t('record.failed')}</Banner>}
      <div className="ll-row"><Button type="submit" variant="primary">{t('common.save')}</Button>{id && <Button variant="danger" onClick={() => void entries.delete(id).then(() => draft.finish().catch(() => undefined)).then(() => navigate('/record/cv', { replace: true }), () => setFailed(true))}>{t('record.entry.remove')}</Button>}</div>
      {!draft.returned && <DraftNote draft={draft} />}
    </form>
  );
}
