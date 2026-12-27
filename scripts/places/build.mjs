/**
 * Builds the small files that Government uses from open data:
 *   node scripts/places/build.mjs <emergency all.json> <countries-and-timezones dist/index.js> <ne_50m_admin_1_states_provinces.geojson>
 * Sources: Wikidata (CC0), Wikipedia through emergency-and-helplines (CC BY-SA 4.0, used only to check the first),
 * countries-and-timezones (MIT), Natural Earth (public domain).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from '@rapideditor/country-coder';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const [emergencyFile, zonesFile, regionsFile] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const out = new URL('../../src/modules/services/data/', import.meta.url);

const e = read(emergencyFile);
const list = Object.values(e).find((v) => Array.isArray(v) && v[0]?.country) ?? Object.values(e.data ?? {});
const main = Object.fromEntries(list.map((c) => [c.country, (c.emergency?.number ?? '').replace(/\s/g, '')]));
const GENERAL = new Set(['112', '911', '999', '000']);
const web = (s) => (s ? (s.startsWith('http:') ? `http://${s.slice(5)}` : `https://${s}`) : undefined);
const world = {};
let one = 0;
for (const line of readFileSync(new URL('./countries.txt', import.meta.url), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const [iso, site, numbers, parliament] = line.split('|');
  const listed = numbers.split(' ').filter(Boolean);
  // One number is only called "the" emergency number when two sources agree and no other line is needed.
  const n = main[iso];
  const agreed = n && listed.includes(n) && listed.every((x) => x === n || GENERAL.has(x));
  if (agreed) one++;
  world[iso] = { ...(site && { site: web(site) }), ...(parliament && { parliament: web(parliament) }), ...(listed.length && { emergency: agreed ? [n] : listed }) };
}
for (const iso of Object.keys(world)) world[iso].iso3 = feature(iso)?.properties.iso1A3;
writeFileSync(new URL('world.json', out), `${JSON.stringify(world)}\n`);

const zones = {};
const all = createRequire(import.meta.url)(resolve(zonesFile)).getAllTimezones({ deprecated: true });
for (const [name, t] of Object.entries(all)) { const c = t.countries?.[0] ?? all[t.aliasOf]?.countries?.[0]; if (c) zones[name] = c; }
writeFileSync(new URL('zones.json', out), `${JSON.stringify(zones)}\n`);

const round = (n) => Math.round(n * 100) / 100;
const regions = read(regionsFile).features.map(({ properties: p, geometry: g }) => ({
  id: p.iso_3166_2, name: p.name_en || p.name,
  rings: (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(([outer]) => outer.map(([x, y]) => [round(x), round(y)]).filter((q, i, a) => !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1])),
})).filter((r) => /^(AU|CA|US)-[A-Z]+$/.test(r.id)); // Only where LifeLink has entries by state.
writeFileSync(new URL('regions-map.json', out), `${JSON.stringify(regions)}\n`);
const names = {};
for (const r of regions) (names[r.id.slice(0, 2)] ??= []).push([r.id, r.name]);
for (const l of Object.values(names)) l.sort((a, b) => a[1].localeCompare(b[1], 'en'));
// The nations of the United Kingdom are not on that map. locate.ts finds them another way.
names.GB = [['GB-ENG', 'England'], ['GB-NIR', 'Northern Ireland'], ['GB-SCT', 'Scotland'], ['GB-WLS', 'Wales']];
writeFileSync(new URL('regions.json', out), `${JSON.stringify(names)}\n`);
console.log(Object.keys(world).length, 'countries,', one, 'with one agreed emergency number,', Object.keys(zones).length, 'zones,', regions.length, 'regions');
