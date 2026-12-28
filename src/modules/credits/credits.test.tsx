import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CHEATS, tryCheat } from './cheats';
import { decisions, groups, papers, paperText } from './content';
import { cashCover, created, faults, fullCover, RULES } from './engine/rules';
import { EVENT_TYPES } from './engine/types';
import { strings } from './strings';
import { Text } from './Text';
import { areas, config, jobs, newTown, proofs } from './town';

const doc = (p: string) => JSON.parse(readFileSync(`docs/civic-credits/${p}`, 'utf8'));

describe('the practice town', () => {
  it('starts with work that went through the rules', () => {
    const { state, entries } = newTown();
    expect(faults(state)).toEqual([]);
    expect(created(state)).toBeGreaterThan(0);
    expect(entries.filter((e) => e.type === 'created')).toHaveLength(3);
    expect(entries.map((e) => e.type)).toEqual(expect.arrayContaining(['spent', 'swapped', 'bill_paid']));
    expect(cashCover(state)).toBeGreaterThanOrEqual(1);
    expect(fullCover(state)).toBeGreaterThanOrEqual(1);
  });
  it('takes its limits from the papers', () => {
    expect(config).toMatchObject({ cashCoverMin: 1, fullCoverMin: 1, walletCap: 100_000, maxHoursDay: 12, maxHoursWeek: 38, pairLimit: 8 });
    expect(config.walletCap).toBe(100_000);
  });
});

describe('cheating', () => {
  const expected = {
    ghost_shift: ['stopped', 'not_booked'], create_without_work: ['stopped', 'needs_work'], self_confirm: ['stopped', 'not_yourself'], same_person_twice: ['stopped', 'different_people'],
    too_many_hours: ['stopped', 'too_long'], late_padding: ['looked', 'look'], double_spend: ['stopped', 'balance'], over_swap: ['looked', 'swap_look'],
    circle_trading: ['looked', 'circle'], one_key_only: ['stopped', 'two_keys'], edit_ledger: ['shown', 'chain'],
  } as const;
  it.each(CHEATS)('%s is met by the rule that was written for it', async (c) => {
    const { how, rule } = await tryCheat(c);
    expect([how, rule]).toEqual(expected[c]);
  });
  it('covers every attempt that the security group asked for', () => {
    const asked = (doc('data/threats.json') as { practice_test: string | null }[]).map((x) => x.practice_test).filter(Boolean);
    expect(new Set(asked)).toEqual(new Set(CHEATS));
  });
});

describe('the jobs', () => {
  it('pay no less than the law, and exactly what their working says', () => {
    for (const j of jobs) {
      expect(j.rate, j.id).toBeGreaterThanOrEqual(j.legal_floor.amount);
      expect(j.casual_rate, j.id).toBeGreaterThanOrEqual(j.rate * 1.25 - 0.05);
      expect(j.working, j.id).toContain(j.rate.toFixed(2));
      for (const p of j.proofs) expect(proofs.map((x) => x.id)).toContain(p);
    }
    expect(new Set(jobs.map((j) => j.id)).size).toBe(jobs.length);
    expect(areas).toHaveLength(12);
  });
});

describe('the papers', () => {
  it('are all there, with their groups and minutes', async () => {
    const asked = (doc('register/papers.json') as { papers: { id: string }[] }[]).flatMap((g) => g.papers.map((p) => p.id));
    expect(papers.map((p) => p.id)).toEqual(asked);
    for (const p of papers) expect((await paperText(p.id))?.length, p.id).toBeGreaterThan(1_500);
    expect(groups).toHaveLength(10);
    for (const d of decisions) if (d.votes) expect(d.votes.for, d.id).toBeGreaterThan(d.votes.against);
  });
  it('can all be shown, with no marks left over', async () => {
    for (const p of papers) {
      const { container, unmount } = render(<MemoryRouter><Text source={(await paperText(p.id))!} /></MemoryRouter>);
      const text = [...container.querySelectorAll('p, li, td, th, h2, h3, h4')].map((e) => e.textContent).join('\n');
      expect(text.match(/\*\*|^\s*#{1,5} |\]\(http/m)?.[0], p.id).toBeUndefined();
      unmount();
    }
  });
  it('cannot run anything', () => {
    render(<MemoryRouter><Text source={'<img src=x onerror=alert(1)> [here](javascript:alert) **bold** and https://example.org/a_b.'} /></MemoryRouter>);
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['https://example.org/a_b']);
  });
});

it('has words for every rule and every kind of entry', () => {
  for (const r of RULES) expect(strings.en![`credits.rule.${r}`], r).toBeTruthy();
  for (const e of EVENT_TYPES) expect(strings.en![`credits.entry.${e}`], e).toBeTruthy();
});
