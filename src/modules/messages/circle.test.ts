import { expect, it } from 'vitest';
import { circleOf } from './circle';
import type { Conversation } from './live/model';

const c = (id: string, at: number, more: Partial<Conversation> = {}): Conversation => ({ id, name: id, group: false, encrypted: true, unread: 0, unreadMore: false, at, other: { id, name: id, state: 'here' }, ...more });
it('puts the latest first, and leaves out people who have gone', () => {
  const people = circleOf([c('old', 1), c('new', 9, { unread: 2 }), c('gone', 20, { other: { id: 'x', name: 'x', state: 'gone' } }), c('', 30), c('team', 5, { group: true, other: undefined })]);
  expect(people.map((p) => p.name)).toEqual(['new', 'team', 'old']);
  expect(people[0]).toMatchObject({ unread: 2, to: '/messages/person/new' });
  expect(people[1]!.group).toBe(true);
});
