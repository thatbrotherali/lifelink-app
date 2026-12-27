import { useState, type FormEvent } from 'react';
import { useProfile, useT } from '@/core';
import { Banner, Button, Dialog, TextField } from '@/ui';
import { LENGTH, type Work } from '../types';

/** The few things an organiser needs to know. Only the name is needed, and it is there already. */
export function PutDown({ work, onClose, onDone }: { work: Work; onClose: () => void; onDone: (about: { name: string; contact: string; note: string }) => void }) {
  const t = useT();
  const profile = useProfile();
  const [v, setV] = useState({ name: profile?.name ?? '', contact: '', note: '' });
  const [error, setError] = useState<string>();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!v.name.trim()) return setError(t('works.error.needed'));
    onDone(v);
  };
  return (
    <Dialog title={t('works.putDown')} onClose={onClose} actions={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="works-claim" variant="primary">{t('works.putDown')}</Button></>}>
      <form id="works-claim" className="ll-stack" noValidate onSubmit={submit}>
        {work.checks && <Banner tone="warn"><p>{t('works.checksFirst', { checks: work.checks })}</p></Banner>}
        <TextField label={t('works.claim.name')} maxLength={60} value={v.name} error={error} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <TextField label={t('works.claim.contact')} optional hint={t('works.claim.contactHint')} maxLength={LENGTH.short} value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} />
        <details className="ll-more">
          <summary>{t('works.claim.addNote')}</summary>
          <TextField label={t('works.claim.note')} optional maxLength={LENGTH.note} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
        </details>
        <p className="ll-muted">{t('works.safe')}</p>
      </form>
    </Dialog>
  );
}
