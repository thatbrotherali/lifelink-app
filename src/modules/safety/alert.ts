/**
 * Alerts on this device. The copy in memory leads, and saving follows: a full or broken storage must
 * never stop someone from asking for help.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { alerts as channelService, type AlertDelivery, type AlertPerson } from '@/core';
import type { Position } from '@/platform';
import { newReference } from './message';
import { sealedStore } from './sealed';
import type { AlertRecord, Confirmation, Contact, Purpose, Step } from './types';

export const history = sealedStore<AlertRecord>('history');
/** Address of the page and key of the record. */
export const keyOf = (a: AlertRecord) => `${a.startedAt}-${a.ref}`;

const live = new Map<string, AlertRecord>();
const listeners = new Set<() => void>();
const tell = () => {
  for (const l of [...listeners]) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
let saving: Promise<unknown> = Promise.resolve();
function save(a: AlertRecord): void {
  live.set(keyOf(a), a);
  tell();
  saving = saving.then(() => history.put(keyOf(a), a)).catch(() => undefined);
}
export const saved = () => saving;

export function startAlert(input: { test: boolean; quiet: boolean; confirmation: Confirmation; position?: Position }): AlertRecord {
  const record: AlertRecord = { ...input, ref: newReference(), startedAt: new Date().toISOString(), steps: [] };
  save(record);
  return record;
}
export function changeAlert(key: string, change: (a: AlertRecord) => AlertRecord): void {
  const now = live.get(key);
  if (now) save(change(now));
}
export const addStep = (key: string, step: Omit<Step, 'at'>) =>
  changeAlert(key, (a) => ({ ...a, steps: [...a.steps, { ...step, at: new Date().toISOString() }] }));

export async function forgetAlert(key?: string): Promise<void> {
  await saving;
  if (key) live.delete(key);
  else live.clear();
  await (key ? history.delete(key) : history.clear());
  tell();
}

/** undefined while loading, null when there is no such alert. */
export function useAlert(key: string): AlertRecord | null | undefined {
  const current = useSyncExternalStore(subscribe, () => live.get(key));
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (live.has(key)) return;
    let here = true;
    history.get(key).then(
      (a) => {
        if (a && !live.has(key)) {
          live.set(key, a);
          tell();
        } else if (!a && here) setMissing(true);
      },
      () => here && setMissing(true),
    );
    return () => { here = false; };
  }, [key]);
  return current ?? (missing ? null : undefined);
}

/** Real alerts without an end, from the last day: these can still be continued. */
export const isOpen = (a: AlertRecord, now = Date.now()) => !a.test && !a.endedAt && now - Date.parse(a.startedAt) < 24 * 3_600_000;

/* ---- LifeLink Messages ---- */

const busy = new Set<string>();
/**
 * Sends to one contact, never twice at the same time. `address` names the conversation; the result is
 * recorded as a step, whatever it is.
 */
export async function sendTo(key: string, contact: Contact, purpose: Purpose, text: string, position: boolean): Promise<void> {
  const channel = channelService.getChannel();
  const id = `${key} ${contact.id}`;
  if (!channel || !contact.address || busy.has(id)) return;
  busy.add(id);
  tell();
  let result: AlertDelivery;
  try {
    result = await channel.send(contact.address, text);
  } catch {
    result = 'failed';
  }
  busy.delete(id);
  addStep(key, { what: result, purpose, to: [contact.name], contactId: contact.id, position });
  tell();
}
export const isSending = (key: string, contact: Contact) => busy.has(`${key} ${contact.id}`);
export const useSending = (key: string, contact: Contact): boolean => useSyncExternalStore(subscribe, () => isSending(key, contact));

/** The last thing that happened with this contact through LifeLink Messages. */
export const lastDelivery = (a: AlertRecord, contact: Contact, purpose: Purpose): Step | undefined =>
  a.steps.findLast((s) => s.contactId === contact.id && s.purpose === purpose && s.what !== 'text' && s.what !== 'call');

/**
 * Whether LifeLink should send by itself: once for each purpose, and once more if the first message had to
 * go without a position and one has been found since. Everything after that is the member's own tap.
 */
export function isDue(a: AlertRecord, contact: Contact, purpose: Purpose, position: boolean, now = Date.now()): boolean {
  if (!contact.address) return false;
  const since = purpose === 'safe' ? a.safe?.at : a.startedAt;
  if (!since || now - Date.parse(since) > 15 * 60_000 || (purpose === 'sos' && a.endedAt)) return false;
  const tries = a.steps.filter((s) => s.contactId === contact.id && s.purpose === purpose && ['sent', 'waiting', 'failed', 'no-conversation'].includes(s.what));
  if (tries.length === 0) return true;
  return purpose === 'sos' && position && tries.length === 1 && !tries[0]!.position && (tries[0]!.what === 'sent' || tries[0]!.what === 'waiting');
}
export const peopleInMessages = (): AlertPerson[] => channelService.getChannel()?.people() ?? [];
