/**
 * Passing one item, or one answer to a poll, from device to device as a file or a code.
 *
 * Everything that comes in is untrusted. It is limited in size before it is read, only the fields named
 * here are taken from it, and each must have the right type, length and form. Text stays plain text:
 * it is shown by React as text, never as HTML or as a link. A name in a file proves nothing, so the
 * pages always say "not verified".
 */
import { COUNT, LENGTH, type Content, type ContentOf, type Tally } from './items';
import { isClockTime, isZone, momentOf } from './time';

const FORMAT = 'lifelink-community';
const ITEM = 'lifelink:community?';
const ANSWER = 'lifelink:answer?';
/** The longest honest item is well under this, also in scripts that take three bytes for a letter. */
export const MAX_BYTES = 64 * 1024;
/** More than this makes a code that phone cameras struggle with. */
const MAX_QR = 900;

export type Refusal = 'too-big' | 'not-lifelink' | 'newer' | 'damaged' | 'contact' | 'answer';
export interface Received {
  id: string;
  from: string;
  content: Content;
}

/* ---- Out ---- */

export const itemFile = (r: Received): string => JSON.stringify({ format: FORMAT, version: 1, ...r }, null, 1);
export function itemCode(r: Received): string {
  const bytes = new TextEncoder().encode(JSON.stringify(r));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return `${ITEM}v=1&d=${btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}
export const fitsQr = (code: string): boolean => code.length <= MAX_QR;

/* ---- In ---- */

class Refused extends Error {
  constructor(readonly reason: Refusal) {
    super(reason);
  }
}
const damaged = () => new Refused('damaged');

/** Removes control characters, and the ones that reverse the order of text to disguise it. */
const clean = (s: string) => s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu, (c) => (c === '\n' || c === '\t' ? c : '')).trim();

type Raw = Record<string, unknown>;
const record = (v: unknown): Raw => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw damaged();
  return v as Raw;
};
function text(v: unknown, max: number, lines = false): string {
  if (typeof v !== 'string' || v.length > max * 2) throw damaged();
  const s = lines ? clean(v) : clean(v).replace(/\s+/g, ' ');
  if (s.length > max) throw damaged();
  return s;
}
const needed = (v: unknown, max: number) => {
  const s = text(v, max);
  if (!s) throw damaged();
  return s;
};
/** Leaves the field out when it is missing or empty. */
const maybe = <K extends string>(key: K, raw: Raw, max: number, lines = false): { [P in K]?: string } => {
  if (raw[key] === undefined) return {};
  const s = text(raw[key], max, lines);
  return (s ? { [key]: s } : {}) as { [P in K]?: string };
};
function list(v: unknown, max: number, length: number): string[] {
  if (!Array.isArray(v) || v.length > max) throw damaged();
  return v.map((x) => needed(x, length));
}

/** The one gate for everything: files, codes and also what the member types in the form. */
export function checkContent(value: unknown): Content {
  const raw = record(value);
  const title = needed(raw.title, LENGTH.title);
  const details = maybe('details', raw, LENGTH.details, true);
  switch (raw.kind) {
    case 'event': {
      const { start, end, zone } = raw;
      if (typeof start !== 'string' || !isClockTime(start) || typeof zone !== 'string' || !isZone(zone)) throw damaged();
      if (end !== undefined && (typeof end !== 'string' || !isClockTime(end) || momentOf(end, zone) <= momentOf(start, zone))) throw damaged();
      return { kind: 'event', title, start, ...(end ? { end: end as string } : {}), zone, ...maybe('place', raw, LENGTH.short), ...details };
    }
    case 'offer':
      if (raw.direction !== 'offer' && raw.direction !== 'need') throw damaged();
      return { kind: 'offer', title, direction: raw.direction, ...maybe('when', raw, LENGTH.short), ...maybe('place', raw, LENGTH.short), ...details, ...maybe('contact', raw, LENGTH.short) };
    case 'proposal':
      return {
        kind: 'proposal', title, ...details,
        pros: list(raw.pros, COUNT.list, LENGTH.short), cons: list(raw.cons, COUNT.list, LENGTH.short), questions: list(raw.questions, COUNT.list, LENGTH.short),
      };
    case 'poll': {
      const options = list(raw.options, COUNT.options, LENGTH.option);
      if (options.length < COUNT.optionsMin || new Set(options).size !== options.length) throw damaged();
      return { kind: 'poll', title, ...details, options };
    }
    default:
      throw new Refused('newer');
  }
}

function checkReceived(value: unknown): Received {
  const raw = record(value);
  if (typeof raw.id !== 'string' || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(raw.id)) throw damaged();
  return { id: raw.id, from: text(raw.from ?? '', 60), content: checkContent(raw.content) };
}

function parseJson(s: string, otherwise: Refusal): unknown {
  try {
    return JSON.parse(s);
  } catch {
    throw new Refused(otherwise);
  }
}

export type Opened = { ok: true; received: Received } | { ok: false; reason: Refusal };

/** Reads the text of a LifeLink file, or a code that was scanned or pasted. */
export function openItem(input: string): Opened {
  try {
    if (input.length > MAX_BYTES) throw new Refused('too-big');
    const s = input.trim();
    if (s.startsWith('lifelink:contact?')) throw new Refused('contact');
    if (s.startsWith(ANSWER)) throw new Refused('answer');
    if (s.startsWith(ITEM)) {
      const q = new URLSearchParams(s.slice(ITEM.length));
      if (q.get('v') !== '1') throw new Refused('newer');
      const data = (q.get('d') ?? '').replaceAll('-', '+').replaceAll('_', '/');
      let json: string;
      try {
        json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)));
      } catch {
        throw damaged();
      }
      return { ok: true, received: checkReceived(parseJson(json, 'damaged')) };
    }
    const raw = parseJson(s, 'not-lifelink');
    if (typeof raw !== 'object' || raw === null || (raw as Raw).format !== FORMAT) throw new Refused('not-lifelink');
    if ((raw as Raw).version !== 1) throw new Refused('newer');
    return { ok: true, received: checkReceived(raw) };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, reason: error.reason };
    throw error;
  }
}

/* ---- Answers to a poll ---- */

/** Changes when the question or an option changes, so that an answer cannot count for something else. */
export function fingerprint(poll: ContentOf<'poll'>): string {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(JSON.stringify([poll.title, poll.options]))) h = Math.imul(h ^ c, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
export const newAnswerCode = (): string => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');

export const answerCode = (id: string, poll: ContentOf<'poll'>, choice: number, code: string): string =>
  `${ANSWER}${new URLSearchParams({ v: '1', p: id, h: fingerprint(poll), c: String(choice), n: code })}`;

export type AnswerProblem = 'none' | 'other-poll' | 'damaged' | 'too-big' | 'full';
/** Informal polls are for a room or a street, not a town. */
const MAX_ANSWERS = 500;

/** Adds every answer code in the text. All or nothing: one wrong code and none is counted. */
export function addAnswers(input: string, id: string, poll: ContentOf<'poll'>, tally: Tally): { ok: true; tally: Tally; added: number; changed: number } | { ok: false; reason: AnswerProblem } {
  if (input.length > MAX_BYTES) return { ok: false, reason: 'too-big' };
  const found = input.split(/\s+/).filter((w) => w.startsWith(ANSWER));
  if (found.length === 0) return { ok: false, reason: 'none' };
  const codes = new Map(Object.entries(tally.codes));
  let added = 0;
  let changed = 0;
  for (const word of found) {
    const q = new URLSearchParams(word.slice(ANSWER.length));
    const n = q.get('n') ?? '';
    const c = q.get('c') ?? '';
    if (q.get('v') !== '1' || !/^[\da-f]{12}$/.test(n) || !/^\d$/.test(c)) return { ok: false, reason: 'damaged' };
    if (q.get('p') !== id || q.get('h') !== fingerprint(poll) || Number(c) >= poll.options.length) return { ok: false, reason: 'other-poll' };
    if (!codes.has(n)) added++;
    else if (codes.get(n) !== Number(c)) changed++;
    codes.set(n, Number(c));
  }
  if (codes.size > MAX_ANSWERS) return { ok: false, reason: 'full' };
  return { ok: true, tally: { ...tally, codes: Object.fromEntries(codes) }, added, changed };
}

export const emptyTally = (poll: ContentOf<'poll'>): Tally => ({ room: poll.options.map(() => 0), codes: {} });
export function countAnswers(poll: ContentOf<'poll'>, tally: Tally): { counts: number[]; total: number } {
  const chosen = Object.values(tally.codes);
  const counts = poll.options.map((_, i) => (tally.room[i] ?? 0) + chosen.filter((c) => c === i).length);
  return { counts, total: counts.reduce((a, b) => a + b, 0) };
}
