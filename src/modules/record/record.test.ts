import { describe, expect, it } from 'vitest';
import { modules } from '@/app/registry';
import { allTools, RECORD_AREAS } from '@/core';
import { asJsonResume, proofsOf } from './cv';
import { inPlace, latest, nextFrom, QUESTIONS, type Check } from './store';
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

describe('privacy', () => {
  it('keeps everything encrypted, and offers nothing to an AI', async () => {
    const m = modules.find((x) => x.id === 'record')!;
    expect(new Set(Object.values(m.stores!))).toEqual(new Set(['private']));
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
