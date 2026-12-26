import { Check, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAccount, useChannelState, useProfile, useT } from '@/core';
import { platform, type PermissionState } from '@/platform';
import { Banner, Button, ButtonLink, Card, Dialog, ListRow, PageHeader, Select, Switch, Tag, TextArea, TextField, useToast, VaultGate } from '@/ui';
import { peopleInMessages } from '../alert';
import { changeDetails, emptyDetails, isReady, noteConfirmed, useDetails } from '../details';
import { cleanPhone, metres } from '../message';
import { EmergencyCall } from '../parts/EmergencyCall';
import type { Contact, Details } from '../types';
import '../safety.css';

export default function SetupPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('safety.setup.title')} intro={t('safety.setup.intro')} back={{ to: '/safety', label: t('safety.name') }} />
      <VaultGate><Setup /></VaultGate>
    </>
  );
}

/** Saves one change and says whether it worked. */
function useSave() {
  const t = useT();
  const toast = useToast();
  return async (change: (d: Details) => Details, done = 'common.saved'): Promise<boolean> => {
    try {
      await changeDetails(change);
      toast(t(done));
      return true;
    } catch {
      toast(t('safety.saveFailed'));
      return false;
    }
  };
}

function Setup() {
  const t = useT();
  const profile = useProfile();
  const state = useDetails();
  const save = useSave();
  if (state.status === 'loading') return <p>{t('common.loading')}</p>;
  if (state.status === 'unreadable') return <Banner tone="danger" title={t('safety.unreadable.title')}>{t('safety.unreadable.body')}</Banner>;
  const mine = state.status === 'ready' ? state.details : undefined;
  const now = mine ?? emptyDetails(profile?.name);
  return (
    <div className="safety-setup">
      <Banner tone="info" title={t('safety.setup.weaker.title')}>{t('safety.setup.weaker.body')}</Banner>
      {!now.trusted && (
        <Banner tone="warn" title={t('safety.untrusted.title')}>
          <p>{t('safety.setup.review')}</p>
          <Button onClick={() => void save((d) => ({ ...d, trusted: true }))}>{t('safety.setup.reviewed')}</Button>
        </Banner>
      )}
      <You mine={mine} now={now} />
      <Contacts now={now} blocked={!mine?.name} />
      <Card title={t('safety.setup.number')}><EmergencyCall /></Card>
      <Location />
      <DeviceCheck now={now} blocked={!mine?.name} />
      <Card title={t('safety.setup.choices')}>
        <div className="ll-stack">
          <SavedSwitch label={t('safety.preview.link')} hint={t('safety.preview.linkHint')} saved={now.geoLink} disabled={!mine} save={(geoLink) => save((d) => ({ ...d, geoLink }))} />
          <SavedSwitch label={t('safety.setup.unconfirmed')} hint={t('safety.setup.unconfirmedHint')} saved={now.allowUnconfirmed} disabled={!mine} save={(allowUnconfirmed) => save((d) => ({ ...d, allowUnconfirmed }))} />
        </div>
      </Card>
      {mine && isReady(mine) && (
        <Card title={t('safety.setup.ready')}>
          <div className="ll-stack">
            <p>{t('safety.setup.readyBody')}</p>
            <div><ButtonLink to="/safety/practice" variant="primary">{t('safety.practice.title')}</ButtonLink></div>
          </div>
        </Card>
      )}
    </div>
  );
}

/** Moves at once, and back again if it could not be saved. */
function SavedSwitch({ saved, save, ...rest }: { label: string; hint: string; disabled: boolean; saved: boolean; save: (on: boolean) => Promise<boolean> }) {
  const [on, setOn] = useState(saved);
  return <Switch {...rest} checked={on} onChange={(next) => { setOn(next); void save(next).then((ok) => ok || setOn(!next)); }} />;
}

function You({ mine, now }: { mine?: Details; now: Details }) {
  const t = useT();
  const save = useSave();
  const account = useAccount();
  const [name, setName] = useState(now.name);
  const [phone, setPhone] = useState(now.phone ?? '');
  const [facts, setFacts] = useState(now.facts ?? '');
  const [error, setError] = useState<{ name?: string; phone?: string }>({});
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = phone.trim() ? cleanPhone(phone) : undefined;
    const next = { name: name.trim() ? undefined : 'safety.you.nameError', phone: phone.trim() && !clean ? 'safety.phoneError' : undefined };
    setError(next);
    if (next.name || next.phone) return;
    void save((d) => ({ ...d, name: name.trim(), phone: clean, facts: facts.trim() || undefined }));
  };
  return (
    <Card title={t('safety.you.title')} action={mine?.name && <Done />}>
      <form className="ll-stack" onSubmit={submit} noValidate>
        <p className="ll-muted">{t('safety.you.body')}</p>
        <TextField label={t('safety.you.name')} hint={t('safety.you.nameHint')} value={name} maxLength={60} autoComplete="name" onChange={(e) => setName(e.target.value)} error={error.name && t(error.name)} />
        <TextField label={t('safety.you.phone')} hint={t('safety.phoneHint')} optional type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={error.phone && t(error.phone)} />
        <TextArea label={t('safety.you.facts')} hint={t('safety.you.factsHint')} optional maxLength={160} value={facts} onChange={(e) => setFacts(e.target.value)} />
        {account.status === 'signed-in' && <p className="ll-muted">{t('safety.you.member', { id: account.address })}</p>}
        <div><Button type="submit" variant={mine?.name ? 'secondary' : 'primary'}>{t('common.save')}</Button></div>
      </form>
    </Card>
  );
}
function Done() {
  const t = useT();
  return <Tag tone="ok"><Check size={16} aria-hidden />{t('safety.setup.done')}</Tag>;
}

function Contacts({ now, blocked }: { now: Details; blocked: boolean }) {
  const t = useT();
  const [editing, setEditing] = useState<Contact>();
  return (
    <Card title={t('safety.contacts.title')} action={now.contacts.length > 0 && <Done />}>
      <div className="ll-stack">
        <p className="ll-muted">{t('safety.contacts.body')}</p>
        {now.contacts.length > 0 && (
          <ul className="ll-list safety-contacts">
            {now.contacts.map((c) => (
              <ListRow key={c.id} title={c.name} detail={[c.phone, c.address].filter(Boolean).join(', ')} end={t('safety.contacts.edit')} onClick={() => setEditing(c)} />
            ))}
          </ul>
        )}
        {blocked ? <p>{t('safety.contacts.first')}</p> : (
          <div><Button icon={Plus} variant={now.contacts.length ? 'secondary' : 'primary'} onClick={() => setEditing({ id: crypto.randomUUID(), name: '' })}>{t('safety.contacts.add')}</Button></div>
        )}
        {now.contacts.filter((c) => c.phone).length > 1 && <p className="ll-muted">{t('safety.contacts.group')}</p>}
      </div>
      {editing && <ContactDialog contact={editing} known={now.contacts.some((c) => c.id === editing.id)} onClose={() => setEditing(undefined)} />}
    </Card>
  );
}

function ContactDialog({ contact, known, onClose }: { contact: Contact; known: boolean; onClose: () => void }) {
  const t = useT();
  const save = useSave();
  const channel = useChannelState();
  const [name, setName] = useState(contact.name);
  const [phone, setPhone] = useState(contact.phone ?? '');
  const [address, setAddress] = useState(contact.address ?? '');
  const [error, setError] = useState<{ name?: string; phone?: string }>({});
  const people = channel.ready ? peopleInMessages() : [];
  const options = [
    { value: '', label: t('safety.contacts.noMessages') },
    ...people.map((p) => ({ value: p.address, label: `${p.name} (${p.address})` })),
    ...(contact.address && !people.some((p) => p.address === contact.address) ? [{ value: contact.address, label: contact.address }] : []),
  ];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = phone.trim() ? cleanPhone(phone) : undefined;
    const next = {
      name: name.trim() ? undefined : 'safety.contacts.nameError',
      phone: phone.trim() && !clean ? 'safety.phoneError' : !clean && !address ? 'safety.contacts.wayError' : undefined,
    };
    setError(next);
    if (next.name || next.phone) return;
    const made: Contact = { id: contact.id, name: name.trim(), phone: clean, address: address || undefined };
    if (await save((d) => ({ ...d, contacts: known ? d.contacts.map((c) => (c.id === made.id ? made : c)) : [...d.contacts, made] }))) onClose();
  };
  return (
    <Dialog title={t(known ? 'safety.contacts.editTitle' : 'safety.contacts.add')} onClose={onClose}>
      <form className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
        <TextField label={t('safety.contacts.name')} value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} error={error.name && t(error.name)} />
        <TextField label={t('safety.contacts.phone')} hint={t('safety.phoneHint')} type="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} error={error.phone && t(error.phone)} />
        {options.length > 1 && <Select label={t('safety.contacts.messages')} hint={t('safety.contacts.messagesHint')} options={options} value={address} onChange={(e) => setAddress(e.target.value)} />}
        <div className="ll-dialog__actions">
          {known && <Button variant="danger" onClick={() => void save((d) => ({ ...d, contacts: d.contacts.filter((c) => c.id !== contact.id) }), 'safety.contacts.removed').then((ok) => ok && onClose())}>{t('safety.contacts.remove')}</Button>}
          <Button type="submit" variant="primary">{t('common.save')}</Button>
        </div>
      </form>
    </Dialog>
  );
}

function Location() {
  const t = useT();
  const [permission, setPermission] = useState<PermissionState>();
  const [result, setResult] = useState<string>();
  const [busy, setBusy] = useState(false);
  useEffect(() => void platform.geolocation.getPermission().then(setPermission), []);
  const measure = async () => {
    setBusy(true);
    const r = await platform.geolocation.getCurrent();
    setResult(r.ok ? t('safety.location.works', { accuracy: metres(r.position.accuracy) }) : t(`safety.position.${r.reason}`));
    setPermission(r.ok ? 'granted' : await platform.geolocation.getPermission());
    setBusy(false);
  };
  return (
    <Card title={t('safety.location.title')} action={permission === 'granted' && <Done />}>
      <div className="ll-stack">
        <p className="ll-muted">{t('safety.location.body')}</p>
        {permission === 'denied' && <Banner tone="warn">{t('safety.position.denied')}</Banner>}
        <div><Button disabled={busy} onClick={() => void measure()}>{t(busy ? 'safety.location.busy' : permission === 'granted' ? 'safety.location.test' : 'safety.location.allow')}</Button></div>
        <p role="status">{permission !== 'denied' && result}</p>
      </div>
    </Card>
  );
}

function DeviceCheck({ now, blocked }: { now: Details; blocked: boolean }) {
  const t = useT();
  const save = useSave();
  const profile = useProfile();
  const [available, setAvailable] = useState<boolean>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => void platform.deviceCheck.isAvailable().then(setAvailable), []);
  const add = async () => {
    setBusy(true);
    setFailed(false);
    const check = await platform.deviceCheck.setUp(`${t('safety.name')}: ${now.name || profile?.name || ''}`);
    if (check && (await save((d) => ({ ...d, check })))) noteConfirmed('device');
    else setFailed(true);
    setBusy(false);
  };
  const remove = async () => {
    const old = now.check;
    if ((await save((d) => ({ ...d, check: undefined }))) && old) await platform.deviceCheck.forget(old);
  };
  return (
    <Card title={t('safety.check.title')} action={now.check && <Done />}>
      <div className="ll-stack">
        <p className="ll-muted">{t('safety.check.body')}</p>
        {failed && <Banner tone="warn" live>{t('safety.check.failed')}</Banner>}
        {now.check ? (
          <>
            <p>{t('safety.check.on')}</p>
            <div><Button onClick={() => void remove()}>{t('safety.check.remove')}</Button></div>
          </>
        ) : available === false ? <p>{t('safety.check.none')}</p>
          : blocked ? <p>{t('safety.contacts.first')}</p>
          : <div><Button disabled={busy || !available} onClick={() => void add()}>{t('safety.check.add')}</Button></div>}
      </div>
    </Card>
  );
}
