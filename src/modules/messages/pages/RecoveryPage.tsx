import { Copy, Download } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatDate, useT } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, ButtonLink, Card, Checkbox, Dialog, PageHeader, TextArea, TextField, useToast } from '@/ui';
import { account } from '../account';
import { Gate, useErrorText } from '../common';
import { useValue } from '../lib/observable';
import type { Messaging } from '../live/messaging';

export default function RecoveryPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('messages.recovery.title')} back={{ to: '/messages', label: t('messages.name') }} />
      <Gate>{(messaging) => <Recovery messaging={messaging} />}</Gate>
    </>
  );
}

function Recovery({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const errorText = useErrorText();
  const safety = useValue(messaging.keys.safety);
  const server = useValue(account)?.server;
  // Shown until the member says it is kept, even though the state behind it has already become "ok".
  const [made, setMade] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState<number>();
  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };
  const make = () => run(async () => setMade(await messaging.keys.createRecovery()));

  if (made) return <NewKey value={made} id={messaging.me} />;
  return (
    <div className="ll-stack ll-measure">
      {restored !== undefined && (
        <Banner tone="ok" live>
          <p>{restored > 0 ? t('messages.recovery.restored', { count: restored }) : t('messages.recovery.restoredNone')}</p>
          <ButtonLink to="/messages">{t('messages.home.open')}</ButtonLink>
        </Banner>
      )}
      {safety === 'checking' && <p role="status">{t('messages.recovery.checking')}</p>}
      {safety === 'none' && (
        <Card title={t('messages.recovery.noneTitle')}>
          <div className="ll-stack">
            <p>{t('messages.recovery.none')}</p>
            <p>{t('messages.recovery.explain')}</p>
            <div className="ll-row">
              <Button variant="primary" disabled={busy} onClick={() => void make()}>{t(busy ? 'messages.recovery.busy' : 'messages.recovery.make')}</Button>
              <ButtonLink to="/messages" variant="quiet">{t('messages.recovery.later')}</ButtonLink>
            </div>
          </div>
        </Card>
      )}
      {safety === 'restore' && restored === undefined && (
        <>
          <Restore busy={busy} onSubmit={(key) => run(async () => setRestored(await messaging.keys.restore(key)))} />
          <Card title={t('messages.recovery.other')}>
            <div className="ll-stack">
              <p>{t('messages.recovery.otherBody')}</p>
              <div><Button disabled={busy} onClick={() => void messaging.keys.compareOwn().catch(() => setError(t('messages.recovery.otherFailed')))}>{t('messages.details.compare')}</Button></div>
            </div>
          </Card>
          <StartAfresh messaging={messaging} onMade={setMade} />
        </>
      )}
      {safety === 'ok' && (
        <Card title={t('messages.recovery.title')}>
          <div className="ll-stack">
            <p>{t('messages.recovery.ok', { host: server ? new URL(server).host : '' })}</p>
            <p>{t('messages.recovery.newBody')}</p>
            <div><Button disabled={busy} onClick={() => void make()}>{t(busy ? 'messages.recovery.busy' : 'messages.recovery.new')}</Button></div>
          </div>
        </Card>
      )}
      {error && <Banner tone="danger" live>{error}</Banner>}
    </div>
  );
}

function Restore({ busy, onSubmit }: { busy: boolean; onSubmit: (key: string) => void }) {
  const t = useT();
  const [key, setKey] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(key);
  };
  return (
    <Card title={t('messages.recovery.restoreTitle')}>
      <form className="ll-stack" onSubmit={submit} noValidate>
        <p>{t('messages.recovery.restore')}</p>
        <TextArea
          label={t('messages.recovery.field')} hint={t('messages.recovery.fieldHint')} className="messages-key" rows={3}
          value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false}
        />
        <div><Button type="submit" variant="primary" disabled={busy || !key.trim()}>{t(busy ? 'messages.recovery.busy' : 'messages.recovery.go')}</Button></div>
      </form>
    </Card>
  );
}

function NewKey({ value, id }: { value: string; id: string }) {
  const t = useT();
  const toast = useToast();
  const [kept, setKept] = useState(false);
  const copy = async () => toast(t((await platform.share.copy(value)) ? 'messages.recovery.copied' : 'messages.item.copyFailed'));
  const save = () => {
    const text = t('messages.recovery.fileText', { id, key: value, date: formatDate(new Date()) });
    platform.files.save('lifelink-recovery-key.txt', new Blob([text], { type: 'text/plain' }));
  };
  return (
    <Card title={t('messages.recovery.yours')} className="ll-measure">
      <div className="ll-stack">
        <p>{t('messages.recovery.once')}</p>
        <p className="messages-key messages-key--shown" data-testid="recovery-key">{value}</p>
        <div className="ll-row">
          <Button icon={Copy} onClick={() => void copy()}>{t('messages.recovery.copy')}</Button>
          <Button icon={Download} onClick={save}>{t('messages.recovery.save')}</Button>
        </div>
        <Checkbox label={t('messages.recovery.kept')} checked={kept} onChange={setKept} />
        <div>{kept ? <ButtonLink to="/messages" variant="primary">{t('common.done')}</ButtonLink> : <Button variant="primary" disabled>{t('common.done')}</Button>}</div>
      </div>
    </Card>
  );
}

function StartAfresh({ messaging, onMade }: { messaging: Messaging; onMade: (key: string) => void }) {
  const t = useT();
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      onMade(await messaging.keys.startAfresh(password));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  return (
    <>
      <div><Button variant="quiet" onClick={() => setOpen(true)}>{t('messages.recovery.lost')}</Button></div>
      {open && (
        <Dialog
          title={t('messages.recovery.lost')}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" form="start-afresh" variant="danger" disabled={busy || !password}>{t(busy ? 'messages.recovery.busy' : 'messages.recovery.lostAction')}</Button>
            </>
          }
        >
          <form id="start-afresh" className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
            <p>{t('messages.recovery.lostBody')}</p>
            <TextField
              label={t('messages.connect.password')} type="password" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} error={error}
            />
          </form>
        </Dialog>
      )}
    </>
  );
}
