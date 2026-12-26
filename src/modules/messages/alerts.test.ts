import { afterEach, expect, it, vi } from 'vitest';
import { openVaultInTests, useModuleInTests } from '@/test';
import { alertChannel, WAIT } from './alerts';
import { phase } from './connection';
import messages from './index';
import { Observable } from './lib/observable';
import { Outbox, type Send } from './live/outbox';

useModuleInTests(messages);
afterEach(() => { phase.set({ is: 'none' }); vi.useRealTimers(); });

const ben = { id: '!r:x', group: false, encrypted: true, other: { id: '@ben:x', name: 'Ben', state: 'here' } };
async function open(send: Send) {
  await openVaultInTests();
  const link = new Observable('online');
  const outbox = new Outbox(send, () => link.get() === 'online');
  const conversations = [ben, { ...ben, id: '!g:x', group: true }, { ...ben, id: '!p:x', encrypted: false, other: { ...ben.other, id: '@open:x' } }, { ...ben, id: '!i:x', other: { ...ben.other, id: '@new:x', state: 'invited' } }];
  const overview = new Observable({ conversations, requests: [] });
  phase.set({ is: 'open', messaging: { me: '@me:x', link, outbox, overview } as never });
  return { link, outbox, overview };
}

it('offers only people in an encrypted conversation for two, and only while online', async () => {
  expect(alertChannel.getState()).toEqual({ ready: false, reason: 'none' });
  const told = vi.fn();
  const stop = alertChannel.subscribe(told);
  const { link } = await open(async () => '$1');
  expect(alertChannel.getState()).toEqual({ ready: true, address: '@me:x' });
  expect(alertChannel.getState()).toBe(alertChannel.getState());
  expect(alertChannel.people()).toEqual([{ address: '@ben:x', name: 'Ben' }]);
  told.mockClear();
  link.set('offline');
  expect(told).toHaveBeenCalled();
  expect(alertChannel.getState()).toEqual({ ready: false, reason: 'offline' });
  stop();
});
it('says "sent" only when the server has it', async () => {
  const send = vi.fn(async () => '$1');
  await open(send);
  expect(await alertChannel.send('@ben:x', 'help')).toBe('sent');
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ roomId: '!r:x', text: 'help' }), expect.anything());
});
it('waits a moment for the conversations to appear after unlocking, but not for ever', async () => {
  const { overview } = await open(async () => '$1');
  const all = overview.get();
  overview.set({ conversations: [], requests: [] });
  const early = alertChannel.send('@ben:x', 'help');
  overview.set({ ...all });
  expect(await early).toBe('sent');
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const never = alertChannel.send('@open:x', 'help');
  await vi.advanceTimersByTimeAsync(5_000);
  expect(await never).toBe('no-conversation');
});
it('says "failed" and "waiting" when that is what happened', async () => {
  const { link } = await open(async () => { throw new Error('refused'); });
  expect(await alertChannel.send('@ben:x', 'help')).toBe('failed');
  link.set('offline');
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const result = alertChannel.send('@ben:x', 'help');
  const early = vi.fn();
  void result.then(early);
  await vi.advanceTimersByTimeAsync(WAIT / 2);
  expect(early).not.toHaveBeenCalled();
  await vi.waitFor(async () => { await vi.advanceTimersByTimeAsync(WAIT); expect(early).toHaveBeenCalledWith('waiting'); });
});
it('does nothing without a connection to Messages', async () => {
  expect(await alertChannel.send('@ben:x', 'help')).toBe('failed');
  expect(alertChannel.people()).toEqual([]);
});
