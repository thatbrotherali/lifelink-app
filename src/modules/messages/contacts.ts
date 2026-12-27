/** People the member writes down here, to call, text or email them with the phone's own apps. Needs no server, account or passcode. */
import { getStore, type CirclePerson } from '@/core';
import { colourOf } from './lib/colour';

export interface Contact { name: string; phone?: string; email?: string }
export const contacts = getStore<Contact>('messages', 'contacts');
export const contactPath = (id: string) => `/messages/contact/${id}`;
export const telephone = (n: string) => n.replace(/[^\d+*#]/g, '').replaceAll('#', '%23');

/** What is missing, as a text key, or the contact as it will be kept. */
export function clean(c: { name: string; phone: string; email: string }): { problem: 'name' | 'reach' | 'phone' | 'email' } | { contact: Contact } {
  const [name, phone, email] = [c.name.trim(), c.phone.trim(), c.email.trim()];
  if (!name) return { problem: 'name' };
  if (!phone && !email) return { problem: 'reach' };
  if (phone && (!/^[+\d][\d\s().\-/*#]*$/.test(phone) || telephone(phone).length < 3)) return { problem: 'phone' };
  if (email && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email)) return { problem: 'email' };
  return { contact: { name, ...(phone && { phone }), ...(email && { email }) } };
}
export const asPeople = (list: { key: string; value: Contact }[]): CirclePerson[] =>
  [...list].sort((a, b) => a.value.name.localeCompare(b.value.name)).map(({ key, value }) => ({ id: key, name: value.name, colour: colourOf(key), to: contactPath(key) }));

interface ContactPicker { select(what: string[], options?: { multiple?: boolean }): Promise<{ name?: string[]; tel?: string[]; email?: string[] }[]> }
/** Android can hand over the people the member picks, and only those. Undefined where there is no such thing. */
export const picker = (): ContactPicker | undefined => (navigator as { contacts?: ContactPicker }).contacts?.select ? (navigator as { contacts?: ContactPicker }).contacts : undefined;
