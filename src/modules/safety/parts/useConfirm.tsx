import { Fingerprint } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useT, useVaultStatus, vault, VaultError } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, TextField } from '@/ui';
import { noteConfirmed, recentConfirmation } from '../details';
import type { Confirmation, Details } from '../types';

type Stage = 'idle' | 'device' | 'ask';

/**
 * Asks the member to confirm that it is them. `start` must be called from a tap, because the device's own
 * check needs one. It goes straight on if they were confirmed in the last minutes.
 */
export function useConfirm(details: Details | undefined, onDone: (c: Confirmation) => void): { start: () => void; asking: boolean; panel: ReactNode } {
  const t = useT();
  const vaultStatus = useVaultStatus();
  const [stage, setStage] = useState<Stage>('idle');
  const [failed, setFailed] = useState<string>();
  const [byPasscode, setByPasscode] = useState(false);
  const abort = useRef<AbortController>(undefined);
  useEffect(() => () => abort.current?.abort(), []);

  const check = details?.trusted ? details.check : undefined;
  const passcode = !!details?.trusted && (vaultStatus === 'locked' || vaultStatus === 'unlocked');
  const finish = (c: Confirmation) => {
    abort.current?.abort();
    setStage('idle');
    onDone(c);
  };
  const askDevice = () => {
    if (!check) return;
    abort.current?.abort();
    const mine = new AbortController();
    abort.current = mine;
    setFailed(undefined);
    setStage('device');
    void platform.deviceCheck.confirm(check, mine.signal).then((outcome) => {
      if (mine.signal.aborted) return;
      if (outcome === 'confirmed') return finish(noteConfirmed('device'));
      setFailed('safety.confirm.deviceFailed');
      setStage('ask');
    });
  };
  const start = () => {
    const recent = details?.trusted ? recentConfirmation() : undefined;
    if (recent) finish(recent);
    else if (check) askDevice();
    else setStage('ask');
  };

  const showForm = passcode && (byPasscode || !check);
  const panel = stage !== 'idle' && details && (
    <section className="safety-confirm" aria-labelledby="safety-confirm">
      <h2 id="safety-confirm">{t('safety.confirm.title')}</h2>
      <div role="status" className="ll-stack-s">
        {stage === 'device' && <p>{t('safety.confirm.device')}</p>}
        {failed && <Banner tone="warn">{t(failed)}</Banner>}
        {!details.trusted && <p>{t('safety.confirm.untrusted')}</p>}
      </div>
      {showForm && (
        <PasscodeCheck
          onRight={() => finish(noteConfirmed('passcode'))}
          onWrong={(key) => setFailed(key)}
        />
      )}
      {check && stage === 'ask' && <Button variant="primary" full icon={Fingerprint} onClick={askDevice}>{t('safety.confirm.again')}</Button>}
      {check && passcode && !byPasscode && (
        <Button full onClick={() => { abort.current?.abort(); setByPasscode(true); setStage('ask'); }}>{t('safety.confirm.usePasscode')}</Button>
      )}
      {details.allowUnconfirmed ? (
        <div className="ll-stack-s">
          <Button full className={failed || !details.trusted ? 'safety-solid' : 'safety-outline'} onClick={() => finish({ by: 'none', at: new Date().toISOString() })}>
            {t('safety.confirm.skip')}
          </Button>
          <p className="ll-small ll-muted">{t('safety.confirm.skipNote', { name: details.name })}</p>
        </div>
      ) : (
        <p className="ll-muted">{t('safety.confirm.noSkip')}</p>
      )}
      <Button variant="quiet" full onClick={() => { abort.current?.abort(); setFailed(undefined); setByPasscode(false); setStage('idle'); }}>{t('common.cancel')}</Button>
    </section>
  );
  return { start, asking: stage !== 'idle', panel };
}

function PasscodeCheck({ onRight, onWrong }: { onRight: () => void; onWrong: (key: string) => void }) {
  const t = useT();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !value) return;
    setBusy(true);
    try {
      await vault.unlock(value);
      onRight();
    } catch (error) {
      onWrong(error instanceof VaultError && error.code === 'wrong-passcode' ? 'safety.confirm.wrong' : 'safety.confirm.noCheck');
      setValue('');
    }
    setBusy(false);
  };
  return (
    <form className="ll-stack-s" onSubmit={(e) => void submit(e)}>
      <TextField label={t('safety.confirm.passcode')} type="password" autoComplete="current-password" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
      <Button type="submit" variant="primary" full disabled={busy}>{busy ? t('safety.confirm.checking') : t('safety.confirm.go')}</Button>
    </form>
  );
}
