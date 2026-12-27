import { useEffect, useState, type FormEvent } from 'react';
import { useProfile, useT, useVaultStatus, vault, VaultError } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, Dialog, TextField, useToast } from '@/ui';
import { Setting } from './Setting';

/** Opens the private space with the fingerprint, face or PIN of the device. The passcode always keeps working. */
export function DeviceUnlock() {
  const t = useT();
  const toast = useToast();
  const status = useVaultStatus();
  const [available, setAvailable] = useState(false);
  const [on, setOn] = useState(vault.deviceKnown);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    let current = true;
    void platform.deviceSecret.isAvailable().then((yes) => current && setAvailable(yes));
    void vault.deviceKeyId().then((id) => current && setOn(!!id), () => undefined);
    return () => { current = false; };
  }, [status]);
  const turnOff = async () => {
    try {
      const id = await vault.deviceKeyId();
      await vault.removeDevice();
      setOn(false);
      toast(t('me.settings.deviceUnlock.offDone'));
      if (id) await platform.deviceSecret.forget(id);
    } catch {
      toast(t('vault.error.other'));
    }
  };
  if (!on && !available) return <Setting title={t('me.settings.deviceUnlock')} detail={t('me.settings.deviceUnlock.none')} />;
  return (
    <>
      <Setting title={t('me.settings.deviceUnlock')} detail={t(on ? 'me.settings.deviceUnlock.isOn' : 'me.settings.deviceUnlock.isOff')}>
        {on ? <Button onClick={() => void turnOff()}>{t('me.settings.deviceUnlock.off')}</Button> : <Button onClick={() => setAsking(true)}>{t('me.settings.deviceUnlock.on')}</Button>}
      </Setting>
      {asking && <TurnOn onClose={() => setAsking(false)} onDone={() => { setAsking(false); setOn(true); toast(t('me.settings.deviceUnlock.onDone')); }} />}
    </>
  );
}

function TurnOn({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const t = useT();
  const name = useProfile()?.name ?? '';
  const [passcode, setPasscode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [problem, setProblem] = useState<'cancelled' | 'unsupported' | 'failed'>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setWrong(false);
    setProblem(undefined);
    let made: Uint8Array<ArrayBuffer> | undefined;
    try {
      const done = await vault.addDevice(passcode, async (input) => {
        const got = await platform.deviceSecret.setUp(t('me.settings.deviceUnlock.keyName', { name }), input);
        if (typeof got === 'string') return void setProblem(got);
        made = got.id;
        return got;
      });
      if (done) return onDone();
    } catch (error) {
      if (error instanceof VaultError && error.code === 'wrong-passcode') setWrong(true);
      else setProblem('failed');
      // Nothing in LifeLink uses it, so it should not stay on the device.
      if (made) void platform.deviceSecret.forget(made);
    }
    setBusy(false);
  };
  return (
    <Dialog
      title={t('me.settings.deviceUnlock')} onClose={onClose}
      actions={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="device-unlock" variant="primary" disabled={busy || !passcode}>{t('me.settings.deviceUnlock.on')}</Button></>}
    >
      <form id="device-unlock" className="ll-stack" noValidate onSubmit={(e) => void submit(e)}>
        <p>{t('me.settings.deviceUnlock.how')}</p>
        <Banner tone="warn"><p>{t('me.settings.deviceUnlock.who')}</p></Banner>
        <TextField label={t('vault.passcode')} type="password" autoComplete="current-password" value={passcode} error={wrong ? t('vault.error.wrong-passcode') : undefined} onChange={(e) => setPasscode(e.target.value)} />
        {problem && <Banner tone="warn" live>{t(`me.settings.deviceUnlock.${problem}`)}</Banner>}
      </form>
    </Dialog>
  );
}
