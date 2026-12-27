import { describe, expect, it } from 'vitest';
import { db } from './db';
import { declareStores, getStore } from './storage';
import { PBKDF2_ITERATIONS, vault } from './vault';

declareStores('health', { diary: 'private', sleep: 'private' });
const diary = getStore<{ note: string }>('health', 'diary');
const sleep = getStore<{ note: string }>('health', 'sleep');
const PASS = 'correct horse battery';
const code = (c: string) => expect.objectContaining({ code: c });

/** Everything in the database as one searchable string, with binary data read as text. */
async function dumpDatabase(): Promise<string> {
  const d = await db();
  const show = (v: unknown): unknown => {
    if (Object.prototype.toString.call(v) === '[object ArrayBuffer]' || ArrayBuffer.isView(v)) {
      const bytes = ArrayBuffer.isView(v) ? new Uint8Array(v.buffer) : new Uint8Array(v as ArrayBuffer);
      return `${Buffer.from(bytes).toString('latin1')}|${Buffer.from(bytes).toString('base64')}`;
    }
    if (Array.isArray(v)) return v.map(show);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, show(x)]));
    return v;
  };
  const all = [];
  for (const name of ['standard', 'private', 'meta'] as const) {
    all.push(await d.getAllKeys(name), await d.getAll(name));
  }
  return JSON.stringify(show(all)) + JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
}

describe('vault', () => {
  it('starts unset and refuses private data', async () => {
    expect(vault.getStatus()).toBe('unset');
    await expect(diary.put('a', { note: 'x' })).rejects.toEqual(code('unset'));
    await expect(vault.unlock(PASS)).rejects.toEqual(code('unset'));
    await expect(vault.setUp('12345')).rejects.toEqual(code('too-short'));
  });

  it('uses the key strength in the specification', async () => {
    expect(PBKDF2_ITERATIONS).toBe(600_000);
    await vault.setUp(PASS);
    const header = (await (await db()).get('meta', 'vault')) as { iterations: number; salt: Uint8Array };
    expect(header.iterations).toBe(600_000);
    expect(header.salt).toHaveLength(16);
  });

  it('stores, locks, and reads again after unlocking', async () => {
    await vault.setUp(PASS);
    await diary.put('b', { note: 'second' });
    await diary.put('a', { note: 'first' });
    vault.lock();
    expect(vault.getStatus()).toBe('locked');
    await expect(diary.get('a')).rejects.toEqual(code('locked'));
    await expect(diary.list()).rejects.toEqual(code('locked'));
    await expect(diary.put('c', { note: 'x' })).rejects.toEqual(code('locked'));
    await expect(diary.delete('a')).rejects.toEqual(code('locked'));
    expect(await diary.count()).toBe(2);
    await vault.unlock(PASS);
    expect(await diary.get('a')).toEqual({ note: 'first' });
    expect((await diary.list()).map((e) => e.key)).toEqual(['a', 'b']);
    await diary.delete('a');
    expect(await diary.get('a')).toBeUndefined();
  });

  it('rejects a wrong passcode and stays locked', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'first' });
    vault.lock();
    await expect(vault.unlock('wrong passcode')).rejects.toEqual(code('wrong-passcode'));
    expect(vault.getStatus()).toBe('locked');
    await expect(diary.get('a')).rejects.toEqual(code('locked'));
  });

  it('leaves nothing readable at rest: no value, record key or passcode', async () => {
    await vault.setUp(PASS);
    await diary.put('mood-2026-12-25', { note: 'PLAINTEXT-MARKER' });
    const dump = await dumpDatabase();
    expect(dump).toContain('health/diary'); // The dump does see the record.
    for (const secret of ['PLAINTEXT-MARKER', 'mood-2026-12-25', PASS, 'note'])
      for (const form of [secret, Buffer.from(secret).toString('base64').replace(/=+$/, '')])
        expect(dump).not.toContain(form);
  });

  it('uses a fresh IV for every write, so equal entries look different', async () => {
    await vault.setUp(PASS);
    const raw = async () => (await (await db()).getAll('private'))[0]!;
    await diary.put('a', { note: 'same' });
    const one = await raw();
    await diary.put('a', { note: 'same' });
    const two = await raw();
    expect(Buffer.from(one.iv)).not.toEqual(Buffer.from(two.iv));
    expect(Buffer.from(one.data)).not.toEqual(Buffer.from(two.data));
  });

  it('detects changed data', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'original' });
    const d = await db();
    const record = (await d.getAll('private'))[0]!;
    new Uint8Array(record.data)[3]! ^= 1;
    await d.put('private', record);
    await expect(diary.get('a')).rejects.toEqual(code('tampered'));
    await expect(diary.list()).rejects.toEqual(code('tampered'));
  });

  it('detects a record moved over another or into another store', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'A' });
    await diary.put('b', { note: 'B' });
    const d = await db();
    const [one, two] = await d.getAll('private');
    await d.put('private', { ...one!, id: two!.id });
    await expect(diary.list()).rejects.toEqual(code('tampered'));
    await diary.clear();
    await d.put('private', { ...one!, store: 'health/sleep' });
    await expect(sleep.list()).rejects.toEqual(code('tampered'));
  });

  it('changes the passcode without losing entries', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'kept' });
    await expect(vault.changePasscode('not this one', 'a new passcode')).rejects.toEqual(code('wrong-passcode'));
    await expect(vault.changePasscode(PASS, 'short')).rejects.toEqual(code('too-short'));
    await vault.changePasscode(PASS, 'a new passcode');
    expect(await diary.get('a')).toEqual({ note: 'kept' });
    vault.lock();
    await expect(vault.unlock(PASS)).rejects.toEqual(code('wrong-passcode'));
    await vault.unlock('a new passcode');
    expect(await diary.get('a')).toEqual({ note: 'kept' });
  });

  it('never replaces an existing vault', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'kept' });
    await expect(vault.setUp('another passcode')).rejects.toEqual(code('exists'));
    expect(await diary.get('a')).toEqual({ note: 'kept' });
  });

  it('clears private stores while locked, and destroy starts afresh', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'x' });
    await sleep.put('a', { note: 'x' });
    vault.lock();
    await diary.clear();
    expect(await diary.count()).toBe(0);
    expect(await sleep.count()).toBe(1);
    await vault.destroy();
    expect(vault.getStatus()).toBe('unset');
    expect(await sleep.count()).toBe(0);
    await vault.setUp('a brand new passcode');
    expect(await sleep.list()).toEqual([]);
  });

  it('accepts the same passcode typed with a different Unicode form', async () => {
    await vault.setUp('cafe\u0301 au lait');
    vault.lock();
    await vault.unlock('caf\u00e9 au lait');
    expect(vault.getStatus()).toBe('unlocked');
  });
});

describe('the device as a second way in', () => {
  /** Stands for an authenticator: the answer depends on its own secret, on the key asked for, and on the input. */
  const device = (own = 'secret of this device') => {
    const answer = async (id: Uint8Array, input: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${own}|${[...id]}|${[...input]}`)));
    const id = new Uint8Array([1, 2, 3]);
    return { make: async (input: Uint8Array) => ({ id, output: await answer(id, input) }), ask: answer };
  };
  it('needs the passcode to be turned on, opens the same records, and leaves the passcode working', async () => {
    await vault.setUp(PASS);
    await diary.put('a', { note: 'first' });
    const d = device();
    let asked = 0;
    await expect(vault.addDevice('wrong passcode', (i) => { asked++; return d.make(i); })).rejects.toEqual(code('wrong-passcode'));
    expect(asked).toBe(0);
    expect(await vault.deviceKeyId()).toBeUndefined();
    expect(await vault.addDevice(PASS, d.make)).toBe(true);
    expect([...(await vault.deviceKeyId())!]).toEqual([1, 2, 3]);
    vault.lock();
    expect(await vault.unlockWithDevice(d.ask)).toBe(true);
    expect(await diary.get('a')).toEqual({ note: 'first' });
    vault.lock();
    await vault.unlock(PASS);
    expect(await diary.get('a')).toEqual({ note: 'first' });
  });
  it('stays shut for another device, a refusal, and a changed record', async () => {
    await vault.setUp(PASS);
    await vault.addDevice(PASS, device().make);
    vault.lock();
    expect(await vault.unlockWithDevice(async () => undefined)).toBe(false);
    await expect(vault.unlockWithDevice(device('another device').ask)).rejects.toEqual(code('device'));
    const d = await db();
    const kept = (await d.get('meta', 'vault-device')) as { wrapped: ArrayBuffer; id: Uint8Array };
    const bytes = new Uint8Array(kept.wrapped.slice(0));
    bytes[0]! ^= 1;
    await d.put('meta', { ...kept, wrapped: bytes.buffer }, 'vault-device');
    await expect(vault.unlockWithDevice(device().ask)).rejects.toEqual(code('device'));
    expect(vault.getStatus()).toBe('locked');
  });
  it('keeps neither the answer of the device nor the secret', async () => {
    await vault.setUp(PASS);
    const answers: string[] = [];
    await vault.addDevice(PASS, async (i) => { const m = await device().make(i); answers.push(Buffer.from(m.output).toString('base64')); return m; });
    expect(answers).toHaveLength(1);
    expect(await dumpDatabase()).not.toContain(answers[0]);
    const kept = (await (await db()).get('meta', 'vault-device')) as object;
    expect(Object.keys(kept).sort()).toEqual(['belongsTo', 'id', 'input', 'iv', 'version', 'wrapped']);
  });
  it('survives a new passcode, and ends when it is turned off or the vault is replaced', async () => {
    await vault.setUp(PASS);
    await vault.addDevice(PASS, device().make);
    await vault.changePasscode(PASS, 'another passcode');
    vault.lock();
    expect(await vault.unlockWithDevice(device().ask)).toBe(true);
    const old = await (await db()).get('meta', 'vault-device');
    await vault.destroy();
    await vault.setUp(PASS);
    expect(await vault.deviceKeyId()).toBeUndefined();
    // Left behind by an older version of the app: it must never bring back the keys of the old vault.
    await (await db()).put('meta', old, 'vault-device');
    expect(await vault.deviceKeyId()).toBeUndefined();
    await expect(vault.unlockWithDevice(device().ask)).rejects.toEqual(code('device'));
    await vault.addDevice(PASS, device().make);
    await vault.removeDevice();
    expect(await vault.deviceKeyId()).toBeUndefined();
  });
  it('stores nothing when the member stops, or the passcode changes meanwhile', async () => {
    await vault.setUp(PASS);
    expect(await vault.addDevice(PASS, async () => undefined)).toBe(false);
    expect(await vault.deviceKeyId()).toBeUndefined();
    await expect(vault.addDevice(PASS, async (i) => { await vault.changePasscode(PASS, 'another passcode'); return device().make(i); })).rejects.toEqual(code('unset'));
    expect(await vault.deviceKeyId()).toBeUndefined();
  });
});
