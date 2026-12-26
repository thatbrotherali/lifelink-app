import { ArrowUp, Copy, PhoneCall, Search, Sparkles, Square, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { handOver, useEmergencyNumber, useStore, useT, useVaultStatus } from '@/core';
import { Banner, Button, ButtonLink, Card, IconButton, ListRow, PageHeader, TextArea, UnlockForm, useToast } from '@/ui';
import { platform } from '@/platform';
import { links } from '../link';
import { useValue } from '../observable';
import { forget, pending, send, stop, turns, type Turn } from '../talk';
import '../ask.css';

const EXAMPLES = ['rent', 'learn', 'calm', 'jazz'] as const;

export default function AskPage() {
  const t = useT();
  const { status, entries } = useStore(links);
  const link = entries.find((e) => e.key === 'now')?.value;
  const vaultStatus = useVaultStatus();
  const list = useValue(turns);
  const waiting = useValue(pending);
  const [text, setText] = useState('');
  const [plain, setPlain] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const locked = !!link?.needsKey && vaultStatus !== 'unlocked' && !plain;
  const working = list.at(-1)?.status === 'working';
  const go = (question: string) => {
    if (!question.trim() || locked) return;
    setText('');
    void send(question, plain ? undefined : link);
  };
  const ready = status === 'ready' && vaultStatus !== 'loading';
  const start = useRef(go);
  start.current = go;
  // A question typed in the search bar arrives here. While the key is locked it waits in the box.
  useEffect(() => {
    if (!ready) return;
    const question = handOver.take();
    if (!question) return;
    if (locked) setText(question);
    else start.current(question);
  }, [ready, locked]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [list, waiting]);
  if (!ready) return <PageHeader title={t('ask.name')} back={{ to: '/find', label: t('app.find') }} />;
  return (
    <>
      <PageHeader title={t('ask.name')} intro={t('ask.intro')} back={{ to: '/find', label: t('app.find') }} actions={list.length > 0 && <Button variant="quiet" icon={Trash2} onClick={forget}>{t('ask.forget')}</Button>} />
      <div className="ask ll-stack">
        {list.length === 0 && (
          <ul className="ask-examples" aria-label={t('ask.examples')}>
            {EXAMPLES.map((x) => <li key={x}><button type="button" disabled={locked} onClick={() => go(t(`ask.example.${x}`))}>{t(`ask.example.${x}`)}</button></li>)}
          </ul>
        )}
        <ol className="ask-turns" aria-live="polite">{list.map((turn) => <TurnView key={turn.id} turn={turn} />)}</ol>
        {waiting && (
          <Banner tone="warn" title={t('ask.confirm')} live>
            <p>{waiting.text}</p>
            <div className="ll-row"><Button variant="primary" onClick={() => waiting.answer(true)}>{t('ask.yes')}</Button><Button onClick={() => waiting.answer(false)}>{t('ask.no')}</Button></div>
          </Banner>
        )}
        <div ref={end} />
        {locked ? (
          <Card title={t('ask.locked')}>
            <UnlockForm />
            <div><Button variant="quiet" onClick={() => setPlain(true)}>{t('ask.withoutAi')}</Button></div>
          </Card>
        ) : null}
        <form className="ask-form" onSubmit={(e: FormEvent) => { e.preventDefault(); go(text); }}>
          <TextArea
            label={t('ask.field')} rows={2} value={text} maxLength={2000} enterKeyHint="send" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go(text); } }}
          />
          {working ? <IconButton icon={Square} label={t('ask.stop')} variant="primary" onClick={stop} /> : <IconButton type="submit" icon={ArrowUp} label={t('ask.send')} variant="primary" disabled={!text.trim() || locked} />}
        </form>
        <p className="ask-who">
          {link && !plain ? <Sparkles size={18} aria-hidden /> : <Search size={18} aria-hidden />}
          <span>{link && !plain ? t(link.kind === 'device' ? 'ask.who.device' : link.model === 'openrouter/free' ? 'ask.who.free' : 'ask.who.ai', { name: link.name }) : t('ask.who.none')}</span>
        </p>
        <div><ButtonLink icon={Sparkles} to="/ask/connect" variant={link ? 'quiet' : 'secondary'}>{t(link ? 'ask.connect.change' : 'ask.connect')}</ButtonLink></div>
      </div>
    </>
  );
}

/** What the AI wrote, as plain text. Marks for bold and headings are taken out; nothing in it becomes a link. */
function Words({ text }: { text: string }) {
  const parts = text.replace(/\*\*|__|^#+\s*/gm, '').split(/\n{2,}|\n(?=\s*[-*•]\s)/).map((p) => p.trim()).filter(Boolean);
  return parts.map((p, i) => <p key={i}>{p.replace(/^[-*]\s+/, '• ')}</p>);
}

function TurnView({ turn }: { turn: Turn }) {
  const t = useT();
  const toast = useToast();
  const number = useEmergencyNumber();
  const doing = turn.doing && (['find_in_lifelink', 'official_services', 'where_the_law_is_written', 'news_headlines'].includes(turn.doing) ? turn.doing : 'other');
  return (
    <li className="ask-turn">
      <p className="ask-turn__question"><span className="ll-visually-hidden">{t('ask.you')} </span>{turn.question}</p>
      {turn.urgent && (
        <Banner tone="danger" title={t('ask.urgent')}>
          <p>{t('ask.urgent.body')}</p>
          <div className="ll-row">
            <a className="ll-button ll-button--danger" href={`tel:${number ?? '112'}`}><PhoneCall size={20} aria-hidden />{t('ask.urgent.call', { number: number ?? '112' })}</a>
            <ButtonLink to="/safety">{t('app.sos')}</ButtonLink>
            <ButtonLink to="/services/topic/health">{t('ask.urgent.talk')}</ButtonLink>
          </div>
        </Banner>
      )}
      <div className="ask-turn__answer">
        {turn.status === 'working' && <p className="ask-turn__doing">{t(doing ? `ask.doing.${doing}` : 'ask.working')}</p>}
        {turn.status === 'stopped' && <p>{t('ask.stopped')}</p>}
        {turn.status === 'failed' && <Banner tone="warn"><p>{t(`ask.problem.${turn.problem ?? 'strange'}`)}</p></Banner>}
        {turn.answer && <Words text={turn.answer} />}
        {!turn.answer && turn.status === 'done' && <p>{t(turn.links.length ? 'ask.found' : 'ask.notFound')}</p>}
        {turn.status === 'failed' && turn.links.length > 0 && <p>{t('ask.found')}</p>}
        {turn.links.length > 0 && <Card flush><ul className="ll-list">{turn.links.map((l) => <ListRow key={l.to + l.title} title={l.title} detail={l.detail} to={l.to} />)}</ul></Card>}
        {turn.answer && (
          <p className="ask-turn__by">
            <span>{t('ask.by', { name: turn.by ?? '' })}</span>
            <IconButton icon={Copy} label={t('ask.copy')} onClick={() => void platform.share.copy(turn.answer!).then((ok) => toast(t(ok ? 'ask.copied' : 'ask.copyFailed')))} />
          </p>
        )}
      </div>
    </li>
  );
}
