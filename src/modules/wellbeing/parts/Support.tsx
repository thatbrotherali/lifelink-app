import { ExternalLink, Phone, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useEmergencyGuessed, useEmergencyNumber, useStore, useT, useVaultStatus } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, Card, Dialog, TextField } from '@/ui';
import { people } from '../journal';
import links from '../links.json';
import type { Person } from '../types';
import '../wellbeing.css';

const digits = (s: string) => s.replace(/[\s().\-/]/g, '');

/** On every page of this area, locked or not. `gently` is used beside a note, and never says why it is there. */
export function Support({ gently }: { gently?: boolean }) {
  const t = useT();
  const known = useEmergencyNumber();
  const guessed = useEmergencyGuessed();
  const number = known ?? '112';
  const open = useVaultStatus() === 'unlocked';
  const { entries } = useStore(people);
  const [leaving, setLeaving] = useState(false);
  const [editing, setEditing] = useState<{ id: string; value?: Person }>();
  return (
    <Card title={t('wellbeing.support')} className="wellbeing-support">
      <div className="ll-stack">
        <p>{t(gently ? 'wellbeing.support.gently' : 'wellbeing.support.body')}</p>
        {open && entries.length > 0 && (
          <ul className="wellbeing-people">
            {entries.map(({ key, value }) => (
              <li key={key}>
                <a className="ll-button ll-button--secondary" href={`tel:${digits(value.phone)}`}><Phone size={20} aria-hidden />{t('wellbeing.support.call', { name: value.name })}</a>
                <Button variant="quiet" onClick={() => setEditing({ id: key, value })}>{t('wellbeing.edit')}<span className="ll-visually-hidden"> {value.name}</span></Button>
              </li>
            ))}
          </ul>
        )}
        {open ? !gently && <div><Button icon={Plus} onClick={() => setEditing({ id: crypto.randomUUID() })}>{t('wellbeing.support.add')}</Button></div>
          : <p className="ll-muted">{t('wellbeing.support.locked')}</p>}
        <div className="wellbeing-support__out">
          <Button icon={ExternalLink} onClick={() => setLeaving(true)}>{t('wellbeing.support.helpline')}</Button>
          <a className="ll-button ll-button--secondary" href={`tel:${number.replaceAll('#', '%23')}`}><Phone size={20} aria-hidden />{t('wellbeing.support.emergency', { number })}</a>
        </div>
        <p className="ll-small ll-muted">{t('wellbeing.support.danger')} {(guessed || !known) && t(known ? 'wellbeing.support.guessed' : 'wellbeing.support.unknown')}</p>
      </div>
      {leaving && <LeaveDialog onClose={() => setLeaving(false)} />}
      {editing && <PersonDialog {...editing} onClose={() => setEditing(undefined)} />}
    </Card>
  );
}

/** The only link out of LifeLink here. It says who, and opens a new tab: never a frame. As in Learn. */
function LeaveDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const online = useOnline();
  const { name, url } = links.helplines;
  return (
    <Dialog
      title={t('wellbeing.leave.title')}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{t('wellbeing.leave.stay')}</Button>
          {/* Closed only after the browser has followed the link: closing removes it from the page. */}
          <a className="ll-button ll-button--primary" href={url} target="_blank" rel="noopener noreferrer" onClick={() => setTimeout(onClose, 0)}>
            <ExternalLink size={20} aria-hidden />{t('wellbeing.leave.go')}
          </a>
        </>
      }
    >
      <p><strong>{t('wellbeing.leave.to', { name })}</strong><br />{new URL(url).host}</p>
      {!online && <Banner tone="warn">{t('wellbeing.leave.offline')}</Banner>}
      <p>{t('wellbeing.leave.body')}</p>
    </Dialog>
  );
}

function PersonDialog({ id, value, onClose }: { id: string; value?: Person; onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState(value?.name ?? '');
  const [phone, setPhone] = useState(value?.phone ?? '');
  const [error, setError] = useState<{ name?: string; phone?: string }>({});
  const [failed, setFailed] = useState(false);
  const run = (work: Promise<void>) => void work.then(onClose, () => setFailed(true));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { name: name.trim() ? undefined : 'wellbeing.nameError', phone: /^\+?\d{2,15}$/.test(digits(phone)) ? undefined : 'wellbeing.support.phoneError' };
    setError(next);
    if (!next.name && !next.phone) run(people.put(id, { name: name.trim(), phone: phone.trim() }));
  };
  return (
    <Dialog title={t(value ? 'wellbeing.support.edit' : 'wellbeing.support.add')} onClose={onClose}>
      <form className="ll-stack" onSubmit={submit} noValidate>
        <TextField label={t('wellbeing.support.name')} hint={t('wellbeing.support.nameHint')} value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} error={error.name && t(error.name)} />
        <TextField label={t('wellbeing.support.phone')} type="tel" value={phone} autoComplete="off" onChange={(e) => setPhone(e.target.value)} error={error.phone && t(error.phone)} />
        {failed && <Banner tone="danger" live>{t('wellbeing.saveFailed')}</Banner>}
        <div className="ll-dialog__actions">
          {value && <Button variant="danger" onClick={() => run(people.delete(id))}>{t('wellbeing.remove')}</Button>}
          <Button type="submit" variant="primary">{t('common.save')}</Button>
        </div>
      </form>
    </Dialog>
  );
}
