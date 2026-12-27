import { ArrowRight, IdCard, LogOut, MessageCircle, Phone, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { conversation, useT, useVaultStatus } from '@/core';
import { Button, ButtonLink, Card, Checkbox, Finish, Listen, ListRow, PageHeader, PasscodeForm, Steps, UnlockForm, useDocumentTitle, useToast } from '@/ui';
import { eventOf, PARTS, stepIds, type LifeEvent } from '../events';
import { useTicks, type Ticks } from '../lists';
import { Danger } from '../parts/Danger';
import { Note } from '../parts/Note';
import { ServiceCard } from '../parts/ServiceCard';
import { usePlace, useWhere } from '../parts/usePlace';
import { callFirst, forTopic, type Topic } from '../places';
import '../services.css';

export default function EventPage() {
  const t = useT();
  const event = eventOf(useParams().event);
  if (!event) return <PageHeader title={t('services.topic.unknown')} back={{ to: '/services/events', label: t('services.events') }} />;
  return event.secret ? <Secret event={event} /> : <Open key={event.id} event={event} />;
}

const back = (t: ReturnType<typeof useT>) => ({ to: '/services/events', label: t('services.events') });

function Open({ event: e }: { event: LifeEvent }) {
  const t = useT();
  const ticks = useTicks(e);
  const toast = useToast();
  const all = stepIds(e);
  const part = PARTS.findIndex((p) => e[p].some((s) => !ticks.done.includes(`${p}.${s.id}`)));
  const tick = (id: string) => void ticks.toggle(id).catch(() => toast(t('services.list.failed')));
  return (
    <>
      <PageHeader title={t(`services.event.${e.id}`)} intro={t(`services.event.${e.id}.intro`)} back={back(t)} />
      <div className="ll-stack ll-measure">
        {e.danger && <Danger question={t(`services.event.${e.id}.danger`)} />}
        <FirstCall topic={e.call} lead />
        <Steps label={t('services.event.parts')} steps={PARTS.map((p) => t(`services.event.${p}`))} current={part < 0 ? PARTS.length : part} />
        <Parts event={e} ticks={ticks} onTick={tick} />
        {all.every((id) => ticks.done.includes(id)) && (
          <Finish title={t('services.event.finished')} actions={<ButtonLink to="/record">{t('services.event.finished.go')}</ButtonLink>}><p>{t('services.event.finished.body')}</p></Finish>
        )}
        <Keep ticks={ticks} />
        <Someone skip={e.call === 'health'} />
        <div><Listen /></div>
        <Note />
      </div>
    </>
  );
}

/** "I feel unsafe". Nothing is ticked, kept, read aloud or remembered, and there is always a way out. */
function Secret({ event: e }: { event: LifeEvent }) {
  const t = useT();
  const navigate = useNavigate();
  const leave = () => {
    conversation.forget();
    void navigate('/news', { replace: true });
  };
  return (
    <>
      <PageHeader title={t(`services.event.${e.id}`)} back={back(t)} />
      <PlainTitle />
      <div className="services-leave">
        <Button variant="primary" icon={LogOut} onClick={leave}>{t('services.leave')}</Button>
        <p>{t('services.leave.note')}</p>
      </div>
      <div className="ll-stack ll-measure">
        <Danger question={t(`services.event.${e.id}.danger`)} />
        <p>{t(`services.event.${e.id}.intro`)}</p>
        <SafeCalls />
        <Parts event={e} />
        <p className="ll-muted">{t('services.event.support.device')}</p>
        <Note />
      </div>
    </>
  );
}
function PlainTitle() {
  useDocumentTitle(useT()('common.appName'));
  return null;
}

function Parts({ event: e, ticks, onTick }: { event: LifeEvent; ticks?: Ticks; onTick?: (id: string) => void }) {
  const t = useT();
  return PARTS.map((p) => (
    <section key={p} className="ll-stack-s" aria-labelledby={`event-${p}`}>
      <h2 id={`event-${p}`}>{t(`services.event.${p}`)}</h2>
      <ol className="services-steps">
        {e[p].map((s) => {
          const id = `${p}.${s.id}`;
          const title = t(`services.event.${e.id}.${id}`);
          const done = ticks?.done.includes(id) ?? false;
          return (
            <li key={id} data-done={done || undefined}>
              <Link to={s.to}><span>{title}</span><ArrowRight size={20} aria-hidden className="ll-flip" /></Link>
              {s.have && <p className="ll-small">{t('services.event.have', { what: t(`services.event.${e.id}.${id}.have`) })}</p>}
              {onTick && <Checkbox label={<>{t('common.done')}<span className="ll-visually-hidden"> {title}</span></>} checked={done} onChange={() => onTick(id)} />}
            </li>
          );
        })}
      </ol>
      {p === 'now' && <Card flush><ul className="ll-list"><ListRow icon={IdCard} tint="help-soft" title={t('services.event.papers')} detail={t('services.event.papers.detail')} to="/services/topic/documents" /></ul></Card>}
    </section>
  ));
}

/** The first number for a topic, where the member is. Nothing when the list has none. */
function FirstCall({ topic, lead }: { topic: Topic; lead?: boolean }) {
  const { where } = useWhere();
  const [first] = useCalls(topic);
  return first && where ? <ul className="services-list"><ServiceCard service={first} country={where.country} lead={lead} /></ul> : null;
}
function useCalls(topic: Topic) {
  const p = usePlace(useWhere().where);
  return p && p !== 'failed' ? callFirst(forTopic(p, topic).here, topic).filter((s) => s.phone) : [];
}
/** Several, because some lines are for women or for men only. */
function SafeCalls() {
  const { where } = useWhere();
  const calls = useCalls('safety').slice(0, 4);
  return calls.length > 0 && where ? <ul className="services-list services-calls">{calls.map((s) => <ServiceCard key={s.id} service={s} country={where.country} callOnly />)}</ul> : null;
}

function Someone({ skip }: { skip?: boolean }) {
  const t = useT();
  return (
    <section className="ll-stack-s" aria-labelledby="event-someone">
      <h2 id="event-someone">{t('services.event.someone')}</h2>
      {!skip && <FirstCall topic="health" />}
      <Card flush>
        <ul className="ll-list">
          <ListRow icon={Phone} tint="help-soft" title={t('services.event.someone.line')} detail={t('services.event.someone.line.detail')} to="/services/topic/health" />
          <ListRow icon={MessageCircle} tint="people-soft" title={t('services.event.someone.known')} to="/messages" />
          <ListRow icon={UsersRound} tint="people-soft" title={t('services.event.someone.near')} to="/community" />
        </ul>
      </Card>
    </section>
  );
}

/** Keeping needs a passcode. It is asked for only when the member wants to keep something. */
function Keep({ ticks }: { ticks: Ticks }) {
  const t = useT();
  const toast = useToast();
  const status = useVaultStatus();
  const [asking, setAsking] = useState(false);
  const run = (work: Promise<void>, says: string) => void work.then(() => { setAsking(false); toast(t(says)); }, () => toast(t('services.list.failed')));
  const keep = () => run(ticks.keep(), 'services.list.keptToast');
  if (ticks.kept) {
    return (
      <div className="services-keep">
        <p>{t('services.list.kept')}</p>
        <Button variant="quiet" onClick={() => run(ticks.remove(), 'services.list.removed')}>{t('services.list.remove')}</Button>
      </div>
    );
  }
  return (
    <div className="services-keep">
      <p>{t(status === 'locked' ? 'services.list.locked' : 'services.list.memory')}</p>
      {asking && status !== 'unlocked' ? (
        <Card title={t(status === 'locked' ? 'vault.locked.title' : 'vault.unset.action')}>
          {status === 'locked' ? <UnlockForm onDone={keep} /> : <PasscodeForm onDone={keep} onCancel={() => setAsking(false)} />}
        </Card>
      ) : status !== 'unavailable' && <Button onClick={() => (status === 'unlocked' ? keep() : setAsking(true))}>{t('services.list.keep')}</Button>}
    </div>
  );
}
