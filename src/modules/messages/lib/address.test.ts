import { describe, expect, it } from 'vitest';
import { buildContactCode } from '@/core';
import { parsePerson, parseServer } from './address';
import { errorCode } from './errors';

const codeOf = (work: () => unknown) => {
  try {
    work();
  } catch (error) {
    return errorCode(error);
  }
  return 'none';
};

describe('server address', () => {
  it.each([
    ['chat.example.org', 'https' + '://chat.example.org'],
    [' https' + '://Chat.Example.org/some/page ', 'https' + '://chat.example.org'],
    ['chat.example.org:8448', 'https' + '://chat.example.org:8448'],
    ['localhost:8008', 'http' + '://localhost:8008'],
    ['http' + '://127.0.0.1:8008/', 'http' + '://127.0.0.1:8008'],
  ])('%s', (text, url) => expect(parseServer(text).url).toBe(url));
  it.each([
    ['', 'address-empty'],
    ['http' + '://chat.example.org', 'address-insecure'],
    ['http' + '://192.168.1.4:8008', 'address-insecure'],
    ['chat', 'address-bad'],
    ['ftp://chat.example.org', 'address-bad'],
    ['javascript:alert(1)', 'address-bad'],
    ['@ben:chat.example.org', 'address-bad'],
    ['me:secret@chat.example.org', 'address-bad'],
    ['two words.org', 'address-bad'],
  ])('refuses "%s"', (text, code) => expect(codeOf(() => parseServer(text))).toBe(code));
});

describe('finding a person', () => {
  const me = '@amina:chat.example.org';
  const card = (address?: string) => buildContactCode({ name: 'Ben', code: 'ABCD-1234-EFGH', address });
  it('accepts a member ID, a bare name and a card', () => {
    expect(parsePerson(' @Ben:chat.example.org ', me)).toEqual({ id: '@ben:chat.example.org' });
    expect(parsePerson('ben', me)).toEqual({ id: '@ben:chat.example.org' });
    expect(parsePerson(card('@ben:chat.example.org'), me)).toEqual({ id: '@ben:chat.example.org', name: 'Ben' });
  });
  it.each([
    [card(), 'code-no-address'],
    ['lifelink:contact?v=2&name=x', 'code-bad'],
    [card('not an id'), 'id-bad'],
    ['@ben:elsewhere.org', 'other-server'],
    ['@AMINA:chat.example.org', 'yourself'],
    ['ben smith', 'id-bad'],
  ])('refuses "%s"', (text, code) => expect(codeOf(() => parsePerson(text, me))).toBe(code));
});
