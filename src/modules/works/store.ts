import { getStore } from '@/core';
import { knownKey, myKey, openSigned, sign } from './signed';
import type { Draft } from '@/ui';
import type { Claim, Done, Opened, Signed, Terms, Work } from './types';

/**
 * How the member last passed something on. It says what they did here, never that it arrived:
 * they used the share sheet, copied the link, or showed the code.
 */
export type ToldHow = 'sent' | 'copied' | 'shown';
export interface Told { how: ToldHow; at: string }
/** A work this device knows: made here, opened from a link, or taken from the board. */
export interface KnownWork {
  work: Work;
  /** The organiser's key. */
  key: string;
  signed: Signed;
  from: 'me' | 'link' | 'board';
  /** Only for one's own. */
  told?: Told;
}
/** What the member has to do with it. Nothing here says that the organiser knows: only the member can send it. */
export interface Mine {
  state: 'taken' | 'off' | 'finished' | 'confirmed';
  claim?: Signed;
  done?: Signed;
  /** Which of the messages was passed on last. Missing in what older versions kept: then nothing is known. */
  told?: Told & { about: 'down' | 'did' | 'off' };
  at: string;
}
/** Someone who put themselves down for a work of the member's. */
export interface Helper { claim: Claim; done?: Signed; doneHours?: number; told?: Told }

/** What someone was writing and has not posted. By "new", or the id of the work they change. */
export type FormValues = Record<(typeof FIELDS)[number], string> & { terms: Terms };
export const FIELDS = ['title', 'about', 'org', 'contact', 'place', 'day', 'when', 'hours', 'people', 'skills', 'pay', 'cover', 'checks'] as const;
export const drafts = getStore<Draft<FormValues>>('works', 'drafts');

export const works = getStore<KnownWork>('works', 'known');
export const mine = getStore<Mine>('works', 'mine');
/** By "<work>/<key of the person>". */
export const helpers = getStore<Helper>('works', 'helpers');

const now = () => new Date().toISOString();
export const today = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const isOver = (w: Work, day = today()): boolean => !!w.closed || (!!w.day && w.day < day);
export const helperKey = (work: string, person: string) => `${work}/${person}`;

/** Publishes a new work, or a new version of one's own. */
export async function publish(work: Work): Promise<void> {
  const signed = await sign('work', work);
  const told = (await works.get(work.id))?.told;
  await works.put(work.id, { work, key: signed.key, signed, from: 'me', ...(told && { told }) });
}
export const close = (w: Work, closed: boolean) => publish({ ...w, closed: closed || undefined, at: now() } as Work);
export async function forget(id: string): Promise<void> {
  await works.delete(id);
  await mine.delete(id);
  await drafts.delete(id);
  for (const h of await helpers.list()) if (h.key.startsWith(`${id}/`)) await helpers.delete(h.key);
}

export async function putDown(k: KnownWork, about: { name: string; contact?: string; note?: string }): Promise<void> {
  const claim: Claim = { work: k.work.id, organiser: k.key, at: now(), name: about.name.trim(), ...(about.contact?.trim() && { contact: about.contact.trim() }), ...(about.note?.trim() && { note: about.note.trim() }) };
  // A work on the board is kept from now on, so that it stays when the board changes.
  await works.put(k.work.id, k);
  await mine.put(k.work.id, { state: 'taken', claim: await sign('claim', claim), at: now() });
}
export async function takeBack(k: KnownWork, name: string): Promise<void> {
  await mine.put(k.work.id, { state: 'off', claim: await sign('claim', { work: k.work.id, organiser: k.key, name, at: now(), off: true }), at: now() });
}
/** The answer is signed again, so that the organiser's device learns that it is done and can confirm in one step. */
export async function setFinished(id: string, finished: boolean): Promise<void> {
  const m = await mine.get(id);
  if (!m?.claim || (m.state !== 'taken' && m.state !== 'finished')) return;
  const { did: _did, ...claim } = JSON.parse(m.claim.body) as Claim;
  await mine.put(id, { ...m, state: finished ? 'finished' : 'taken', claim: await sign('claim', { ...claim, at: now(), ...(finished && { did: true as const }) }), at: now() });
}
/* The member passed something on. */
export async function noteWorkTold(id: string, how: ToldHow): Promise<void> {
  const k = await works.get(id);
  if (k?.from === 'me') await works.put(id, { ...k, told: { how, at: now() } });
}
export async function noteAnswerTold(id: string, how: ToldHow): Promise<void> {
  const m = await mine.get(id);
  if (m && m.state !== 'confirmed') await mine.put(id, { ...m, told: { how, at: now(), about: m.state === 'off' ? 'off' : m.state === 'finished' ? 'did' : 'down' } });
}
export async function noteProofTold(id: string, person: string, how: ToldHow): Promise<void> {
  const h = await helpers.get(helperKey(id, person));
  if (h?.done) await helpers.put(helperKey(id, person), { ...h, told: { how, at: now() } });
}

/** Where a helper stands, and so what the one next thing is. */
export type HelperStage = 'free' | 'tell' | 'waiting' | 'ask' | 'asked' | 'confirmed' | 'off' | 'offTold';
export function helperStage(m: Mine | undefined): HelperStage {
  switch (m?.state) {
    case undefined: return 'free';
    case 'confirmed': return 'confirmed';
    case 'off': return m.told?.about === 'off' ? 'offTold' : 'off';
    case 'finished': return m.told?.about === 'did' ? 'asked' : 'ask';
    case 'taken': return m.told && m.told.about !== 'off' ? 'waiting' : 'tell';
  }
}
/** Where an organiser stands. Whatever someone else waits for comes first. */
export type OrganiserStage = 'open' | 'sent' | 'early' | 'full' | 'confirm' | 'proof' | 'finished' | 'closed' | 'over';
export function organiserStage(k: KnownWork, all: Helper[], day = today()): OrganiserStage {
  const down = all.filter((h) => !h.claim.off);
  if (down.some((h) => h.done && !h.told)) return 'proof';
  const waiting = down.filter((h) => !h.done);
  // Hours are asked for once the day has come or a helper says that it is done. Without a day, the organiser says so.
  const ready = waiting.some((h) => h.claim.did) || (!!k.work.day && k.work.day <= day);
  if (waiting.length) return ready ? 'confirm' : down.length < k.work.people && !k.work.closed ? 'early' : 'full';
  if (down.length) return 'finished';
  return k.work.closed ? 'closed' : isOver(k.work, day) ? 'over' : k.told ? 'sent' : 'open';
}
/** Only the organiser's device can make this, because only it has the key the work was signed with. */
export async function confirmHours(k: KnownWork, person: string, hours: number, result?: string): Promise<void> {
  const key = helperKey(k.work.id, person);
  const h = await helpers.get(key);
  if (!h || k.key !== (await myKey())) throw new Error('This is not yours to confirm');
  const { id, title, org, place, skills, day } = k.work;
  const done: Done = { work: id, title, org, place, person, name: h.claim.name, hours, skills, day: day && day <= today() ? day : today(), ...(result?.trim() && { result: result.trim() }), at: now() };
  await helpers.put(key, { claim: h.claim, done: await sign('done', done), doneHours: hours });
}

/** Why something that is genuine still cannot be used here. Text: `works.open.<reason>`. */
export type Misfit = 'older' | 'own' | 'other-organiser' | 'not-for-you' | 'unknown-work' | 'other-person' | 'wrong-signer';
export async function misfitOf(o: Opened): Promise<Misfit | undefined> {
  const me = await knownKey();
  if (o.kind === 'work') {
    const old = await works.get(o.data.id);
    if (o.key === me) return 'own';
    if (old && old.key !== o.key) return 'other-organiser';
    return old && old.work.at > o.data.at ? 'older' : undefined;
  }
  if (o.kind === 'claim') {
    if (o.data.organiser !== me) return 'not-for-you';
    if ((await works.get(o.data.work))?.from !== 'me') return 'unknown-work';
    const old = await helpers.get(helperKey(o.data.work, o.key));
    return old && old.claim.at > o.data.at ? 'older' : undefined;
  }
  if (o.data.person !== me) return 'other-person';
  const known = await works.get(o.data.work);
  if (known && known.key !== o.key) return 'wrong-signer';
  const kept = (await mine.get(o.data.work))?.done;
  return kept && kept.key === o.key && readDone(kept).at > o.data.at ? 'older' : undefined;
}
/** Hours that the member can expect: they put themselves down for this work, and its organiser signed. Anything else is asked about first. */
export async function isExpected(o: Opened): Promise<boolean> {
  if (o.kind !== 'done' || (await misfitOf(o))) return false;
  const [k, m] = [await works.get(o.data.work), await mine.get(o.data.work)];
  return !!k && k.key === o.key && !!m?.claim;
}
/** Keeps what the member has looked at and agreed to. Returns the work it belongs to. */
export async function accept(o: Opened): Promise<string> {
  if (await misfitOf(o)) throw new Error('This does not belong here');
  if (o.kind === 'work') await works.put(o.data.id, { work: o.data, key: o.key, signed: o.signed, from: 'link' });
  else if (o.kind === 'claim') {
    const key = helperKey(o.data.work, o.key);
    const old = await helpers.get(key);
    await helpers.put(key, { ...old, claim: o.data });
  } else await mine.put(o.data.work, { ...(await mine.get(o.data.work)), state: 'confirmed', done: o.signed, at: now() });
  return o.kind === 'work' ? o.data.id : o.data.work;
}
export const readDone = (s: Signed): Done => JSON.parse(s.body) as Done;

/** The public board on LifeLink's own address. Anything on it that is not properly signed is left out. */
let board: Promise<KnownWork[]> | undefined;
export function loadBoard(): Promise<KnownWork[]> {
  board ??= fetch(`${import.meta.env.BASE_URL}works/board.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? (r.json() as Promise<{ works?: unknown[] }>) : Promise.reject(new Error(`The board answered ${r.status}`))))
    .then(async (d) => (await Promise.all((d.works ?? []).slice(0, 500).map((w) => openSigned(w).catch(() => undefined))))
      .flatMap((o) => (o?.kind === 'work' && !isOver(o.data) ? [{ work: o.data, key: o.key, signed: o.signed, from: 'board' as const }] : [])))
    .catch(() => { board = undefined; return []; });
  return board;
}
/** Everything open, the member's own copies first where both exist. Newest version wins. */
export function merge(known: KnownWork[], onBoard: KnownWork[]): KnownWork[] {
  const all = new Map(onBoard.map((k) => [k.work.id, k]));
  for (const k of known) {
    const b = all.get(k.work.id);
    if (!b || b.key !== k.key || b.work.at <= k.work.at) all.set(k.work.id, k);
  }
  return [...all.values()].sort((a, b) => (a.work.day ?? '9999').localeCompare(b.work.day ?? '9999') || b.work.at.localeCompare(a.work.at));
}
