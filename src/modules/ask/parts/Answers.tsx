import { Copy, LockKeyhole, Search, Sparkles, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useT, type Findable } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, ButtonLink, Card, IconButton, LeaveNow, UnlockForm, useToast } from '@/ui';
import { forget, isPrivate, turns, type Turn } from '../talk';
import type { useAsk } from '../useAsk';
import { Calls, Rows, Topics, Urgent, type LookOf } from './Results';

type State = ReturnType<typeof useAsk>;

/** What was asked and answered, the newest first, right under the field. */
export function Answers({ state: s, look, places }: { state: State; look: LookOf; places: Findable[] }) {
  const t = useT();
  // What was asked about danger is gone when this page is left: someone else may open it next.
  useEffect(() => () => { if (isPrivate(turns.get())) forget(); }, []);
  return (
    <div className="ask ll-stack">
      {s.showLock && (
        <Card title={t('ask.locked')}>
          {s.held && <p className="ask-turn__question">{s.held}</p>}
          <UnlockForm />
          <div><Button variant="quiet" onClick={s.withoutAi}>{t('ask.withoutAi')}</Button></div>
        </Card>
      )}
      {s.waiting && (
        <Banner tone="warn" title={t('ask.confirm')} live>
          <p>{s.waiting.text}</p>
          <div className="ll-row"><Button variant="primary" onClick={() => s.waiting?.answer(true)}>{t('ask.yes')}</Button><Button onClick={() => s.waiting?.answer(false)}>{t('ask.no')}</Button></div>
        </Banner>
      )}
      <ol className="ask-turns" aria-live="polite">{[...s.turns].reverse().map((turn, i) => <TurnView key={turn.id} turn={turn} look={look} places={places} old={i > 0} />)}</ol>
      {s.turns.length > 0 && <div><Button variant="quiet" icon={Trash2} onClick={forget}>{t('ask.forget')}</Button></div>}
    </div>
  );
}

/** Who answers, and what they get to see. */
export function Who({ state: { link, locked, openLock, showLock } }: { state: State }) {
  const t = useT();
  return (
    <div className="ask-who">
      <p>
        {link ? <Sparkles size={18} aria-hidden /> : <Search size={18} aria-hidden />}
        <span>{link ? t(link.kind === 'device' ? 'ask.who.device' : link.model === 'openrouter/free' ? 'ask.who.free' : 'ask.who.ai', { name: link.name }) : t('ask.who.none')}</span>
      </p>
      <div className="ll-row">
        {locked && !showLock && <Button icon={LockKeyhole} onClick={openLock}>{t('ask.locked')}</Button>}
        <ButtonLink icon={Sparkles} to="/ask/connect" variant="quiet">{t(link ? 'ask.connect.change' : 'ask.connect')}</ButtonLink>
      </div>
    </div>
  );
}

/** What the AI wrote, as plain text. Marks for bold and headings are taken out; nothing in it becomes a link. */
function Words({ text }: { text: string }) {
  const parts = text.replace(/\*\*|__|^#+\s*/gm, '').split(/\n{2,}|\n(?=\s*[-*•]\s)/).map((p) => p.trim()).filter(Boolean);
  return parts.map((p, i) => <p key={i}>{p.replace(/^[-*]\s+/, '• ')}</p>);
}

const NAMED = ['find_in_lifelink', 'official_services', 'where_the_law_is_written', 'news_headlines'];
function TurnView({ turn, look, old, places }: { turn: Turn; look: LookOf; old: boolean; places: Findable[] }) {
  const t = useT();
  const toast = useToast();
  const { own } = turn;
  const doing = turn.doing && (NAMED.includes(turn.doing) ? turn.doing : 'other');
  const over = turn.status === 'done' || turn.status === 'failed';
  const copy = () => void platform.share.copy(turn.answer!).then((ok) => toast(t(ok ? 'ask.copied' : 'ask.copyFailed')));
  return (
    <li className="ask-turn">
      <p className="ask-turn__question"><span className="ll-visually-hidden">{t('ask.you')} </span>{turn.question}</p>
      {own?.needs.includes('safety') && !old && <LeaveNow />}
      {turn.urgent && <Urgent kind={turn.urgent} needs={own?.needs} />}
      {own && <Calls calls={own.calls} quiet={old || (turn.urgent && turn.urgent !== 'self')} />}
      <div className="ask-turn__answer">
        {turn.status === 'working' && <p className="ask-turn__doing">{t(doing ? `ask.doing.${doing}` : 'ask.working')}</p>}
        {turn.status === 'stopped' && <p>{t('ask.stopped')}</p>}
        {turn.status === 'failed' && <Banner tone="warn"><p>{t(`ask.problem.${turn.problem ?? 'strange'}`)}</p></Banner>}
        {turn.answer && <Words text={turn.answer} />}
        {over && turn.links.length > 0 && <p>{turn.answer ? <strong>{t('ask.check')}</strong> : t('ask.found')}</p>}
        {over && <Rows rows={turn.links} look={look} />}
        {over && !turn.links.length && own && <><p>{t(own.topics.length ? (turn.answer ? 'ask.checkTopics' : 'ask.notFound') : 'ask.nothing')}</p>{own.topics.length ? <Topics found={own} /> : <Rows rows={places} look={look} />}</>}
        {turn.answer && (
          <p className="ask-turn__by">
            <span>{t('ask.by', { name: turn.by ?? '' })}</span>
            <IconButton icon={Copy} label={t('ask.copy')} onClick={copy} />
          </p>
        )}
      </div>
    </li>
  );
}
