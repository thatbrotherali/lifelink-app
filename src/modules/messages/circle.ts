/** Keeps Home's circle of people up to date: whoever the member was last in touch with. Nothing is stored for it. */
import { circle, type CirclePerson } from '@/core';
import { account } from './account';
import { phase } from './connection';
import { colourOf } from './lib/colour';
import type { Conversation } from './live/model';

export const personPath = (roomId: string) => `/messages/person/${encodeURIComponent(roomId)}`;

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
    } else circle.set({ status: p.is === 'none' || (p.is === 'loading' && !account.get()) ? 'none' : 'locked' });
  };
  const stopPhase = phase.subscribe(follow);
  follow();
  return () => { stopPhase(); stop?.(); };
}
