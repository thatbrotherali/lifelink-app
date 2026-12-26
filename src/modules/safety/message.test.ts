import { expect, it, describe } from 'vitest';
import { useModuleInTests } from '@/test';
import safety from './index';
import { better, buildMessage, callLink, cleanEmergency, cleanPhone, metres, newReference, textLink, type MessageParts } from './message';

useModuleInTests(safety);

const at = '2026-12-26T14:03:00.000Z';
const position = { latitude: 1.234567, longitude: -2.5, accuracy: 18.4, at };
const parts = (more: Partial<MessageParts> = {}, alert: Partial<MessageParts['alert']> = {}): MessageParts => ({
  details: { name: 'Amina Osei', phone: '+15555550100', facts: 'Type 1 diabetes.\nSpeaks  Twi' },
  alert: { ref: 'K7PQ', startedAt: at, test: false, quiet: false, confirmation: { by: 'device', at }, ...alert },
  purpose: 'sos', position, geoLink: true, memberId: '@amina:lifelink.example', now: new Date(at), ...more,
});
/** The characters an ordinary text message can hold without halving its length. */
const GSM = /^[A-Za-z0-9 \n@$_!"#%&'()*+,\-./:;<=>?]*$/;

describe('the message', () => {
  it('says who, where, when and that it was confirmed', () => {
    const text = buildMessage(parts());
    expect(text).toMatch(/^SOS from Amina Osei\. I need help\./);
    for (const s of ['+15555550100', '@amina:lifelink.example', '1.23457, -2.50000', 'within about 19 m', 'geo:1.23457,-2.50000', 'About me: Type 1 diabetes. Speaks Twi', 'LifeLink confirmed Amina Osei', 'fingerprint, face or PIN', 'Ref K7PQ', 'Please call me now']) expect(text).toContain(s);
    expect(text).toMatch(/measured .*2026.*(GMT|UTC)/);
    expect(text).not.toContain('TEST');
    expect(text).not.toContain('Not confirmed');
  });
  it('starts with "Not confirmed" when nobody confirmed, and never says otherwise', () => {
    const text = buildMessage(parts({}, { confirmation: { by: 'none', at } }));
    expect(text).toMatch(/^Not confirmed: sent from Amina Osei's phone\./);
    expect(text).not.toContain('LifeLink confirmed');
  });
  it('says so when there is no position, and leaves out the link when it is removed', () => {
    expect(buildMessage(parts({ position: undefined }))).toContain('Where: not known');
    expect(buildMessage(parts({ position: undefined }))).not.toContain('geo:');
    const plain = buildMessage(parts({ geoLink: false }));
    expect(plain).not.toContain('geo:');
    expect(plain).toContain('1.23457, -2.50000');
  });
  it('in quiet mode asks not to be called', () => {
    const text = buildMessage(parts({}, { quiet: true }));
    expect(text).toContain('DO NOT CALL ME');
    expect(text).not.toContain('Please call me');
  });
  it('marks practice first and last, also without confirmation, and does not ask for help', () => {
    for (const by of ['passcode', 'none'] as const)
      for (const purpose of ['sos', 'safe'] as const) {
        const lines = buildMessage(parts({ purpose }, { test: true, confirmation: { by, at }, safe: { by, at } })).split('\n');
        expect(lines[0]).toMatch(/^TEST\./);
        expect(lines.at(-1)).toMatch(/^TEST/);
        expect(lines.join()).not.toMatch(/I need help|call me now/);
      }
  });
  it('marks an unconfirmed "I am safe" too', () => {
    expect(buildMessage(parts({ purpose: 'safe' }, { safe: { by: 'none', at } }))).toMatch(/^Not confirmed[\s\S]*Please check with Amina Osei/);
    expect(buildMessage(parts({ purpose: 'safe' }, { safe: { by: 'passcode', at } }))).toMatch(/^I am safe now\. This is Amina Osei, about my SOS K7PQ/);
  });
  it('uses only characters that keep a text message short', () => {
    for (const purpose of ['sos', 'safe'] as const)
      for (const by of ['device', 'passcode', 'none'] as const)
        for (const test of [true, false])
          for (const quiet of [true, false]) expect(buildMessage(parts({ purpose }, { test, quiet, confirmation: { by, at }, safe: { by, at } }))).toMatch(GSM);
  });
});

it('cleans numbers without guessing', () => {
  expect(cleanPhone(' +1 (555) 555-0100 ')).toBe('+15555550100');
  expect(cleanPhone('0044 7700 900001')).toBe('+447700900001');
  expect(cleanPhone('+44 (0)7700 900001')).toBe('+447700900001');
  for (const bad of ['', 'Ben', '12', '+1555?body=x', '1234567890123456']) expect(cleanPhone(bad)).toBeUndefined();
  expect(cleanEmergency('9 9 9')).toBe('999');
  expect(cleanEmergency('call')).toBeUndefined();
  expect(callLink('*55#')).toBe('tel:*55%23');
});

it('writes text links the way each phone reads them', () => {
  const body = 'A & B?\n100%';
  const encoded = 'A%20%26%20B%3F%0A100%25';
  expect(textLink(['+1', '+2'], body, 'other')).toBe(`sms:+1,+2?body=${encoded}`);
  expect(textLink(['+1'], body, 'other')).toBe(`sms:+1?body=${encoded}`);
  expect(textLink(['+1'], body, 'apple')).toBe(`sms:+1&body=${encoded}`);
  expect(textLink(['+1', '+2'], body, 'apple')).toBe(`sms:/open?addresses=+1,+2&body=${encoded}`);
});

it('keeps the more useful of two positions', () => {
  const now = Date.parse(at);
  const ago = (s: number, accuracy: number) => ({ ...position, accuracy, at: new Date(now - s * 1000).toISOString() });
  const [rough, exact, old] = [ago(0, 2000), ago(5, 10), ago(400, 10)];
  expect(better(undefined, rough, now)).toBe(rough);
  expect(better(rough, exact, now)).toBe(exact);
  expect(better(exact, rough, now)).toBe(exact);
  expect(better(old, ago(0, 50), now).accuracy).toBe(50);
  expect(better(ago(3, 10), ago(0, 10), now).at).toBe(at);
});

it('never claims to be more exact than the reading', () => {
  expect(metres(18.4)).toBe('19 m');
  expect(metres(41)).toBe('50 m');
  expect(metres(995)).toBe('1000 m');
  expect(metres(2210)).toBe('2.3 km');
  expect(metres(0)).toBe('1 m');
});
it('makes references that are easy to read out', () => {
  for (let i = 0; i < 200; i++) expect(newReference()).toMatch(/^[ACDEFGHJKMNPQRTVWXY3479]{4}$/);
});
