/**
 * Messages on their way out. Each is saved in the private space before anything is sent, so closing the
 * app or losing the connection loses nothing. The server ignores repeats of the same `id`, so trying
 * again after an unclear failure cannot send a message twice.
 */
import { getStore, type Store } from '@/core';
import { errorCode, isConnectionProblem, type ErrorCode } from '../lib/errors';
import type { FileKey } from '../lib/attachment';
import { Observable } from '../lib/observable';

export interface OutgoingFile {
  blob: Blob;
  name: string;
  type: string;
  width?: number;
  height?: number;
  /** Set once the encrypted file is on the server, so that a retry does not upload it again. */
  uploaded?: FileKey & { url: string };
}
export interface Outgoing {
  id: string;
  roomId: string;
  at: string;
  text?: string;
  file?: OutgoingFile;
  replyTo?: string;
  /** The member agreed to write in a conversation that is not encrypted. */
  plainAllowed?: boolean;
  failed?: ErrorCode;
  /** The server has it. The entry goes away once the message shows up in the conversation. */
  eventId?: string;
}
export type Send = (item: Outgoing, uploaded: (file: OutgoingFile) => Promise<void>) => Promise<string>;

const keyOf = (item: Outgoing) => `${item.at}-${item.id}`;

export class Outbox {
  readonly items = new Observable<readonly Outgoing[]>([]);
  readonly sending = new Observable<string | undefined>(undefined);
  private running = false;
  private again: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly send: Send,
    private readonly canSend: () => boolean,
    private readonly store: Store<Outgoing> = getStore<Outgoing>('messages', 'outbox'),
  ) {}

  async load(): Promise<void> {
    const all = await this.store.list();
    // The server already has these; they come back as part of the conversation.
    for (const { key, value } of all) if (value.eventId) await this.store.delete(key);
    this.items.set(all.map((e) => e.value).filter((i) => !i.eventId));
  }

  /** Resolves with the ID once it is kept, which is before it is sent. */
  async add(item: Omit<Outgoing, 'id' | 'at'>): Promise<string> {
    // Later than everything already waiting, even if the device clock was set back.
    const last = this.items.get().at(-1)?.at ?? '';
    let at = new Date().toISOString();
    if (at <= last) at = new Date(Date.parse(last) + 1).toISOString();
    const next: Outgoing = { ...item, id: `ll${crypto.randomUUID()}`, at };
    await this.store.put(keyOf(next), next);
    this.items.set([...this.items.get(), next]);
    void this.flush();
    return next.id;
  }

  async retry(id: string): Promise<void> {
    await this.change(id, { failed: undefined });
    void this.flush();
  }

  async discard(id: string): Promise<void> {
    const item = this.items.get().find((i) => i.id === id);
    if (!item || this.sending.get() === id) return;
    this.items.set(this.items.get().filter((i) => i.id !== id));
    await this.store.delete(keyOf(item)).catch(() => undefined);
  }

  private async change(id: string, patch: Partial<Outgoing>): Promise<void> {
    const item = this.items.get().find((i) => i.id === id);
    if (!item) return;
    const next = { ...item, ...patch };
    this.items.set(this.items.get().map((i) => (i.id === id ? next : i)));
    // A failed write (locked, no space) keeps the change in memory for as long as the app is open.
    await this.store.put(keyOf(next), next).catch(() => undefined);
  }

  /** Sends what is waiting, oldest first. Stops at the first connection problem and keeps the rest. */
  async flush(): Promise<void> {
    if (this.running) return;
    this.running = true;
    clearTimeout(this.again);
    try {
      while (this.canSend()) {
        const item = this.items.get().find((i) => !i.failed && !i.eventId);
        if (!item) break;
        this.sending.set(item.id);
        try {
          const eventId = await this.send(item, (file) => this.change(item.id, { file }));
          await this.change(item.id, { eventId });
        } catch (error) {
          const wait = errorCode(error) === 'too-many-tries' ? 10_000 : isConnectionProblem(error) ? 5_000 : 0;
          if (wait) {
            this.again = setTimeout(() => void this.flush(), wait);
            break;
          }
          await this.change(item.id, { failed: errorCode(error) });
        }
      }
    } finally {
      this.sending.set(undefined);
      this.running = false;
    }
  }

  stop(): void {
    clearTimeout(this.again);
  }
}
