/**
 * The text inside a member's QR code. Made on this device; it states a name and a random code and
 * proves nothing about identity. `address` is filled in once a messaging account exists.
 */
export interface ContactCode {
  name: string;
  code: string;
  address?: string;
}

const START = 'lifelink:contact?';

export function buildContactCode(c: ContactCode): string {
  const q = new URLSearchParams({ v: '1', name: c.name, code: c.code });
  if (c.address) q.set('address', c.address);
  return START + q.toString();
}

/** Returns undefined for anything that is not a version 1 LifeLink contact code. */
export function parseContactCode(text: string): ContactCode | undefined {
  if (!text.startsWith(START) || text.length > 1000) return undefined;
  const q = new URLSearchParams(text.slice(START.length));
  const name = q.get('name')?.trim();
  const code = q.get('code');
  if (q.get('v') !== '1' || !name || !code || !/^[0-9A-Z]{4}(-[0-9A-Z]{4}){2}$/.test(code)) return undefined;
  const address = q.get('address') ?? undefined;
  return { name: name.slice(0, 60), code, ...(address ? { address } : {}) };
}

/** Twelve characters (60 random bits), without letters that look like digits. */
export function newContactCode(): string {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const s = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => alphabet[b % 32]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
