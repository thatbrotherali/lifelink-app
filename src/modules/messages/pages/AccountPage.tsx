import { Copy } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { formatDate, useT } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, ButtonLink, Card, Dialog, ListRow, PageHeader, Switch, Tag, TextField, useToast } from '@/ui';
import { account, updateAccount, type Account } from '../account';
import { Gate, useErrorText } from '../common';
import { connection, phase } from '../connection';
import { useValue } from '../lib/observable';
import type { Messaging } from '../live/messaging';

export default function AccountPage() {
  const t = useT();
  const current = useValue(account);
  const p = useValue(phase);
  const messaging = p.is === 'open' ? p.messaging : undefined;
  return (
    <>
      <PageHeader title={t('messages.account.title')} back={{ to: '/messages', label: t('messages.name') }} />
      <div className="messages-account">
        {current && <Yours current={current} />}
        {/* Without a running session this says why; what does not need one stays usable. */}
        {!messaging && <Gate>{() => null}</Gate>}
        {messaging && current && (
          <>
            <Safety messaging={messaging} />
            <Choices messaging={messaging} current={current} />
            <Devices messaging={messaging} />
            <Blocked messaging={messaging} />
          </>
        )}
        {current && (
          <Card flush>
            <div className="messages-rows">
              <SignOut messaging={messaging} />
              {messaging && <DeleteAccount messaging={messaging} />}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}

function Row({ title, detail, children }: { title: string; detail: ReactNode; children: ReactNode }) {
  return (
    <div className="messages-row">
      <div><strong>{title}</strong><p className="ll-muted ll-small">{detail}</p></div>
      {children}
    </div>
  );
}

function Yours({ current }: { current: Account }) {
  const t = useT();
  const toast = useToast();
  const copy = async () => toast(t((await platform.share.copy(current.userId)) ? 'messages.account.copied' : 'messages.item.copyFailed'));
  return (
    <Card title={t('messages.account.yours')}>
      <div className="ll-stack">
        <dl className="messages-facts">
          <div><dt>{t('messages.account.id')}</dt><dd>{current.userId}</dd></div>
          <div><dt>{t('messages.account.server')}</dt><dd>{new URL(current.server).host}</dd></div>
        </dl>
        <div><Button icon={Copy} onClick={() => void copy()}>{t('messages.account.copy')}</Button></div>
        <Switch
          label={t('messages.account.onCard')} hint={t('messages.account.onCardHint')}
          checked={current.onCard} onChange={(onCard) => void updateAccount({ onCard })}
        />
      </div>
    </Card>
  );
}

function Safety({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const safety = useValue(messaging.keys.safety);
  const body = safety === 'ok' ? t('messages.recovery.ok', { host: new URL(messaging.client.baseUrl).host }) : t(`messages.recovery.${safety}`);
  return (
    <Card title={t('messages.account.recovery')}>
      <div className="ll-stack">
        <p>{body}</p>
        {safety !== 'checking' && (
          <div>
            <ButtonLink to="/messages/recovery" variant={safety === 'ok' ? 'secondary' : 'primary'}>
              {t(safety === 'none' ? 'messages.recovery.make' : safety === 'restore' ? 'messages.recovery.enter' : 'messages.recovery.new')}
            </ButtonLink>
          </div>
        )}
      </div>
    </Card>
  );
}

function Choices({ messaging, current }: { messaging: Messaging; current: Account }) {
  const t = useT();
  const [relay, setRelay] = useState<boolean>();
  useEffect(() => void messaging.calls.hasRelay().then(setRelay), [messaging]);
  return (
    <Card title={t('messages.account.choices')}>
      <div className="ll-stack">
        <Switch label={t('messages.account.receipts')} hint={t('messages.account.receiptsHint')} checked={current.receipts} onChange={(receipts) => void messaging.change({ receipts })} />
        <Switch label={t('messages.account.whileLocked')} hint={t('messages.account.whileLockedHint')} checked={current.whileLocked} onChange={(whileLocked) => void messaging.change({ whileLocked })} />
        <Switch
          label={t('messages.account.relay')}
          hint={t('messages.account.relayHint')}
          checked={current.relayCalls} onChange={(relayCalls) => void messaging.change({ relayCalls })}
        />
        {relay === false && current.relayCalls && <Banner tone="warn" live>{t('messages.account.relayMissing')}</Banner>}
      </div>
    </Card>
  );
}

function Devices({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const safety = useValue(messaging.keys.safety);
  const [list, setList] = useState<Awaited<ReturnType<typeof messaging.keys.devices>>>();
  useEffect(() => {
    let live = true;
    void messaging.keys.devices().then((d) => live && setList(d), () => undefined);
    return () => { live = false; };
  }, [messaging, safety]);
  if (!list) return null;
  return (
    <Card flush title={t('messages.account.devices')} className="messages-listcard">
      <ul className="ll-list">
        {list.map((d) => (
          <ListRow
            key={d.id}
            title={`${d.name} (${d.id})`}
            detail={d.current ? t('messages.account.thisDevice') : d.seen ? t('messages.account.deviceSeen', { date: formatDate(new Date(d.seen)) }) : undefined}
            end={<Tag tone={d.verified ? 'ok' : 'neutral'}>{t(d.verified ? 'messages.account.deviceOk' : 'messages.account.deviceNot')}</Tag>}
          />
        ))}
      </ul>
      {list.length > 1 && <p className="ll-muted ll-small messages-pad">{t('messages.account.deviceHelp')}</p>}
    </Card>
  );
}

function Blocked({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const toast = useToast();
  const errorText = useErrorText();
  useValue(messaging.version);
  const list = messaging.blocked();
  return (
    <Card flush title={t('messages.account.blocked')} className="messages-listcard">
      {list.length === 0 ? <p className="ll-muted messages-pad">{t('messages.account.blockedNone')}</p> : (
        <ul className="ll-list">
          {list.map((id) => (
            <ListRow key={id} title={id} end={<Button onClick={() => void messaging.unblock(id).catch((e: unknown) => toast(errorText(e)))}>{t('messages.account.unblock')}</Button>} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function SignOut({ messaging }: { messaging?: Messaging }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const safe = messaging?.keys.safety.get() === 'ok';
  const waiting = messaging?.outbox.items.get().filter((i) => !i.eventId).length ?? 0;
  const go = async (anyway: boolean) => {
    setBusy(true);
    try {
      const told = await connection.signOut(anyway);
      toast(t(told ? 'messages.account.signedOut' : 'messages.account.signedOutLocal'));
      await navigate('/messages', { replace: true });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <Row title={t('messages.account.signOut')} detail={t('messages.account.signOutDetail')}>
      <Button onClick={() => { setFailed(false); setOpen(true); }}>{t('messages.account.signOut')}</Button>
      {open && (
        <Dialog
          title={t('messages.account.signOutTitle')}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
              {failed
                ? <Button variant="danger" disabled={busy} onClick={() => void go(true)}>{t('messages.account.signOutLocal')}</Button>
                : <Button variant="danger" disabled={busy} onClick={() => void go(false)}>{t('messages.account.signOut')}</Button>}
            </>
          }
        >
          <p>{t('messages.account.signOutDetail')} {safe && t('messages.account.signOutOk')}</p>
          {!safe && (
            <Banner tone="warn">
              <p>{t('messages.account.signOutLost')}</p>
              {messaging && <ButtonLink to="/messages/recovery">{t('messages.account.recovery')}</ButtonLink>}
            </Banner>
          )}
          {waiting > 0 && <Banner tone="warn">{t('messages.account.signOutQueue', { count: waiting })}</Banner>}
          {failed && <Banner tone="danger" live>{t('messages.account.signOutFailed')}</Banner>}
        </Dialog>
      )}
    </Row>
  );
}

function DeleteAccount({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const toast = useToast();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await messaging.deleteAccount(password);
      await connection.signOut(true);
      toast(t('messages.account.deleted'));
      await navigate('/messages', { replace: true });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  return (
    <Row title={t('messages.account.delete')} detail={t('messages.account.deleteDetail')}>
      <Button variant="danger" onClick={() => setOpen(true)}>{t('messages.account.delete')}</Button>
      {open && (
        <Dialog
          title={t('messages.account.deleteTitle')}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" form="delete-account" variant="danger" disabled={busy || !password}>{t('messages.account.deleteAction')}</Button>
            </>
          }
        >
          <form id="delete-account" className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
            <p>{t('messages.account.deleteBody')}</p>
            <TextField label={t('messages.connect.password')} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
          </form>
        </Dialog>
      )}
    </Row>
  );
}
