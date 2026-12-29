import { useEffect, useRef, useState, type FormEvent, type Ref } from 'react';
import { useNavigate } from 'react-router';
import { session, useT, useVaultStatus, type AvatarColour } from '@/core';
import { platform, useInstallState } from '@/platform';
import { Banner, Button, ColourPicker, Listen, PasscodeForm, readableParts, RingsMark, TextField, useDocumentTitle } from '@/ui';
import { SosLink } from './Shell';
import './welcome.css';

type Step = 'intro' | 'name' | 'passcode';

/** First run. The profile is saved after the name, so closing the app at the passcode loses nothing. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const onIphone = useInstallState() === 'manual-ios';
  const [step, setStep] = useState<Step>('intro');
  const [named, setNamed] = useState(false);
  const body = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useDocumentTitle(t('common.appName'));
  useEffect(() => {
    if (first.current) first.current = false;
    else if (step !== 'name') heading.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);

  const finish = () => {
    void navigate('/', { replace: true });
    onDone();
  };

  return (
    <div className="welcome">
      <header className="welcome__top">
        <span className="shell__brand">{t('common.appName')}</span>
        <SosLink />
      </header>
      <div className="welcome__plate" aria-hidden>
        {/* Two rings, one link: they join as soon as there is a name. */}
        <RingsMark
          size="100%"
          apart={step === 'intro' ? 26 : step === 'name' && !named ? 13 : 0}
          left="var(--plate-steel)"
          right="var(--plate-ice)"
        />
      </div>
      <main className="welcome__body" ref={body}>
        {step === 'intro' && (
          <>
            <h1 ref={heading} tabIndex={-1}>{t('app.welcome.title')}</h1>
            <Button variant="primary" className="welcome__main-action" onClick={() => setStep('name')}>
              {t('app.welcome.start')}
            </Button>
            <Button className="welcome__main-action" onClick={() => void navigate('/services')}>{t('app.welcome.help')}</Button>
            <p className="ll-muted">{t('app.welcome.promise')} {t('app.welcome.prototype')}</p>
            {onIphone && (
              <Banner tone="info" title={t('app.welcome.iphone.title')}>
                <ol>{[1, 2, 3].map((n) => <li key={n}>{t(`app.welcome.iphone.${n}`)}</li>)}</ol>
                <p>{t('app.welcome.iphone.why')}</p>
              </Banner>
            )}
            <Button variant="quiet" className="welcome__plan" onClick={() => void navigate('/plan')}>{t('app.welcome.plan')}</Button>
          </>
        )}
        {step === 'name' && <NameStep onNamed={setNamed} onNext={() => setStep('passcode')} />}
        {step === 'passcode' && <PasscodeStep heading={heading} onFinish={finish} />}
        <div className="welcome__listen"><Listen key={step} parts={() => readableParts(body.current!)} /></div>
      </main>
    </div>
  );
}

function NameStep({ onNamed, onNext }: { onNamed: (yes: boolean) => void; onNext: () => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [colour, setColour] = useState<AvatarColour>('ice');
  const [error, setError] = useState<string>();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('app.welcome.nameError');
    try {
      await session.create({ name, colour });
      void platform.storage.requestPersistence();
      onNext();
    } catch {
      setError('app.welcome.saveError');
    }
  };
  return (
    <form className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
      <h1 tabIndex={-1}>{t('app.welcome.nameTitle')}</h1>
      <TextField
        label={t('app.welcome.name')}
        hint={t('app.welcome.nameHint')}
        value={name}
        maxLength={40}
        autoFocus
        autoComplete="nickname"
        onChange={(e) => { setName(e.target.value); onNamed(e.target.value.trim() !== ''); }}
        error={error && t(error)}
      />
      <ColourPicker value={colour} onChange={setColour} />
      <Button type="submit" variant="primary" className="welcome__main-action">{t('common.continue')}</Button>
    </form>
  );
}

function PasscodeStep({ heading, onFinish }: { heading: Ref<HTMLHeadingElement>; onFinish: () => void }) {
  const t = useT();
  const status = useVaultStatus();
  const [setting, setSetting] = useState(false);
  return (
    <div className="ll-stack">
      <h1 ref={heading} tabIndex={-1}>{t('app.welcome.passTitle')}</h1>
      <p className="ll-muted">{t('app.welcome.passBody')}</p>
      {status === 'unavailable' ? (
        <>
          <Banner tone="warn" title={t('vault.unavailable.title')}>{t('vault.unavailable.body')}</Banner>
          <Button variant="primary" onClick={onFinish}>{t('app.welcome.unavailable')}</Button>
        </>
      ) : (
        <>
          {setting ? <PasscodeForm submitLabel={t('app.welcome.passSet')} onDone={onFinish} /> : <Button full variant="primary" onClick={() => setSetting(true)}>{t('app.welcome.passStart')}</Button>}
          <Button full variant={setting ? 'quiet' : 'secondary'} onClick={onFinish}>{t('app.welcome.skip')}</Button>
        </>
      )}
    </div>
  );
}
