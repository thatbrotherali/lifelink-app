import { Fingerprint, LockKeyhole } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useT, useVaultStatus } from '@/core/react';
import { MIN_PASSCODE_LENGTH, vault, VaultError } from '@/core/vault';
import { platform } from '@/platform';
import { Banner, Button, Card, Checkbox, EmptyState, TextField } from './components';

const errorKey = (error: unknown) => {
  const code = error instanceof VaultError ? error.code : 'other';
  return ['wrong-passcode', 'too-short', 'exists', 'unavailable', 'device'].includes(code)
    ? `vault.error.${code}`
    : 'vault.error.other';
};

/** What waits behind the passcode, in the page's own words, such as "Your 3 hours are safe." */
export interface Waiting { unset: string; locked: string }

/**
 * Shows its children only while the private space is open; otherwise helps the member open it, here on the page.
 * With `waiting` it says what is behind it, and a first passcode can be chosen at once.
 */
export function VaultGate({ children, waiting }: { children: ReactNode; waiting?: Waiting }) {
  const t = useT();
  const status = useVaultStatus();
  const [settingUp, setSettingUp] = useState(false);
  if (status === 'unlocked') return children;
  if (status === 'loading') return <p>{t('common.loading')}</p>;
  if (status === 'unavailable')
    return <Banner tone="warn" title={t('vault.unavailable.title')}>{t('vault.unavailable.body')}</Banner>;
  if (status === 'locked')
    return (
      <Card title={waiting?.locked ?? t('vault.locked.title')} className="ll-measure">
        <UnlockForm />
      </Card>
    );
  if (waiting)
    return (
      <Card title={waiting.unset} className="ll-measure">
        <div className="ll-stack"><p>{t('vault.unset.body')}</p><PasscodeForm /></div>
      </Card>
    );
  return settingUp ? (
    <Card title={t('vault.unset.action')} className="ll-measure">
      <PasscodeForm onCancel={() => setSettingUp(false)} />
    </Card>
  ) : (
    <EmptyState
      icon={LockKeyhole}
      title={t('vault.unset.title')}
      action={<Button variant="primary" onClick={() => setSettingUp(true)}>{t('vault.unset.action')}</Button>}
    >
      <p>{t('vault.unset.body')}</p>
    </EmptyState>
  );
}

export function UnlockForm({ onDone }: { onDone?: () => void }) {
  const t = useT();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [device, setDevice] = useState(vault.deviceKnown);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    let current = true;
    vault.deviceKeyId().then((id) => current && setDevice(!!id), () => undefined);
    return () => { current = false; };
  }, []);
  const withDevice = async () => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      if (await vault.unlockWithDevice((id, input) => platform.deviceSecret.ask(id, input))) onDone?.();
      else setError('vault.device.stopped');
    } catch (e) {
      setError(errorKey(e));
      setTyping(true);
    }
    setBusy(false);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await vault.unlock(passcode);
      onDone?.();
    } catch (e) {
      setError(errorKey(e));
    }
    setBusy(false);
  };
  if (device && !typing) return (
    <div className="ll-stack">
      <p className="ll-muted">{t('vault.device.body')}</p>
      {error && <p role="alert" className="ll-field__error">{t(error)}</p>}
      <div className="ll-row">
        <Button variant="primary" icon={Fingerprint} disabled={busy} onClick={() => void withDevice()}>{t('vault.device.unlock')}</Button>
        <Button variant="quiet" onClick={() => { setError(undefined); setTyping(true); }}>{t('vault.device.passcode')}</Button>
      </div>
    </div>
  );
  return (
    <form className="ll-stack" onSubmit={(e) => void submit(e)}>
      <p className="ll-muted">{t('vault.locked.body')}</p>
      <TextField
        label={t('vault.passcode')}
        type="password"
        autoComplete="current-password"
        value={passcode}
        onChange={(e) => setPasscode(e.target.value)}
        error={error && t(error)}
        required
      />
      <div>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? t('vault.unlocking') : t('vault.unlock')}
        </Button>
      </div>
      <p className="ll-small ll-muted">{t('vault.forgot')}</p>
    </form>
  );
}

/** Sets the first passcode, or changes it when `change` is set. Always shows the no-recovery warning. */
export function PasscodeForm({
  change,
  onDone,
  onCancel,
  cancelLabel,
  submitLabel,
}: {
  change?: boolean;
  onDone?: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
  submitLabel?: string;
}) {
  const t = useT();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState<{ field: 'current' | 'next' | 'repeat' | 'understood'; key: string }>();
  const [busy, setBusy] = useState(false);
  const errorFor = (field: string) => (error?.field === field ? t(error.key) : undefined);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if ([...next].length < MIN_PASSCODE_LENGTH) return setError({ field: 'next', key: 'vault.error.too-short' });
    if (next !== repeat) return setError({ field: 'repeat', key: 'vault.error.mismatch' });
    if (!understood) return setError({ field: 'understood', key: 'vault.error.understood' });
    setBusy(true);
    setError(undefined);
    try {
      if (change) await vault.changePasscode(current, next);
      else await vault.setUp(next);
      onDone?.();
    } catch (e) {
      const wrong = e instanceof VaultError && e.code === 'wrong-passcode';
      setError({ field: wrong ? 'current' : 'next', key: errorKey(e) });
    }
    setBusy(false);
  };

  return (
    <form className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
      {change && (
        <TextField
          label={t('vault.currentPasscode')}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          error={errorFor('current')}
        />
      )}
      <TextField
        label={change ? t('vault.newPasscode') : t('vault.passcode')}
        hint={t('vault.hint')}
        type="password"
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        error={errorFor('next')}
      />
      <TextField
        label={t('vault.repeat')}
        type="password"
        autoComplete="new-password"
        value={repeat}
        onChange={(e) => setRepeat(e.target.value)}
        error={errorFor('repeat')}
      />
      <Banner tone="warn" title={t('vault.warning.title')}>
        <p>{t('vault.warning.body')}</p>
        <Checkbox label={t('vault.understood')} checked={understood} onChange={setUnderstood} />
      </Banner>
      {error?.field === 'understood' && <p role="alert" className="ll-field__error">{t(error.key)}</p>}
      <div className="ll-row">
        <Button type="submit" variant="primary" disabled={busy}>
          {submitLabel ?? (change ? t('common.save') : t('vault.unset.action'))}
        </Button>
        {onCancel && <Button variant="quiet" onClick={onCancel}>{cancelLabel ?? t('common.cancel')}</Button>}
      </div>
    </form>
  );
}
