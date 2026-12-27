import { describe, expect, it } from 'vitest';
import { distance, question, readPlaces } from './near';
import { regionAt, whereIs } from './locate';
import { basicsOf, COUNTRIES, countryName, forTopic, guess, loadPlace, placeName, regionsOf, telephone, TOPIC_WORDS, TOPICS, type PlaceFile } from './places';
import { strings } from './strings';
import regions from './data/regions-map.json';

const files = import.meta.glob<{ default: PlaceFile }>('./data/countries/*.json', { eager: true });

describe('places', () => {
  it('knows countries, states and a guess from the clock', () => {
    expect(COUNTRIES.length).toBe(196);
    expect(placeName({ country: 'AU', region: 'AU-QLD' })).toBe('Queensland, Australia');
    expect(guess('Australia/Brisbane')).toEqual({ country: 'AU', region: 'AU-QLD' });
    expect(guess('Africa/Nairobi')).toEqual({ country: 'KE' });
    expect(guess('Etc/UTC')).toBeUndefined();
    expect(basicsOf('AU').emergency).toEqual(['000']);
    expect(basicsOf('JM').emergency!.length).toBeGreaterThan(1);
    for (const c of COUNTRIES) expect(countryName(c), c).not.toBe(c);
  });
  it('turns positions into states', () => {
    const map = regions as unknown as Parameters<typeof regionAt>[1];
    expect(regionAt([153.02, -27.47], map)).toBe('AU-QLD');
    expect(regionAt([151.2, -33.87], map)).toBe('AU-NSW');
    expect(regionAt([-97.74, 30.27], map)).toBe('US-TX');
    expect(regionAt([0, 0], map)).toBeUndefined();
  });
  it('finds the nations of the United Kingdom, and knows open sea', async () => {
    expect(await whereIs(55.95, -3.19)).toEqual({ country: 'GB', region: 'GB-SCT' });
    expect(await whereIs(54.6, -5.93)).toEqual({ country: 'GB', region: 'GB-NIR' });
    expect(await whereIs(40, -40)).toBeUndefined();
  });
  it('has words and a name for every topic', () => {
    for (const x of TOPICS) {
      expect(TOPIC_WORDS[x]).toBeTruthy();
      expect((strings.en as Record<string, string>)[`services.topic.${x}`]).toBeTruthy();
    }
  });
});

describe('the lists', () => {
  it.each(Object.entries(files).map(([path, f]) => [path.split('/').pop()!, f.default] as const))('%s is complete and honest', (name, f) => {
    expect(`${f.iso}.json`).toBe(name);
    expect(f.checked).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(new Set(f.services.map((s) => s.id)).size).toBe(f.services.length);
    const known = regionsOf(f.iso).map((r) => r.id);
    for (const s of [...f.services, ...f.laws]) {
      expect(s.url, s.name).toMatch(/^https?:\/\/[^\s]+$/);
      expect(s.name.length, s.name).toBeLessThanOrEqual(90);
      expect(s.about.length, s.name).toBeLessThanOrEqual(130);
      expect(s.about, s.name).not.toMatch(/—/);
      expect(['government', 'charity', 'independent']).toContain(s.kind);
      if (s.region) expect(known, s.name).toContain(s.region);
    }
    for (const s of f.services) {
      expect(s.topics.length).toBeGreaterThan(0);
      for (const x of s.topics) expect(TOPICS).toContain(x);
      if (s.phone) expect(telephone(s.phone), s.name).toMatch(/^tel:\+?[\d*#]{3,16}$/);
    }
  });
  it('shows a state’s own services first, and not another state’s', async () => {
    const q = await loadPlace({ country: 'AU', region: 'AU-QLD' });
    expect(q.services[0]!.region).toBe('AU-QLD');
    expect(q.laws.some((l) => l.region === 'AU-NSW')).toBe(false);
    expect((await loadPlace({ country: 'AU' })).services.some((s) => s.region)).toBe(false);
    expect(forTopic(q, 'housing').here.length).toBeGreaterThan(0);
  });
  it('still offers worldwide help where there is no list', async () => {
    const p = await loadPlace({ country: 'NP' });
    expect(p.services).toEqual([]);
    expect(p.worldwide.length).toBeGreaterThan(3);
    for (const e of [...p.worldwide, ...p.laws]) expect(e.url).not.toMatch(/[{}]/);
  });
});

describe('near you', () => {
  it('asks for a rough place only', () => {
    expect(question(-27.469771, 153.025124, 10_000)).toContain('(around:10000,-27.47,153.03)');
  });
  it('sorts by distance, names the kind, and refuses odd links', () => {
    const list = readPlaces({ elements: [
      { type: 'node', id: 1, lat: -27.5, lon: 153, tags: { amenity: 'library', name: 'Far Library', website: 'javascript:alert(1)' } },
      { type: 'way', id: 2, center: { lat: -27.471, lon: 153.025 }, tags: { amenity: 'townhall', name: 'City Hall', phone: '+61 7 3403 8888', website: 'https://example.org/' } },
      { type: 'node', id: 3, lat: -27.47, lon: 153.02, tags: { amenity: 'cafe', name: 'Cafe' } },
    ] }, [-27.47, 153.025]);
    expect(list.map((p) => [p.name, p.kind, p.website])).toEqual([['City Hall', 'townhall', 'https://example.org/'], ['Far Library', 'library', undefined]]);
    expect(Math.round(distance([0, 0], [0, 1]) / 1000)).toBe(111);
  });
});
