import { parseContactCode } from '@/core';
import { MessagingError } from './errors';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|[a-z0-9-]+\.localhost)$/;

export interface Server {
  /** Origin, without a slash at the end. */
  url: string;
  /** What the member sees, for example "chat.example.org". */
  host: string;
}

/** Accepts "chat.example.org" or a full address. Plain http is allowed only for this same computer. */
export function parseServer(input: string): Server {
  const text = input.trim();
  if (!text) throw new MessagingError('address-empty');
  let url: URL;
  try {
    const bareHost = text.split(/[:/]/)[0]!.toLowerCase();
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `${LOCAL.test(bareHost) ? 'http' : 'https'}://${text}`);
  } catch {
    throw new MessagingError('address-bad');
  }
  if (url.username || url.password || !/^https?:$/.test(url.protocol) || /[@\s]/.test(text)) throw new MessagingError('address-bad');
  if (!LOCAL.test(url.hostname) && !/^[^.]+(\.[^.]+)+$/.test(url.hostname)) throw new MessagingError('address-bad');
  if (url.protocol === 'http:' && !LOCAL.test(url.hostname)) throw new MessagingError('address-insecure');
  return { url: url.origin, host: url.host };
}

const MEMBER_ID = /^@[a-z0-9._=/+-]+:[a-z0-9.:[\]-]+$/i;
export const isMemberId = (id: string) => MEMBER_ID.test(id) && id.length <= 255;
export const domainOf = (id: string) => id.slice(id.indexOf(':') + 1);

/** What someone typed, pasted or scanned: a contact code, a full member ID, or just the name part of one. */
export function parsePerson(input: string, ownId: string): { id: string; name?: string } {
  const text = input.trim();
  let id = text;
  let name: string | undefined;
  if (/^lifelink:/i.test(text)) {
    const card = parseContactCode(text);
    if (!card) throw new MessagingError('code-bad');
    if (!card.address) throw new MessagingError('code-no-address');
    name = card.name;
    id = card.address;
  } else if (/^@?[a-z0-9._=-]+$/i.test(text)) {
    id = `@${text.replace(/^@/, '')}:${domainOf(ownId)}`;
  }
  id = id.toLowerCase();
  if (!isMemberId(id)) throw new MessagingError('id-bad');
  if (id === ownId.toLowerCase()) throw new MessagingError('yourself');
  if (domainOf(id) !== domainOf(ownId)) throw new MessagingError('other-server');
  return { id, ...(name ? { name } : {}) };
}
