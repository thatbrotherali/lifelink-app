/**
 * Works travel as signed links, so they are real without a LifeLink server: by any messenger, as a QR code, or on a
 * public board. A signature shows that a work, an answer or a confirmation came from the same device as before and
 * was not changed on the way. It does NOT show who owns that device, and the pages never say so.
 *
 * Everything that comes in is untrusted: limited in size, checked field by field, and shown only as text.
 */
import { getStore } from '@/core';
import { LENGTH, MOST, TERMS, type Claim, type Done, type Kind, type Kinds, type Opened, type Signed, type Work } from './types';

const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;
const MAX_CODE = 8_000;
const MAX_TEXT = 12_000;
/** Longer links make a code that phone cameras struggle with. */
export const MAX_QR = 1_000;

export const base64url = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const bytesOf = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const signedText = (kind: Kind, body: string) => new TextEncoder().encode(`lifelink:${kind}:1:${body}`);

/* ---- This device's own key ---- */

interface OwnKey { secret: CryptoKey; name: string }
const keys = getStore<OwnKey>('works', 'key');
let making: Promise<OwnKey> | undefined;
async function ownKey(): Promise<OwnKey> {
  const known = await keys.get('device');
  if (known) return known;
  const make = async () => {
    const other = await keys.get('device');
    if (other) return other;
    // The secret part cannot be read out, not even by LifeLink.
    const pair = await crypto.subtle.generateKey(ALGORITHM, false, ['sign', 'verify']);
    const key = { secret: pair.privateKey, name: base64url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))) };
    await keys.put('device', key);
    return key;
  };
  making ??= (navigator.locks ? (navigator.locks.request('lifelink:works-key', make) as Promise<OwnKey>) : make()).finally(() => { making = undefined; });
  return making;
}
export const myKey = async (): Promise<string> => (await ownKey()).name;
export const knownKey = async (): Promise<string | undefined> => (await keys.get('device'))?.name;

export async function sign<K extends Kind>(kind: K, data: Kinds[K]): Promise<Signed> {
  const key = await ownKey();
  const body = JSON.stringify(data);
  return { kind, body, key: key.name, sig: base64url(new Uint8Array(await crypto.subtle.sign(SIGN, key.secret, signedText(kind, body)))) };
}
export async function isGenuine({ kind, body, key, sig }: Signed): Promise<boolean> {
  try {
    const k = await crypto.subtle.importKey('raw', bytesOf(key), ALGORITHM, false, ['verify']);
    return await crypto.subtle.verify(SIGN, k, bytesOf(sig), signedText(kind, body));
  } catch {
    return false;
  }
}

/* ---- Checking what comes in ---- */

export type Refusal = 'not-lifelink' | 'too-big' | 'damaged' | 'changed';
export class Refused extends Error {
  constructor(readonly reason: Refusal) {
    super(reason);
  }
}
const damaged = () => new Refused('damaged');
/** Without control characters, and without the ones that turn text around to disguise it. */
const clean = (s: string) => s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu, (c) => (c === '\n' ? c : '')).trim();
type Raw = Record<string, unknown>;
const text = (raw: Raw, key: string, max: number): string => {
  const v = raw[key];
  if (typeof v !== 'string') throw damaged();
  const s = clean(v);
  if (!s || s.length > max) throw damaged();
  return s;
};
const maybe = <K extends string>(raw: Raw, key: K, max: number): { [P in K]?: string } => (raw[key] === undefined || raw[key] === '' ? {} : { [key]: text(raw, key, max) }) as { [P in K]?: string };
const number = (raw: Raw, key: string, min: number, max: number, whole: boolean): number => {
  const v = raw[key];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (whole ? !Number.isInteger(v) : !Number.isInteger(v * 4))) throw damaged();
  return v;
};
const pattern = (raw: Raw, key: string, p: RegExp): string => {
  const v = raw[key];
  if (typeof v !== 'string' || !p.test(v)) throw damaged();
  return v;
};
const ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
const KEY = /^[\w-]{87}$/;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const skills = (raw: Raw): string[] => {
  if (!Array.isArray(raw.skills) || raw.skills.length > MOST.skills) throw damaged();
  return raw.skills.map((s) => text({ s }, 's', LENGTH.skill));
};

/** Also used for what the member types, so that nothing can be made here that could not be opened elsewhere. */
export function checkWork(raw: Raw): Work {
  const terms = TERMS.find((x) => x === raw.terms);
  if (!terms) throw damaged();
  return {
    id: pattern(raw, 'id', ID), title: text(raw, 'title', LENGTH.title), about: text(raw, 'about', LENGTH.about), org: text(raw, 'org', LENGTH.short),
    ...maybe(raw, 'contact', LENGTH.short), ...(raw.country !== undefined && { country: pattern(raw, 'country', /^[A-Z]{2}$/) }), place: text(raw, 'place', LENGTH.short),
    ...(raw.day !== undefined && { day: pattern(raw, 'day', DAY) }), ...maybe(raw, 'when', LENGTH.short),
    hours: number(raw, 'hours', 0.25, MOST.hours, false), people: number(raw, 'people', 1, MOST.people, true), skills: skills(raw), terms,
    ...(terms === 'paid' && { pay: text(raw, 'pay', LENGTH.short) }), ...maybe(raw, 'cover', LENGTH.short), ...maybe(raw, 'checks', LENGTH.short),
    at: pattern(raw, 'at', TIME), ...(raw.closed === true && { closed: true as const }),
  };
}
const checkClaim = (raw: Raw): Claim => ({
  work: pattern(raw, 'work', ID), organiser: pattern(raw, 'organiser', KEY), name: text(raw, 'name', 60), ...maybe(raw, 'contact', LENGTH.short), ...maybe(raw, 'note', LENGTH.note),
  at: pattern(raw, 'at', TIME), ...(raw.off === true && { off: true as const }), ...(raw.did === true && raw.off !== true && { did: true as const }),
});
const checkDone = (raw: Raw): Done => ({
  work: pattern(raw, 'work', ID), title: text(raw, 'title', LENGTH.title), org: text(raw, 'org', LENGTH.short), place: text(raw, 'place', LENGTH.short), person: pattern(raw, 'person', KEY),
  name: text(raw, 'name', 60), hours: number(raw, 'hours', 0.25, MOST.hours, false), skills: skills(raw), day: pattern(raw, 'day', DAY),
  ...maybe(raw, 'result', LENGTH.note), at: pattern(raw, 'at', TIME),
});

/** Checks the form and the signature. */
export async function openSigned(value: unknown): Promise<Opened> {
  const v = value as Partial<Signed> | null;
  if (typeof v !== 'object' || v === null || typeof v.body !== 'string' || typeof v.key !== 'string' || typeof v.sig !== 'string' || v.body.length > MAX_TEXT || !KEY.test(v.key)) throw damaged();
  if (v.kind !== 'work' && v.kind !== 'claim' && v.kind !== 'done') throw damaged();
  const signed: Signed = { kind: v.kind, body: v.body, key: v.key, sig: v.sig };
  let raw: Raw;
  try {
    raw = JSON.parse(signed.body) as Raw;
  } catch {
    throw damaged();
  }
  if (typeof raw !== 'object' || raw === null) throw damaged();
  const data = signed.kind === 'work' ? checkWork(raw) : signed.kind === 'claim' ? checkClaim(raw) : checkDone(raw);
  if (!(await isGenuine(signed))) throw new Refused('changed');
  return { kind: signed.kind, data, key: signed.key, signed } as Opened;
}

/* ---- Links ---- */

const LETTER: Record<Kind, string> = { work: 'w', claim: 'c', done: 'd' };
async function through(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream, most: number): Promise<Uint8Array> {
  const reader = (new Response(bytes).body!.pipeThrough(stream as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>)).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // A small file can unfold into an enormous one.
    if (size > most) {
      void reader.cancel();
      throw new Refused('too-big');
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}
export async function codeOf(s: Signed): Promise<string> {
  const packed = await through(new TextEncoder().encode(s.body), new CompressionStream('deflate-raw'), MAX_TEXT * 2);
  return `${LETTER[s.kind]}1.${s.key}.${s.sig}.${base64url(packed)}`;
}
/** The part after "#" is never sent to any server, so only whoever gets the link can read it. */
export const linkOf = async (s: Signed): Promise<string> => `${location.origin}${location.pathname}#/works/open/${await codeOf(s)}`;

/** Whether a scanned code may be one of these. The full check comes after. */
export const looksLikeOurs = (s: string): boolean => /(?:^|\/)[wcd]1\.[\w-]{87}\./.test(s);

/** Takes a link, a code, or any text that has one in it, such as a whole message. */
export async function openCode(input: string): Promise<Opened> {
  if (input.length > MAX_CODE * 2) throw new Refused('too-big');
  const m = /(?:^|[/\s])([wcd])1\.([\w-]{87})\.([\w-]{80,100})\.([\w-]+)/.exec(input);
  if (!m) throw new Refused('not-lifelink');
  const [, letter, key, sig, packed] = m as unknown as [string, string, string, string, string];
  const kind = (Object.keys(LETTER) as Kind[]).find((k) => LETTER[k] === letter)!;
  let body: string;
  try {
    body = new TextDecoder('utf-8', { fatal: true }).decode(await through(bytesOf(packed), new DecompressionStream('deflate-raw'), MAX_TEXT));
  } catch (error) {
    throw error instanceof Refused ? error : damaged();
  }
  return openSigned({ kind, body, key, sig });
}
