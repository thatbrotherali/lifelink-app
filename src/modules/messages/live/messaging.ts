/** One signed-in messaging session. Everything that touches matrix-js-sdk starts here. */
import './polyfill';
import {
  ClientEvent, EventType, HttpApiEvent, MatrixClient, MatrixEventEvent, MsgType, PendingEventOrdering, ReceiptType, RoomEvent, RoomStateEvent,
  type MatrixEvent, type Room, type TimelineEvents,
} from 'matrix-js-sdk';
import { CryptoEvent } from 'matrix-js-sdk/lib/crypto-api/index.js';
import { alerts, formatDate, session, t } from '@/core';
import { platform } from '@/platform';
import { updateAccount, type Account, type Secrets } from '../account';
import { cryptoPrefix } from '../connection';
import { decryptFile, encryptFile } from '../lib/attachment';
import { domainOf } from '../lib/address';
import { errorCode, MessagingError } from '../lib/errors';
import { MAX_FILE } from '../lib/limits';
import { Observable } from '../lib/observable';
import { Calls } from './calls';
import { Keys } from './keys';
import { mountLiveHost } from './LiveHost';
import { conversation, hasEarlier, invitation, timeline, type Conversation, type FileInfo, type Item, type Invitation } from './model';
import { quiet } from './quiet';
import { Outbox, type OutgoingFile } from './outbox';
import { VaultStore } from './store';

const PAGE = 30;
const ENCRYPTION = { type: 'm.room.encryption', state_key: '', content: { algorithm: 'm.megolm.v1.aes-sha2' } };
/** People who join later cannot read what was said before they were invited. */
const HISTORY = { type: 'm.room.history_visibility', state_key: '', content: { history_visibility: 'invited' } };

export type Link = 'connecting' | 'online' | 'offline';
export interface Overview {
  conversations: Conversation[];
  requests: Invitation[];
}
interface Hooks {
  onSummary(s: { unread: number; requests: number } | undefined): void;
  onSessionEnded(): void;
}

export class Messaging {
  readonly link = new Observable<Link>('connecting');
  readonly overview = new Observable<Overview>({ conversations: [], requests: [] });
  /** Goes up whenever anything changed; screens showing one conversation follow it. */
  readonly version = new Observable(0);
  readonly outbox: Outbox;
  readonly calls: Calls;
  readonly keys: Keys;
  /** The conversation on screen, which should not also notify. */
  watching: string | undefined;
  private pending = false;
  private closed = false;
  private cleanUp: (() => void)[] = [];
  private maxFile = MAX_FILE;

  private constructor(readonly client: MatrixClient, private account: Account, private readonly hooks: Hooks) {
    this.outbox = new Outbox((item, uploaded) => this.deliver(item, uploaded), () => this.link.get() === 'online' && !this.closed);
    this.calls = new Calls(client, account.relayCalls);
    this.keys = new Keys(client);
  }

  static async open(account: Account, secret: Secrets, hooks: Hooks): Promise<Messaging> {
    const callbacks = Keys.callbacks();
    const client = new MatrixClient({
      logger: quiet,
      baseUrl: account.server,
      userId: account.userId,
      deviceId: account.deviceId,
      accessToken: secret.accessToken,
      store: new VaultStore(),
      cryptoCallbacks: callbacks,
      timelineSupport: true,
      // Calls use only the relay the member's own server names, or none. Never a public one.
      fallbackICEServerAllowed: false,
      forceTURN: account.relayCalls,
      verificationMethods: ['m.sas.v1'],
      disableVoip: false,
      fetchFn: (input, init) => {
        const url = input instanceof Request ? input.url : String(input);
        if (new URL(url).origin !== account.server) return Promise.reject(new Error('Blocked: not the chosen messaging server'));
        return fetch(input, { ...init, credentials: 'omit', referrerPolicy: 'no-referrer' });
      },
    });
    const messaging = new Messaging(client, account, hooks);
    try {
      await client.store.startup();
      await client.initRustCrypto({ cryptoDatabasePrefix: cryptoPrefix(account.deviceId), storageKey: secret.storeKey });
      await messaging.outbox.load();
      messaging.listen();
      await client.startClient({ initialSyncLimit: 20, pendingEventOrdering: PendingEventOrdering.Detached, disablePresence: true, lazyLoadMembers: false });
    } catch (error) {
      client.stopClient();
      const code = errorCode(error);
      throw code === 'other' ? new MessagingError('keys', String(error)) : error;
    }
    return messaging;
  }

  get me(): string {
    return this.account.userId;
  }

  private listen(): void {
    const { client } = this;
    const changed = () => this.changed();
    client.on(ClientEvent.Sync, (state) => {
      if (state === 'ERROR' || state === 'RECONNECTING') this.link.set('offline');
      else if (state === 'SYNCING' || state === 'CATCHUP') {
        if (this.link.get() !== 'online') setTimeout(() => void this.publishName());
        this.link.set('online');
      }
      if (state === 'SYNCING') {
        void this.keys.refresh();
        void this.outbox.flush();
      }
      this.changed();
    });
    client.on(RoomEvent.Timeline, (event, room, toStart, _removed, data) => {
      this.changed();
      if (room && !toStart && data.liveEvent) void this.announce(event, room);
    });
    client.on(RoomEvent.MyMembership, (room, membership, before) => {
      this.changed();
      if (membership === 'invite' && before !== 'invite' && this.link.get() === 'online')
        void this.notify(t('messages.notify.request', { name: invitation(room, this.me).from.name }), '/messages', room.roomId);
    });
    for (const e of [RoomEvent.Receipt, RoomEvent.Redaction, RoomEvent.TimelineReset, RoomEvent.Name, RoomEvent.LocalEchoUpdated] as const) client.on(e, changed);
    client.on(RoomStateEvent.Events, changed);
    client.on(MatrixEventEvent.Decrypted, changed);
    client.on(ClientEvent.AccountData, changed);
    client.on(ClientEvent.DeleteRoom, changed);
    client.on(CryptoEvent.UserTrustStatusChanged, changed);
    client.on(HttpApiEvent.SessionLoggedOut, () => this.hooks.onSessionEnded());
    const stopName = session.subscribe(() => void this.publishName());
    const stopNet = platform.network.subscribe(() => {
      if (!platform.network.isOnline()) this.link.set('offline');
      else client.retryImmediately();
      this.changed();
    });
    this.cleanUp.push(stopName, stopNet, this.outbox.items.subscribe(changed), mountLiveHost(this));
  }

  /** Many events arrive at once; the screens are told once per moment. */
  changed(): void {
    if (this.pending || this.closed) return;
    this.pending = true;
    setTimeout(() => {
      this.pending = false;
      if (this.closed) return;
      this.update();
    }, 30);
  }

  private update(): void {
    const { me } = this;
    const ignored = new Set(this.client.getIgnoredUsers());
    const conversations: Conversation[] = [];
    const requests: Invitation[] = [];
    for (const room of this.client.getRooms()) {
      const mine = room.getMyMembership();
      if (mine === 'join') conversations.push(conversation(room, me));
      else if (mine === 'invite') {
        const r = invitation(room, me);
        if (!ignored.has(r.from.id)) requests.push(r);
      }
    }
    conversations.sort((a, b) => b.at - a.at);
    this.overview.set({ conversations, requests });
    this.hooks.onSummary({ unread: conversations.reduce((n, c) => n + c.unread, 0), requests: requests.length });
    this.version.set(this.version.get() + 1);
    // A sent message leaves the outbox once it can be seen in the conversation itself.
    for (const item of this.outbox.items.get())
      if (item.eventId && this.client.getRoom(item.roomId)?.findEventById(item.eventId)) void this.outbox.discard(item.id);
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.calls.close();
    this.closed = true;
    this.outbox.stop();
    this.keys.close();
    for (const run of this.cleanUp) run();
    await this.client.store.save(true);
    this.client.stopClient();
    this.client.removeAllListeners();
    this.hooks.onSummary(undefined);
  }

  /* ---- Reading ---- */

  private room(id: string): Room {
    const room = this.client.getRoom(id);
    if (!room) throw new MessagingError('other', 'unknown conversation');
    return room;
  }
  find(id: string): Conversation | undefined {
    const room = this.client.getRoom(id);
    return room?.getMyMembership() === 'join' ? conversation(room, this.me) : undefined;
  }
  items(id: string): Item[] {
    const room = this.client.getRoom(id);
    return room ? timeline(room, this.me) : [];
  }
  hasEarlier(id: string): boolean {
    const room = this.client.getRoom(id);
    return !!room && hasEarlier(room);
  }
  async loadEarlier(id: string): Promise<void> {
    const room = this.room(id);
    await this.client.scrollback(room, PAGE);
    await Promise.allSettled(room.getLiveTimeline().getEvents().map((e) => this.client.decryptEventIfNeeded(e)));
    this.changed();
  }

  async markRead(id: string): Promise<void> {
    const last = this.client.getRoom(id)?.getLiveTimeline().getEvents().findLast((e) => !e.isState() || e.getSender() !== this.me);
    if (!last || this.link.get() !== 'online' || this.client.getRoom(id)?.getEventReadUpTo(this.me) === last.getId()) return;
    await this.client.sendReadReceipt(last, this.account.receipts ? ReceiptType.Read : ReceiptType.ReadPrivate).catch(() => undefined);
    this.changed();
  }

  private async announce(event: MatrixEvent, room: Room): Promise<void> {
    if (event.getSender() === this.me || (document.visibilityState === 'visible' && this.watching === room.roomId)) return;
    await this.client.decryptEventIfNeeded(event).catch(() => undefined);
    // Old messages arrive as "new" after a pause. Only recent ones are worth interrupting for.
    if (event.getType() !== 'm.room.message' || Date.now() - event.getTs() > 120_000 || document.visibilityState === 'visible') return;
    // The text stays out of it: notifications show on a locked screen.
    await this.notify(t('messages.notify.message', { name: conversation(room, this.me).name }), `/messages/chat/${encodeURIComponent(room.roomId)}`, room.roomId);
  }
  private notify = async (title: string, path: string, tag: string) => {
    if (!alerts.isQuiet()) await platform.notifications.show({ title, path, tag });
  };

  /* ---- Writing ---- */

  async fileLimit(): Promise<number> {
    try {
      const limit = (await this.client.getMediaConfig(true))['m.upload.size'];
      if (limit) this.maxFile = Math.min(MAX_FILE, limit);
    } catch {
      /* offline: the last known limit stands */
    }
    return this.maxFile;
  }

  private async deliver(item: Parameters<ConstructorParameters<typeof Outbox>[0]>[0], uploaded: (f: OutgoingFile) => Promise<void>): Promise<string> {
    const room = this.room(item.roomId);
    if (room.getMyMembership() !== 'join') throw new MessagingError('not-allowed');
    if (!room.hasEncryptionStateEvent() && !item.plainAllowed) throw new MessagingError('not-encrypted');
    const content: Record<string, unknown> = { msgtype: MsgType.Text, body: item.text ?? '', 'm.mentions': {} };
    if (item.replyTo) content['m.relates_to'] = { 'm.in_reply_to': { event_id: item.replyTo } };
    if (item.file) {
      let file = item.file;
      if (!file.uploaded) {
        // Files are encrypted even in a conversation that is not, so there is only one path to get right.
        const { data, info } = await encryptFile(await file.blob.arrayBuffer());
        const { content_uri: url } = await this.client.uploadContent(new Blob([data]), { type: 'application/octet-stream', includeFilename: false });
        file = { ...file, uploaded: { ...info, url } };
        await uploaded(file);
      }
      Object.assign(content, {
        msgtype: file.width ? MsgType.Image : MsgType.File,
        body: item.text || file.name,
        filename: file.name,
        file: file.uploaded,
        info: { mimetype: file.type, size: file.blob.size, ...(file.width ? { w: file.width, h: file.height } : {}) },
      });
    }
    try {
      const { event_id } = await this.client.sendEvent(item.roomId, EventType.RoomMessage, content as unknown as TimelineEvents[EventType.RoomMessage], item.id);
      return event_id;
    } catch (error) {
      for (const e of room.getPendingEvents()) if (e.getTxnId() === item.id && e.status === 'not_sent') this.client.cancelPendingEvent(e);
      if (/verified user/i.test(String(error))) throw new MessagingError('identity-changed', String(error));
      throw error;
    }
  }

  async remove(roomId: string, eventId: string): Promise<void> {
    const room = this.room(roomId);
    try {
      await this.client.redactEvent(roomId, eventId);
    } catch (error) {
      for (const e of room.getPendingEvents()) if (e.getType() === 'm.room.redaction' && e.status === 'not_sent') this.client.cancelPendingEvent(e);
      throw error;
    }
  }

  async download(file: FileInfo): Promise<Blob> {
    const url = this.client.mxcUrlToHttp(file.url, undefined, undefined, undefined, false, false, true);
    if (!url) throw new MessagingError('file-gone');
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { authorization: `Bearer ${this.client.getAccessToken()}` }, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      });
    } catch {
      throw new MessagingError(navigator.onLine === false ? 'offline' : 'unreachable');
    }
    if (!response.ok) throw new MessagingError(response.status === 404 ? 'file-gone' : 'other');
    const data = await response.arrayBuffer();
    return new Blob([file.key ? await decryptFile(data, file.key) : data], { type: file.type });
  }

  /* ---- People and conversations ---- */

  /** Finds someone on this server. Returns the name they chose. */
  async lookUp(id: string): Promise<string> {
    try {
      return (await this.client.getProfileInfo(id)).displayname || id;
    } catch (error) {
      if ((error as { httpStatus?: number }).httpStatus === 404) throw new MessagingError('no-such-person');
      throw error;
    }
  }

  /** Opens the conversation with this person, or starts one and invites them. Returns its ID. */
  async startWith(id: string): Promise<string> {
    const existing = this.client.getRooms().find((r) => {
      if (r.getMyMembership() !== 'join') return false;
      const c = conversation(r, this.me);
      return !c.group && c.encrypted && c.other?.id === id && c.other.state !== 'gone';
    });
    if (existing) return existing.roomId;
    const { room_id } = await this.client.createRoom({
      preset: 'private_chat' as never, visibility: 'private' as never, is_direct: true, invite: [id], initial_state: [ENCRYPTION, HISTORY],
    });
    return this.arrived(room_id);
  }

  async createGroup(name: string, purpose: string, people: string[]): Promise<string> {
    const { room_id } = await this.client.createRoom({
      preset: 'private_chat' as never, visibility: 'private' as never, name, ...(purpose ? { topic: purpose } : {}), invite: people,
      initial_state: [ENCRYPTION, HISTORY],
      // Only whoever made the group invites others, so that nobody is surprised by who is in it.
      power_level_content_override: { invite: 50 },
    });
    return this.arrived(room_id);
  }

  /** The server has answered, but the conversation itself arrives a moment later with the next update. */
  private arrived(id: string): Promise<string> {
    const here = () => this.client.getRoom(id)?.getMyMembership() === 'join';
    return new Promise((resolve) => {
      if (here()) return resolve(id);
      const done = () => {
        clearTimeout(timer);
        this.client.off(ClientEvent.Room, check);
        this.client.off(RoomEvent.MyMembership, check);
        this.update();
        resolve(id);
      };
      const check = () => { if (here()) done(); };
      const timer = setTimeout(done, 10_000);
      this.client.on(ClientEvent.Room, check);
      this.client.on(RoomEvent.MyMembership, check);
    });
  }

  async accept(id: string): Promise<string> {
    await this.client.joinRoom(id);
    return this.arrived(id);
  }
  async leave(id: string): Promise<void> {
    await this.client.leave(id);
    // "Forget" also takes it off this account's list on the server.
    await this.client.forget(id).catch(() => undefined);
    this.update();
  }
  async invite(roomId: string, id: string): Promise<void> {
    await this.client.invite(roomId, id);
  }
  async takeOut(roomId: string, id: string): Promise<void> {
    await this.client.kick(roomId, id);
  }
  members(roomId: string): (ReturnType<typeof this.lookUpMember>)[] {
    return this.room(roomId).currentState.getMembers()
      .filter((m) => m.membership === 'join' || m.membership === 'invite')
      .map((m) => this.lookUpMember(roomId, m.userId))
      .sort((a, b) => Number(b.id === this.me) - Number(a.id === this.me) || a.name.localeCompare(b.name));
  }
  private lookUpMember(roomId: string, id: string) {
    const m = this.room(roomId).getMember(id)!;
    return { id, name: m.name, invited: m.membership === 'invite', me: id === this.me };
  }
  /** Whether this member may invite and take out others. */
  leads(roomId: string): boolean {
    const room = this.room(roomId);
    return room.currentState.hasSufficientPowerLevelFor('invite', room.getMember(this.me)?.powerLevel ?? 0);
  }

  blocked = (): string[] => this.client.getIgnoredUsers();
  async block(id: string): Promise<void> {
    await this.client.setIgnoredUsers([...new Set([...this.blocked(), id])]);
    // Leave the one-to-one conversations and turn down invitations. Shared groups stay.
    for (const room of this.client.getRooms()) {
      const mine = room.getMyMembership();
      const theirs = mine === 'invite' ? invitation(room, this.me).from.id === id : mine === 'join' && conversation(room, this.me).other?.id === id;
      if (theirs) await this.leave(room.roomId);
    }
  }
  async unblock(id: string): Promise<void> {
    await this.client.setIgnoredUsers(this.blocked().filter((b) => b !== id));
  }

  /* ---- Account ---- */

  async publishName(): Promise<void> {
    const name = session.getProfile()?.name;
    if (!name || this.link.get() !== 'online') return;
    const known = await this.client.getProfileInfo(this.me).catch(() => undefined);
    if (known && known.displayname !== name) await this.client.setDisplayName(name).catch(() => undefined);
  }

  async change(patch: Partial<Pick<Account, 'onCard' | 'receipts' | 'whileLocked' | 'relayCalls'>>): Promise<void> {
    await updateAccount(patch);
    this.account = { ...this.account, ...patch };
    if (patch.relayCalls !== undefined) this.calls.setRelay(patch.relayCalls);
    this.changed();
  }

  /** Deletes the account on the server. The caller then removes it from this device. */
  async deleteAccount(password: string): Promise<void> {
    try {
      await this.client.deactivateAccount({ type: 'm.login.password', identifier: { type: 'm.id.user', user: this.me }, password } as never, true);
    } catch (error) {
      if ((error as { httpStatus?: number }).httpStatus === 401 || errorCode(error) === 'not-allowed') throw new MessagingError('wrong-login');
      throw error;
    }
  }

  /** For "Export everything": messages as text, as far as this device has them. */
  exportText(): unknown {
    return {
      account: this.me,
      server: domainOf(this.me),
      note: t('messages.export.note'),
      conversations: this.overview.get().conversations.map((c) => ({
        name: c.name,
        people: this.members(c.id).map((m) => ({ id: m.id, name: m.name })),
        messages: this.items(c.id).filter((i) => i.is === 'message').map((i) => ({
          at: new Date(i.at).toISOString(),
          when: formatDate(new Date(i.at), { dateStyle: 'medium', timeStyle: 'short' }),
          from: i.from.id,
          ...(i.text ? { text: i.text } : {}),
          ...(i.file ? { file: i.file.name } : {}),
          ...(i.deleted ? { deleted: true } : {}),
          ...(i.unreadable ? { unreadable: true } : {}),
        })),
      })),
    };
  }
}
