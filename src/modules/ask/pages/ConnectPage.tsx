import { Check, ExternalLink } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useStore, useT } from '@/core';
import { Banner, Button, Card, LeaveDialog, PageHeader, Select, TextArea, TextField, useToast, VaultGate } from '@/ui';
import { platform } from '@/platform';
import { deviceAiState, prepareDeviceAi } from '../adapters';
import { apps, handoffText } from '../handoff';
import { connect, disconnect, finishSignIn, hasReturned, links, modelsOf, signInAddress, type Link } from '../link';
import { AiError } from '../model';
import providers from '../providers.json';
import '../ask.css';

const codeOf = (e: unknown) => (e instanceof AiError ? e.code : 'strange');

export default function ConnectPage() {
  const t = useT();
  const link = useStore(links).entries.find((e) => e.key === 'now')?.value;
  const [returning] = useState(hasReturned);
  return (
    <>
      <PageHeader title={t('ask.connect')} intro={t('ask.connect.intro')} back={{ to: '/find', label: t('ask.find') }} />
      <div className="ll-stack ll-measure">
        {returning && !link && <VaultGate><Finish /></VaultGate>}
        {link && <Connected link={link} />}
        <Card title={t('ask.free')}><Free /></Card>
        <Device />
        <Card title={t('ask.app')}><OtherApp /></Card>
        <Card title={t('ask.key')}><OwnKey /></Card>
        <Card title={t('ask.own')}><OwnComputer /></Card>
        <Card title={t('ask.private')}>
          <div className="ll-stack-s">{(['sees', 'never', 'yes', 'wrong'] as const).map((x) => <p key={x}>{t(`ask.private.${x}`)}</p>)}</div>
        </Card>
      </div>
    </>
  );
}

function Connected({ link }: { link: Link }) {
  const t = useT();
  const toast = useToast();
  return (
    <Banner tone="ok" title={t('ask.connected', { name: link.name })}>
      <p>{t(link.model === 'openrouter/free' ? 'ask.connected.free' : 'ask.connected.model', { model: link.model })}</p>
      <div className="ll-row">
        {link.provider === 'openrouter' && (
          <Button onClick={() => void links.put('now', { ...link, model: link.model === 'openrouter/free' ? 'openrouter/auto' : 'openrouter/free' })}>{t(link.model === 'openrouter/free' ? 'ask.useBest' : 'ask.useFree')}</Button>
        )}
        <Button onClick={() => void disconnect().then(() => toast(t('ask.disconnected')))}>{t('ask.disconnect')}</Button>
      </div>
    </Banner>
  );
}

/** Back from OpenRouter: once the private space is open, the key can be kept in it. */
function Finish() {
  const t = useT();
  const navigate = useNavigate();
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    if (hasReturned()) finishSignIn().then(() => navigate('/find'), (e: unknown) => setProblem(codeOf(e)));
  }, [navigate]);
  return problem ? <Banner tone="warn" live>{t('ask.signIn.failed')}</Banner> : <p role="status">{t('ask.signIn.finishing')}</p>;
}

function Free() {
  const t = useT();
  const [address, setAddress] = useState<string>();
  const [problem, setProblem] = useState(false);
  return (
    <div className="ll-stack-s">
      <p>{t('ask.free.body')}</p>
      <p>{t('ask.free.privacy')}</p>
      <div><Button variant="primary" onClick={() => void signInAddress().then(setAddress, () => setProblem(true))}>{t('ask.free.go')}</Button></div>
      {address && (
        <Banner title={t('ask.free.leave')} live>
          <p>{t('ask.free.leaveBody')}</p>
          <a className="ll-button ll-button--primary" href={address}><ExternalLink size={20} aria-hidden />{t('ask.free.on')}</a>
        </Banner>
      )}
      {problem && <Banner tone="warn" live>{t('ask.signIn.unavailable')}</Banner>}
    </div>
  );
}

function Device() {
  const t = useT();
  const navigate = useNavigate();
  const [state, setState] = useState<Awaited<ReturnType<typeof deviceAiState>>>('unavailable');
  const [share, setShare] = useState<number>();
  const [failed, setFailed] = useState(false);
  useEffect(() => void deviceAiState().then(setState), []);
  if (state === 'unavailable') return null;
  const use = async () => {
    setFailed(false);
    try {
      if (state !== 'available') {
        setShare(0);
        await prepareDeviceAi(setShare);
      }
      await connect({ provider: 'device', name: t('ask.device.name'), kind: 'device', model: 'device', needsKey: false });
      void navigate('/find');
    } catch {
      setShare(undefined);
      setFailed(true);
    }
  };
  return (
    <Card title={t('ask.device')}>
      <div className="ll-stack-s">
        <p>{t('ask.device.body')}</p>
        {state !== 'available' && <p>{t('ask.device.download')}</p>}
        <div><Button disabled={share !== undefined} onClick={() => void use()}>{t(state === 'available' ? 'ask.device.use' : 'ask.device.get')}</Button></div>
        {share !== undefined && <p role="status">{t('ask.device.progress', { percent: Math.round(share * 100) })}</p>}
        {failed && <Banner tone="warn" live>{t('ask.device.failed')}</Banner>}
      </div>
    </Card>
  );
}

/**
 * Subscriptions, December 2026: Anthropic does not allow them in other apps; OpenAI does for programs that run on the member's own
 * computer, and on websites only for chosen partners (developers.openai.com, Sign in with ChatGPT). So the question goes to them.
 */
function OtherApp() {
  const t = useT();
  const [question, setQuestion] = useState('');
  const [going, setGoing] = useState<(typeof apps)[number]>();
  const [copied, setCopied] = useState<boolean>();
  return (
    <div className="ll-stack-s">
      <p>{t('ask.app.body')}</p>
      <TextArea label={t('ask.app.question')} rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} />
      <div className="ll-row">
        {apps.map((a) => <Button key={a.name} disabled={!question.trim()} onClick={() => void platform.share.copy(handoffText(question.trim())).then((ok) => { setCopied(ok); setGoing(a); })}>{a.name}</Button>)}
      </div>
      {going && (
        <LeaveDialog url={going.url} provider={going.name} onClose={() => setGoing(undefined)}>
          <p>{t(copied ? 'ask.app.copied' : 'ask.app.notCopied')}</p>
          {!copied && <p className="ll-address">{handoffText(question.trim())}</p>}
        </LeaveDialog>
      )}
    </div>
  );
}

function OwnKey() {
  const t = useT();
  const navigate = useNavigate();
  const [id, setId] = useState(providers.keyed[0]!.id);
  const [key, setKey] = useState('');
  const [models, setModels] = useState<string[]>();
  const [model, setModel] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [going, setGoing] = useState(false);
  const p = providers.keyed.find((x) => x.id === id)!;
  const reset = () => { setModels(undefined); setProblem(undefined); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(undefined);
    try {
      if (!models) {
        const list = await modelsOf(p, key.trim());
        setModels(list);
        setModel(list[0]!);
      } else {
        await connect({ provider: p.id, name: p.name, kind: p.kind as Link['kind'], base: p.base, model, needsKey: true }, key.trim());
        void navigate('/find');
      }
    } catch (error) {
      setProblem(codeOf(error));
    }
    setBusy(false);
  };
  return (
    <div className="ll-stack-s">
      <p>{t('ask.key.body')}</p>
      <VaultGate>
        <form className="ll-stack" onSubmit={(e) => void submit(e)}>
          <Select label={t('ask.key.who')} value={id} onChange={(e) => { setId(e.target.value); setKey(''); reset(); }} options={providers.keyed.map((x) => ({ value: x.id, label: x.name }))} />
          <div><Button variant="quiet" icon={ExternalLink} onClick={() => setGoing(true)}>{t('ask.key.get', { name: p.name })}</Button></div>
          <TextField label={t('ask.key.field')} hint={t('ask.key.hint', { name: p.name })} type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => { setKey(e.target.value); reset(); }} />
          {models && <Select label={t('ask.model')} hint={t('ask.model.hint')} value={model} onChange={(e) => setModel(e.target.value)} options={models.map((m) => ({ value: m, label: m }))} />}
          {problem && <Banner tone="warn" live>{t(`ask.problem.${problem}`)}</Banner>}
          <div><Button type="submit" variant="primary" icon={models ? Check : undefined} disabled={busy || !key.trim()}>{t(busy ? 'ask.checking' : models ? 'ask.use' : 'ask.checkKey')}</Button></div>
        </form>
      </VaultGate>
      {going && <LeaveDialog url={p.keys} provider={p.name} onClose={() => setGoing(false)} />}
    </div>
  );
}

function OwnComputer() {
  const t = useT();
  const navigate = useNavigate();
  const [address, setAddress] = useState(providers.own.address);
  const [models, setModels] = useState<string[]>();
  const [model, setModel] = useState('');
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const base = address.trim().replace(/\/+$/, '');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setProblem(undefined);
    if (!/^https?:\/\/[^\s/]+/.test(base)) return setProblem('ask.own.badAddress');
    setBusy(true);
    try {
      if (!models) {
        const list = await modelsOf({ kind: 'openai', base });
        setModels(list);
        setModel(list[0]!);
      } else {
        await connect({ provider: 'own', name: t('ask.own.name'), kind: 'openai', base, model, needsKey: false });
        void navigate('/find');
      }
    } catch {
      setProblem('ask.own.failed');
    }
    setBusy(false);
  };
  return (
    <form className="ll-stack-s" onSubmit={(e) => void submit(e)}>
      <p>{t('ask.own.body')}</p>
      <TextField label={t('ask.own.address')} hint={t('ask.own.hint')} type="url" autoComplete="off" value={address} onChange={(e) => { setAddress(e.target.value); setModels(undefined); }} />
      {models && <Select label={t('ask.model')} value={model} onChange={(e) => setModel(e.target.value)} options={models.map((m) => ({ value: m, label: m }))} />}
      {problem && <Banner tone="warn" live>{t(problem)}</Banner>}
      <div><Button type="submit" disabled={busy}>{t(busy ? 'ask.checking' : models ? 'ask.use' : 'ask.own.find')}</Button></div>
    </form>
  );
}
