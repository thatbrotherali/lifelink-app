import { describe, expect, it, vi } from 'vitest';
import { declareStores, getStore } from './storage';

declareStores('alpha', { notes: 'standard', notesOld: 'standard' });
declareStores('beta', { notes: 'standard' });
const notes = getStore<{ text: string }>('alpha', 'notes');

describe('standard stores', () => {
  it('puts, gets, lists in key order, counts and deletes', async () => {
    await notes.put('b', { text: 'two' });
    await notes.put('a', { text: 'one' });
    expect(await notes.get('a')).toEqual({ text: 'one' });
    expect(await notes.get('missing')).toBeUndefined();
    expect((await notes.list()).map((e) => e.key)).toEqual(['a', 'b']);
    await notes.put('a', { text: 'changed' });
    expect(await notes.count()).toBe(2);
    await notes.delete('a');
    expect(await notes.list()).toEqual([{ key: 'b', value: { text: 'two' } }]);
  });
  it('keeps stores apart, including names that start alike', async () => {
    const other = getStore<number>('beta', 'notes');
    const old = getStore<number>('alpha', 'notesOld');
    await notes.put('k', { text: 'x' });
    await other.put('k', 1);
    await old.put('k', 2);
    await notes.clear();
    expect(await notes.count()).toBe(0);
    expect(await other.get('k')).toBe(1);
    expect(await old.get('k')).toBe(2);
  });
  it('tells subscribers about their own store only', async () => {
    const mine = vi.fn();
    const stop = notes.subscribe(mine);
    await getStore('beta', 'notes').put('k', 1);
    expect(mine).not.toHaveBeenCalled();
    await notes.put('k', { text: 'x' });
    await notes.delete('k');
    await notes.clear();
    expect(mine).toHaveBeenCalledTimes(3);
    stop();
    await notes.put('k', { text: 'x' });
    expect(mine).toHaveBeenCalledTimes(3);
  });
  it('refuses undeclared stores and contradictory declarations', async () => {
    await expect(getStore('alpha', 'typo').list()).rejects.toThrow(/not declared/);
    expect(() => declareStores('alpha', { notes: 'private' })).toThrow(/both/);
    expect(() => declareStores('alpha', { 'a/b': 'private' })).toThrow(/must not contain/);
  });
});
