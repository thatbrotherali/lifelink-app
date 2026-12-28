import { describe, expect, it } from 'vitest';
import { strings } from '../strings';
import { addDays, DUES, EMPTY, FACTS, answerBy, focusOf, lastDay, mayBeDue, PARTS, reviewBy, SITUATION, sorted, WHO, type Stand } from './dues';

const QLD = { country: 'AU', region: 'AU-QLD' };
const en = strings.en as Record<string, string>;
const me = (s: Partial<Stand>): Stand => ({ ...EMPTY, who: 'citizen', age: 'mid', ...s });
const ids = (s: Stand, where = QLD) => mayBeDue(s, where).map((d) => d.id);

describe('the list of what someone may be due', () => {
  it('is complete: each says who is responsible, where, and what to have ready, in words that exist', () => {
    expect(new Set(DUES.map((d) => d.id)).size).toBe(DUES.length);
    const known = new Set(['any', 'no:card', 'age:young', 'age:mid', 'age:old', ...FACTS.map((f) => `has:${f}`), 'day:left', 'day:ended', 'day:arrived', ...PARTS.flatMap((p) => SITUATION[p].map((x) => `${p}:${x}`))]);
    for (const d of DUES) {
      expect(d.url).toMatch(/^https:\/\//);
      expect(d.owner && d.about).toBeTruthy();
      expect(d.papers.length, d.id).toBeGreaterThan(0);
      for (const p of d.papers) expect(en[`record.paperwork.${p}`], p).toBeTruthy();
      for (const w of d.when.flat()) expect(known.has(w), `${d.id}: ${w}`).toBe(true);
      for (const w of d.who) expect(WHO).toContain(w);
      if (d.limit) expect(d.late).toBeTruthy();
      expect(`${d.title} ${d.about}`).not.toMatch(/you qualify|you are entitled/i);
    }
  });
  it('puts a bed first, and never asks who someone is before it', () => {
    for (const who of [...WHO, undefined]) expect(ids(me({ who, parts: { home: 'none', food: 'low', money: 'none' } }))[0]).toBe('refuge');
    expect(ids(me({ who: undefined, parts: { home: 'none', food: 'low', money: 'none' } }))).toContain('relief');
  });
  it('gives citizens and recognised refugees what the state owes, and others what is open to everyone', () => {
    const parts = { money: 'low' };
    expect(ids(me({ parts }))).toContain('jobseeker');
    expect(ids(me({ who: 'refugee', parts }))).toEqual(expect.arrayContaining(['jobseeker', 'settlement']));
    expect(ids(me({ who: 'other', parts }))).not.toContain('jobseeker');
    expect(ids(me({ parts }))).not.toContain('settlement');
  });
  it('follows age and place', () => {
    const parts = { money: 'none', home: 'risk' };
    expect(ids(me({ age: 'young', parts }))).toContain('youth');
    expect(ids(me({ age: 'old', parts }))).toContain('pension');
    expect(ids(me({ parts, has: ['rent'] }), { country: 'AU', region: 'AU-NSW' })).not.toContain('tenancy');
    expect(ids(me({ parts }), { country: 'KE', region: '' })).toEqual([]);
  });
});
describe('days', () => {
  it('counts the last day over a month and a year', () => {
    expect(addDays('2026-12-27', 7)).toBe('2027-01-03');
    const crisis = DUES.find((d) => d.id === 'crisis')!;
    expect(lastDay(crisis, me({ days: { left: '2026-12-27' } }))).toBe('2027-01-03');
    expect(lastDay(crisis, me({}))).toBeUndefined();
  });
  it('puts what runs out soonest before the rest, until its day has passed', () => {
    const s = me({ parts: { money: 'low' }, days: { ended: '2026-12-20' }, has: ['dismissed'] });
    expect(sorted(s, QLD, {}, '2026-12-27').open[0]!.id).toBe('dismissal');
    const both = me({ parts: { money: 'low' }, days: { ended: '2026-12-20', left: '2026-12-26' }, has: ['dismissed'] });
    expect(sorted(both, QLD, {}, '2026-12-27').open.slice(0, 2).map((d) => d.id)).toEqual(['crisis', 'dismissal']);
  });
  it('puts food for today before a form that is due next week', () => {
    const s = me({ parts: { food: 'low' }, days: { ended: '2026-12-20' }, has: ['dismissed'] });
    expect(sorted(s, QLD, {}, '2026-12-27').open.slice(0, 2).map((d) => d.id)).toEqual(['relief', 'dismissal']);
  });
  it('knows a review day only where there is one', () => {
    const k = { state: 'no' as const, day: '2026-12-27' };
    expect(reviewBy(DUES.find((d) => d.id === 'jobseeker')!, k)).toBe('2027-03-28');
    expect(reviewBy(DUES.find((d) => d.id === 'bond')!, k)).toBeUndefined();
  });
});
describe('what comes first', () => {
  it('follows the situation', () => {
    expect(focusOf(me({ parts: {} }))).toBeUndefined();
    expect(focusOf(me({ parts: { home: 'none' } }))).toBe('tonight');
    expect(focusOf(me({ parts: { home: 'ok', papers: 'missing', work: 'want' } }))).toBe('hold');
    expect(focusOf(me({ parts: { home: 'ok', work: 'want' } }))).toBe('build');
    expect(focusOf(me({ parts: { home: 'ok', work: 'ok' } }))).toBe('steady');
  });
  it('keeps what was asked for, even when the situation has changed', () => {
    const s = sorted(me({ parts: { money: 'ok' } }), QLD, { jobseeker: { state: 'asked', day: '2026-12-20' } });
    expect(s.asked.map((d) => d.id)).toEqual(['jobseeker']);
  });
});

describe('a request of the member’s own', () => {
  const own = { state: 'asked' as const, day: '2026-12-28', title: 'A new lock', owner: 'My landlord' };
  it('is tracked beside the rest, in any country', () => {
    const s = sorted(EMPTY, { country: 'KE', region: '' }, { 'own-1': own, 'own-2': { ...own, title: undefined }, other: own });
    expect(s.asked.map((d) => [d.id, d.title, d.owner])).toEqual([['own-1', 'A new lock', 'My landlord']]);
  });
  it('waits for the day the office gave, and otherwise two weeks', () => {
    const d = sorted(EMPTY, QLD, { 'own-1': own }).asked[0]!;
    expect(answerBy(d, own)).toBe('2027-01-11');
    expect(answerBy(d, { ...own, by: '2027-02-01' })).toBe('2027-02-01');
  });
});
