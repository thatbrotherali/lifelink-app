import { describe, expect, it, vi } from 'vitest';
import { buildExport, deleteEverything, registerModuleData } from './data';
import { db, DB_NAME, resetDatabaseForTests, WipedError } from './db';
import { session } from './session';
import { settings } from './settings';
import { getStore } from './storage';
import { vault } from './vault';

const deleteOwn = vi.fn(async () => undefined);
const exportOwn = vi.fn(async (): Promise<unknown> => ({ kept: 'elsewhere', at: new Date(0) }));
registerModuleData({
  id: 'demo',
  nameKey: 'demo.name',
  stores: { open: 'standard', secret: 'private' },
  exportData: () => exportOwn(),
  deleteData: () => deleteOwn(),
});
const open = getStore<{ n: number }>('demo', 'open');
const secret = getStore<{ s: string }>('demo', 'secret');
const PASS = 'correct horse battery';

async function fill() {
  await session.create({ name: ' Amina ', colour: 'moss' });
  settings.set({ theme: 'dark' });
  await vault.setUp(PASS);
  await open.put('one', { n: 1 });
  await secret.put('two', { s: 'HIDDEN' });
}

describe('export', () => {
  it('contains the profile, settings, every store and module extras', async () => {
    await fill();
    const file = await buildExport();
    expect(file).toMatchObject({ format: 'lifelink-export', version: 1, complete: true, omitted: [], settings: { theme: 'dark' } });
    expect(file.modules.core!.stores.profile![0]!.value).toMatchObject({ name: 'Amina', colour: 'moss' });
    expect(file.modules.demo!.stores.open).toEqual([{ key: 'one', value: { n: 1 } }]);
    expect(file.modules.demo!.stores.secret).toEqual([{ key: 'two', value: { s: 'HIDDEN' } }]);
    expect(file.modules.demo!.extra).toEqual({ kept: 'elsewhere', at: { $lifelink: 'date', v: '1970-01-01T00:00:00.000Z' } });
    expect(JSON.parse(JSON.stringify(file))).toEqual(file);
  });
  it('names locked private stores instead of silently leaving them out', async () => {
    await fill();
    vault.lock();
    const file = await buildExport();
    expect(file.complete).toBe(false);
    expect(file.omitted).toEqual([{ store: 'demo/secret', reason: 'locked' }]);
    expect(JSON.stringify(file)).not.toContain('HIDDEN');
    expect(file.modules.demo!.stores.open).toHaveLength(1);
  });
  it('reports a damaged store and a failing module, and exports the rest', async () => {
    await fill();
    const d = await db();
    const record = (await d.getAll('private'))[0]!;
    new Uint8Array(record.data)[0]! ^= 1;
    await d.put('private', record);
    exportOwn.mockRejectedValueOnce(new Error('broken'));
    const file = await buildExport();
    expect(file.omitted).toEqual([
      { store: 'demo/secret', reason: 'unreadable' },
      { store: 'demo/extra', reason: 'unreadable' },
    ]);
    expect(file.modules.demo!.stores.open).toHaveLength(1);
  });
});

describe('delete everything', () => {
  it('leaves no database, setting, cache or key, and touches nothing else', async () => {
    await fill();
    localStorage.setItem('someone-else', 'kept');
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => ['lifelink-precache-v2-x', 'lifelink-media', 'other-app'],
      delete: async (n: string) => deleted.push(n),
    });
    const result = await deleteEverything();
    vi.unstubAllGlobals();
    expect(result.failed).toEqual([]);
    expect(deleteOwn).toHaveBeenCalled();
    expect((await indexedDB.databases()).map((x) => x.name)).not.toContain(DB_NAME);
    expect(Object.keys(localStorage)).toEqual(['someone-else']);
    expect(deleted).toEqual(['lifelink-precache-v2-x', 'lifelink-media']);
    expect(vault.getStatus()).toBe('locked');
    // Nothing still running may write data back before the reload.
    await expect(open.put('late', { n: 2 })).rejects.toBeInstanceOf(WipedError);
    await resetDatabaseForTests();
    await vault.refresh();
    expect(vault.getStatus()).toBe('unset');
    expect(await open.list()).toEqual([]);
    expect(await secret.count()).toBe(0);
  });
  it('works while locked, and finishes even when a module fails', async () => {
    await fill();
    vault.lock();
    deleteOwn.mockRejectedValueOnce(new Error('no network'));
    expect(await deleteEverything()).toEqual({ failed: ['demo'] });
    expect((await indexedDB.databases()).map((x) => x.name)).not.toContain(DB_NAME);
  });
});
