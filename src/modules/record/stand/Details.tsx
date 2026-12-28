import { useRef, useState } from 'react';
import { useT } from '@/core';
import { Card, Select, TextArea, TextField, useToast } from '@/ui';
import { kept, STAGES, type Kept } from './dues';

/** What the office said about this case, kept as it is typed. */
export function Details({ id, mark }: { id: string; mark: Kept }) {
  const t = useT();
  const toast = useToast();
  const [now, setNow] = useState(mark);
  const latest = useRef(mark);
  const set = (change: Partial<Kept>) => {
    // The state may have been changed by a button since this was opened.
    latest.current = { ...latest.current, ...change, state: mark.state, day: mark.day };
    setNow(latest.current);
    void kept.put(id, latest.current).catch(() => toast(t('record.failed')));
  };
  return (
    <Card title={t('record.track.title')}>
      {mark.state === 'asked' && <Select label={t('record.track.stage')} value={now.stage ?? 'sent'} onChange={(e) => set({ stage: e.target.value as Kept['stage'] })} options={STAGES.map((s) => ({ value: s, label: t(`record.track.stage.${s}`) }))} />}
      <TextField label={t('record.track.ref')} hint={t('record.track.ref.hint')} optional maxLength={60} value={now.ref ?? ''} onChange={(e) => set({ ref: e.target.value })} />
      <TextField label={t('record.track.person')} optional maxLength={80} value={now.person ?? ''} onChange={(e) => set({ person: e.target.value })} />
      {mark.state === 'asked' && <TextField type="date" label={t('record.track.by')} optional value={now.by ?? ''} onChange={(e) => set({ by: e.target.value || undefined })} />}
      <TextArea label={t('record.track.note')} optional maxLength={1000} rows={3} value={now.note ?? ''} onChange={(e) => set({ note: e.target.value })} />
      <p className="ll-muted">{t('record.track.saved')}</p>
    </Card>
  );
}
