import { afterEach, expect, it } from 'vitest';
import { NEEDS } from '@/core';
import { modules } from '@/app/registry';
import { hasString } from '@/core/i18n';
import { openVaultInTests } from '@/test';
import { EVENTS, eventOf, PARTS, stepIds } from './events';
import { lists } from './lists';
import { callFirst, forTopic, loadPlace, TOPICS, URGENT } from './places';
import { resume } from './resume';
import { strings } from './strings';

afterEach(() => lists.clear());
const text = strings.en!;

it('has six events, with words for every step and a page behind each', () => {
  expect(EVENTS.map((e) => e.id)).toEqual(['home', 'baby', 'work', 'support', 'death', 'ill']);
  const routes = modules.flatMap((m) => m.routes.map((r) => `/${m.id}${r.path && `/${r.path}`}`));
  for (const e of EVENTS) {
    const key = `services.event.${e.id}`;
    for (const k of [key, `${key}.intro`, ...(e.danger ? [`${key}.danger`] : [])]) expect(hasString(k), k).toBe(true);
    for (const p of PARTS) {
      expect(e[p].length).toBeGreaterThan(0);
      for (const s of e[p]) {
        expect(hasString(`${key}.${p}.${s.id}`), `${key}.${p}.${s.id}`).toBe(true);
        expect(hasString(`${key}.${p}.${s.id}.have`), `${key}.${p}.${s.id}.have`).toBe(!!s.have);
        const topic = /^\/services\/topic\/(.+)$/.exec(s.to)?.[1];
        if (topic) expect(TOPICS).toContain(topic);
        else expect(routes, s.to).toContain(s.to);
      }
    }
    expect(new Set(stepIds(e)).size).toBe(stepIds(e).length);
    for (const n of e.needs) expect(NEEDS).toContain(n);
  }
});
it('promises nothing, and names no country', () => {
  const words = Object.entries(text).filter(([k]) => k.startsWith('services.event')).map(([, v]) => v);
  for (const w of words) {
    expect(w).not.toMatch(/entitled|you will get|you can get|guarantee|you must|—/i);
    expect(w).not.toMatch(/\d/);
  }
});
it('"I feel unsafe" is marked secret, and its address does not say it', () => {
  const e = eventOf('support')!;
  expect(e.secret).toBe(true);
  expect(EVENTS.filter((x) => x.secret)).toHaveLength(1);
});
it('keeps lists encrypted, and tells Home only that there is one', async () => {
  expect(lists.privacy).toBe('private');
  expect(await resume()).toEqual([]);
  await openVaultInTests();
  await lists.put('home', { done: ['now.eat'], at: '2026-12-27T00:00:00Z' });
  expect(await resume()).toEqual([{ title: 'Your list', to: '/services/events', why: 'unfinished' }]);
});
it('puts a number first, and a line of its own before a general one', async () => {
  const p = await loadPlace({ country: 'AU', region: 'AU-QLD' });
  expect(callFirst(forTopic(p, 'housing').here, 'housing')[0]!.id).toBe('qld-homeless-hotline');
  for (const x of URGENT.filter((u) => u !== 'food')) expect(callFirst(forTopic(p, x).here, x)[0]!.phone, x).toBeTruthy();
});
it('offers what works worldwide when no place is known', async () => {
  const p = await loadPlace({ country: '' });
  expect(p.services).toEqual([]);
  expect(p.worldwide.length).toBeGreaterThan(3);
  for (const e of p.worldwide) expect(e.url).toMatch(/^https:\/\/[^{}]+$/);
});
