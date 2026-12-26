import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildContactCode, newContactCode, parseContactCode } from './contactCode';
import { registerStrings, t } from './i18n';
import { startIdleLock } from './idleLock';
import { initials, session, type AccountState } from './session';
import { settings } from './settings';

describe('contact code', () => {
  it('survives a round trip, including unusual names', () => {
    const c = { name: 'Zoë & Søren = ?', code: newContactCode(), address: '@zoe:example.org' };
    expect(parseContactCode(buildContactCode(c))).toEqual(c);
  });
  it('rejects anything else', () => {
    for (const bad of ['', 'https://example.org', 'lifelink:contact?v=2&name=A&code=ABCD-ABCD-ABCD', 'lifelink:contact?v=1&name=&code=ABCD-ABCD-ABCD', 'lifelink:contact?v=1&name=A&code=nope'])
      expect(parseContactCode(bad)).toBeUndefined();
  });
});

describe('i18n', () => {
  registerStrings('sample', { en: { 'sample.hi': 'Hi {name}', 'sample.day.one': '{count} day', 'sample.day.other': '{count} days' } });
  it('fills in values and picks plural forms', () => {
    expect(t('sample.hi', { name: '$& Jo' })).toBe('Hi $& Jo');
    expect(t('sample.day', { count: 1 })).toBe('1 day');
    expect(t('sample.day', { count: 0 })).toBe('0 days');
  });
  it('fails loudly on a missing key and on a key outside its module', () => {
    expect(() => t('sample.none')).toThrow(/Missing text/);
    expect(() => registerStrings('sample', { en: { 'other.key': 'x' } })).toThrow(/must start with/);
  });
});

describe('session', () => {
  it('makes initials', () => {
    expect(['amina osei', 'Jo', '  ', 'Ana Maria da Silva', '李 小龙'].map(initials)).toEqual(['AO', 'J', '', 'AS', '李小']);
  });
  it('saves, reloads and updates the profile', async () => {
    const made = await session.create({ name: ' Jo ', colour: 'plum' });
    expect(made.name).toBe('Jo');
    await session.update({ name: 'Joanna' });
    await session.load();
    expect(session.getProfile()).toMatchObject({ name: 'Joanna', colour: 'plum', contactCode: made.contactCode });
  });
  it('passes on changes from an account provider', () => {
    let state: AccountState = { status: 'signed-out' };
    let notify = () => {};
    const seen = vi.fn();
    const stopListening = session.subscribe(seen);
    const remove = session.registerAccountProvider({
      id: 'test', nameKey: 'x', managePath: '/x', getState: () => state, signOut: async () => {},
      subscribe: (l) => ((notify = l), () => {}),
    });
    seen.mockClear();
    state = { status: 'signed-in', address: '@a:b' };
    notify();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(session.getAccountProvider()?.getState()).toBe(state);
    remove();
    expect(session.getAccountProvider()).toBeUndefined();
    stopListening();
  });
});

describe('settings', () => {
  it('ignores damaged or unknown saved values', () => {
    localStorage.setItem('lifelink:settings', '{"theme":"neon","textSize":7,"lockAfter":"x"}');
    settings.reload();
    expect(settings.get()).toEqual({ theme: 'system', textSize: 100, motion: 'system', lockAfter: 5, language: 'en', home: 'circle' });
    localStorage.setItem('lifelink:settings', 'not json');
    settings.reload();
    expect(settings.get().theme).toBe('system');
  });
});

describe('idle lock', () => {
  afterEach(() => vi.useRealTimers());
  it('locks after the chosen time without activity, and not before', () => {
    vi.useFakeTimers();
    const lock = vi.fn();
    const stop = startIdleLock(() => 5, lock);
    vi.advanceTimersByTime(4 * 60_000);
    window.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(4 * 60_000);
    expect(lock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(61_000);
    expect(lock).toHaveBeenCalled();
    stop();
  });
  it('locks on waking from sleep, before the first tap counts as activity', () => {
    vi.useFakeTimers();
    const lock = vi.fn();
    const stop = startIdleLock(() => 5, lock);
    vi.setSystemTime(Date.now() + 60 * 60_000); // Timers do not run while a device sleeps.
    window.dispatchEvent(new Event('pointerdown'));
    expect(lock).toHaveBeenCalledTimes(1);
    stop();
  });
  it('counts activity in another open tab', () => {
    vi.useFakeTimers();
    const lock = vi.fn();
    const stop = startIdleLock(() => 1, lock);
    for (let i = 0; i < 10; i++) {
      vi.advanceTimersByTime(30_000);
      localStorage.setItem('lifelink:activity', String(Date.now()));
    }
    expect(lock).not.toHaveBeenCalled();
    stop();
  });
});
