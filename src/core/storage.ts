import { emit, onCoreEvent } from './bus';
import { db, storeRange } from './db';
import { privateRecords } from './vault';

export type StorePrivacy = 'standard' | 'private';
/** Store name to privacy, for example `{ entries: 'private', settings: 'standard' }`. */
export type StoreDeclarations = Record<string, StorePrivacy>;

export interface StoreEntry<T> {
  key: string;
  value: T;
}

export interface Store<T> {
  /** "<moduleId>/<name>" */
  readonly id: string;
  /** Which kind it was declared as. */
  readonly privacy: StorePrivacy;
  get(key: string): Promise<T | undefined>;
  put(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  /** All entries, sorted by key. */
  list(): Promise<StoreEntry<T>[]>;
  /** Removes every entry. Private stores can be cleared while locked. */
  clear(): Promise<void>;
  /** Number of entries. Private stores can be counted while locked. */
  count(): Promise<number>;
  /** Called after any change, including changes made in another open tab. */
  subscribe(listener: () => void): () => void;
}

const declared = new Map<string, StorePrivacy>();

/** Called by the shell for every registered module (and by tests). Safe to repeat. */
export function declareStores(moduleId: string, stores: StoreDeclarations = {}): void {
  for (const [name, privacy] of Object.entries(stores)) {
    const id = `${moduleId}/${name}`;
    if (name.includes('/')) throw new Error(`Store name "${name}" must not contain "/"`);
    const existing = declared.get(id);
    if (existing && existing !== privacy)
      throw new Error(`Store "${id}" is declared both standard and private`);
    declared.set(id, privacy);
  }
}

export function declaredStores(moduleId: string): string[] {
  return [...declared.keys()].filter((id) => id.startsWith(`${moduleId}/`)).map((id) => id.slice(moduleId.length + 1));
}

/**
 * A typed store. Private stores are encrypted and throw a VaultError ("locked", "unset" or
 * "unavailable") when they cannot be read, so show them inside <VaultGate>.
 */
export function getStore<T>(moduleId: string, name: string): Store<T> {
  const id = `${moduleId}/${name}`;
  // Looked up on use, so a store handle can be created at the top of a file.
  const privacy = (): StorePrivacy => {
    const p = declared.get(id);
    if (!p) throw new Error(`Store "${id}" is not declared. Add it to "stores" in the module's index.`);
    return p;
  };
  const isPrivate = () => privacy() === 'private';
  const changed = () => emit({ type: 'store-changed', store: id });

  return {
    id,
    get privacy() {
      return privacy();
    },
    async get(key) {
      if (isPrivate()) return (await privateRecords.get(id, key)) as T | undefined;
      return (await (await db()).get('standard', [id, key]))?.value as T | undefined;
    },
    async put(key, value) {
      if (isPrivate()) await privateRecords.put(id, key, value);
      else await (await db()).put('standard', { store: id, key, value });
      changed();
    },
    async delete(key) {
      if (isPrivate()) await privateRecords.delete(id, key);
      else await (await db()).delete('standard', [id, key]);
      changed();
    },
    async list() {
      if (isPrivate()) return (await privateRecords.list(id)) as StoreEntry<T>[];
      const records = await (await db()).getAll('standard', storeRange(id));
      return records.map((r) => ({ key: r.key, value: r.value as T }));
    },
    async clear() {
      if (isPrivate()) await privateRecords.clear(id);
      else await (await db()).delete('standard', storeRange(id));
      changed();
    },
    async count() {
      if (isPrivate()) return privateRecords.count(id);
      return (await db()).count('standard', storeRange(id));
    },
    subscribe(listener) {
      return onCoreEvent((e) => {
        if (e.type === 'store-changed' && e.store === id) listener();
      });
    },
  };
}
