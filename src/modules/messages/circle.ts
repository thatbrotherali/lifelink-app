/** Keeps the circle of people up to date, for the ring here and the count on Home: whoever the member was last in touch with. Nothing is stored for it. */
import { circle, type CirclePerson } from '@/core';
import { account } from './account';
import { asPeople, contacts } from './contacts';
import { phase } from './connection';
import { colourOf } from './lib/colour';
import type { Conversation } from './live/model';

export const personPath = (roomId: string) => `/messages/person/${encodeURIComponent(roomId)}`;

/** The same on the ring and on the page about them, so that the face travels from one to the other. */
export const travelName = (id: string) => `person-${id.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.codePointAt(0)!}_`)}`;

export const circleOf = (conversations: Conversation[]): CirclePerson[] =>
  conversations
    .filter((c) => c.name && c.other?.state !== 'gone')
    .sort((a, b) => b.at - a.at)
    .map((c) => ({ id: c.id, name: c.name, colour: colourOf(c.other?.id ?? c.id), to: personPath(c.id), unread: c.unread, ...(c.group ? { group: true } : {}) }));

export function provideCircle(): () => void {
  let stop: (() => void) | undefined;
  const follow = () => {
    stop?.();
    stop = undefined;
    const p = phase.get();
    if (p.is === 'open') {
      const { overview } = p.messaging;
      const show = () => circle.set({ status: 'open', people: circleOf([...overview.get().conversations]) });
      stop = overview.subscribe(show);
      show();
    } else if (p.is === 'none' || (p.is === 'loading' && !account.get())) {
      // Without a server: the people the member wrote down.
      let live = true;
      const show = () => void contacts.list().then((l) => { if (live) circle.set(l.length ? { status: 'open', people: asPeople(l) } : { status: 'none' }); }, () => { if (live) circle.set({ status: 'none' }); });
      const off = contacts.subscribe(show);
      stop = () => { live = false; off(); };
      show();
    } else circle.set({ status: 'locked' });
  };
  const stopPhase = phase.subscribe(follow);
  follow();
  return () => { stopPhase(); stop?.(); };
}
