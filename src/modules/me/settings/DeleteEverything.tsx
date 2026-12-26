import { useState } from 'react';
import { deleteEverything, useAccount, useT } from '@/core';
import { Banner, Button, Dialog } from '@/ui';
import { Setting } from './Setting';

const restart = () => {
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
};

/** Two separate confirmations. The safe choice is the prominent one at the last step. */
export function DeleteEverything() {
  const t = useT();
  const signedIn = useAccount().status === 'signed-in';
  const [step, setStep] = useState<'first' | 'last' | 'busy' | 'failed' | 'partial'>();
  const [parts, setParts] = useState<string[]>([]);
  const close = () => {
    if (step === 'busy') return;
    if (step === 'partial') restart();
    else setStep(undefined);
  };
  const run = async () => {
    setStep('busy');
    try {
      const { failed } = await deleteEverything();
      if (failed.length === 0) return restart();
      setParts(failed);
      setStep('partial');
    } catch {
      setStep('failed');
    }
  };
  return (
    <>
      <Setting title={t('me.settings.delete')} detail={t('me.settings.delete.detail')}>
        <Button variant="danger" onClick={() => setStep('first')}>{t('me.settings.delete.action')}</Button>
      </Setting>
      {step === 'first' && (
        <Dialog
          key="first"
          title={t('me.settings.delete.title')}
          onClose={close}
          actions={
            <>
              <Button onClick={close}>{t('common.cancel')}</Button>
              <Button variant="danger" onClick={() => setStep('last')}>{t('me.settings.delete.continue')}</Button>
            </>
          }
        >
          <p>{t('me.settings.delete.first')}</p>
          {signedIn && <p>{t('me.settings.delete.account')}</p>}
          <p>{t('me.settings.delete.exportHint')}</p>
        </Dialog>
      )}
      {step && step !== 'first' && (
        <Dialog
          key="last"
          title={t('me.settings.delete.lastTitle')}
          onClose={close}
          actions={
            step === 'partial' ? (
              <Button variant="primary" onClick={restart}>{t('me.settings.delete.restart')}</Button>
            ) : (
              <>
                <Button variant="danger" disabled={step === 'busy'} onClick={() => void run()}>
                  {t(step === 'busy' ? 'me.settings.delete.busy' : 'me.settings.delete.now')}
                </Button>
                <Button variant="primary" disabled={step === 'busy'} onClick={close}>{t('me.settings.delete.keep')}</Button>
              </>
            )
          }
        >
          {step === 'failed' && <Banner tone="danger" live>{t('me.settings.delete.failed')}</Banner>}
          {step === 'partial' ? (
            <Banner tone="warn" live>{t('me.settings.delete.partial', { parts: parts.join(', ') })}</Banner>
          ) : (
            <p>{t('me.settings.delete.last')}</p>
          )}
        </Dialog>
      )}
    </>
  );
}
