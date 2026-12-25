import { emit, onCoreEvent } from './bus';
import { decodeValue, encodeValue, toBase64 } from './codec';
import { db, storeRange, type PrivateRecord } from './db';

/**
 * The private vault. A random 256-bit secret is wrapped (AES-GCM) by a key derived from the member's
 * passcode (PBKDF2-SHA-256). Two non-extractable keys come from the secret while unlocked: one
 * encrypts records, one hashes record keys. Neither the passcode nor the secret is ever stored.
 *
 * At rest an observer can still see: which private stores exist, how many records each holds and
 * their approximate size. They cannot see record keys or contents. Changed, swapped or corrupted
 * records are detected; a record that was deleted or rolled back outside the app is not.
 */
export type VaultStatus =
  | 'loading'
  /** The browser offers no encryption here, usually because the page is not on HTTPS. */
  | 'unavailable'
  | 'unset'
  | 'locked'
  | 'unlocked';

export class VaultError extends Error {
  constructor(
    readonly code: 'locked' | 'unset' | 'unavailable' | 'wrong-passcode' | 'tampered' | 'exists' | 'too-short',
    message: string,
  ) {
    super(message);
    this.name = 'VaultError';
  }
}

export const MIN_PASSCODE_LENGTH = 6;
export const PBKDF2_ITERATIONS = 600_000;
const HEADER_KEY = 'vault';

interface Header {
  version: 1;
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
  iv: Uint8Array<ArrayBuffer>;
  wrapped: ArrayBuffer;
}
interface Keys {
  data: CryptoKey;
  names: CryptoKey;
}

const utf8 = (s: string) => new TextEncoder().encode(s);
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

let keys: Keys | undefined;
let status: VaultStatus = 'loading';
const listeners = new Set<() => void>();

function setStatus(next: VaultStatus) {
  if (status === next) return;
  status = next;
  for (const l of [...listeners]) l();
}

function requireCrypto() {
  if (!globalThis.crypto?.subtle)
    throw new VaultError('unavailable', 'Encryption is not available on this page.');
}

function requireKeys(): Keys {
  if (keys) return keys;
  throw status === 'locked' || status === 'loading'
    ? new VaultError('locked', 'The private vault is locked.')
    : status === 'unavailable'
      ? new VaultError('unavailable', 'Encryption is not available on this page.')
      : new VaultError('unset', 'No passcode has been set.');
}

async function passcodeKey(passcode: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const base = await crypto.subtle.importKey('raw', utf8(passcode.normalize('NFKC')), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

const headerAad = (iterations: number) => utf8(`lifelink-vault-v1|${iterations}`);

async function wrap(secret: Uint8Array<ArrayBuffer>, passcode: string): Promise<Header> {
  const salt = random(16);
  const iv = random(12);
  const iterations = PBKDF2_ITERATIONS;
  const key = await passcodeKey(passcode, salt, iterations);
  const wrapped = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: headerAad(iterations) },
    key,
    secret,
  );
  return { version: 1, salt, iterations, iv, wrapped };
}

async function unwrap(header: Header, passcode: string): Promise<Uint8Array<ArrayBuffer>> {
  // Older headers may use fewer iterations one day; a huge number would only freeze the app.
  if (header.version !== 1 || header.iterations > 10_000_000)
    throw new VaultError('tampered', 'The vault header is not valid.');
  const key = await passcodeKey(passcode, header.salt, header.iterations);
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: header.iv, additionalData: headerAad(header.iterations) },
        key,
        header.wrapped,
      ),
    );
  } catch {
    // A damaged header looks the same as a wrong passcode: AES-GCM cannot tell them apart.
    throw new VaultError('wrong-passcode', 'That passcode is not right.');
  }
}

async function deriveKeys(secret: Uint8Array<ArrayBuffer>): Promise<Keys> {
  const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
  const from = (info: string) => ({
    name: 'HKDF',
    hash: 'SHA-256',
    salt: new Uint8Array(32),
    info: utf8(info),
  });
  return {
    data: await crypto.subtle.deriveKey(from('records'), base, { name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ]),
    names: await crypto.subtle.deriveKey(
      from('record names'),
      base,
      { name: 'HMAC', hash: 'SHA-256', length: 256 },
      false,
      ['sign'],
    ),
  };
}

async function readHeader(): Promise<Header | undefined> {
  return (await (await db()).get('meta', HEADER_KEY)) as Header | undefined;
}

function checkLength(passcode: string) {
  if ([...passcode].length < MIN_PASSCODE_LENGTH)
    throw new VaultError('too-short', `Use at least ${MIN_PASSCODE_LENGTH} characters.`);
}

export const vault = {
  getStatus: (): VaultStatus => status,

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Works out whether a passcode exists. Called at start-up and when another tab changes it. */
  async refresh(): Promise<void> {
    if (!globalThis.crypto?.subtle) return setStatus('unavailable');
    const header = await readHeader();
    if (!header) keys = undefined;
    setStatus(keys ? 'unlocked' : header ? 'locked' : 'unset');
  },

  /** Creates the vault and leaves it unlocked. */
  async setUp(passcode: string): Promise<void> {
    requireCrypto();
    checkLength(passcode);
    const secret = random(32);
    const header = await wrap(secret, passcode);
    const next = await deriveKeys(secret);
    secret.fill(0);
    try {
      // add(), not put(): never replace a vault made a moment ago in another tab.
      await (await db()).add('meta', header, HEADER_KEY);
    } catch (error) {
      if ((error as Error).name === 'ConstraintError') {
        await vault.refresh();
        throw new VaultError('exists', 'A passcode is already set.');
      }
      throw error;
    }
    keys = next;
    setStatus('unlocked');
    emit({ type: 'vault-changed' });
  },

  async unlock(passcode: string): Promise<void> {
    requireCrypto();
    const header = await readHeader();
    if (!header) throw new VaultError('unset', 'No passcode has been set.');
    const secret = await unwrap(header, passcode);
    keys = await deriveKeys(secret);
    secret.fill(0);
    setStatus('unlocked');
  },

  /** Forgets the keys in every open tab. Safe to call at any time. */
  lock(): void {
    if (!keys) return;
    keys = undefined;
    setStatus('locked');
    emit({ type: 'vault-lock' });
  },

  /** Re-wraps the same secret, so records do not need to be rewritten. */
  async changePasscode(current: string, next: string): Promise<void> {
    requireCrypto();
    checkLength(next);
    const header = await readHeader();
    if (!header) throw new VaultError('unset', 'No passcode has been set.');
    const secret = await unwrap(header, current);
    const replacement = await wrap(secret, next);
    const nextKeys = await deriveKeys(secret);
    secret.fill(0);
    await (await db()).put('meta', replacement, HEADER_KEY);
    keys = nextKeys;
    setStatus('unlocked');
  },

  /** For a forgotten passcode: removes the passcode together with everything it protected. */
  async destroy(): Promise<void> {
    const tx = (await db()).transaction(['private', 'meta'], 'readwrite');
    await Promise.all([
      tx.objectStore('private').clear(),
      tx.objectStore('meta').delete(HEADER_KEY),
      tx.done,
    ]);
    keys = undefined;
    setStatus('unset');
    emit({ type: 'vault-changed' });
  },
};

onCoreEvent((event, remote) => {
  if (!remote) return;
  if (event.type === 'vault-lock' && keys) {
    keys = undefined;
    setStatus('locked');
  }
  if (event.type === 'vault-changed') {
    // Another tab made or destroyed the vault: any keys held here belong to the old one.
    keys = undefined;
    void vault.refresh();
  }
});

/* ---- Encrypted records, used by storage.ts ---- */

async function hashKey(k: Keys, store: string, key: string) {
  const mac = await crypto.subtle.sign('HMAC', k.names, utf8(JSON.stringify([store, key])));
  return toBase64(new Uint8Array(mac));
}

const recordAad = (store: string, id: string) => utf8(JSON.stringify(['v1', store, id]));

async function decrypt(k: Keys, record: PrivateRecord): Promise<{ key: string; value: unknown }> {
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: record.iv, additionalData: recordAad(record.store, record.id) },
      k.data,
      record.data,
    );
    const { k: key, v } = JSON.parse(new TextDecoder().decode(plain)) as { k: string; v: unknown };
    return { key, value: decodeValue(v) };
  } catch {
    throw new VaultError('tampered', 'A private record was changed or damaged outside LifeLink.');
  }
}

export const privateRecords = {
  async get(store: string, key: string): Promise<unknown> {
    const k = requireKeys();
    const record = await (await db()).get('private', [store, await hashKey(k, store, key)]);
    return record && (await decrypt(k, record)).value;
  },
  async put(store: string, key: string, value: unknown): Promise<void> {
    const k = requireKeys();
    const id = await hashKey(k, store, key);
    const iv = random(12);
    const plain = utf8(JSON.stringify({ k: key, v: await encodeValue(value) }));
    const data = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: recordAad(store, id) },
      k.data,
      plain,
    );
    const tx = (await db()).transaction(['meta', 'private'], 'readwrite');
    // If the vault was destroyed meanwhile, this record could never be read again. Do not leave it.
    if (!(await tx.objectStore('meta').get(HEADER_KEY))) {
      await tx.done;
      throw new VaultError('unset', 'No passcode has been set.');
    }
    await tx.objectStore('private').put({ store, id, iv, data });
    await tx.done;
  },
  async delete(store: string, key: string): Promise<void> {
    const k = requireKeys();
    await (await db()).delete('private', [store, await hashKey(k, store, key)]);
  },
  async list(store: string): Promise<{ key: string; value: unknown }[]> {
    const k = requireKeys();
    const records = await (await db()).getAll('private', storeRange(store));
    const entries = await Promise.all(records.map((r) => decrypt(k, r)));
    return entries.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  },
  /** Works while locked. */
  async clear(store: string): Promise<void> {
    await (await db()).delete('private', storeRange(store));
  },
  /** Works while locked. */
  async count(store: string): Promise<number> {
    return (await db()).count('private', storeRange(store));
  },
};
