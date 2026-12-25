import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface StandardRecord {
  store: string;
  key: string;
  value: unknown;
}

export interface PrivateRecord {
  /** "<moduleId>/<storeName>". Readable at rest, so that a store can be deleted while locked. */
  store: string;
  /** Keyed hash of the record key, never the key itself. */
  id: string;
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
}

interface Schema extends DBSchema {
  standard: { key: [string, string]; value: StandardRecord };
  private: { key: [string, string]; value: PrivateRecord };
  /** Vault header (salt, iterations, wrapped key). Holds nothing usable without the passcode. */
  meta: { key: string; value: unknown };
}

export const DB_NAME = 'lifelink';
let opening: Promise<IDBPDatabase<Schema>> | undefined;
let wiped = false;

export class WipedError extends Error {
  constructor() {
    super('LifeLink data has been deleted; reload to start again.');
    this.name = 'WipedError';
  }
}

export function db(): Promise<IDBPDatabase<Schema>> {
  if (wiped) return Promise.reject(new WipedError());
  opening ??= openDB<Schema>(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('standard', { keyPath: ['store', 'key'] });
      d.createObjectStore('private', { keyPath: ['store', 'id'] });
      d.createObjectStore('meta');
    },
    // Another tab wants to delete or upgrade the database: step aside.
    blocking(_a, _b, event) {
      (event.target as IDBDatabase).close();
      opening = undefined;
    },
    terminated() {
      opening = undefined;
    },
  }).catch((error: unknown) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

/** Every record of one store, in key order. */
export function storeRange(store: string): IDBKeyRange {
  return IDBKeyRange.bound([store, ''], [store, '\uffff']);
}

/** Empties and removes the database. Afterwards nothing can be written until the page reloads. */
export async function wipeDatabase(): Promise<void> {
  const d = await db();
  const tx = d.transaction(['standard', 'private', 'meta'], 'readwrite');
  await Promise.all([
    tx.objectStore('standard').clear(),
    tx.objectStore('private').clear(),
    tx.objectStore('meta').clear(),
    tx.done,
  ]);
  wiped = true;
  d.close();
  opening = undefined;
  await deleteDatabase(DB_NAME);
}

/** Resolves even if another tab still holds the database open; its contents are cleared already. */
export function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onblocked = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not delete the database'));
  });
}

/** Unit tests only. */
export async function resetDatabaseForTests(): Promise<void> {
  if (opening) (await opening).close();
  opening = undefined;
  wiped = false;
  await deleteDatabase(DB_NAME);
}
