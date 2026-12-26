/**
 * Collects headlines into one small file, so that LifeLink members never contact a news organisation until they
 * choose to open a story. Headline, link, writer and date only: no article text and no pictures.
 *   node scripts/collect-news.mjs <output.json> [previous.json]
 * A source that fails keeps its earlier headlines. If all of them fail, nothing is written.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
/** Plain text from an XML value. Twice decoded, because feeds often escape HTML inside XML. */
const clean = (s = '') => {
  const raw = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  return decode(decode(raw).replace(/<[^>]*>/g, '')).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
};
const tag = (xml, name) => new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml)?.[1];
const every = (xml, name) => [...xml.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'gi'))].map((m) => m[1]);

const REGIONS = {
  africa: 'africa|nigeria|congo|zambia|zanzibar|tanzania|cameroon|ambazonia|ghana|ethiopia|kenya|uganda|rwanda|senegal|mali|sudan|somalia|madagascar|mozambique|malawi|namibia|botswana|zimbabwe|angola|igbo|egypt|morocco|algeria|tunisia|libya|amapiano|sub-saharan',
  americas: 'america|brazil|canada|haiti|dominican|caribbean|ecuador|mexico|colombia|peru|chile|argentina|bolivia|venezuela|cuba|nicaragua|salvador|guatemala|honduras|panama|united states|u\\.s\\.|trinidad|jamaica|amazon',
  asia: 'asia|china|india|nepal|sri lanka|indonesia|japan|korea|philippines|vietnam|thailand|malaysia|myanmar|bangladesh|pakistan|afghanistan|kazakhstan|taiwan|hong kong|bhutan|cambodia|laos|singapore',
  europe: 'europe|ukraine|russia|hungary|poland|germany|france|spain|italy|britain|united kingdom|netherlands|balkan|serbia|greece|sweden|norway|finland|ireland|portugal',
  middleeast: 'middle east|iran|iraq|israel|palestin|gaza|syria|lebanon|yemen|saudi|jordan|turkey|türkiye|emirates|qatar',
  oceania: 'oceania|australia|aussie|new zealand|pacific|papua|fiji|samoa|tonga|vanuatu',
};
/** Every region a story names. "world" when it names none. */
export function regionsOf(text, own) {
  const found = Object.entries(REGIONS).filter(([, words]) => new RegExp(`\\b(?:${words})`, 'i').test(text)).map(([id]) => id);
  if (own && !found.includes(own)) found.unshift(own);
  return found.length ? found : ['world'];
}

export function parseFeed(xml, source) {
  const atom = /<feed[\s>]/i.test(xml);
  const stories = [];
  for (const item of every(xml, atom ? 'entry' : 'item')) {
    const title = clean(tag(item, 'title')).slice(0, 220);
    const link = atom ? decode(/<link\b(?=[^>]*rel=["']alternate["'])[^>]*href=["']([^"']+)/i.exec(item)?.[1] ?? '') : clean(tag(item, 'link'));
    const published = new Date(clean(tag(item, atom ? 'published' : 'pubDate')));
    let url;
    try { url = new URL(link); } catch { continue; }
    // Only the source's own site, so a tampered feed cannot send members anywhere else.
    if (!title || url.protocol !== 'https:' || !source.hosts.includes(url.host) || Number.isNaN(published.getTime())) continue;
    url.search = '';
    url.hash = '';
    const authors = (atom ? every(item, 'author').flatMap((a) => every(a, 'name')).map((x) => clean(x).split(',')[0]) : [clean(tag(item, 'dc:creator'))]).filter(Boolean);
    const categories = every(item, 'category').map(clean).join(' ');
    stories.push({
      id: `${source.id.split('-')[0]}-${url.pathname.split('/').filter(Boolean).pop().slice(0, 90)}`,
      title, url: url.href, source: source.name,
      author: authors.length > 2 ? `${authors[0]} and others` : authors.join(' and '),
      published: published.toISOString(),
      regions: regionsOf(`${title} ${categories}`, source.region),
    });
  }
  return stories.sort((a, b) => b.published.localeCompare(a.published)).slice(0, source.max);
}

export function combine(lists, sources, collectedAt) {
  const seen = new Set();
  const stories = lists.flat().filter((s) => !seen.has(s.id) && seen.add(s.id)).sort((a, b) => b.published.localeCompare(a.published));
  const names = new Map(sources.filter((s) => s.on).map((s) => [s.name, { name: s.name, licence: s.licence, terms: s.terms }]));
  return { collectedAt, sources: [...names.values()], stories };
}

async function main([out, previousPath]) {
  if (!out) throw new Error('Say where to write the file.');
  const sources = JSON.parse(await readFile(new URL('./news-sources.json', import.meta.url), 'utf8'));
  const previous = previousPath ? JSON.parse(await readFile(previousPath, 'utf8').catch(() => '{"stories":[]}')) : { stories: [] };
  let worked = 0;
  const lists = await Promise.all(sources.filter((s) => s.on).map(async (source) => {
    try {
      const r = await fetch(source.feed, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'LifeLink headline collector (app.peopleoftheworld.net)' } });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      const stories = parseFeed(await r.text(), source);
      if (stories.length === 0) throw new Error('had no stories that could be read');
      worked++;
      return stories;
    } catch (error) {
      console.warn(`${source.id}: ${error.message}. Keeping its earlier headlines.`);
      return previous.stories.filter((s) => s.id.startsWith(`${source.id.split('-')[0]}-`));
    }
  }));
  if (worked === 0) throw new Error('No source answered, so nothing was changed.');
  await writeFile(out, `${JSON.stringify(combine(lists, sources, new Date().toISOString()), null, 1)}\n`);
  console.log(`${worked} sources, ${lists.flat().length} headlines`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
