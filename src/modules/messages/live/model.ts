/** Turns rooms and events from the messaging library into what the screens show. No side effects. */
import type { MatrixEvent, Room } from 'matrix-js-sdk';
import type { FileKey } from '../lib/attachment';

export interface Person {
  id: string;
  name: string;
}
export interface FileInfo {
  name: string;
  type: string;
  size?: number;
  width?: number;
  height?: number;
  /** An address on the messaging server ("mxc://…"). */
  url: string;
  /** Missing only in a conversation that is not encrypted. */
  key?: FileKey;
}
/** Why a message cannot be read. Text: `messages.unreadable.<reason>`. */
export type Unreadable = 'waiting' | 'older' | 'withheld' | 'changed' | 'unknown';

interface Base {
  id: string;
  at: number;
  from: Person;
  own: boolean;
}
export interface MessageItem extends Base {
  is: 'message';
  text?: string;
  file?: FileInfo;
  unreadable?: Unreadable;
  deleted?: boolean;
  /** Sent unprotected inside an encrypted conversation: the server or someone else may have written it. */
  unprotected?: boolean;
  replyTo?: string;
  readBy: number;
}
export interface CallItem extends Base {
  is: 'call';
  video: boolean;
  outcome: 'ended' | 'missed' | 'declined' | 'unanswered' | 'ongoing';
  seconds?: number;
}
export interface NoticeItem extends Base {
  is: 'notice';
  /** Text: `messages.notice.<what>`. */
  what: 'created' | 'joined' | 'left' | 'invited' | 'removed' | 'renamed' | 'verify' | 'unknown';
  who?: Person;
  detail?: string;
}
export type Item = MessageItem | CallItem | NoticeItem;

export interface Conversation {
  id: string;
  name: string;
  /** Without a name of its own, a conversation is between two people. */
  group: boolean;
  /** The other person in a one-to-one conversation. */
  other?: Person & { state: 'here' | 'invited' | 'gone' };
  purpose?: string;
  encrypted: boolean;
  unread: number;
  /** More unread messages may exist that are not loaded yet. */
  unreadMore: boolean;
  last?: Item;
  at: number;
}
export interface Invitation {
  id: string;
  name: string;
  group: boolean;
  purpose?: string;
  from: Person;
  encrypted: boolean;
}

export function person(room: Room, id: string): Person {
  // The library adds the ID to names that two people share, so they can be told apart.
  return { id, name: room.getMember(id)?.name || id };
}

function stateText(room: Room, type: string, field: string): string | undefined {
  const value: unknown = room.currentState.getStateEvents(type, '')?.getContent()[field];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function otherPerson(room: Room, me: string): Conversation['other'] {
  const rank = { join: 0, invite: 1, leave: 2, ban: 2 } as Record<string, number>;
  const member = room.currentState
    .getMembers()
    .filter((m) => m.userId !== me && m.membership !== undefined)
    .sort((a, b) => (rank[a.membership!] ?? 3) - (rank[b.membership!] ?? 3))[0];
  if (!member) return undefined;
  const state = member.membership === 'join' ? 'here' : member.membership === 'invite' ? 'invited' : 'gone';
  return { ...person(room, member.userId), state };
}

export function conversation(room: Room, me: string): Conversation {
  const title = stateText(room, 'm.room.name', 'name');
  const other = title ? undefined : otherPerson(room, me);
  const items = timeline(room, me);
  const last = items.findLast((i) => i.is !== 'notice') ?? items.at(-1);
  return {
    id: room.roomId,
    name: title ?? other?.name ?? '',
    group: title !== undefined,
    other,
    purpose: stateText(room, 'm.room.topic', 'topic'),
    encrypted: room.hasEncryptionStateEvent(),
    ...unread(room, me, items),
    last,
    at: last?.at ?? 0,
  };
}

export function invitation(room: Room, me: string): Invitation {
  const invite = room.currentState.getStateEvents('m.room.member', me);
  const from = invite?.getSender() ?? '';
  const title = stateText(room, 'm.room.name', 'name');
  return {
    id: room.roomId,
    name: title ?? person(room, from).name,
    group: title !== undefined,
    purpose: stateText(room, 'm.room.topic', 'topic'),
    from: person(room, from),
    encrypted: room.hasEncryptionStateEvent(),
  };
}

/** Counted here rather than by the server, which cannot tell what an encrypted event contains. */
export function unread(room: Room, me: string, items: Item[]): { unread: number; unreadMore: boolean } {
  const readUpTo = room.getEventReadUpTo(me);
  const order = room.getLiveTimeline().getEvents().map((e) => e.getId());
  const readIndex = readUpTo ? order.indexOf(readUpTo) : -1;
  let count = 0;
  for (const item of items.toReversed()) {
    if (order.indexOf(item.id) <= readIndex) return { unread: count, unreadMore: false };
    if (item.own) {
      if (item.is === 'message') return { unread: count, unreadMore: false };
      continue;
    }
    if (item.is === 'message' ? !item.deleted : item.is === 'call' && item.outcome === 'missed') count++;
  }
  return { unread: count, unreadMore: count > 0 && hasEarlier(room) };
}

export function hasEarlier(room: Room): boolean {
  const timeline = room.getLiveTimeline();
  // The server may offer more even though the very beginning is already here.
  return timeline.getPaginationToken('b' as never) !== null && !timeline.getEvents().some((e) => e.getType() === 'm.room.create');
}

const UNREADABLE: Record<string, Unreadable> = {
  MEGOLM_UNKNOWN_INBOUND_SESSION_ID: 'waiting',
  OLM_UNKNOWN_MESSAGE_INDEX: 'older',
  HISTORICAL_MESSAGE_NO_KEY_BACKUP: 'older',
  HISTORICAL_MESSAGE_BACKUP_UNCONFIGURED: 'older',
  HISTORICAL_MESSAGE_WORKING_BACKUP: 'waiting',
  HISTORICAL_MESSAGE_USER_NOT_JOINED: 'older',
  MEGOLM_KEY_WITHHELD: 'withheld',
  MEGOLM_KEY_WITHHELD_FOR_UNVERIFIED_DEVICE: 'withheld',
  SENDER_IDENTITY_PREVIOUSLY_VERIFIED: 'changed',
};

const text = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const size = (v: unknown) => (typeof v === 'number' && v > 0 && Number.isFinite(v) ? v : undefined);

/** Nothing here can be trusted: it comes from another person's device. */
export function readFile(content: Record<string, unknown>): FileInfo | undefined {
  const info = (content.info ?? {}) as Record<string, unknown>;
  const key = content.file as (FileKey & { url?: unknown }) | undefined;
  const url = text(key?.url) ?? text(content.url);
  if (!url?.startsWith('mxc://')) return undefined;
  const name = (text(content.filename) ?? text(content.body) ?? 'file').replace(/[\\/\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, '_');
  return {
    name: name.slice(0, 120), type: text(info.mimetype) ?? 'application/octet-stream', url,
    size: size(info.size), width: size(info.w), height: size(info.h), ...(key ? { key } : {}),
  };
}

export function timeline(room: Room, me: string): Item[] {
  const events = room.getLiveTimeline().getEvents();
  const encrypted = room.hasEncryptionStateEvent();
  const readIndex = new Map<string, number>();
  const order = new Map(events.map((e, i) => [e.getId(), i]));
  for (const m of room.getJoinedMembers()) {
    const id = m.userId === me ? null : room.getEventReadUpTo(m.userId, true);
    if (id) readIndex.set(m.userId, order.get(id) ?? -1);
  }
  const items: Item[] = [];
  const calls = new Map<string, MatrixEvent[]>();
  for (const e of events) {
    const callId: unknown = e.getType().startsWith('m.call.') ? e.getContent().call_id : undefined;
    if (typeof callId === 'string') calls.set(callId, [...(calls.get(callId) ?? []), e]);
  }
  events.forEach((e, index) => {
    const sender = e.getSender() ?? '';
    const base: Base = { id: e.getId()!, at: e.getTs(), from: person(room, sender), own: sender === me };
    const content = e.getContent<Record<string, unknown>>();
    const type = e.getType();
    const readBy = base.own ? [...readIndex.values()].filter((i) => i >= index).length : 0;
    if (e.isRedacted()) {
      if (type === 'm.room.message' || type === 'm.room.encrypted') items.push({ ...base, is: 'message', deleted: true, readBy });
      return;
    }
    if (type === 'm.room.encrypted' || e.isDecryptionFailure()) {
      items.push({ ...base, is: 'message', unreadable: e.isDecryptionFailure() ? (UNREADABLE[e.decryptionFailureReason ?? ''] ?? 'unknown') : 'waiting', readBy });
    } else if (type === 'm.room.message') {
      const relation = content['m.relates_to'] as { rel_type?: string; 'm.in_reply_to'?: { event_id?: unknown } } | undefined;
      if (relation?.rel_type === 'm.replace') return;
      if (content.msgtype === 'm.key.verification.request') return void items.push({ ...base, is: 'notice', what: 'verify' });
      const kind = content.msgtype as string;
      const file = ['m.image', 'm.file', 'm.video', 'm.audio'].includes(kind) ? readFile(content) : undefined;
      const caption = file && text(content.filename) && content.body !== content.filename ? text(content.body) : undefined;
      items.push({
        ...base, is: 'message', readBy, file, text: file ? caption : text(content.body),
        replyTo: text(relation?.['m.in_reply_to']?.event_id),
        unprotected: encrypted && !e.isEncrypted() ? true : undefined,
      });
    } else if (type === 'm.call.invite') {
      items.push({ ...base, ...callOutcome(e, calls.get(content.call_id as string) ?? [e], me) });
    } else if (type === 'm.room.create') {
      items.push({ ...base, is: 'notice', what: 'created' });
    } else if (type === 'm.room.name' && e.getPrevContent().name !== undefined && text(content.name)) {
      items.push({ ...base, is: 'notice', what: 'renamed', detail: text(content.name) });
    } else if (type === 'm.room.member') {
      const what = memberNotice(e);
      // Whoever starts a conversation is in it: "started" says enough.
      const obvious = what === 'joined' && events[index - 1]?.getType() === 'm.room.create';
      if (what && !obvious) items.push({ ...base, is: 'notice', what, who: person(room, e.getStateKey() ?? sender) });
    }
  });
  return items;
}

function memberNotice(e: MatrixEvent): NoticeItem['what'] | undefined {
  const now = e.getContent().membership as string;
  const before = e.getPrevContent().membership as string | undefined;
  if (now === before) return undefined;
  if (now === 'join') return 'joined';
  if (now === 'invite') return 'invited';
  if (now === 'leave' || now === 'ban') return e.getSender() === e.getStateKey() ? 'left' : 'removed';
  return undefined;
}

export function callOutcome(invite: MatrixEvent, all: MatrixEvent[], me: string, now = Date.now()): Pick<CallItem, 'is' | 'video' | 'outcome' | 'seconds'> {
  const content = invite.getContent<{ offer?: { sdp?: string }; lifetime?: number }>();
  const video = /^m=video/m.test(content.offer?.sdp ?? '');
  const answer = all.find((e) => e.getType() === 'm.call.answer');
  const reject = all.find((e) => e.getType() === 'm.call.reject');
  const hangup = all.find((e) => e.getType() === 'm.call.hangup');
  const own = invite.getSender() === me;
  const result = (outcome: CallItem['outcome'], seconds?: number) => ({ is: 'call' as const, video, outcome, ...(seconds === undefined ? {} : { seconds }) });
  if (answer && (hangup ?? reject)) return result('ended', Math.max(0, Math.round(((hangup ?? reject)!.getTs() - answer.getTs()) / 1000)));
  if (reject) return result('declined');
  // An app that closed during a call never says goodbye, so an old answered call is over too.
  if (answer) return result(now - answer.getTs() > 6 * 3_600_000 ? 'ended' : 'ongoing');
  if (hangup || now - invite.getTs() > (content.lifetime ?? 60_000)) return result(own ? 'unanswered' : 'missed');
  return result('ongoing');
}
