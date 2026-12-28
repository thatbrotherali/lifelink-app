import { describe, expect, it } from 'vitest';
import { modules } from '@/app/registry';
import { allTools, RECORD_AREAS } from '@/core';
import { asJsonResume, proofsOf } from './cv';
import { doneIn, inPlace, latest, nextFrom, nextIn, QUESTIONS, standing, type Check, type Goal } from './store';
import { strings } from './strings';

const en = strings.en as Record<string, string>;
const check = (day: string, replies: Check['replies']): Check => ({ area: 'health', at: `${day}T08:00:00.000Z`, replies });

describe('the check', () => {
  it('has five questions for each part, each with help that exists', () => {
    const paths = modules.flatMap((m) => m.routes.map((r) => new RegExp(`^/${m.id}${r.path ? `/${r.path.replace(/:\w+/g, '[^/]+')}` : ''}$`)));
    for (const a of RECORD_AREAS) {
      expect(QUESTIONS[a]).toHaveLength(5);
      for (const q of QUESTIONS[a]) {
        expect(en[`record.q.${q.id}`]).toBeTruthy();
        expect(en[`record.help.${q.id}`]).toBeTruthy();
        expect(paths.some((p) => p.test(q.help)), q.help).toBe(true);
      }
    }
  });
  it('compares with the time before, and points to what is missing most', () => {
    const [old, now] = [check('2026-11-01', { doctor: 'no', food: 'yes' }), check('2026-12-01', { doctor: 'partly', food: 'yes', sleep: 'no' })];
    expect(latest([now, old], 'health')).toEqual({ now, before: old });
    expect(inPlace(now)).toEqual({ yes: 1, of: 3 });
    expect(nextFrom(now)?.id).toBe('sleep');
    expect(nextFrom(check('2026-12-01', { food: 'yes' }))).toBeUndefined();
  });
});

describe('the front page', () => {
  it('says in words how things are', () => {
    const of = (...r: ('yes' | 'partly' | 'no')[]) => standing(check('2026-12-01', Object.fromEntries(r.map((x, i) => [`q${i}`, x]))));
    expect([of('yes'), of('yes', 'no'), of('yes', 'no', 'partly'), of('no')]).toEqual(['all', 'most', 'some', 'none']);
  });
  it('has one next step, the member\'s own goal first', () => {
    const goal: Goal = { area: 'health', title: 'Sleep', steps: [{ text: 'Old', done: true }, { text: 'Bed by ten' }], madeAt: '2026-12-01T08:00:00.000Z' };
    const facts = [{ area: 'health' as const, kind: 'next' as const, title: 'Write today', to: '/wellbeing' }];
    const look = [check('2026-12-01', { food: 'no' })];
    expect(nextIn('health', look, [goal], facts)).toMatchObject({ title: 'Bed by ten' });
    expect(nextIn('health', look, [{ ...goal, doneAt: '2026-12-02T08:00:00.000Z' }], facts)).toMatchObject({ help: 'food' });
    expect(nextIn('health', [], [], facts)).toEqual({ title: 'Write today', to: '/wellbeing' });
    expect(nextIn('safety', look, [goal], facts)).toBeUndefined();
    expect(doneIn('health', [{ ...goal, doneAt: '2026-12-02T08:00:00.000Z' }], facts).map((f) => f.title)).toEqual(['Sleep']);
  });
});

describe('privacy', () => {
  it('keeps everything encrypted except who helped, and offers nothing to an AI', async () => {
    const m = modules.find((x) => x.id === 'record')!;
    expect(new Set(Object.entries(m.stores!).filter(([k]) => k !== 'helpers').map(([, v]) => v))).toEqual(new Set(['private']));
    expect(m.tools).toBeUndefined();
    for (const x of await allTools()) expect(x.name).not.toMatch(/record|cv|goal/);
  });
  it('puts no health, safety or level into a CV', () => {
    const proofs = proofsOf([
      { area: 'health', kind: 'now', title: 'Secret illness' }, { area: 'safety', kind: 'now', title: 'Secret refuge' },
      { area: 'work', kind: 'done', title: 'Plant trees', at: '2027-01-02', proof: { by: 'Street group', link: 'https://x.test/', hours: 2, skills: ['Gardening'] } },
    ]);
    const cv = asJsonResume({ name: 'Amina', about: { contact: 'a@b.test' }, entries: [{ kind: 'job', title: 'Cook', org: 'Cafe', from: '2020' }], learned: [], proofs });
    expect(JSON.stringify(cv)).not.toContain('Secret');
    expect(cv).toMatchObject({ basics: { name: 'Amina', email: 'a@b.test' }, work: [{ name: 'Cafe', position: 'Cook' }], volunteer: [{ organization: 'Street group' }], skills: [{ name: 'Gardening' }] });
  });
});
