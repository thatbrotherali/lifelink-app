import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildExport, session, vault } from '@/core';
import { openVaultInTests, useModuleInTests } from '@/test';
import { account, forgetAccount, secrets } from './account';
import { connection, phase, summary } from './connection';
import messages from './index';
import { Observable } from './lib/observable';

const close = vi.fn(async () => undefined);
const open = vi.fn(async (..._args: unknown[]) => ({
  close, exportText: () => ({ note: 'texts' }), link: new Observable('online'), overview: new Observable({ conversations: [], requests: [] }),
}));
vi.mock('./live/messaging', () => ({ Messaging: { open: (...args: unknown[]) => open(...args) } }));

useModuleInTests(messages);
messages.start!();
const server = 'https' + '://chat.example.org';
const credentials = { userId: '@me:chat.example.org', deviceId: 'DEV', accessToken: 'very-secret-token' };
const reaches = (is: string) => vi.waitFor(() => expect(phase.get().is).toBe(is));
const answer = (status: number, body: unknown = {}) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

beforeEach(async () => {
  vi.unstubAllGlobals();
  await forgetAccount();
  await connection.retry();
  open.mockClear();
  close.mockClear();
  await openVaultInTests();
});

describe('messaging runs only while the private space is open', () => {
  it('opens, stops on lock, opens again', async () => {
    await connection.adopt(server, credentials);
    expect(phase.get().is).toBe('open');
    vault.lock();
    await reaches('locked');
    expect(close).toHaveBeenCalledTimes(1);
    expect(summary.get()).toBeUndefined();
    await vault.unlock('correct horse battery');
    await reaches('open');
    expect(open).toHaveBeenCalledTimes(2);
  });
  it('goes on while locked only if the member asked for it', async () => {
    await connection.adopt(server, credentials);
    account.set({ ...account.get()!, whileLocked: true });
    vault.lock();
    await connection.retry();
    expect(phase.get().is).toBe('open');
    expect(close).not.toHaveBeenCalled();
    await connection.signOut(true);
  });
});

describe('what is stored and shown', () => {
  it('keeps the token out of the open and out of the export', async () => {
    await connection.adopt(server, credentials);
    expect((await secrets.get('me'))!.accessToken).toBe(credentials.accessToken);
    expect(JSON.stringify(account.get())).not.toContain('secret');
    const file = await buildExport();
    expect(JSON.stringify(file)).not.toContain(credentials.accessToken);
    expect(file.neverExported).toEqual(['messages/session', 'messages/cache']);
    expect(file.modules.messages!.extra).toEqual({ note: 'texts' });
  });
  it('puts the member ID on the card only after consent', async () => {
    await connection.adopt(server, credentials);
    const state = () => session.getAccountProvider()!.getState();
    expect(state()).toEqual({ status: 'signed-in', address: credentials.userId, hidden: true });
    expect(state()).toBe(state());
    account.set({ ...account.get()!, onCard: true });
    expect(state()).toMatchObject({ hidden: false });
  });
});

describe('signing out', () => {
  it('tells the server, then removes everything', async () => {
    await connection.adopt(server, credentials);
    answer(200);
    await expect(connection.signOut()).resolves.toBe(true);
    expect(phase.get()).toEqual({ is: 'none' });
    expect(await secrets.count()).toBe(0);
    expect(account.get()).toBeUndefined();
  });
  it('removes nothing if the server cannot be told, unless asked to', async () => {
    await connection.adopt(server, credentials);
    answer(500);
    await expect(connection.signOut()).rejects.toMatchObject({ code: 'unreachable' });
    expect(phase.get().is).toBe('open');
    await expect(connection.signOut(true)).resolves.toBe(false);
    expect(phase.get().is).toBe('none');
  });
  it('"Delete everything" clears the device even while locked, and reports that the server was not told', async () => {
    await connection.adopt(server, credentials);
    vault.lock();
    await reaches('locked');
    await expect(messages.deleteData!()).rejects.toThrow();
    expect(account.get()).toBeUndefined();
    expect(await secrets.count()).toBe(0);
  });
  it('signs out when the private data is destroyed', async () => {
    await connection.adopt(server, credentials);
    await vault.destroy();
    await vi.waitFor(() => expect(phase.get()).toEqual({ is: 'none', note: 'reset' }));
    expect(account.get()).toBeUndefined();
  });
});
