/**
 * The open libraries LifeLink can search from the browser: no key, no account, no server in between.
 * Everything that comes back is untrusted: it is shown as plain text, and only https addresses are used.
 */
import elsewhere from './elsewhere.json';
import ends from './endpoints.json';
import { type Item, type Kind, type Opened, type Part, type Shelf, type SourceId } from './types';

const WAIT = 15_000;
export const PAGE = 20;
type Raw = Record<string, unknown>;

export class LibraryError extends Error {}

async function ask(address: string, params: Record<string, string | string[]>, signal?: AbortSignal): Promise<unknown> {
  const url = new URL(address);
  for (const [k, v] of Object.entries(params)) for (const one of [v].flat()) url.searchParams.append(k, one);
  const stop = AbortSignal.timeout(WAIT);
  const reply = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: signal ? AbortSignal.any([signal, stop]) : stop });
  if (!reply.ok) throw new LibraryError(String(reply.status));
  return reply.json();
}

const text = (v: unknown): string | undefined => {
  const one = Array.isArray(v) ? v[0] : v;
  const s = typeof one === 'string' ? one.trim() : typeof one === 'number' ? String(one) : '';
  return s || undefined;
};
const rows = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x): x is Raw => typeof x === 'object' && x !== null) : []);
const inside = (v: unknown, key: string): unknown => (typeof v === 'object' && v !== null ? (v as Raw)[key] : undefined);
/** Some directories still list http addresses. The same file is asked for over https, or not at all. */
export const secure = (v: unknown): string | undefined => {
  const s = text(v)?.replace(/^http:/, 'https:');
  return s && URL.canParse(s) && s.startsWith('https:') ? s : undefined;
};
/** "1:44:03", "14:48", "103 min" or "5504.57" as seconds. */
export function secondsOf(v: unknown): number | undefined {
  const s = text(v);
  if (!s) return undefined;
  if (/^\d+(:\d+){1,2}(\.\d+)?$/.test(s)) return Math.round(s.split(':').reduce((a, b) => a * 60 + Number(b), 0)) || undefined;
  const n = /^(\d+(?:\.\d+)?)\s*(min)?/.exec(s);
  return n ? Math.round(Number(n[1]) * (n[2] ? 60 : 1)) || undefined : undefined;
}
/** Descriptions come as HTML. Only their words are kept. */
export function plain(v: unknown, max = 700): string | undefined {
  const html = Array.isArray(v) ? v.join('\n') : text(v);
  if (!html) return undefined;
  const words = (new DOMParser().parseFromString(html.replace(/<(br|\/p|\/div|\/li)[^>]*>/gi, '\n'), 'text/html').body.textContent ?? '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  if (words.length <= max) return words || undefined;
  return `${words.slice(0, words.lastIndexOf(' ', max))}…`;
}
export function licenceOf(url: unknown): Item['licence'] {
  const s = secure(url);
  if (!s) return undefined;
  const cc = /creativecommons\.org\/(?:licenses\/([a-z-]+)(?:\/([\d.]+))?|publicdomain\/(mark|zero))/.exec(s);
  if (!cc) return undefined;
  if (cc[3] === 'zero') return { name: 'CC0', url: s };
  return cc[1] && cc[1] !== 'publicdomain' ? { name: `CC ${cc[1].toUpperCase()}${cc[2] ? ` ${cc[2]}` : ''}`, url: s } : { name: 'public', url: s };
}

/* ---- Internet Archive: films, open music, concerts and LibriVox audiobooks ---- */

/**
 * Anyone can upload to the Archive, and some uploads break copyright. So LifeLink looks only in collections with
 * keepers, and for films only at ones that carry a licence or a public domain mark.
 */
const WHERE: Partial<Record<Kind, string>> = {
  film: 'mediatype:movies AND collection:(feature_films OR silent_films OR prelinger) AND licenseurl:*creativecommons* AND NOT licenseurl:*nc* AND NOT subject:(advertising OR commercials)',
  music: 'mediatype:(audio OR etree) AND (collection:etree OR (collection:netlabels AND licenseurl:*creativecommons* AND NOT licenseurl:*nc*))',
  audiobook: 'collection:librivoxaudio',
};
const NOT = ['sex', 'sexual', 'erotic', 'erotica', 'nude', 'nudity', 'nudist', 'naked', 'porn', 'burlesque', 'striptease', 'exploitation', 'propaganda', 'nazi', 'suicide', 'fuck', 'fucking', 'bukkake', 'bukkakebath'];
/** Made to spread hate, or not a thing to listen to. */
const NEVER = ['dw_griffith_birth_of_a_nation', 'birth_of_a_nation'];
const SAFE = ` AND NOT identifier:(${NEVER.join(' OR ')}) AND NOT title:("birth of a nation" OR thumbs OR m4b OR LibrivoxCDCoverArt* OR "cover art") AND NOT title:(${NOT.join(' OR ')}) AND NOT subject:(${NOT.join(' OR ')})`;
/** The member's words, without the signs that mean something to the search engine. */
export const words = (q: string) => q.replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\b(AND|OR|NOT|TO)\b/g, (w) => w.toLowerCase()).replace(/\s+/g, ' ').trim();

const archiveItem = (kind: Kind) => (d: Raw): Item[] => {
  const id = text(d.identifier);
  const title = text(d.title);
  return id && title ? [{ source: 'archive', id, kind, title: title.replace(/, by .+$/, ''), maker: text(d.creator), year: text(d.year), seconds: secondsOf(d.runtime), image: ends.archive.image + encodeURIComponent(id), licence: licenceOf(d.licenseurl), page: ends.archive.page + encodeURIComponent(id) }] : [];
};
async function archive(kind: Kind, q: string, count: number, signal?: AbortSignal): Promise<Item[]> {
  const found = await ask(ends.archive.search, {
    q: `(${q}) AND ${WHERE[kind]}${SAFE}`, 'fl[]': ['identifier', 'title', 'creator', 'year', 'licenseurl', 'runtime'], 'sort[]': 'downloads desc', rows: String(count), output: 'json',
  }, signal);
  return rows(inside(inside(found, 'response'), 'docs')).flatMap(archiveItem(kind));
}
async function openArchive(id: string, kind: Kind, signal?: AbortSignal): Promise<Opened | undefined> {
  const reply = await ask(ends.archive.item + encodeURIComponent(id), {}, signal);
  const meta = inside(reply, 'metadata') as Raw | undefined;
  const item = meta && archiveItem(kind)(meta)[0];
  if (!item) return undefined;
  const files = rows(inside(reply, 'files'));
  const address = (f: Raw) => `${ends.archive.file}${encodeURIComponent(id)}/${text(f.name)!.split('/').map(encodeURIComponent).join('/')}`;
  if (kind === 'film') {
    // The smallest that still looks right on a phone: high definition of an old film only costs data.
    const films = files.filter((f) => /\.mp4$/i.test(text(f.name) ?? '')).sort((a, b) => Number(a.size ?? 0) - Number(b.size ?? 0));
    const film = films.find((f) => Number(f.height ?? 0) >= 360) ?? films.at(-1);
    return { item, about: plain(meta.description), play: film ? 'video' : 'outside', parts: film ? [{ title: item.title, url: address(film), seconds: secondsOf(film.length) }] : [] };
  }
  const every = files.filter((f) => /\.mp3$/i.test(text(f.name) ?? ''));
  const small = every.filter((f) => /64Kbps/i.test(text(f.format) ?? ''));
  // Speech is clear at the small size. Music gets the better one.
  const chosen = kind === 'audiobook' && small.length ? small : every.filter((f) => !/64Kbps/i.test(text(f.format) ?? ''));
  const parts = chosen.sort((a, b) => text(a.name)!.localeCompare(text(b.name)!, 'en', { numeric: true })).map((f): Part => ({ title: text(f.title) ?? text(f.name)!.replace(/\.mp3$/i, ''), url: address(f), seconds: secondsOf(f.length) }));
  return { item, about: plain(meta.description), play: parts.length ? 'audio' : 'outside', parts };
}

/* ---- Podcasts ---- */

/** Which country's directory to ask. The language of a browser says little: many Australians have it set to American. */
const land = () => (Intl.DateTimeFormat().resolvedOptions().timeZone?.startsWith('America/') ? 'US' : 'AU');
/* Apple's terms keep its artwork for pages that promote its store, so LifeLink draws its own covers. */

const podcastItem = (d: Raw): Item[] => {
  const id = text(d.collectionId);
  const title = text(d.collectionName);
  if (!id || !title || d.collectionExplicitness === 'explicit' || d.contentAdvisoryRating === 'Explicit') return [];
  return [{ source: 'podcasts', id, kind: 'podcast', title, maker: text(d.artistName), page: secure(d.collectionViewUrl) ?? ends.podcasts.site }];
};
async function podcasts(q: string, count: number, signal?: AbortSignal): Promise<Item[]> {
  return rows(inside(await ask(ends.podcasts.search, { term: q, media: 'podcast', country: land(), explicit: 'No', limit: String(count) }, signal), 'results')).flatMap(podcastItem);
}
async function openPodcast(id: string, signal?: AbortSignal): Promise<Opened | undefined> {
  const all = rows(inside(await ask(ends.podcasts.item, { id, entity: 'podcastEpisode', country: land(), limit: '30' }, signal), 'results'));
  const item = all.filter((d) => d.kind === 'podcast').flatMap(podcastItem)[0];
  if (!item) return undefined;
  const parts = all.filter((d) => d.wrapperType === 'podcastEpisode' && d.contentAdvisoryRating !== 'Explicit').flatMap((d): Part[] => {
    const url = secure(d.episodeUrl);
    return url ? [{ title: text(d.trackName) ?? item.title, url, seconds: Number(d.trackTimeMillis) ? Math.round(Number(d.trackTimeMillis) / 1000) : undefined }] : [];
  });
  return { item, play: parts.length ? 'audio' : 'outside', parts };
}

/* ---- Radio ---- */

/** Logos would come from each station's own website, and show it the member's address before anything is played. So there are none. */
/** Phones play this kind of stream by themselves; some computers do not. */
const hls = () => document.createElement('audio').canPlayType('application/vnd.apple.mpegurl') !== '';
/**
 * Stations whose owner has not said yes yet (elsewhere.json). LifeLink lists them and opens the owner's own player.
 * Their stream address goes no further than this function. To play them here again, take the owner out of the file.
 */
const ownerOf = (d: Raw) => {
  const hosts = [d.homepage, d.url, d.url_resolved].flatMap((v) => { const s = text(v); return s && URL.canParse(s) ? [new URL(s).hostname] : []; });
  return elsewhere.find((o) => o.hosts.some((h) => hosts.some((x) => x === h || x.endsWith(`.${h}`))) || (d.countrycode === o.country && new RegExp(o.names, 'i').test(text(d.name) ?? '')));
};
const stationOf = (d: Raw): Opened[] => {
  const id = text(d.stationuuid);
  const title = text(d.name);
  const owner = ownerOf(d);
  if (owner && id && title) {
    const page = secure(d.homepage);
    // The directory lists one station several times, by the kind of stream. That makes no difference here.
    const item: Item = { source: 'radio', id, kind: 'radio', title: title.replace(/( (HLS|MP3|AAC\+?|\d{8}))+$/i, ''), maker: text(d.country), page: page?.startsWith(owner.pages) ? page : owner.home, opens: { name: owner.name, owner: owner.owner } };
    return [{ item, play: 'outside', parts: [] }];
  }
  const stream = text(d.url_resolved)?.startsWith('https:') ? secure(d.url_resolved) : undefined;
  if (!id || !title || !stream || (d.hls === 1 && !hls())) return [];
  const item: Item = { source: 'radio', id, kind: 'radio', title, maker: text(d.country), page: secure(d.homepage) ?? ends.radio.site };
  return [{ item, play: 'audio', parts: [{ title, url: stream, live: true }] }];
};
async function radio(q: string, count: number, signal?: AbortSignal, shelf?: Shelf): Promise<Item[]> {
  const found = await ask(ends.radio.search, {
    ...(q && { name: q }), ...(shelf?.country && { countrycode: shelf.country }), ...(shelf?.tag && { tag: shelf.tag }), hidebroken: 'true', is_https: 'true', order: 'clickcount', reverse: 'true', limit: String(count * 2),
  }, signal);
  const seen = new Set<string>();
  return rows(found).flatMap(stationOf).map((s) => s.item).filter((s) => !seen.has(s.title.toLowerCase()) && seen.add(s.title.toLowerCase())).slice(0, count);
}

/* ---- Books ---- */

async function books(q: string, count: number, signal?: AbortSignal): Promise<Item[]> {
  const found = await ask(ends.books.search, { q: `${q} ebook_access:public`, limit: String(count), fields: 'key,title,author_name,first_publish_year,ia,cover_i,ebook_access' }, signal);
  return rows(inside(found, 'docs')).flatMap((d): Item[] => {
    const id = text(d.key)?.split('/').at(-1);
    const title = text(d.title);
    if (!id || !title || d.ebook_access !== 'public') return [];
    return [{ source: 'books', id, kind: 'book', title, maker: text(d.author_name), year: text(d.first_publish_year), image: d.cover_i ? `${ends.books.image}${text(d.cover_i)}-M.jpg` : undefined, page: `${ends.books.page}/works/${id}` }];
  });
}
async function openBook(id: string, signal?: AbortSignal): Promise<Opened | undefined> {
  const item = (await books(`key:/works/${id}`, 1, signal))[0];
  return item && { item, play: 'outside', parts: [] };
}

/* ---- Pictures ---- */

const pictureOf = (d: Raw): (Opened & { full?: string })[] => {
  const id = text(d.id);
  const code = text(d.license);
  if (!id || d.mature === true || !code) return [];
  const version = text(d.license_version);
  const url = secure(d.license_url);
  const item: Item = {
    source: 'pictures', id, kind: 'picture', title: text(d.title) ?? '', maker: text(d.creator), image: secure(d.thumbnail), page: secure(d.foreign_landing_url) ?? ends.pictures.site,
    licence: url ? { name: code === 'pdm' ? 'public' : code === 'cc0' ? 'CC0' : `CC ${code.toUpperCase()}${version ? ` ${version}` : ''}`, url } : undefined,
  };
  return [{ item, play: 'picture', parts: item.image ? [{ title: item.title, url: item.image }] : [] }];
};
async function pictures(q: string, count: number, signal?: AbortSignal): Promise<Item[]> {
  return rows(inside(await ask(ends.pictures.search, { q, page_size: String(Math.min(count, 20)), mature: 'false', license: 'cc0,pdm,by,by-sa' }, signal), 'results')).flatMap(pictureOf).map((o) => o.item);
}

/* ---- NASA ---- */

const nasaItem = (d: Raw): Item[] => {
  const data = rows(d.data)[0];
  const id = text(data?.nasa_id);
  const title = text(data?.title);
  if (!data || !id || !title) return [];
  return [{ source: 'nasa', id, kind: 'space', title, maker: 'NASA', year: text(data.date_created)?.slice(0, 4), image: secure(rows(d.links).find((l) => l.render === 'image' || /\.jpg$/i.test(text(l.href) ?? ''))?.href), page: ends.nasa.page + encodeURIComponent(id) }];
};
async function nasa(q: string, count: number, signal?: AbortSignal): Promise<Item[]> {
  return rows(inside(inside(await ask(ends.nasa.search, { q, media_type: 'video', page_size: String(count) }, signal), 'collection'), 'items')).flatMap(nasaItem);
}
async function openNasa(id: string, signal?: AbortSignal): Promise<Opened | undefined> {
  const [found, files] = await Promise.all([ask(ends.nasa.search, { nasa_id: id }, signal), ask(ends.nasa.item + encodeURIComponent(id), {}, signal)]);
  const row = rows(inside(inside(found, 'collection'), 'items'))[0];
  const item = row && nasaItem(row)[0];
  if (!item) return undefined;
  const mp4 = rows(inside(inside(files, 'collection'), 'items')).map((f) => text(f.href) ?? '').filter((f) => /\.mp4$/i.test(f));
  const file = secure(mp4.find((f) => /~(medium|mobile)\./.test(f)) ?? mp4.find((f) => /~(small|preview|large)\./.test(f)) ?? mp4[0]);
  return { item, about: plain(rows(row.data)[0]?.description), play: file ? 'video' : 'outside', parts: file ? [{ title: item.title, url: encodeURI(decodeURI(file)) }] : [] };
}

/* ---- All of them ---- */

/** Which library answers for each kind. */
export const LIBRARY: Record<Kind, SourceId> = { film: 'archive', music: 'archive', audiobook: 'archive', radio: 'radio', podcast: 'podcasts', book: 'books', picture: 'pictures', space: 'nasa' };
export const nameOf = (source: SourceId): string => ends[source].name;
export const siteOf = (source: SourceId): string => ends[source].site;
export const sources = Object.keys(ends) as SourceId[];

export function search(kind: Kind, query: string, signal?: AbortSignal, count = PAGE): Promise<Item[]> {
  const q = words(query);
  if (!q) return Promise.resolve([]);
  switch (LIBRARY[kind]) {
    case 'archive': return archive(kind, `title:(${q}) OR creator:(${q}) OR subject:(${q})`, count, signal);
    case 'podcasts': return podcasts(q, count, signal);
    case 'radio': return radio(q, count, signal);
    case 'books': return books(q, count, signal);
    case 'pictures': return pictures(q, count, signal);
    case 'nasa': return nasa(q, count, signal);
  }
}

/** A shelf asks its library once in a visit. */
const kept = new Map<string, Promise<Item[]>>();
export function onShelf(kind: Kind, shelf: Shelf): Promise<Item[]> {
  const key = `${kind}/${shelf.id}`;
  const before = kept.get(key);
  if (before) return before;
  const from = shelf.source ?? 'archive';
  const asked = from === 'podcasts' ? podcasts(shelf.q, PAGE) : from === 'radio' ? radio(shelf.q, PAGE, undefined, shelf) : from === 'books' ? books(shelf.q, PAGE) : from === 'pictures' ? pictures(shelf.q, PAGE) : from === 'nasa' ? nasa(shelf.q, PAGE) : archive(kind, shelf.q, PAGE);
  kept.set(key, asked);
  // What failed may be asked again. An answer is kept until LifeLink is closed.
  asked.catch(() => kept.delete(key));
  return asked;
}

export async function open(source: SourceId, id: string, kind: Kind, signal?: AbortSignal): Promise<Opened | undefined> {
  switch (source) {
    case 'archive': return openArchive(id, kind, signal);
    case 'podcasts': return openPodcast(id, signal);
    case 'radio': return rows(await ask(ends.radio.item, { uuids: id }, signal)).flatMap(stationOf)[0];
    case 'books': return openBook(id, signal);
    case 'pictures': return pictureOf((await ask(`${ends.pictures.item}${encodeURIComponent(id)}/`, {}, signal)) as Raw)[0];
    case 'nasa': return openNasa(id, signal);
  }
}
