import { MessagesSquare, Phone, Plus, UserRoundCog, Video, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatDate, useCircle, useT } from '@/core';
import { Avatar, Banner, Button, ButtonLink, Card, EmptyState, IconButton, PageHeader, useToast } from '@/ui';
import { Gate, useErrorText } from '../common';
import { colourOf } from '../lib/colour';
import { useValue } from '../lib/observable';
import type { Messaging } from '../live/messaging';
import type { Conversation, Invitation } from '../live/model';
import { Chat } from './Chat';
import { PeopleRing } from './PeopleRing';
import { preview } from './preview';

/** The list, a conversation, or both side by side when there is room. */
export default function MessagesPage() {
  const t = useT();
  const { roomId } = useParams();
  return (
    <Gate header={<PageHeader title={t('messages.name')} />}>
      {(messaging) => (
        <div className="messages-split" data-open={roomId ? true : undefined}>
          <div className="messages-split__list">
            <List messaging={messaging} selected={roomId} />
          </div>
          <div className="messages-split__chat">
            {roomId ? <Chat messaging={messaging} roomId={roomId} /> : (
              <EmptyState icon={MessagesSquare} title={t('messages.pick.title')}><p>{t('messages.pick.body')}</p></EmptyState>
            )}
          </div>
        </div>
      )}
    </Gate>
  );
}

function List({ messaging, selected }: { messaging: Messaging; selected?: string }) {
  const t = useT();
  const { conversations, requests } = useValue(messaging.overview);
  const people = useCircle();
  const link = useValue(messaging.link);
  const safety = useValue(messaging.keys.safety);
  const actions = (
    <>
      <ButtonLink to="/messages/new" icon={Plus} variant="primary">{t('messages.new')}</ButtonLink>
      <ButtonLink to="/messages/account" icon={UserRoundCog}>{t('messages.account')}</ButtonLink>
    </>
  );
  return (
    <div className="ll-stack">
      {/* One h1 per page: next to an open conversation, the conversation has it. */}
      {selected ? <div className="messages-sidehead"><h2>{t('messages.name')}</h2><div className="ll-row">{actions}</div></div> : <PageHeader title={t('messages.name')} />}
      {link !== 'online' && (
        <p className="messages-link" role="status"><WifiOff size={18} aria-hidden />{t(`messages.link.${link}`)}</p>
      )}
      {!selected && (safety === 'none' || safety === 'restore') && (
        <Banner tone="warn" title={t(`messages.recovery.${safety}Title`)}>
          <p>{t(`messages.recovery.${safety}`)}</p>
          <ButtonLink to="/messages/recovery">{t(safety === 'none' ? 'messages.recovery.make' : 'messages.recovery.enter')}</ButtonLink>
        </Banner>
      )}
      {requests.length > 0 && (
        <Card title={t('messages.requests')}>
          <ul className="messages-requests">
            {requests.map((r) => <RequestRow key={r.id} request={r} messaging={messaging} />)}
          </ul>
        </Card>
      )}
      {!selected && <section className="messages-ring" aria-label={t('messages.ring')}><PeopleRing people={people.status === 'open' ? people.people : []} addTo="/messages/new" /></section>}
      {conversations.length === 0 ? (
        requests.length === 0 && (
          <EmptyState icon={MessagesSquare} title={t('messages.empty.title')}>
            <p>{t('messages.empty.body')}</p>
            <p>{t('messages.empty.id', { id: messaging.me })}</p>
          </EmptyState>
        )
      ) : (
        <Card flush>
          <h2 className="ll-visually-hidden">{t('messages.list')}</h2>
          <ul className="ll-list">
            {conversations.map((c) => <ConversationRow key={c.id} messaging={messaging} c={c} current={c.id === selected} />)}
          </ul>
        </Card>
      )}
      {!selected && <div className="ll-row">{actions}</div>}
    </div>
  );
}

function when(at: number): string {
  if (!at) return '';
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString()
    ? formatDate(d, { hour: '2-digit', minute: '2-digit' })
    : formatDate(d, { day: 'numeric', month: 'short' });
}

function ConversationRow({ c, current, messaging }: { c: Conversation; current: boolean; messaging: Messaging }) {
  const t = useT();
  const toast = useToast();
  const errorText = useErrorText();
  const call = (video: boolean) => void messaging.calls.place(c.id, video).catch((e: unknown) => toast(errorText(e)));
  const name = c.name || t('messages.somebody');
  return (
    <li className="messages-row">
      <Link className="messages-item" to={`/messages/chat/${encodeURIComponent(c.id)}`} aria-current={current ? 'page' : undefined}>
        <Avatar name={name} colour={colourOf(c.other?.id ?? c.id)} />
        <span className="messages-item__text">
          <strong>{name}</strong>
          <span className="messages-item__last">{preview(t, c)}</span>
        </span>
        <span className="messages-item__side">
          <span>{when(c.at)}</span>
          {c.unread > 0 && (
            <span className="messages-count">
              <span aria-hidden>{c.unread}{c.unreadMore && '+'}</span>
              <span className="ll-visually-hidden">{c.unreadMore ? t('messages.unreadMore', { count: c.unread }) : t('messages.unread', { count: c.unread })}</span>
            </span>
          )}
        </span>
      </Link>
      {c.encrypted && c.other?.state === 'here' && (
        <span className="messages-row__call">
          <IconButton icon={Phone} label={t('messages.call.label', { name })} onClick={() => call(false)} />
          <IconButton icon={Video} label={t('messages.video.label', { name })} onClick={() => call(true)} />
        </span>
      )}
    </li>
  );
}

function RequestRow({ request: r, messaging }: { request: Invitation; messaging: Messaging }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  const accept = () => run(async () => void (await navigate(`/messages/chat/${encodeURIComponent(await messaging.accept(r.id))}`)));
  const decline = () => run(async () => { await messaging.leave(r.id); toast(t('messages.request.declined')); });
  const block = () => run(async () => { await messaging.block(r.from.id); toast(t('messages.request.blocked')); });
  return (
    <li>
      <div className="messages-request">
        <Avatar name={r.from.name} colour={colourOf(r.from.id)} />
        <div>
          <strong>{r.group ? t('messages.request.group', { name: r.from.name, group: r.name }) : t('messages.request.direct', { name: r.from.name })}</strong>
          <p className="ll-muted ll-small">{r.from.id}</p>
          {r.purpose && <p>{r.purpose}</p>}
          {!r.encrypted && <p className="messages-warn">{t('messages.request.plain')}</p>}
        </div>
      </div>
      {error && <Banner tone="danger" live>{error}</Banner>}
      <div className="ll-row">
        <Button variant="primary" disabled={busy} onClick={() => void accept()}>{t('messages.request.accept')}</Button>
        <Button disabled={busy} onClick={() => void decline()}>{t('messages.request.decline')}</Button>
        <Button variant="danger" disabled={busy} onClick={() => void block()}>{t('messages.request.block')}</Button>
      </div>
    </li>
  );
}
