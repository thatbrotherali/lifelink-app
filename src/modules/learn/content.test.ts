/** Checks the learning data itself. A failure names the entry to correct. docs/LEARN_CONTENT.md has the rules. */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useModuleInTests } from '@/test';
import { catalogue, providers } from './adapters/link';
import { connectedProviders } from './adapters/connected';
import { destinationOf, listCatalogue } from './adapters';
import { carriedCourses, courses, mayShow } from './courses';
import learn from './index';
import { currentNotices, search } from './search';
import { ITEM_KINDS, LEVELS, SIGN_INS, TOPICS, type Course } from './types';

useModuleInTests(learn);

const day = /^\d{4}-\d\d-\d\d$/;
const web = (url: string) => /^https:\/\/[a-z\d.-]+\.[a-z]{2,}\//.test(url) && !/[\s"<>?@]/.test(url);
const unique = (ids: string[]) => new Set(ids).size === ids.length;

describe('catalogue', () => {
  it('has complete providers', () => {
    expect(unique(providers.map((p) => p.id))).toBe(true);
    for (const p of providers) {
      expect(p.name && p.attribution && p.language && p.licence.name, p.id).toBeTruthy();
      expect(web(p.url) && (p.licence.url === null || web(p.licence.url)), p.id).toBe(true);
      expect(p.checked, p.id).toMatch(day);
      expect(SIGN_INS, p.id).toContain(p.signIn);
      expect(p.cost, p.id).toBe('free');
      for (const n of p.notices) {
        // Without a zone, the notice would end at a different moment on every device.
        expect(n.until, n.id).toMatch(/(Z|[+-]\d\d:\d\d)$/);
        expect(Number.isNaN(Date.parse(n.until)), n.id).toBe(false);
        expect(n.short && n.text, n.id).toBeTruthy();
      }
    }
  });

  it('has complete items, on the provider’s own website', () => {
    expect(unique(catalogue.map((e) => e.id))).toBe(true);
    expect(unique(catalogue.map((e) => e.url))).toBe(true);
    for (const e of catalogue) {
      const provider = providers.find((p) => p.id === e.provider);
      expect(provider, `${e.id}: provider`).toBeDefined();
      expect(web(e.url), `${e.id}: address`).toBe(true);
      expect(new URL(e.url).host, `${e.id}: address`).toBe(new URL(provider!.url).host);
      expect(e.id).toMatch(/^[a-z\d-]+$/);
      expect(ITEM_KINDS).toContain(e.kind);
      expect(LEVELS).toContain(e.level);
      expect(['opened', 'listing']).toContain(e.evidence);
      expect(e.topics.length > 0 && e.topics.every((x) => TOPICS.includes(x)), `${e.id}: topics`).toBe(true);
      expect(e.title && e.summary && e.outcomes.length > 0, e.id).toBeTruthy();
      expect([undefined, 'adults'], e.id).toContain(e.audience);
      expect(e.minutes === null || e.minutes > 0, e.id).toBe(true);
    }
  });

  it('offers something for every need, and nothing from a provider the research rejects', () => {
    for (const x of TOPICS) expect(catalogue.some((e) => e.topics.includes(x)), x).toBe(true);
    const hosts = catalogue.map((e) => new URL(e.url).host).join(' ');
    expect(hosts).not.toMatch(/open\.edu\.au|ck12|abc\.net\.au|learningpassport|learnfree|caul/);
  });

  it('never claims a partnership or endorsement', () => {
    expect(JSON.stringify([providers, catalogue, courses])).not.toMatch(/partner|endorse|official (?:course|lesson|provider)|in cooperation/i);
  });

  it('opens outside items on the outside, and nothing is connected yet', async () => {
    expect(await destinationOf('link:qld-phone-basics')).toMatchObject({ type: 'external', host: 'www.qld.gov.au', provider: 'Queensland Government' });
    expect(await destinationOf('carried:digital-basics')).toEqual({ type: 'internal', path: '/learn/course/digital-basics' });
    expect(await destinationOf('connected:anything')).toBeUndefined();
    expect(connectedProviders).toEqual([]);
  });

  it('drops the closure notice by itself', () => {
    const { notices } = providers.find((p) => p.id === 'be-connected')!;
    expect(currentNotices(notices, new Date('2027-01-03T12:00:00Z'))).toHaveLength(1);
    expect(currentNotices(notices, new Date('2027-01-03T23:00:00Z'))).toHaveLength(0);
  });
});

describe('search', () => {
  const name = (x: string) => learn.strings.en[`learn.topic.${x}`]!;
  it('finds by plain words, need and filters', async () => {
    const items = await listCatalogue();
    const find = (f: Partial<Parameters<typeof search>[1]>) => search(items, { text: '', ...f }, name).map((i) => i.ref);
    expect(find({ text: 'SCAM' })).toContain('link:es-online-scams');
    expect(find({ text: 'scam' })).toContain('carried:digital-basics');
    expect(find({ text: 'wifi' })).toContain('link:bc-wi-fi-and-mobile-networks');
    expect(find({ text: 'everyday maths' }).slice(0, 2)).toEqual(['link:ol-everyday-maths-1', 'link:ol-everyday-maths-2']);
    expect(find({ text: 'chemistry' })).toContain('link:ol-discovering-chemistry');
    expect(find({ topic: 'world' })).toContain('link:os-world-history-2');
    expect(find({ text: 'zzz' })).toEqual([]);
    expect(find({ offline: true })).toEqual(['carried:digital-basics']);
    expect(find({ noSignIn: true })).not.toContain('link:es-online-scams');
    expect(find({ topic: 'health' })).toHaveLength(2);
    expect(find({})).toHaveLength(catalogue.length + courses.length);
  });
});

function checkCourse(c: Course) {
  expect(c.format).toBe('lifelink-course');
  expect(c.version).toBe(1);
  expect(c.id).toMatch(/^[a-z\d-]+$/);
  expect(c.language).toMatch(/^[a-z]{2,3}(-[\w-]+)?$/);
  expect(LEVELS).toContain(c.level);
  expect(c.title && c.summary && c.attribution && c.licence.name && c.lessons.length > 0).toBeTruthy();
  expect(c.updated).toMatch(day);
  expect(unique(c.lessons.map((l) => l.id))).toBe(true);
  for (const l of c.lessons) {
    expect(l.id, l.id).toMatch(/^[a-z\d-]+$/);
    expect(l.title && l.minutes > 0 && l.steps.length > 0, l.id).toBeTruthy();
    expect(unique(l.steps.map((s) => s.title)), `${l.id}: two parts share a title`).toBe(true);
    for (const s of l.steps) {
      expect(s.title && s.blocks.length > 0, l.id).toBeTruthy();
      for (const b of s.blocks) {
        expect(['heading', 'text', 'list', 'note', 'phones', 'example', 'check'], l.id).toContain(b.type);
        if (b.type !== 'check') continue;
        expect(b.options.filter((o) => o.right).length, b.id).toBe(1);
        expect(b.options.every((o) => o.why.length > 10), b.id).toBe(true);
      }
    }
  }
}

describe('courses', () => {
  it('are complete', () => courses.forEach(checkCourse));
  it('point to items that exist', () => {
    for (const c of courses) for (const id of c.next) expect(catalogue.some((e) => e.id === id), `${c.id}: ${id}`).toBe(true);
  });
  it('have checks in every lesson of Digital basics, with the right answer in varying places', () => {
    const [course] = courses;
    const places = new Set<number>();
    for (const l of course!.lessons) {
      const checks = l.steps.flatMap((s) => s.blocks).filter((b) => b.type === 'check');
      expect(checks.length, l.id).toBeGreaterThan(0);
      for (const c of checks) places.add(c.options.findIndex((o) => o.right));
    }
    expect(places.size).toBe(3);
  });
});

describe('carried content', () => {
  const carried = (reviewedBy: string | null, reviewedOn: string | null = '2027-01-01') =>
    ({ origin: { type: 'carried', provider: 'X', sourceUrl: '', dateCopied: '', changes: '', reviewedBy, reviewedOn } }) as unknown as Course;
  it('is refused until a named person has reviewed it', () => {
    expect(mayShow(carried(null))).toBe(false);
    expect(mayShow(carried('  '))).toBe(false);
    expect(mayShow(carried('A. Reviewer', null))).toBe(false);
    expect(mayShow(carried('A. Reviewer'))).toBe(true);
  });
  it('is only in the app once reviewed: unreviewed files belong in the pending folder', () => {
    for (const c of carriedCourses) {
      expect(mayShow(c), `${c.id} has no reviewer: move it to content/carried/pending`).toBe(true);
      checkCourse(c);
    }
    const pending = join(__dirname, 'content/carried/pending');
    if (!existsSync(pending)) return;
    for (const f of readdirSync(pending).filter((x) => x.endsWith('.json'))) checkCourse(JSON.parse(readFileSync(join(pending, f), 'utf8')) as Course);
  });
});
