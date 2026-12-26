/**
 * SOS details must be readable while the private space is locked, so they cannot be in the vault. They are
 * encrypted with a key that this browser keeps and does not give out. That stops someone who copies the
 * stored files from reading them easily. It does not stop someone who can unlock the device and open LifeLink.
 */
import { getStore, type Store } from '@/core';

interface Sealed {
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
}
const keys = getStore<CryptoKey>('safety', 'key');

const alone = <T,>(work: () => Promise<T>): Promise<T> =>
  navigator.locks ? (navigator.locks.request('lifelink:safety-key', work) as Promise<T>) : work();

async function deviceKey(make: boolean): Promise<CryptoKey | undefined> {
  const known = await keys.get('device');
  if (known || !make) return known;
  // One window at a time, so that two windows cannot each make a key and lose the other's records.
  return alone(async () => {
    const other = await keys.get('device');
    if (other) return other;
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await keys.put('device', key);
    return key;
  });
}

/** Works like any store, so `useStore` can follow it. */
export function sealedStore<T>(name: string): Store<T> {
  const raw = getStore<Sealed>('safety', name);
  const aad = (key: string) => new TextEncoder().encode(JSON.stringify([name, key]));
  const open = async (key: string, sealed: Sealed): Promise<T> => {
    const k = await deviceKey(false);
    if (!k) throw new Error('The device key is missing');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv, additionalData: aad(key) }, k, sealed.data);
    return JSON.parse(new TextDecoder().decode(plain), revive) as T;
  };
  return {
    id: raw.id,
    get privacy() {
      return raw.privacy;
    },
    async get(key) {
      const sealed = await raw.get(key);
      return sealed && open(key, sealed);
    },
    async put(key, value) {
      const k = (await deviceKey(true))!;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const plain = new TextEncoder().encode(JSON.stringify(value, replace));
      await raw.put(key, { iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(key) }, k, plain) });
    },
    delete: (key) => raw.delete(key),
    async list() {
      const all = await raw.list();
      return Promise.all(all.map(async (e) => ({ key: e.key, value: await open(e.key, e.value) })));
    },
    clear: () => raw.clear(),
    count: () => raw.count(),
    subscribe: raw.subscribe,
  };
}

// Only the device check key holds bytes.
const replace = (_: string, v: unknown) => (v instanceof Uint8Array ? { bytes: Array.from(v) } : v);
const revive = (_: string, v: unknown) =>
  v && typeof v === 'object' && Array.isArray((v as { bytes?: number[] }).bytes) ? new Uint8Array((v as { bytes: number[] }).bytes) : v;
