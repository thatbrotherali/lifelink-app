/**
 * Public voices the member picked, on open networks. Made once a day when asked, at most 30 posts, in the order of time.
 * There is no feed that goes on, no counting, and nothing is suggested.
 */
import { getStore } from '@/core';
import nets from './networks.json';

export type Network = 'bluesky' | 'mastodon';
export interface Voice { network: Network; server?: string; handle: string; name: string; checked?: true }
export interface Post { voice: string; name: string; at: string; text: string; link: string; about?: { title: string; link: string }; pictures: { url: string; alt: string }[] }
export interface Page { day: string; posts: Post[]; failed: string[] }

export const voices = getStore<Voice>('moments', 'voices');
export const pages = getStore<Page>('moments', 'pages');
/** "adult", and "contact:<who>" for each network the member said LifeLink may contact. */
export const prefs = getStore<boolean>('moments', 'prefs');
export const MOST = 30;
export const whoIs = (v: Pick<Voice, 'network' | 'server'>) => (v.network === 'bluesky' ? nets.bluesky.name : v.server!);
export const keyOf = (v: Voice) => `${v.network}:${v.handle}${v.server ? `@${v.server}` : ''}`;
/** The day where the member is. */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

type Raw = Record<string, unknown>;
const get = (v: unknown, ...path: string[]): unknown => path.reduce<unknown>((o, k) => (typeof o === 'object' && o !== null ? (o as Raw)[k] : undefined), v);
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x): x is Raw => typeof x === 'object' && x !== null) : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const https = (v: unknown): string | undefined => (URL.canParse(str(v)) && str(v).startsWith('https:') ? str(v) : undefined);
async function ask(address: string, params: Record<string, string>): Promise<unknown> {
  const url = new URL(address);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
/** Not for signed-out readers, or not for everyone. */
const HIDE = /^(!no-unauthenticated|!hide|!warn|porn|sexual|nudity|graphic-media|gore|self-harm)$/;
const hidden = (...labels: unknown[]) => labels.some((l) => list(l).some((x) => HIDE.test(str(x.val))));

export async function findBluesky(q: string): Promise<Voice[]> {
  const found = await ask(nets.bluesky.search, { q, limit: '10' });
  return list(get(found, 'actors')).filter((a) => !hidden(a.labels) && str(a.handle) && a.handle !== 'handle.invalid')
    .map((a) => ({ network: 'bluesky', handle: str(a.handle), name: str(a.displayName) || str(a.handle), ...(get(a, 'verification', 'verifiedStatus') === 'valid' && { checked: true as const }) }));
}
/** "name@server", as people write it on Mastodon. */
export function readAddress(s: string): { handle: string; server: string } | undefined {
  const m = /^@?([\w.-]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i.exec(s.trim());
  return m ? { handle: m[1]!, server: m[2]!.toLowerCase() } : undefined;
}
const origin = (server: string) => `https${':'}//${server}`;
export async function findMastodon({ handle, server }: { handle: string; server: string }): Promise<Voice> {
  const a = await ask(origin(server) + nets.mastodon.lookup, { acct: handle });
  return { network: 'mastodon', server, handle, name: str(get(a, 'display_name')) || handle };
}
/** Mastodon writes HTML. Only the words are taken. */
export function plain(html: string): string {
  return (new DOMParser().parseFromString(html.replace(/<br[^>]*>|<\/p>/gi, '\n'), 'text/html').body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}
async function read(v: Voice): Promise<Post[]> {
  const base = { voice: keyOf(v), name: v.name };
  if (v.network === 'bluesky') {
    const feed = await ask(nets.bluesky.posts, { actor: v.handle, limit: '10', filter: 'posts_no_replies' });
    return list(get(feed, 'feed')).filter((f) => !f.reason && !hidden(get(f, 'post', 'labels'), get(f, 'post', 'author', 'labels'))).map((f): Post => {
      const e = get(f, 'post', 'embed');
      const link = https(get(e, 'external', 'uri'));
      return {
        ...base, at: str(get(f, 'post', 'indexedAt')), text: str(get(f, 'post', 'record', 'text')), link: `${nets.bluesky.page}${v.handle}/post/${str(get(f, 'post', 'uri')).split('/').at(-1)}`,
        ...(link && { about: { title: str(get(e, 'external', 'title')) || link, link } }),
        pictures: list(get(e, 'images')).flatMap((i) => (https(i.thumb) ? [{ url: https(i.thumb)!, alt: str(i.alt) }] : [])),
      };
    });
  }
  const root = origin(v.server!);
  const account = str(get(await ask(root + nets.mastodon.lookup, { acct: v.handle }), 'id'));
  if (!/^\d+$/.test(account)) throw new Error('no account');
  const posts = await ask(`${root}${nets.mastodon.account}${account}/statuses`, { limit: '10', exclude_replies: 'true', exclude_reblogs: 'true' });
  return list(posts).filter((p) => p.sensitive !== true && !p.reblog && https(p.url)).map((p): Post => ({
    ...base, at: str(p.created_at), text: plain(str(p.content)), link: https(p.url)!,
    pictures: list(p.media_attachments).filter((m) => m.type === 'image').flatMap((m) => (https(m.preview_url) ? [{ url: https(m.preview_url)!, alt: str(m.description) }] : [])),
  }));
}
export async function makePage(all: Voice[]): Promise<Page> {
  const got = await Promise.allSettled(all.map(read));
  const posts = got.flatMap((g) => (g.status === 'fulfilled' ? g.value : [])).filter((p) => p.at && (p.text || p.about)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, MOST);
  const page = { day: today(), posts, failed: all.filter((_, i) => got[i]!.status === 'rejected').map((v) => v.name) };
  // If nobody answered, the page of the day is not used up.
  if (got.some((g) => g.status === 'fulfilled')) await pages.put('latest', page);
  return page;
}
