import { ArrowDown, ChevronLeft, CircleAlert, Ellipsis, EllipsisVertical, FileText, Info, LockKeyhole, LockKeyholeOpen, Phone, PhoneMissed, ShieldCheck, Video } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { formatDate, useT } from '@/core';
import { platform } from '@/platform';
import { Avatar, Banner, Button, Dialog, IconButton, useDocumentTitle, useToast } from '@/ui';
import { useErrorText } from '../common';
import { colourOf } from '../lib/colour';
import { SAFE_IMAGES } from '../lib/image';
import { useValue } from '../lib/observable';
import type { Trust } from '../live/keys';
import type { Messaging } from '../live/messaging';
import type { FileInfo, Item, MessageItem } from '../live/model';
import type { Outgoing } from '../live/outbox';
import { Composer } from './Composer';
import { callText, messageText, noticeText } from './preview';

const time = (at: number) => formatDate(new Date(at), { hour: '2-digit', minute: '2-digit' });
const day = (at: number) => formatDate(new Date(at), { weekday: 'long', day: 'numeric', month: 'long' });

export function Chat({ messaging, roomId }: { messaging: Messaging; roomId: string }) {
  const t = useT();
  const version = useValue(messaging.version);
  const outbox = useValue(messaging.outbox.items);
  const c = useMemo(() => messaging.find(roomId), [messaging, roomId, version]);
  const items = useMemo(() => messaging.items(roomId), [messaging, roomId, version]);
  const waiting = outbox.filter((o) => o.roomId === roomId && !items.some((i) => i.id === o.eventId));
  const trust = useTrust(messaging, c?.other?.id, version);
  const [replyTo, setReplyTo] = useState<MessageItem>();
  const [plainAllowed, setPlainAllowed] = useState(false);
  const name = c?.name || t('messages.somebody');
  useDocumentTitle(c ? name : t('messages.name'));
  // Where the unread ones began when the conversation was opened. It stays put while it is open.
  const [firstUnread] = useState(() => (c?.unread ? items.filter((i) => !i.own && i.is !== 'notice').at(-c.unread)?.id : undefined));

  useEffect(() => {
    messaging.watching = roomId;
    const read = () => { if (document.visibilityState === 'visible') void messaging.markRead(roomId); };
    read();
    document.addEventListener('visibilitychange', read);
    return () => {
      messaging.watching = undefined;
      document.removeEventListener('visibilitychange', read);
    };
  }, [messaging, roomId, version]);

  if (!c)
    return (
      <div className="ll-stack">
        <div><Back /></div>
        <h1 tabIndex={-1}>{t('messages.chat.missing')}</h1>
        <p>{t('messages.chat.missingBody')}</p>
      </div>
    );
  const canCall = c.encrypted && c.other?.state === 'here';
  return (
    <Panel>
      <header className="messages-head">
        <Back />
        <Avatar name={name} colour={colourOf(c.other?.id ?? c.id)} size={40} />
        <div className="messages-head__text">
          <h1 tabIndex={-1}>{name}</h1>
          <p className={c.encrypted ? undefined : 'messages-warn'}>
            {!c.encrypted ? <LockKeyholeOpen size={14} aria-hidden /> : trust?.verified ? <ShieldCheck size={14} aria-hidden /> : <LockKeyhole size={14} aria-hidden />}
            {!c.encrypted ? t('messages.chat.notEncrypted') : trust?.verified ? t('messages.chat.verified', { name }) : t('messages.chat.encrypted')}
          </p>
        </div>
        {canCall && <IconButton icon={Phone} label={t('messages.chat.voice')} onClick={() => void messaging.calls.place(roomId, false)} />}
        {canCall && <IconButton icon={Video} label={t('messages.chat.video')} onClick={() => void messaging.calls.place(roomId, true)} />}
        <Link to={`/messages/chat/${encodeURIComponent(roomId)}/details`} className="ll-button ll-button--icon ll-button--quiet" aria-label={t('messages.chat.details')} title={t('messages.chat.details')}>
          <Info size={22} aria-hidden />
        </Link>
      </header>
      {c.other && (trust?.changed || trust?.wasVerified) && (
        <Banner tone="danger" title={t('messages.chat.changed.title', { name })} live>
          <p>{t('messages.chat.changed.body')}</p>
          <Button onClick={() => void messaging.keys.acceptChange(c.other!.id).then(() => messaging.changed(), () => undefined)}>{t('messages.chat.changed.accept')}</Button>
        </Banner>
      )}
      <Log messaging={messaging} roomId={roomId} name={name} items={items} waiting={waiting} firstUnread={firstUnread} onReply={setReplyTo} group={c.group} />
      {c.other?.state === 'invited' && <p className="messages-note">{t('messages.invitedState', { name })}</p>}
      {c.other?.state === 'gone' && <p className="messages-note">{t('messages.gone', { name })}</p>}
      {c.encrypted || plainAllowed ? (
        <Composer messaging={messaging} roomId={roomId} plainAllowed={!c.encrypted} replyTo={replyTo} onReplied={() => setReplyTo(undefined)} />
      ) : (
        <Banner tone="danger" title={t('messages.chat.plain.title')}>
          <p>{t('messages.chat.plain.body')}</p>
          <Button onClick={() => setPlainAllowed(true)}>{t('messages.chat.plain.allow')}</Button>
        </Banner>
      )}
    </Panel>
  );
}

function Back() {
  const t = useT();
  return (
    <Link to="/messages" className="ll-button ll-button--icon ll-button--quiet messages-back" aria-label={t('messages.chat.back')} title={t('messages.chat.back')}>
      <ChevronLeft size={24} aria-hidden className="ll-flip" />
    </Link>
  );
}

function useTrust(messaging: Messaging, id: string | undefined, version: number): Trust | undefined {
  const [trust, setTrust] = useState<Trust>();
  useEffect(() => {
    let live = true;
    if (id) messaging.keys.trust(id).then((x) => live && setTrust((old) => (JSON.stringify(old) === JSON.stringify(x) ? old : x)), () => undefined);
    return () => { live = false; };
  }, [messaging, id, version]);
  return trust;
}

/** Fills the space between the top of the page and the bottom bar, whatever banners stand above it. */
function Panel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => el.style.setProperty('--top', `${Math.round(el.getBoundingClientRect().top + window.scrollY)}px`);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(document.body);
    if (el.parentElement) watch.observe(el.parentElement);
    return () => watch.disconnect();
  }, []);
  return <div ref={ref} className="messages-panel">{children}</div>;
}

function Log({ messaging, roomId, name, items, waiting, firstUnread, onReply, group }: {
  messaging: Messaging; roomId: string; name: string; items: Item[]; waiting: Outgoing[]; firstUnread?: string; onReply: (m: MessageItem) => void; group: boolean;
}) {
  const t = useT();
  const errorText = useErrorText();
  const ref = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const earlier = messaging.hasEarlier(roomId);
  const last = waiting.at(-1)?.id ?? items.at(-1)?.id;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const toEnd = () => ref.current?.scrollTo({ top: ref.current.scrollHeight });
  // Follow new messages only while the member is at the newest one; do not pull them away from older ones.
  useLayoutEffect(() => { if (atEnd) toEnd(); });
  // Pictures and fonts change the height after drawing.
  useEffect(() => {
    const el = ref.current;
    if (!el || !atEnd) return;
    const watch = new ResizeObserver(toEnd);
    for (const child of el.children) watch.observe(child);
    watch.observe(el);
    return () => watch.disconnect();
  }, [atEnd, last]);

  const more = async () => {
    const el = ref.current!;
    const fromEnd = el.scrollHeight - el.scrollTop;
    setLoading(true);
    setAtEnd(false);
    setError(undefined);
    try {
      await messaging.loadEarlier(roomId);
      // Keep what was on screen where it was.
      setTimeout(() => { el.scrollTop = el.scrollHeight - fromEnd; }, 80);
    } catch (e) {
      setError(errorText(e));
    }
    setLoading(false);
  };

  let shownDay = '';
  return (
    <div className="messages-logbox">
      <div
        ref={ref}
        className="messages-log"
        role="log"
        aria-label={t('messages.chat.log', { name })}
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtEnd(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
        }}
      >
        <div className="messages-log__inner">
          {earlier
            ? <div className="messages-earlier"><Button disabled={loading} onClick={() => void more()}>{t(loading ? 'common.loading' : 'messages.chat.earlier')}</Button></div>
            : <p className="messages-notice">{t('messages.chat.start')}</p>}
          {error && <Banner tone="danger" live>{error}</Banner>}
          {items.map((i, index) => {
            const today = day(i.at);
            const newDay = today !== shownDay;
            shownDay = today;
            const before = items[index - 1];
            const follows = !newDay && before?.is === 'message' && before.from.id === i.from.id && i.at - before.at < 5 * 60_000;
            return (
              <Fragment key={i.id}>
                {newDay && <p className="messages-day">{today}</p>}
                {i.id === firstUnread && <p className="messages-new">{t('messages.chat.unread')}</p>}
                {i.is === 'notice' ? <p className="messages-notice">{noticeText(t, i)}</p>
                  : i.is === 'call' ? (
                    <p className="messages-notice messages-notice--call">
                      {i.outcome === 'missed' ? <PhoneMissed size={16} aria-hidden /> : i.video ? <Video size={16} aria-hidden /> : <Phone size={16} aria-hidden />}
                      {callText(t, i)}, {time(i.at)}
                    </p>
                  ) : <Message m={i} messaging={messaging} roomId={roomId} answers={i.replyTo ? (byId.get(i.replyTo) ?? null) : undefined} onReply={onReply} showName={group && !i.own && !follows} group={group} />}
              </Fragment>
            );
          })}
          {items.every((i) => i.is === 'notice') && waiting.length === 0 && <p className="messages-notice">{t('messages.chat.none')}</p>}
          {waiting.map((o) => <Waiting key={o.id} o={o} messaging={messaging} answers={o.replyTo ? (byId.get(o.replyTo) ?? null) : undefined} />)}
        </div>
      </div>
      {!atEnd && <IconButton icon={ArrowDown} variant="secondary" label={t('messages.chat.latest')} className="messages-latest" onClick={() => { setAtEnd(true); toEnd(); }} />}
    </div>
  );
}

function Quote({ item }: { item: Item | null }) {
  const t = useT();
  return (
    <p className="messages-quote">
      {item?.is === 'message' ? t('messages.item.answers', { name: item.from.name, text: messageText(t, item).slice(0, 120) }) : t('messages.item.answersUnknown')}
    </p>
  );
}

function Message({ m, messaging, roomId, answers, onReply, showName, group }: {
  m: MessageItem; messaging: Messaging; roomId: string; answers?: Item | null; onReply: (m: MessageItem) => void; showName: boolean; group: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const usable = !m.deleted && !m.unreadable;
  return (
    <div className="messages-line" data-own={m.own || undefined}>
      <div className="messages-bubble" data-quiet={!usable || undefined}>
        {showName && <strong className="messages-from">{m.from.name}</strong>}
        {!showName && <span className="ll-visually-hidden">{m.own ? t('messages.details.youTag') : m.from.name}: </span>}
        {answers !== undefined && usable && <Quote item={answers} />}
        {m.file && usable && <Attachment file={m.file} messaging={messaging} from={m.from.name} />}
        {(!usable || m.text) && <p className="messages-text" dir="auto">{usable ? m.text : messageText(t, m)}</p>}
        {m.unprotected && <p className="messages-warn ll-small"><CircleAlert size={16} aria-hidden />{t('messages.item.unprotected', { name: m.from.name })}</p>}
        <span className="messages-meta">
          {time(m.at)}
          {m.own && !m.deleted && <> · {m.readBy > 0 ? (group ? t('messages.state.readBy', { count: m.readBy }) : t('messages.state.read')) : t('messages.state.sent')}</>}
        </span>
      </div>
      {(usable || (m.own && !m.deleted)) && (
        <IconButton icon={EllipsisVertical} className="messages-more" label={t('messages.item.options', { name: m.from.name, time: time(m.at) })} onClick={() => setOpen(true)} />
      )}
      {open && <Options m={m} usable={usable} messaging={messaging} roomId={roomId} onReply={() => { setOpen(false); onReply(m); }} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Options({ m, usable, messaging, roomId, onReply, onClose }: { m: MessageItem; usable: boolean; messaging: Messaging; roomId: string; onReply: () => void; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const errorText = useErrorText();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const copy = async () => {
    toast(t((await platform.share.copy(m.text ?? '')) ? 'messages.item.copied' : 'messages.item.copyFailed'));
    onClose();
  };
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await work();
      onClose();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  if (sure)
    return (
      <Dialog
        title={t('messages.item.deleteTitle')}
        onClose={onClose}
        actions={
          <>
            <Button onClick={onClose}>{t('common.cancel')}</Button>
            <Button variant="danger" disabled={busy} onClick={() => void run(() => messaging.remove(roomId, m.id))}>{t('messages.item.delete')}</Button>
          </>
        }
      >
        <p>{t('messages.item.deleteBody')}</p>
        {error && <Banner tone="danger" live>{error}</Banner>}
      </Dialog>
    );
  return (
    <Dialog title={t('messages.item.optionsTitle')} onClose={onClose}>
      <p className="messages-quote">{messageText(t, m).slice(0, 200)}</p>
      <div className="ll-stack-s">
        {usable && <Button full onClick={onReply}>{t('messages.item.reply')}</Button>}
        {usable && m.text && <Button full onClick={() => void copy()}>{t('messages.item.copy')}</Button>}
        {usable && m.file && <Button full disabled={busy} onClick={() => void run(() => saveFile(messaging, m.file!))}>{t('messages.item.save')}</Button>}
        {m.own && <Button full variant="danger" onClick={() => setSure(true)}>{t('messages.item.delete')}</Button>}
      </div>
      {error && <Banner tone="danger" live>{error}</Banner>}
    </Dialog>
  );
}

async function saveFile(messaging: Messaging, file: FileInfo) {
  const blob = await messaging.download(file);
  // Saved as plain bytes, so that no browser opens it as a page of ours.
  platform.files.save(file.name, new Blob([blob], { type: 'application/octet-stream' }));
}

const sizeText = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} kB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

function Attachment({ file, messaging, from }: { file: FileInfo; messaging: Messaging; from: string }) {
  const t = useT();
  const errorText = useErrorText();
  const picture = SAFE_IMAGES.includes(file.type) && file.width;
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const address = file.url;
  useEffect(() => {
    if (!picture) return;
    let live = true;
    let made: string | undefined;
    messaging.download(file).then(
      (blob) => { if (live) setUrl((made = URL.createObjectURL(blob))); },
      (e: unknown) => { if (live) setError(errorText(e)); },
    );
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
    // The file object is rebuilt with every update; its address on the server is what identifies it.
  }, [address, picture, messaging]);
  if (picture && !error)
    return url
      ? <img className="messages-photo" src={url} alt={t('messages.item.photo', { name: from })} width={file.width} height={file.height} />
      : <span className="messages-photo messages-photo--wait" style={{ aspectRatio: `${file.width} / ${file.height ?? file.width}`, width: Math.min(320, file.width ?? 320) }}>{t('messages.item.photoLoading')}</span>;
  const save = async () => {
    setBusy(true);
    setError(undefined);
    await saveFile(messaging, file).catch((e: unknown) => setError(errorText(e)));
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="messages-file" disabled={busy} onClick={() => void save()}>
        <FileText size={24} aria-hidden />
        <span><strong><span className="ll-visually-hidden">{t('messages.item.saveIt')} </span>{file.name}</strong>{file.size && <span>{sizeText(file.size)}</span>}</span>
      </button>
      {error && <p className="messages-warn ll-small" role="alert"><CircleAlert size={16} aria-hidden />{error}</p>}
    </>
  );
}

/** A message that the server does not have yet, or has only just taken. */
function Waiting({ o, messaging, answers }: { o: Outgoing; messaging: Messaging; answers?: Item | null }) {
  const t = useT();
  const errorText = useErrorText();
  const sending = useValue(messaging.outbox.sending) === o.id;
  const state = o.failed ? 'failed' : o.eventId ? 'sent' : sending ? 'sending' : 'waiting';
  return (
    <div className="messages-line" data-own data-state={state}>
      <div className="messages-bubble">
        {answers !== undefined && <Quote item={answers} />}
        {o.file && <p className="messages-file"><FileText size={24} aria-hidden /><span><strong>{o.file.name}</strong><span>{sizeText(o.file.blob.size)}</span></span></p>}
        {o.text && <p className="messages-text" dir="auto">{o.text}</p>}
        <span className="messages-meta">
          {state === 'waiting' && <Ellipsis size={14} aria-hidden />}{time(Date.parse(o.at))} · {t(`messages.state.${state}`)}
        </span>
        {o.failed && (
          <div className="messages-failed" role="alert">
            <p>{errorText(o.failed)}</p>
            <div className="ll-row">
              <Button onClick={() => void messaging.outbox.retry(o.id)}>{t('messages.state.retry')}</Button>
              <Button variant="quiet" onClick={() => void messaging.outbox.discard(o.id)}>{t('messages.state.discard')}</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
