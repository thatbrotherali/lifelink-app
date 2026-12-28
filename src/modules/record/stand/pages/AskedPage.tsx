import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '@/core';
import { Banner, Button, PageHeader, TextField } from '@/ui';
import { RecordGate } from '../../parts/RecordGate';
import { dayKey } from '../../store';
import { kept, OWN } from '../dues';
import '../../record.css';

export default function AskedPage() {
  const t = useT();
  return <><PageHeader title={t('record.track.add')} intro={t('record.track.add.intro')} back={{ to: '/record/due', label: t('record.due') }} /><RecordGate><Form /></RecordGate></>;
}

function Form() {
  const t = useT();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [day, setDay] = useState(dayKey());
  const [error, setError] = useState<'title' | 'save'>();
  const busy = useRef(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('title');
    if (busy.current) return;
    busy.current = true;
    const id = OWN + crypto.randomUUID();
    try {
      await kept.put(id, { state: 'asked', day: day || dayKey(), title: title.trim(), owner: owner.trim() || t('record.track.someone') });
      await navigate(`/record/due/${id}`, { replace: true });
    } catch { setError('save'); }
    busy.current = false;
  };
  return (
    <form className="ll-stack ll-measure" onSubmit={(e) => void submit(e)} noValidate>
      <TextField label={t('record.track.what')} hint={t('record.track.what.hint')} value={title} maxLength={100} error={error === 'title' ? t('record.track.what.error') : undefined} onChange={(e) => { setTitle(e.target.value); setError(undefined); }} />
      <TextField label={t('record.track.who')} hint={t('record.track.who.hint')} optional value={owner} maxLength={100} onChange={(e) => setOwner(e.target.value)} />
      <TextField type="date" label={t('record.track.day')} max={dayKey()} value={day} onChange={(e) => setDay(e.target.value)} />
      {error === 'save' && <Banner tone="danger" live>{t('record.failed')}</Banner>}
      <div><Button type="submit" variant="primary">{t('record.track.save')}</Button></div>
    </form>
  );
}
