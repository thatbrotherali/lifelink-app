import { MemoryStore, SyncAccumulator, type ISyncResponse } from 'matrix-js-sdk';
import { cache } from '../account';

const SAVE_EVERY = 10_000;
type Saved = { nextBatch: string; accountData: object[]; roomsData: object };

/**
 * Remembers conversations between starts inside the private vault. The library's own store would write
 * names, members and times to the device unencrypted. Message texts are still encrypted within it.
 */
export class VaultStore extends MemoryStore {
  private accumulator = new SyncAccumulator({ maxTimelineEntries: 60 });
  private saved: Saved | undefined;
  private lastSave = 0;

  override async startup(): Promise<void> {
    this.saved = (await cache.get('sync')) as Saved | undefined;
    if (this.saved) {
      const { nextBatch, accountData, roomsData } = structuredClone(this.saved);
      this.accumulator.accumulate({ next_batch: nextBatch, account_data: { events: accountData }, rooms: roomsData } as unknown as ISyncResponse, true);
    }
  }
  override isNewlyCreated = () => Promise.resolve(!this.saved);
  override getSavedSyncToken = () => Promise.resolve(this.saved?.nextBatch ?? null);
  override getSavedSync = () => Promise.resolve(this.saved ? (structuredClone(this.accumulator.getJSON()) as never) : null);
  override async setSyncData(data: ISyncResponse): Promise<void> {
    this.accumulator.accumulate(structuredClone(data));
  }
  override wantsSave = () => Date.now() - this.lastSave > SAVE_EVERY;
  override async save(force = false): Promise<void> {
    if (!force && !this.wantsSave()) return;
    this.lastSave = Date.now();
    try {
      if (this.accumulator.getNextBatchToken()) await cache.put('sync', JSON.parse(JSON.stringify(this.accumulator.getJSON(true))));
    } catch {
      // Locked, or no space. Nothing is lost: the server still has it, and it is fetched again.
    }
  }
  // Unsent messages live in our own outbox, which also survives a restart.
  override getPendingEvents = () => Promise.resolve([]);
  override setPendingEvents = () => Promise.resolve();
  override removeEventsFromRoom(roomId: string, ids: string[]): Promise<void> {
    this.accumulator.removeEventsFromRoom(roomId, ids);
    return super.removeEventsFromRoom(roomId, ids);
  }
}
