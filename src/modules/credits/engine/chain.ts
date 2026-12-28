import type { Entry, Role } from './types';

/** An entry as it stands in the record: it holds the fingerprint of the one before, and the signature of the role that caused it. */
export interface Sealed { n: number; entry: Entry; before: string; hash: string; signature: string }
export type Keys = Record<Role, CryptoKeyPair>;

const ROLES: Role[] = ['site', 'worker', 'confirmer', 'checker', 'clearinghouse', 'treasury', 'shop', 'member', 'public', 'authority'];
const HOW = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;
export const START = '0'.repeat(64);

/** The same entry always gives the same text, whatever order its parts were written in. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  return JSON.stringify(value);
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const bytes = (h: string) => new Uint8Array((h.match(/../g) ?? []).map((x) => parseInt(x, 16)));
const text = (s: string) => new TextEncoder().encode(s);
const fingerprint = async (n: number, before: string, entry: Entry) => hex(await crypto.subtle.digest('SHA-256', text(`${n}|${before}|${canonical(entry)}`)));

/** Practice keys, made on this device and forgotten when the page closes. Real ones would be held by separate people. */
export async function practiceKeys(): Promise<Keys> {
  const made = await Promise.all(ROLES.map(async (r) => [r, await crypto.subtle.generateKey(HOW, false, ['sign', 'verify'])] as const));
  return Object.fromEntries(made) as Keys;
}
export async function seal(last: Sealed | undefined, entry: Entry, keys: Keys): Promise<Sealed> {
  const n = (last?.n ?? 0) + 1;
  const before = last?.hash ?? START;
  const hash = await fingerprint(n, before, entry);
  return { n, entry, before, hash, signature: hex(await crypto.subtle.sign(SIGN, keys[entry.by.role].privateKey, bytes(hash))) };
}
/** The number of the first entry that does not fit, or undefined when the whole record is sound. */
export async function firstBroken(record: Sealed[], keys: Keys): Promise<number | undefined> {
  let before = START;
  for (const [i, s] of record.entries()) {
    const sound = s.n === i + 1 && s.before === before && s.hash === (await fingerprint(s.n, before, s.entry))
      && (await crypto.subtle.verify(SIGN, keys[s.entry.by.role].publicKey, bytes(s.signature), bytes(s.hash)));
    if (!sound) return i + 1;
    before = s.hash;
  }
  return undefined;
}
