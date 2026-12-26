import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { alerts, buildExport, deleteEverything, getStore, vault, type AlertChannel } from '@/core';
import { openVaultInTests, TEST_PASSCODE, useModuleInTests } from '@/test';
import { addStep, changeAlert, history, isDue, isOpen, keyOf, saved, sendTo, startAlert } from './alert';
import { changeDetails, details, emptyDetails, readDetails, RECENT, recentConfirmation, watchVault } from './details';
import safety from './index';
import { loadQuiet, setQuiet } from './quiet';

useModuleInTests(safety);
let stop: () => void;
beforeEach(() => { stop = watchVault(); });
afterEach(() => { stop(); vi.useRealTimers(); });

const contact = { id: 'c1', name: 'Ben Adeyemi', phone: '+15555550101', address: '@ben:lifelink.example' };
const by = (b: 'device' | 'none' = 'device') => ({ by: b, at: new Date().toISOString() });

it('keeps details readable while locked, but not readable in storage', async () => {
  await openVaultInTests();
  await changeDetails(() => ({ ...emptyDetails('Amina Osei'), facts: 'zanzibar', contacts: [contact], check: { id: new Uint8Array([1, 2]), publicKey: new Uint8Array([3]), algorithm: -7 } }));
  vault.lock();
  expect(await readDetails()).toMatchObject({ name: 'Amina Osei', contacts: [contact], check: { id: new Uint8Array([1, 2]) } });
  const raw = await getStore<{ data: ArrayBuffer }>('safety', 'details').list();
  expect(new TextDecoder('latin1').decode(raw[0]!.value.data)).not.toContain('zanzibar');
  const key = (await getStore<CryptoKey>('safety', 'key').get('device'))!;
  expect(key.extractable).toBe(false);
  await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow();
});

it('two quick changes both stay', async () => {
  await Promise.all([changeDetails((d) => ({ ...d, name: 'Jo' })), changeDetails((d) => ({ ...d, contacts: [contact] }))]);
  expect(await readDetails()).toMatchObject({ name: 'Jo', contacts: [contact] });
});

it('unlocking counts as confirmed for a few minutes only, and not after locking', async () => {
  expect(recentConfirmation()).toBeUndefined();
  await openVaultInTests();
  expect(recentConfirmation()?.by).toBe('passcode');
  const real = Date.now();
  vi.spyOn(Date, 'now').mockReturnValue(real + RECENT + 1000);
  expect(recentConfirmation()).toBeUndefined();
  expect(vault.getStatus()).toBe('unlocked');
  vi.mocked(Date.now).mockRestore();
  vault.lock();
  expect(recentConfirmation()).toBeUndefined();
  await vault.unlock(TEST_PASSCODE);
  expect(recentConfirmation()).toBeDefined();
});

it('stops confirming, but not working, when the passcode is removed', async () => {
  await openVaultInTests();
  await changeDetails(() => ({ ...emptyDetails('Amina'), contacts: [contact], allowUnconfirmed: false, check: { id: new Uint8Array(1), publicKey: new Uint8Array(1), algorithm: -7 } }));
  await vault.destroy();
  await vi.waitFor(async () => expect(await readDetails()).toMatchObject({ trusted: false, allowUnconfirmed: true, contacts: [contact] }));
  expect((await readDetails())!.check).toBeUndefined();
});

it('exports details only while unlocked, and never the key', async () => {
  await openVaultInTests();
  await changeDetails(() => ({ ...emptyDetails('Amina Osei'), contacts: [contact] }));
  const open = await buildExport();
  expect(open.modules.safety!.extra).toMatchObject({ details: { name: 'Amina Osei' }, history: [] });
  expect(open.neverExported).toEqual(expect.arrayContaining(['safety/key', 'safety/details', 'safety/history']));
  vault.lock();
  const locked = await buildExport();
  expect(locked.complete).toBe(false);
  expect(JSON.stringify(locked)).not.toContain('Ben Adeyemi');
});

it('deletes everything', async () => {
  await changeDetails(() => emptyDetails('Amina'));
  startAlert({ test: true, quiet: false, confirmation: by() });
  await saved();
  expect((await deleteEverything()).failed).toEqual([]);
  await expect(details.count()).rejects.toThrow(/deleted/);
});

it('an alert goes on even when it cannot be saved', async () => {
  vi.spyOn(crypto.subtle, 'encrypt').mockRejectedValue(new Error('full'));
  const a = startAlert({ test: false, quiet: false, confirmation: by('none') });
  addStep(keyOf(a), { what: 'text', purpose: 'sos' });
  await saved();
  expect(isOpen(a)).toBe(true);
});

it('records what was sent through a channel, once at a time', async () => {
  let answer: (r: 'sent') => void = () => undefined;
  const send = vi.fn(() => new Promise<'sent'>((r) => { answer = r; }));
  const channel: AlertChannel = { getState: () => ({ ready: true, address: '@me:x' }), subscribe: () => () => undefined, people: () => [], send };
  const remove = alerts.registerChannel(channel);
  const a = startAlert({ test: false, quiet: false, confirmation: by() });
  const first = sendTo(keyOf(a), contact, 'sos', 'help', false);
  void sendTo(keyOf(a), contact, 'sos', 'help', false);
  expect(send).toHaveBeenCalledTimes(1);
  answer('sent');
  await first;
  await saved();
  const kept = (await history.get(keyOf(a)))!;
  expect(kept.steps).toMatchObject([{ what: 'sent', to: ['Ben Adeyemi'], position: false }]);
  // One more by itself, now that there is a position. Then no more.
  expect(isDue(kept, contact, 'sos', false)).toBe(false);
  expect(isDue(kept, contact, 'sos', true)).toBe(true);
  addStep(keyOf(a), { what: 'sent', purpose: 'sos', contactId: 'c1', position: true });
  await saved();
  expect(isDue((await history.get(keyOf(a)))!, contact, 'sos', true)).toBe(false);
  // Closed, old, or without an address: nothing goes by itself.
  const b = startAlert({ test: false, quiet: false, confirmation: by() });
  expect(isDue(b, contact, 'sos', true)).toBe(true);
  expect(isDue(b, contact, 'sos', true, Date.now() + 16 * 60_000)).toBe(false);
  expect(isDue(b, { ...contact, address: undefined }, 'sos', true)).toBe(false);
  changeAlert(keyOf(b), (x) => ({ ...x, endedAt: new Date().toISOString() }));
  await saved();
  expect(isDue((await history.get(keyOf(b)))!, contact, 'sos', true)).toBe(false);
  remove();
});

it('quiet mode survives a restart and ends by itself', async () => {
  await setQuiet(true);
  alerts.setQuiet(false); // A restart.
  await loadQuiet();
  expect(alerts.isQuiet()).toBe(true);
  await setQuiet(false);
  expect(alerts.isQuiet()).toBe(false);
  await getStore<string>('safety', 'prefs').put('quietUntil', new Date(Date.now() - 1000).toISOString());
  await loadQuiet();
  expect(alerts.isQuiet()).toBe(false);
});
