import { getStore } from '@/core';
import { knownKey, myKey, openSigned, sign } from './signed';
import type { Claim, Done, Opened, Signed, Work } from './types';

/** A work this device knows: made here, opened from a link, or taken from the board. */
export interface KnownWork {
  work: Work;
  /** The organiser's key. */
  key: string;
  signed: Signed;
  from: 'me' | 'link' | 'board';
}
/** What the member has to do with it. Nothing here says that the organiser knows: only the member can send it. */
export interface Mine {
  state: 'taken' | 'off' | 'finished' | 'confirmed';
  claim?: Signed;
  done?: Signed;
  at: string;
}
/** Someone who put themselves down for a work of the member's. */
export interface Helper { claim: Claim; done?: Signed; doneHours?: number }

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
  await works.put(work.id, { work, key: signed.key, signed, from: 'me' });
}
export const close = (w: Work, closed: boolean) => publish({ ...w, closed: closed || undefined, at: now() } as Work);
export async function forget(id: string): Promise<void> {
  await works.delete(id);
  await mine.delete(id);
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
export async function setFinished(id: string, finished: boolean): Promise<void> {
  const m = await mine.get(id);
  if (m && (m.state === 'taken' || m.state === 'finished')) await mine.put(id, { ...m, state: finished ? 'finished' : 'taken', at: now() });
}
/** Only the organiser's device can make this, because only it has the key the work was signed with. */
export async function confirmHours(k: KnownWork, person: string, hours: number): Promise<void> {
  const key = helperKey(k.work.id, person);
  const h = await helpers.get(key);
  if (!h || k.key !== (await myKey())) throw new Error('This is not yours to confirm');
  const { id, title, org, place, skills, day } = k.work;
  const done: Done = { work: id, title, org, place, person, name: h.claim.name, hours, skills, day: day && day <= today() ? day : today(), at: now() };
  await helpers.put(key, { ...h, done: await sign('done', done), doneHours: hours });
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
  return known && known.key !== o.key ? 'wrong-signer' : undefined;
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
