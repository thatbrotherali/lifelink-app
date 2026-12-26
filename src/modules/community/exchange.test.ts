import { describe, expect, it } from 'vitest';
import { t } from '@/core';
import { useModuleInTests } from '@/test';
import { calendarFile } from './calendar';
import { addExamples, removeExamples } from './demo';
import { addAnswers, answerCode, checkContent, countAnswers, emptyTally, fitsQr, itemCode, itemFile, MAX_BYTES, newAnswerCode, openItem, type Received } from './exchange';
import community from './index';
import { items, type ContentOf } from './items';
import { isClockTime, isZone, momentOf } from './time';
import { inWords } from './words';

useModuleInTests(community);

const ID = '3f0c9a52-7c1e-4b8e-9d54-0a1b2c3d4e5f';
const event: ContentOf<'event'> = { kind: 'event', title: 'Tea, cake; and más', start: '2027-07-03T14:00', end: '2027-07-03T16:30', zone: 'Europe/London', place: 'Hall', details: 'Line one\nLine two' };
const poll: ContentOf<'poll'> = { kind: 'poll', title: 'When?', options: ['Saturday', 'Sunday', '星期一'] };
const received = (content: unknown, more: object = {}) => ({ id: ID, from: 'Amina', content, ...more }) as Received;
const file = (value: object) => JSON.stringify({ format: 'lifelink-community', version: 1, ...value });
const reason = (input: string) => {
  const r = openItem(input);
  return r.ok ? 'opened' : r.reason;
};

describe('passing items on', () => {
  it('comes back the same from a file and from a code', () => {
    const proposal = { kind: 'proposal' as const, title: 'مكتبة', pros: ['a'], cons: [], questions: ['why?'] };
    const offer = { kind: 'offer' as const, title: 'Help', direction: 'need' as const, when: 'Mondays', contact: '01 23' };
    for (const content of [event, poll, proposal, offer]) {
      expect(openItem(itemFile(received(content)))).toEqual({ ok: true, received: received(content) });
      const code = itemCode(received(content));
      expect(fitsQr(code)).toBe(true);
      expect(code).toMatch(/^lifelink:community\?v=1&d=[\w-]+$/);
      expect(openItem(` ${code}\n`)).toEqual({ ok: true, received: received(content) });
    }
  });

  it('keeps only known fields, as plain text without hidden characters', () => {
    const r = openItem(file(received({ ...event, title: 'Safe\u202egnp\u0007', evil: 1, details: '<img src=x onerror=alert(1)>' }, { demo: true, from: ' A\nB ' })));
    expect(r).toEqual({ ok: true, received: received({ ...event, title: 'Safegnp', details: '<img src=x onerror=alert(1)>' }, { from: 'A B' }) });
  });

  it.each([
    ['nothing', 'hello', 'not-lifelink'],
    ['other JSON', '{"a":1}', 'not-lifelink'],
    ['a list', '[]', 'not-lifelink'],
    ['a card', 'lifelink:contact?v=1&name=A', 'contact'],
    ['an answer', 'lifelink:answer?v=1', 'answer'],
    ['a later version', file({ ...received(poll), version: 2 }), 'newer'],
    ['a later code', 'lifelink:community?v=2&d=x', 'newer'],
    ['an unknown kind', file(received({ kind: 'payment', title: 'x' })), 'newer'],
    ['broken base64', 'lifelink:community?v=1&d=%%%', 'damaged'],
    ['no id', file({ from: '', content: poll }), 'damaged'],
    ['an id that is a path', file(received(poll, { id: '../../me' })), 'damaged'],
    ['a name that is an object', file(received(poll, { from: {} })), 'damaged'],
    ['no title', file(received({ ...poll, title: ' ' })), 'damaged'],
    ['a long title', file(received({ ...poll, title: 'x'.repeat(121) })), 'damaged'],
    ['one option', file(received({ ...poll, options: ['a'] })), 'damaged'],
    ['nine options', file(received({ ...poll, options: [...'abcdefghi'] })), 'damaged'],
    ['equal options', file(received({ ...poll, options: ['a', ' a'] })), 'damaged'],
    ['options that are not text', file(received({ ...poll, options: [1, 2] })), 'damaged'],
    ['a date that does not exist', file(received({ ...event, start: '2027-02-31T10:00' })), 'damaged'],
    ['an end before the start', file(received({ ...event, end: '2027-07-03T13:00' })), 'damaged'],
    ['a made-up time zone', file(received({ ...event, zone: 'Mars/Base' })), 'damaged'],
    ['too much', 'x'.repeat(MAX_BYTES + 1), 'too-big'],
  ])('refuses %s', (_name, input, expected) => expect(reason(input)).toBe(expected));

  it('checks what the member types with the same rules', () => {
    expect(checkContent({ kind: 'offer', title: ' Help ', direction: 'offer', when: '', place: undefined })).toEqual({ kind: 'offer', title: 'Help', direction: 'offer' });
  });
});

describe('informal polls', () => {
  const code = (choice: number, n = newAnswerCode()) => answerCode(ID, poll, choice, n);
  it('counts codes once, and a changed answer instead of the old one', () => {
    const mine = newAnswerCode();
    const first = addAnswers(`Here: ${code(0, mine)}\n${code(2)}`, ID, poll, { room: [1, 0, 0], codes: {} });
    if (!first.ok) throw new Error(first.reason);
    expect(first).toMatchObject({ added: 2, changed: 0 });
    expect(countAnswers(poll, first.tally)).toEqual({ counts: [2, 0, 1], total: 3 });
    const again = addAnswers(code(1, mine), ID, poll, first.tally);
    if (!again.ok) throw new Error(again.reason);
    expect(again).toMatchObject({ added: 0, changed: 1 });
    expect(countAnswers(poll, again.tally)).toEqual({ counts: [1, 1, 1], total: 3 });
  });
  it('refuses codes of another or a changed poll, and adds none of a mixed batch', () => {
    const empty = emptyTally(poll);
    const problem = (input: string, p = poll, id = ID) => {
      const r = addAnswers(input, id, p, empty);
      return r.ok ? 'added' : r.reason;
    };
    expect(problem('hello')).toBe('none');
    expect(problem(code(0), poll, ID.replace('3', '4'))).toBe('other-poll');
    expect(problem(code(0), { ...poll, options: ['Sunday', 'Saturday', '星期一'] })).toBe('other-poll');
    expect(problem(code(3))).toBe('other-poll');
    expect(problem(`${code(0)} ${code(0).slice(0, -2)}`)).toBe('damaged');
    expect(problem(code(0).replace('c=0', 'c=-1'))).toBe('damaged');
    expect(problem(Array.from({ length: 501 }, () => code(0)).join(' '))).toBe('full');
    expect(empty).toEqual({ room: [0, 0, 0], codes: {} });
  });
});

describe('time and calendar', () => {
  it('knows real clock times, zones and the change to summer time', () => {
    expect([isClockTime('2028-02-29T09:00'), isClockTime('2027-02-29T09:00'), isClockTime('2027-01-01')]).toEqual([true, false, false]);
    expect([isZone('Asia/Kathmandu'), isZone('Nope/Nope'), isZone('')]).toEqual([true, false, false]);
    expect(momentOf('2027-07-03T14:00', 'Europe/London').toISOString()).toBe('2027-07-03T13:00:00.000Z');
    expect(momentOf('2027-01-03T14:00', 'Asia/Kathmandu').toISOString()).toBe('2027-01-03T08:15:00.000Z');
    expect(momentOf('2027-03-28T03:00', 'Europe/Berlin').toISOString()).toBe('2027-03-28T01:00:00.000Z');
    expect(momentOf('2027-11-07T00:30', 'America/New_York').toISOString()).toBe('2027-11-07T04:30:00.000Z');
  });
  it('writes a calendar file that follows the standard', () => {
    const ics = calendarFile(ID, { ...event, details: `Bring: a, b; c\\d\n${'é'.repeat(100)}` }, 'From Amina', new Date('2027-01-01T00:00:00Z'));
    expect(ics).toContain('\r\nDTSTART:20270703T130000Z\r\nDTEND:20270703T153000Z\r\n');
    expect(ics).toContain('SUMMARY:Tea\\, cake\\; and más\r\n');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replaceAll('\r\n ', '')).toContain(`DESCRIPTION:Bring: a\\, b\\; c\\\\d\\n${'é'.repeat(100)}\\n\\nFrom Amina\r\n`);
  });
});

it('puts an item into words with its origin', () => {
  const words = inWords(t, poll, 'Amina');
  expect(words).toContain('Poll: When?');
  expect(words).toContain('- Sunday');
  expect(words).toContain('not an election');
  expect(words).toContain('which has not verified it');
});

it('adds examples that are marked, and removes only those', async () => {
  await items.put(ID, { content: poll, addedAt: '2027-01-01T00:00:00Z' });
  await addExamples(t);
  const all = await items.list();
  expect(all).toHaveLength(5);
  for (const { key, value } of all) if (key !== ID) {
    expect(value.demo).toBe(true);
    expect(checkContent(value.content)).toEqual(value.content);
  }
  await removeExamples();
  expect((await items.list()).map((e) => e.key)).toEqual([ID]);
});
