/** Checks the first lessons offered for every starting point. docs/PLACEMENT.md has the subjects and bands. */
import { describe, expect, it } from 'vitest';
import { catalogue, providers } from '../adapters/link';
import { courses } from '../courses';
import paths from './paths.json';

const SUBJECTS = ['language', 'maths', 'science', 'world', 'digital'];
const BANDS = ['1', '2', '3', '4', '5', '6'];
const WHO = ['adult', 'young'];

const all = paths as Record<string, Record<string, Record<string, string[]>>>;
const lists = SUBJECTS.flatMap((s) => BANDS.flatMap((b) => WHO.map((who) => ({ name: `${s} ${b} ${who}`, who, ids: all[s]?.[b]?.[who] ?? [] }))));
const isCourse = (id: string) => id.startsWith('course:');
const entry = (id: string) => catalogue.find((e) => e.id === id);

describe('starting paths', () => {
  it('cover every subject and band, and nothing else', () => {
    expect(Object.keys(all).sort()).toEqual([...SUBJECTS].sort());
    for (const s of SUBJECTS) {
      expect(Object.keys(all[s]!).sort(), s).toEqual(BANDS);
      for (const b of BANDS) expect(Object.keys(all[s]![b]!).sort(), `${s} ${b}`).toEqual(WHO);
    }
  });

  it('offer one to three different lessons that exist', () => {
    for (const { name, ids } of lists) {
      expect(ids.length, name).toBeGreaterThanOrEqual(1);
      expect(ids.length, name).toBeLessThanOrEqual(3);
      expect(new Set(ids).size, name).toBe(ids.length);
      for (const id of ids) {
        const found = isCourse(id) ? courses.some((c) => `course:${c.id}` === id) : entry(id) !== undefined;
        expect(found, `${name}: ${id}`).toBe(true);
      }
    }
  });

  it('start the first digital steps without an account', () => {
    for (const { name, ids } of lists.filter((l) => l.name.startsWith('digital 1 '))) {
      for (const id of ids.filter((x) => !isCourse(x))) {
        const { signIn } = providers.find((p) => p.id === entry(id)!.provider)!;
        expect(['not-needed', 'none-seen'], `${name}: ${id}`).toContain(signIn);
      }
    }
  });

  it('never give young people something made for adults', () => {
    for (const { name, ids } of lists.filter((l) => l.who === 'young')) {
      for (const id of ids) expect(entry(id)?.audience, `${name}: ${id}`).toBeUndefined();
    }
  });
});
