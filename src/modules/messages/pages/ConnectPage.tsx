import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useProfile, useT, useVaultStatus } from '@/core';
import { Banner, Button, ButtonLink, Card, PageHeader, SegmentedControl, TextField, VaultGate } from '@/ui';
import { account } from '../account';
import { builtInServer, useErrorText } from '../common';
import { connection } from '../connection';
import { parseServer, type Server } from '../lib/address';
import { errorCode, type ErrorCode } from '../lib/errors';
import { checkServer, register, signIn } from '../lib/http';
import { useValue } from '../lib/observable';

const MIN_PASSWORD = 10;

export default function ConnectPage() {
  const t = useT();
  const current = useValue(account);
  const vault = useVaultStatus();
  const [server, setServer] = useState<Server>();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PageHeader title={t('messages.connect.title')} intro={server ? undefined : t('messages.connect.intro')} back={{ to: '/messages', label: t('messages.name') }} />
      {current && !busy ? (
        <Banner>
          <p>{t('messages.connect.already', { address: current.userId })}</p>
          <ButtonLink to="/messages/account">{t('messages.account')}</ButtonLink>
        </Banner>
      ) : (
        <div className="ll-stack">
          {vault !== 'unlocked' && <p className="ll-measure">{t('messages.connect.passcode')}</p>}
          <VaultGate>
            {server
              ? <AccountForm server={server} onBack={() => setServer(undefined)} onBusy={setBusy} />
              : <ServerForm onFound={setServer} />}
          </VaultGate>
        </div>
      )}
    </>
  );
}

function ServerForm({ onFound }: { onFound: (server: Server) => void }) {
  const t = useT();
  const errorText = useErrorText();
  const [text, setText] = useState(() => builtInServer()?.host ?? '');
  const [checking, setChecking] = useState<string>();
  const [error, setError] = useState<ErrorCode>();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setError(undefined);
    try {
      const server = parseServer(text);
      setChecking(server.host);
      await checkServer(server.url);
      return onFound(server);
    } catch (e) {
      setError(errorCode(e));
    }
    setChecking(undefined);
  };
  return (
    <Card className="ll-measure">
      <form className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
        <TextField
          label={t('messages.connect.address')}
          hint={t('messages.connect.addressHint')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          error={error && errorText(error)}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <p className="ll-muted ll-small">{t('messages.connect.willContact')}</p>
        <div className="ll-row">
          <Button type="submit" variant="primary" disabled={!!checking}>{t('common.continue')}</Button>
          {checking && <span role="status">{t('messages.connect.checking', { host: checking })}</span>}
        </div>
      </form>
    </Card>
  );
}

type Field = 'invitation' | 'username' | 'password' | 'repeat' | 'form';
const FIELD_OF: Partial<Record<ErrorCode, Field>> = {
  'bad-token': 'invitation', 'name-taken': 'username', 'name-bad': 'username', 'password-weak': 'password', 'wrong-login': 'password',
};

function AccountForm({ server, onBack, onBusy }: { server: Server; onBack: () => void; onBusy: (busy: boolean) => void }) {
  const t = useT();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const name = useProfile()?.name ?? '';
  const [mode, setMode] = useState<'new' | 'have'>('new');
  const [invitation, setInvitation] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<{ field: Field; text: string }>();
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const errorFor = (field: Field) => (error?.field === field ? error.text : undefined);
  const isNew = mode === 'new';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const wrong = (field: Field, text: string) => setError({ field, text });
    if (isNew && !invitation.trim()) return wrong('invitation', errorText('bad-token'));
    if (isNew ? !/^[a-z0-9._=-]+$/.test(username.trim().toLowerCase()) : !username.trim()) return wrong('username', errorText('name-bad'));
    if (isNew && password.length < MIN_PASSWORD) return wrong('password', t('messages.connect.passwordBad'));
    if (!password) return wrong('password', errorText('wrong-login'));
    if (isNew && password !== repeat) return wrong('repeat', t('messages.connect.repeatBad'));
    setBusy(true);
    onBusy(true);
    setError(undefined);
    try {
      const credentials = isNew ? await register(server.url, { username, password, invitation }) : await signIn(server.url, username, password);
      const messaging = await connection.adopt(server.url, credentials);
      // If this fails now, the account page and the banner in Messages still offer it.
      await messaging.keys.prepare(password).catch(() => undefined);
      await navigate(messaging.keys.safety.get() === 'ok' ? '/messages' : '/messages/recovery', { replace: true });
    } catch (e) {
      const code = errorCode(e);
      // The account exists and is saved, only opening it failed. That page says why and lets them try again.
      if (account.get()) return void (await navigate('/messages', { replace: true }));
      setError({ field: FIELD_OF[code] ?? 'form', text: errorText(code) });
      setBusy(false);
      onBusy(false);
    }
  };

  return (
    <div className="messages-connect">
      <Card>
        <form className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
          <h2 ref={heading} tabIndex={-1}>{t('messages.connect.found', { host: server.host })}</h2>
          <SegmentedControl
            label={t('messages.connect.how')}
            value={mode}
            onChange={(m) => { setMode(m); setError(undefined); }}
            options={[{ value: 'new', label: t('messages.connect.new') }, { value: 'have', label: t('messages.connect.have') }]}
          />
          {isNew && (
            <TextField
              label={t('messages.connect.invitation')} hint={t('messages.connect.invitationHint')} error={errorFor('invitation')}
              value={invitation} onChange={(e) => setInvitation(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false}
            />
          )}
          <TextField
            label={t(isNew ? 'messages.connect.username' : 'messages.connect.usernameHave')}
            hint={isNew ? t('messages.connect.usernameHint') : undefined}
            error={errorFor('username')} value={username} onChange={(e) => setUsername(e.target.value)}
            autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={200}
          />
          <TextField
            label={t('messages.connect.password')} hint={isNew ? t('messages.connect.passwordHint') : undefined} type="password"
            error={errorFor('password')} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isNew ? 'new-password' : 'current-password'}
          />
          {isNew && (
            <TextField
              label={t('messages.connect.repeat')} type="password" error={errorFor('repeat')}
              value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password"
            />
          )}
          {errorFor('form') && <Banner tone="danger" live>{errorFor('form')}</Banner>}
          <div className="ll-row">
            <Button type="submit" variant="primary" disabled={busy}>{t(busy ? 'messages.connect.busy' : isNew ? 'messages.connect.create' : 'messages.connect.signIn')}</Button>
            <Button variant="quiet" onClick={onBack} disabled={busy}>{t('messages.connect.change')}</Button>
          </div>
          {busy && <p className="ll-muted ll-small" role="status">{t('messages.openingSlow')}</p>}
        </form>
      </Card>
      <Card title={t('messages.connect.sees.title', { host: server.host })}>
        <ul className="messages-sees">
          <li><Check size={20} aria-hidden />{t('messages.connect.sees.1', { name })}</li>
          <li><Check size={20} aria-hidden />{t('messages.connect.sees.2')}</li>
          <li><X size={20} aria-hidden />{t('messages.connect.sees.3')}</li>
        </ul>
      </Card>
    </div>
  );
}
