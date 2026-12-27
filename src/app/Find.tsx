import { ArrowUp, Square } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { answerFor, useCircle, useT } from '@/core';
import type { Findable } from '@/core/module';
import { Answers, Who } from '@/modules/ask/parts/Answers';
import { Calls, Rows, Topics, Urgent, type LookOf } from '@/modules/ask/parts/Results';
import { stop } from '@/modules/ask/talk';
import { urgencyOf } from '@/modules/ask/urgent';
import { useAsk } from '@/modules/ask/useAsk';
import { Avatar, Card, IconButton, LeaveNow, ListRow, PageHeader, TextField } from '@/ui';
import { search } from './findText';
import { moduleById, modules } from './registry';
import './find.css';

/** One word can fit many things. A sentence about a need gets a few good ones. */
const MOST = 40;
const MOST_FOR_NEED = 8;
const EXAMPLES = ['rent', 'learn', 'calm', 'jazz'] as const;
const look: LookOf = (to) => {
  const m = moduleById(to.split('/')[1] ?? '');
  if (!m) return {};
  return { icon: m.icon, tint: m.id === 'services' ? 'help' : m.area === 'home' || m.area === 'sos' ? undefined : m.area };
};

/**
 * The one place to ask or find. While typing, things are found on this device only. Enter asks: an AI the member connected, or
 * else LifeLink itself. What is typed is never saved or put in the address.
 */
export function Find() {
  const t = useT();
  const asking = useAsk();
  const places = usePlaces();
  const [text, setText] = useState('');
  const typed = useDeferredValue(text).trim();
  const ask = (question: string) => {
    asking.ask(question);
    setText('');
  };
  const stopping = asking.working && !text.trim();
  return (
    <>
      <PageHeader title={t('app.find')}>
        <form role="search" className="find-field" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <TextField type="search" label={t('app.find.label')} hint={t(asking.link ? 'app.find.hint' : 'app.find.hint.own')} value={text} maxLength={2000} autoComplete="off" autoFocus enterKeyHint="search" onChange={(e) => setText(e.target.value)} />
          {stopping ? <IconButton icon={Square} label={t('ask.stop')} variant="primary" onClick={stop} /> : <IconButton type="submit" icon={ArrowUp} label={t('ask.send')} variant="primary" />}
        </form>
      </PageHeader>
      <div className="ll-stack find">
        {typed ? <Live typed={typed} /> : <p className="ll-visually-hidden" role="status" />}
        {/* Earlier answers make way while something new is typed, unless one still needs the member. */}
        {(asking.showLock || (asking.turns.length > 0 && (!typed || asking.working))) && <Answers state={asking} look={look} places={places} />}
        {!typed && !asking.turns.length && !asking.showLock && <Start ask={ask} />}
        <Who state={asking} />
      </div>
    </>
  );
}

const usePlaces = (): Findable[] => {
  const t = useT();
  return useMemo(() => modules.filter((m) => m.placement !== 'ask').map((m) => ({ title: t(m.nameKey), detail: t(m.descriptionKey), to: `/${m.id}` })), [t]);
};

/** Before anything is typed. */
function Start({ ask }: { ask: (question: string) => void }) {
  const t = useT();
  return (
    <>
      <ul className="ask-examples" aria-label={t('ask.examples')}>
        {EXAMPLES.map((x) => <li key={x}><button type="button" onClick={() => ask(t(`ask.example.${x}`))}>{t(`ask.example.${x}`)}</button></li>)}
      </ul>
      <section aria-labelledby="find-places" className="ll-stack-s ll-measure">
        <h2 id="find-places">{t('app.find.places')}</h2>
        <Rows rows={usePlaces()} look={look} />
      </section>
    </>
  );
}

function Live({ typed }: { typed: string }) {
  const t = useT();
  const people = useCircle();
  const places = usePlaces();
  const [rest, setRest] = useState<Findable[]>([]);
  useEffect(() => {
    let current = true;
    for (const module of modules) module.find?.().then((list) => current && setRest((old) => [...old, ...list]), () => undefined);
    return () => { current = false; };
  }, []);
  const known = people.status === 'open' ? people.people.filter((p) => !p.demo) : [];
  const persons = search(known.map((p) => ({ title: p.name, to: p.to, person: p })), typed);
  const { own, rows, more } = useMemo(() => {
    const all = [...places, ...rest];
    const answer = answerFor(all, typed);
    const need = answer.needs.length > 0;
    // In danger of life: nothing but whom to call.
    if (urgencyOf(typed) === 'life' || urgencyOf(typed) === 'self') return { own: answer, rows: answer.rows, more: false };
    // Words as they are typed: "bre" is the beginning of something.
    const begun = search(all, typed).filter((f) => !need || (!f.call && !f.to.startsWith('/news')));
    const seen = new Set<string>();
    const list = [...(need || !begun.length ? answer.rows : []), ...begun].filter((f) => !seen.has(f.to + f.title) && seen.add(f.to + f.title));
    const most = need ? MOST_FOR_NEED : MOST;
    return { own: answer, rows: list.slice(0, most), more: list.length > most };
  }, [places, rest, typed]);
  const count = persons.length + rows.length;
  const urgent = urgencyOf(typed);
  return (
    <section className="ll-stack-s ll-measure" aria-label={t('app.find.results')}>
      {own.needs.includes('safety') && <LeaveNow />}
      {urgent && <Urgent kind={urgent} needs={own.needs} />}
      <Calls calls={own.calls} quiet={!!urgent && urgent !== 'self'} />
      <p className="find-count" role="status">{count ? t('app.find.found', { count: count + own.calls.length }) : rest.length ? t(own.topics.length ? 'app.find.none' : 'ask.nothing') : ''}</p>
      {persons.length > 0 && <Card flush><ul className="ll-list">{persons.map(({ person: p }) => <ListRow key={p.id} start={<Avatar name={p.name} colour={p.colour} />} title={p.name} to={p.to} />)}</ul></Card>}
      <Rows rows={rows} look={look} />
      {!count && (own.topics.length ? <Topics found={own} /> : rest.length > 0 && <Rows rows={places} look={look} />)}
      {more && <p className="ll-muted">{t('app.find.more')}</p>}
    </section>
  );
}
