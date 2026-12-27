import { useEffect, useId, useState, type ReactNode } from 'react';
import { LANGUAGES, LOCK_TIMES, settings, TEXT_SIZES, useSettings, useT, useVaultStatus, vault } from '@/core';
import { platform, updates, useInstallState, useUpdate } from '@/platform';
import {
  Banner, Button, ButtonLink, Checkbox, Dialog, PageHeader, PasscodeForm, SegmentedControl, Select, Switch, UnlockForm, useToast,
} from '@/ui';
import { DeviceUnlock } from './DeviceUnlock';
import { DeleteEverything } from './DeleteEverything';
import { ExportEverything } from './ExportEverything';
import { formatBytes } from './formatBytes';
import { Setting } from './Setting';
import '../me.css';

export default function SettingsPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('me.settings')} back={{ to: '/me', label: t('me.name') }} />
      <div className="settings">
        <Group title={t('me.settings.appearance')}><Appearance /></Group>
        <Group title={t('me.settings.lock')}><Lock /></Group>
        <Group title={t('me.settings.device')}><Install /><Notifications /><Storage /></Group>
        <Group title={t('me.settings.data')}><ExportEverything /><DeleteEverything /></Group>
        <Group title={t('me.settings.about')}><About /></Group>
      </div>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="settings__group" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Appearance() {
  const t = useT();
  const s = useSettings();
  return (
    <>
      <SegmentedControl
        label={t('me.settings.theme')}
        value={s.theme}
        onChange={(theme) => settings.set({ theme })}
        options={(['system', 'light', 'dark'] as const).map((value) => ({ value, label: t(`me.settings.theme.${value}`) }))}
      />
      <SegmentedControl
        label={t('me.settings.textSize')}
        value={s.textSize}
        onChange={(textSize) => settings.set({ textSize })}
        options={TEXT_SIZES.map((value) => ({ value, label: `${value}%` }))}
      />
      <Switch
        label={t('me.settings.simple')}
        hint={t('me.settings.simpleHint')}
        checked={s.home === 'simple'}
        onChange={(on) => settings.set({ home: on ? 'simple' : 'circle' })}
      />
      <Switch
        label={t('me.settings.motion')}
        hint={t('me.settings.motionHint')}
        checked={s.motion === 'reduced'}
        onChange={(on) => settings.set({ motion: on ? 'reduced' : 'system' })}
      />
      <Select
        label={t('me.settings.language')}
        hint={LANGUAGES.length === 1 ? t('me.settings.languageHint') : undefined}
        value={s.language}
        onChange={(e) => settings.set({ language: e.target.value })}
        options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
      />
    </>
  );
}

function Lock() {
  const t = useT();
  const toast = useToast();
  const status = useVaultStatus();
  const { lockAfter } = useSettings();
  const [open, setOpen] = useState<'set' | 'change' | 'unlock' | 'forgot'>();
  const close = () => setOpen(undefined);
  if (status === 'loading') return null;
  if (status === 'unavailable')
    return <Banner tone="warn" title={t('vault.unavailable.title')}>{t('vault.unavailable.body')}</Banner>;
  return (
    <>
      <Setting title={t('vault.passcode')} detail={t(`me.settings.lock.${status}`)}>
        {status === 'unset' && <Button variant="primary" onClick={() => setOpen('set')}>{t('vault.unset.action')}</Button>}
        {status === 'locked' && <Button variant="primary" onClick={() => setOpen('unlock')}>{t('vault.unlock')}</Button>}
        {status === 'unlocked' && (
          <Button onClick={() => { vault.lock(); toast(t('vault.lockedToast')); }}>{t('vault.lock')}</Button>
        )}
        {status !== 'unset' && <Button onClick={() => setOpen('change')}>{t('me.settings.lock.change')}</Button>}
      </Setting>
      {status !== 'unset' && (
        <>
          <DeviceUnlock />
          <Select
            label={t('me.settings.lock.after')}
            hint={t('me.settings.lock.also')}
            value={lockAfter}
            onChange={(e) => settings.set({ lockAfter: Number(e.target.value) as (typeof LOCK_TIMES)[number] })}
            options={LOCK_TIMES.map((m) => ({ value: String(m), label: t('me.settings.lock.minutes', { count: m }) }))}
          />
          <div><Button variant="quiet" onClick={() => setOpen('forgot')}>{t('me.settings.lock.forgot')}</Button></div>
        </>
      )}
      {open === 'set' && (
        <Dialog title={t('vault.unset.action')} onClose={close}>
          <PasscodeForm onCancel={close} onDone={() => { close(); toast(t('me.settings.lock.set')); }} />
        </Dialog>
      )}
      {open === 'change' && (
        <Dialog title={t('me.settings.lock.change')} onClose={close}>
          <PasscodeForm change onCancel={close} onDone={() => { close(); toast(t('me.settings.lock.changed')); }} />
        </Dialog>
      )}
      {open === 'unlock' && (
        <Dialog title={t('vault.unlock')} onClose={close}><UnlockForm onDone={close} /></Dialog>
      )}
      {open === 'forgot' && <Forgot onClose={close} />}
    </>
  );
}

function Forgot({ onClose }: { onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const [sure, setSure] = useState(false);
  const destroy = async () => {
    const device = await vault.deviceKeyId().catch(() => undefined);
    await vault.destroy();
    if (device) void platform.deviceSecret.forget(device);
    onClose();
    toast(t('me.settings.lock.forgotDone'));
  };
  return (
    <Dialog
      title={t('me.settings.lock.forgotTitle')}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="danger" disabled={!sure} onClick={() => void destroy()}>{t('me.settings.lock.forgotAction')}</Button>
        </>
      }
    >
      <p>{t('me.settings.lock.forgotBody')}</p>
      <Checkbox label={t('me.settings.lock.forgotConfirm')} checked={sure} onChange={setSure} />
    </Dialog>
  );
}

function Install() {
  const t = useT();
  const state = useInstallState();
  return (
    <Setting title={t('me.settings.install')} detail={t(`me.settings.install.${state}`)}>
      {state === 'ready' && <Button onClick={() => void platform.install.prompt()}>{t('me.settings.install.action')}</Button>}
    </Setting>
  );
}

function Notifications() {
  const t = useT();
  const [permission, setPermission] = useState(platform.notifications.getPermission);
  return (
    <Setting title={t('me.settings.notifications')} detail={t(`me.settings.notifications.${permission}`)}>
      {permission === 'ask' && (
        <Button onClick={() => void platform.notifications.requestPermission().then(setPermission)}>
          {t('me.settings.notifications.allow')}
        </Button>
      )}
    </Setting>
  );
}

function Storage() {
  const t = useT();
  const toast = useToast();
  const [used, setUsed] = useState<number>();
  const [kept, setKept] = useState<boolean>();
  useEffect(() => {
    void platform.storage.estimate().then((e) => setUsed(e?.usedBytes));
    void platform.storage.isPersistent().then(setKept);
  }, []);
  const protect = async () => {
    const ok = await platform.storage.requestPersistence();
    setKept(ok);
    if (!ok) toast(t('me.settings.storage.refused'));
  };
  return (
    <Setting
      title={t('me.settings.storage')}
      detail={
        <>
          {used === undefined ? t('me.settings.storage.unknown') : t('me.settings.storage.used', { size: formatBytes(used) })}{' '}
          {kept !== undefined && t(kept ? 'me.settings.storage.kept' : 'me.settings.storage.notKept')}
        </>
      }
    >
      {kept === false && <Button onClick={() => void protect()}>{t('me.settings.storage.protect')}</Button>}
    </Setting>
  );
}

function About() {
  const t = useT();
  const { ready } = useUpdate();
  return (
    <>
      <Setting
        title={t('common.appName')}
        detail={<>{t('me.settings.version', { version: __APP_VERSION__ })}{ready && <> {t('me.settings.updateReady')}</>}</>}
      >
        {ready && <Button variant="primary" onClick={() => void updates.apply()}>{t('me.settings.updateNow')}</Button>}
      </Setting>
      <Setting title={t('me.privacy')} detail={t('me.privacy.row')}>
        <ButtonLink to="/me/privacy">{t('common.show')}</ButtonLink>
      </Setting>
    </>
  );
}
