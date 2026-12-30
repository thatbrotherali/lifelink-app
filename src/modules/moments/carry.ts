/**
 * A Moment travels inside a link: everything stands after the "#", which browsers never send to a server. So the
 * member can pass it on with any app, and LifeLink needs no server and learns nothing. With a photo it is a file.
 *
 * What comes in is untrusted: limited in size, only the named fields are taken, and each is checked.
 */
import { KINDS, LENGTH, type Copy, type Found, type Reply } from './store';

export const MAX_FILE = 2 * 1024 * 1024;
const MAX_LINK = 16_000;
const PATH = '#/moments/open?d=';
export type Received = { is: 'moment'; copy: Copy } | { is: 'reply'; reply: Reply };
export type Refusal = 'not-one' | 'damaged' | 'newer' | 'too-big';
type Raw = Record<string, unknown>;

const pack = (r: Received): Raw => ({ format: 'lifelink-moment', version: 1, ...r });
export const asFile = (r: Received): string => JSON.stringify(pack(r));
export function asLink(r: Received, base = location.href): string {
  let s = '';
  for (const b of new TextEncoder().encode(asFile(r))) s += String.fromCharCode(b);
  return `${base.split('#')[0]}${PATH}${btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}

class Refused extends Error {
  constructor(readonly why: Refusal) {
    super(why);
  }
}
const damaged = () => new Refused('damaged');
/** Without control characters, and without the ones that turn text around to disguise it. */
const clean = (s: string) => s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu, (c) => (c === '\n' ? c : '')).trim();
function words(v: unknown, max: number, needed = false): string {
  if (v === undefined && !needed) return '';
  if (typeof v !== 'string') throw damaged();
  const s = clean(v);
  if (s.length > max || (needed && !s)) throw damaged();
  return s;
}
const id = (v: unknown): string => {
  if (typeof v !== 'string' || !/^[\w-]{1,64}$/.test(v)) throw damaged();
  return v;
};
const time = (v: unknown): string => {
  const d = typeof v === 'string' && v.length < 40 ? new Date(v) : undefined;
  if (!d || Number.isNaN(d.getTime())) throw damaged();
  // A date in the future would keep it at the top for ever.
  return new Date(Math.min(d.getTime(), Date.now())).toISOString();
};
/** Only places of LifeLink that show something found, and only https addresses. */
export function checkFound(raw: Raw): Found {
  const by = words(raw.by, LENGTH.title);
  const to = typeof raw.to === 'string' && /^\/(media|news|learn|community|create)\/[\w%:.~/-]{1,300}$/.test(raw.to) && !raw.to.includes('..') ? raw.to : undefined;
  const link = typeof raw.link === 'string' && raw.link.length < 2000 && URL.canParse(raw.link) && new URL(raw.link).protocol === 'https:' ? raw.link : undefined;
  return { title: words(raw.title, LENGTH.title, true), ...(by && { by }), ...(to && { to }), ...(link && { link }) };
}
function check(raw: Raw): Received {
  if (raw.format !== 'lifelink-moment') throw new Refused('not-one');
  if (raw.version !== 1) throw new Refused('newer');
  if (raw.is === 'reply') {
    const r = raw.reply as Raw | undefined;
    if (!r) throw damaged();
    return { is: 'reply', reply: { id: id(r.id), moment: id(r.moment), from: words(r.from, LENGTH.name), at: time(r.at), text: words(r.text, LENGTH.text, true) } };
  }
  const c = raw.copy as Raw | undefined;
  const kind = KINDS.find((k) => k === c?.kind);
  if (raw.is !== 'moment' || !c || !kind) throw damaged();
  const photo = c.photo as Raw | undefined;
  if (photo && (typeof photo.data !== 'string' || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(photo.data))) throw damaged();
  const text = words(c.text, LENGTH.text);
  if (!text && !photo && !c.found) throw damaged();
  return {
    is: 'moment',
    copy: { id: id(c.id), from: words(c.from, LENGTH.name), at: time(c.at), kind, text, ...(photo && { photo: { data: photo.data as string, alt: words(photo.alt, LENGTH.alt) } }), ...(c.found ? { found: checkFound(c.found as Raw) } : {}) },
  };
}
export type Opened = { ok: true; received: Received } | { ok: false; why: Refusal };
/** A whole link, the part after "d=", or the text of a file. */
export function openIt(input: string): Opened {
  try {
    const s = input.trim();
    if (s.length > MAX_FILE * 1.4) throw new Refused('too-big');
    let json = s;
    if (!s.startsWith('{')) {
      const code = /[?&]d=([\w-]+)/.exec(s)?.[1] ?? (/^[\w-]+$/.test(s) ? s : undefined);
      if (!code) throw new Refused('not-one');
      if (code.length > MAX_LINK) throw new Refused('too-big');
      try {
        json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)));
      } catch {
        throw damaged();
      }
    }
    let raw: unknown;
    try {
      raw = JSON.parse(json);
    } catch {
      throw new Refused(s.startsWith('{') ? 'not-one' : 'damaged');
    }
    if (typeof raw !== 'object' || raw === null) throw new Refused('not-one');
    return { ok: true, received: check(raw as Raw) };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, why: error.why };
    throw error;
  }
}
